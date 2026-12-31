// What wet streets, glass and paint mirror of the picture itself. `trace`
// follows one ray for every four pixels. Next to each other, rays from wet
// asphalt meet dark trees or bright sky, so it takes many to know what a spot
// mirrors: `gather` keeps a running mean of them that travels with the ground.
// `resolve` gives each pixel the means around it on the same surface, and the
// sky for the share of rays that found nothing.
import bevy_core_pipeline::fullscreen_vertex_shader::FullscreenVertexOutput;
import bevy_render::{maths::orthonormalize, utils::octahedral_decode};
import bevy_pbr::render::{
    clustered_forward,
    pbr_functions,
    pbr_lighting as lighting,
    pbr_lighting::LAYER_BASE,
    mesh_view_bindings::{view, globals, depth_prepass_texture, deferred_prepass_texture, ssr_settings},
    view_transformations::{frag_coord_to_ndc, ndc_to_uv, perspective_camera_near, position_ndc_to_world, position_world_to_ndc},
};
import bevy_pbr::deferred::{functions::pbr_input_from_deferred_gbuffer, types as packed};
@if(GATHER) import bevy_pbr::prepass::utils::prepass_motion_vector;
import bevy_pbr::ssr::raymarch::{depth_ray_march_from_cs, depth_ray_march_new_from_depth, depth_ray_march_to_ws_dir};
@if(ENVIRONMENT_MAP) import bevy_pbr::light_probe::environment_map;

@group(2) @binding(0) var lit: texture_2d<f32>;
@group(2) @binding(1) var lit_sampler: sampler;
@if(TRACE) @group(2) @binding(4) var noise: texture_2d_array<f32>;
@if(RESOLVE) @group(2) @binding(4) var rays: texture_2d<f32>;
// `gather` finds the new rays in place of the lit picture.
@if(GATHER) @group(2) @binding(4) var past: texture_2d<f32>;

/// Rays spread less than the surface asks for: one far too bright sample among
/// a few would sparkle.
const SPREAD: f32 = 0.55;
/// Brighter than this, a lamp counts as this bright.
const GLARE: f32 = 24.0;
/// How much of the running mean each frame replaces.
@if(GATHER) const FRESH: f32 = 0.08;

/// The pixel that stands for a block of four, another one each frame.
fn chosen(block: vec2<i32>) -> vec2<i32> {
    return pixel_of(block, i32(globals.frame_count % 4u));
}
fn pixel_of(block: vec2<i32>, turn: i32) -> vec2<i32> {
    let at = block * 2 + vec2(turn & 1, ((turn >> 1u) ^ turn) & 1);
    return min(at, vec2<i32>(textureDimensions(depth_prepass_texture)) - 1);
}
fn world_at(pixel: vec2<i32>, depth: f32) -> vec3<f32> {
    return position_ndc_to_world(frag_coord_to_ndc(vec4(vec2<f32>(pixel) + 0.5, depth, 1.0)));
}
fn brightest(c: vec3<f32>) -> f32 {
    return max(c.r, max(c.g, c.b));
}

/// Metres the ray is behind what the picture shows there, and metres to that.
@if(TRACE)
fn behind(at: vec3<f32>, size: vec2<f32>) -> vec2<f32> {
    let near = perspective_camera_near();
    let pixel = clamp(ndc_to_uv(at.xy) * size, vec2(0.0), size - 1.0);
    let seen = near / max(textureLoad(depth_prepass_texture, vec2<i32>(pixel), 0), 1e-7);
    return vec2(near / max(at.z, 1e-7) - seen, seen);
}

/// Mirrored colour and how surely it was found. Alpha -1 marks blocks that
/// mirror nothing.
@if(TRACE)
@fragment
fn trace(in: FullscreenVertexOutput) -> @location(0) vec4<f32> {
    let block = vec2<i32>(in.position.xy);
    let pixel = chosen(block);
    let depth = textureLoad(depth_prepass_texture, pixel, 0);
    if depth == 0.0 { return vec4(0.0, 0.0, 0.0, -1.0); }
    let stored = textureLoad(deferred_prepass_texture, pixel, 0);
    let rough = packed::unpack_unorm4x8_(stored.r).a;
    if rough > ssr_settings.max_perceptual_roughness { return vec4(0.0, 0.0, 0.0, -1.0); }

    let P = world_at(pixel, depth);
    let N = octahedral_decode(packed::unpack_24bit_normal(stored.a));
    let to_eye = view.world_position - P;
    let far = length(to_eye);
    let frame = orthonormalize(N);
    let sheets = u32(textureNumLayers(noise));
    let luck = textureLoad(noise, vec2<u32>(block) % textureDimensions(noise), i32(globals.frame_count % sheets), 0);
    let alpha = lighting::perceptualRoughnessToRoughness(rough) * SPREAD;
    let out = lighting::sample_visible_ggx(luck.xy, alpha, vec3(0.0, 0.0, 1.0), (to_eye / far) * frame);
    if out.z <= 0.0 { return vec4(0.0); }

    let size = vec2<f32>(textureDimensions(depth_prepass_texture));
    var ray = depth_ray_march_new_from_depth(size);
    depth_ray_march_from_cs(&ray, position_world_to_ndc(P + N * (0.01 + 0.002 * far)));
    depth_ray_march_to_ws_dir(&ray, frame * out);
    let near = perspective_camera_near();
    var before = 0.0;
    var reach_before = near / max(ray.ray_start_cs.z, 1e-7);
    for (var i = 0u; i < ssr_settings.linear_steps; i++) {
        let now = pow((f32(i) + luck.z) / f32(ssr_settings.linear_steps), ssr_settings.linear_march_exponent);
        let at = mix(ray.ray_start_cs, ray.ray_end_cs, now);
        let reach = min(near / max(at.z, 1e-7), 1e4);
        let gap = behind(at, size);
        // Nobody knows how thick things are. A ray that was in front of one a
        // step ago has met it, however long the step: without that, far trees
        // and houses are hit or missed by luck, and the street turns grainy.
        if gap.x > 0.0 && gap.x < ssr_settings.thickness + abs(reach - reach_before) {
            var free = before;
            var met = now;
            for (var k = 0u; k < ssr_settings.bisection_steps; k++) {
                let middle = 0.5 * (free + met);
                if behind(mix(ray.ray_start_cs, ray.ray_end_cs, middle), size).x > 0.0 { met = middle; } else { free = middle; }
            }
            let hit = mix(ray.ray_start_cs, ray.ray_end_cs, met);
            let last = behind(hit, size);
            if last.x < ssr_settings.thickness + 0.15 * last.y {
                let uv = ndc_to_uv(hit.xy);
                // Fade towards the rim, where what is mirrored leaves the picture.
                let rim = min(uv, 1.0 - uv);
                let sure = smoothstep(0.0, 0.08, rim.x) * smoothstep(0.0, 0.08, rim.y);
                // A glint of the sun can be past what the picture can store.
                let color = min(textureSampleLevel(lit, lit_sampler, uv, 0.0).rgb, vec3(6e4));
                return vec4(color * min(1.0, GLARE / max(brightest(color), 1e-4)) * sure, sure);
            }
        }
        before = now;
        reach_before = reach;
    }
    return vec4(0.0);
}

@if(GATHER)
@fragment
fn gather(in: FullscreenVertexOutput) -> @location(0) vec4<f32> {
    let block = vec2<i32>(in.position.xy);
    let blocks = vec2<i32>(textureDimensions(lit));
    var pixel = chosen(block);
    let idle = textureLoad(lit, block, 0).a < 0.0;
    if idle {
        // This frame's pixel mirrors nothing. The others of the block may, and
        // thin edges would blink if it forgot them.
        var any_mirrors = false;
        for (var turn = 0; turn < 4 && !any_mirrors; turn++) {
            pixel = pixel_of(block, turn);
            any_mirrors = textureLoad(depth_prepass_texture, pixel, 0) > 0.0
                && packed::unpack_unorm4x8_(textureLoad(deferred_prepass_texture, pixel, 0).r).a <= ssr_settings.max_perceptual_roughness;
        }
        if !any_mirrors { return vec4(0.0, 0.0, 0.0, -1.0); }
    }
    // The new value comes from close by. How far values may differ comes from
    // a wider ring as well: nine neighbours often agree by luck.
    var fresh = vec4(0.0);
    var weight = 0.0;
    var mean = vec4(0.0);
    var square = vec4(0.0);
    var count = 0.0;
    for (var i = 0; i < 18; i++) {
        let wide = i >= 9;
        let step = vec2(i % 3 - 1, (i / 3) % 3 - 1) * select(1, 3, wide);
        let ray = textureLoad(lit, clamp(block + step, vec2(0), blocks - 1), 0);
        if ray.a < 0.0 { continue; }
        if !wide {
            let w = exp(-0.7 * f32(dot(step, step)));
            fresh += ray * w;
            weight += w;
        }
        mean += ray;
        square += ray * ray;
        count += 1.0;
    }
    fresh = select(vec4(0.0, 0.0, 0.0, -1.0), fresh / max(weight, 1e-4), weight > 0.0);
    mean /= max(count, 1.0);
    let spread = sqrt(max(square / max(count, 1.0) - mean * mean, vec4(0.0)));

    // Where this piece of ground was a frame ago, without the blocks that
    // mirrored nothing then.
    let motion = prepass_motion_vector(vec4(vec2<f32>(pixel) + 0.5, 0.0, 1.0), 0u);
    let was = (in.position.xy / vec2<f32>(blocks) - motion) * vec2<f32>(blocks) - 0.5;
    if any(was < vec2(-0.5)) || any(was > vec2<f32>(blocks) - 0.5) { return fresh; }
    let corner = vec2<i32>(floor(was));
    let part = was - floor(was);
    var old = vec4(0.0);
    var total = 0.0;
    for (var i = 0; i < 4; i++) {
        let step = vec2(i & 1, i >> 1u);
        let kept = textureLoad(past, clamp(corner + step, vec2(0), blocks - 1), 0);
        let share = mix(1.0 - part, part, vec2<f32>(step));
        let w = select(0.0, share.x * share.y, kept.a >= 0.0);
        old += kept * w;
        total += w;
    }
    if total < 0.05 { return fresh; }
    old /= total;
    if idle { return old; }
    // What passed over this ground in the mirror must not linger.
    old = clamp(old, mean - 1.5 * spread, mean + 1.5 * spread);
    return max(mix(old, fresh, FRESH), vec4(0.0));
}

@if(RESOLVE)
@fragment
fn resolve(in: FullscreenVertexOutput) -> @location(0) vec4<f32> {
    let pixel = vec2<i32>(in.position.xy);
    let color = textureLoad(lit, pixel, 0);
    let depth = textureLoad(depth_prepass_texture, pixel, 0);
    if depth == 0.0 { return color; }
    let stored = textureLoad(deferred_prepass_texture, pixel, 0);
    // The lighting has given rougher surfaces their sky already.
    if packed::unpack_unorm4x8_(stored.r).a > ssr_settings.max_perceptual_roughness { return color; }

    let coord = vec4(in.position.xy, depth, 1.0);
    let pbr = pbr_input_from_deferred_gbuffer(coord, stored);
    let rough = pbr.material.perceptual_roughness;
    let P = pbr.world_position.xyz;
    let N = pbr.N;
    let V = pbr.V;
    let NdotV = max(dot(N, V), 0.0001);
    let F_ab = lighting::F_AB(rough, NdotV);
    let F0 = pbr_functions::calculate_F0(pbr.material.base_color.rgb, pbr.material.metallic, pbr.material.reflectance);
    let strength = F0 * F_ab.x + F_ab.y;

    var found = vec4(0.0);
    let share = 1.0 - smoothstep(ssr_settings.max_perceptual_roughness_starts_to_fade, ssr_settings.max_perceptual_roughness, rough);
    if share * brightest(strength) > 0.01 {
        // The four blocks around this pixel, as in bilinear filtering, less
        // those at another depth.
        let blocks = vec2<i32>(textureDimensions(rays));
        let place = in.position.xy * 0.5 - 0.5;
        let corner = vec2<i32>(floor(place));
        let part = place - floor(place);
        var total = 0.0;
        for (var i = 0; i < 4; i++) {
            let step = vec2(i & 1, i >> 1u);
            let block = clamp(corner + step, vec2(0), blocks - 1);
            let ray = textureLoad(rays, block, 0);
            if ray.a < 0.0 { continue; }
            let other = textureLoad(depth_prepass_texture, chosen(block), 0);
            let near_by = mix(1.0 - part, part, vec2<f32>(step));
            let w = (near_by.x * near_by.y + 0.02) * max(exp(-12.0 * abs(other / depth - 1.0)), 1e-3);
            found += ray * w;
            total += w;
        }
        found *= share / max(total, 1e-5);
    }
    var mirrored = found.rgb * strength;

    @if(ENVIRONMENT_MAP) {
        var surface: lighting::LightingInput;
        surface.layers[LAYER_BASE].NdotV = NdotV;
        surface.layers[LAYER_BASE].N = N;
        surface.layers[LAYER_BASE].R = reflect(-V, N);
        surface.layers[LAYER_BASE].perceptual_roughness = rough;
        surface.layers[LAYER_BASE].roughness = lighting::perceptualRoughnessToRoughness(rough);
        surface.P = P;
        surface.V = V;
        surface.diffuse_color = pbr_functions::calculate_diffuse_color(pbr.material.base_color.rgb, pbr.material.metallic, pbr.material.specular_transmission, pbr.material.diffuse_transmission);
        surface.metallic = pbr.material.metallic;
        surface.F0_dielectric = pbr_functions::calculate_F0_dielectric(pbr.material.reflectance);
        surface.F0_metallic = pbr.material.base_color.rgb;
        surface.F_ab = F_ab;
        let cluster = clustered_forward::view_fragment_cluster_index(coord.xy, depth, false);
        var ranges = clustered_forward::unpack_clusterable_object_index_ranges(cluster);
        // `true`: the diffuse part is in the picture already.
        let sky = environment_map::environment_map_light(&surface, &ranges, true);
        mirrored += view.exposure * sky.specular * pbr.specular_occlusion * (1.0 - found.a);
    }
    return vec4(color.rgb + mirrored, color.a);
}
