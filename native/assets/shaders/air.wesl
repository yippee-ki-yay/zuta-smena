// What hangs in the air. `march` works out, for every fourth pixel, how much
// light the haze and the clouds add on the way to it and how much they take.
// `lay` puts that over the picture, minding the edges of things.
import bevy_core_pipeline::fullscreen_vertex_shader::FullscreenVertexOutput;
import bevy_pbr::render::{
    mesh_view_bindings::{view, globals, lights, depth_prepass_texture},
    shadow_sampling::sample_shadow_map_hardware,
    shadows::{get_cascade_index, world_to_directional_light_local},
    view_transformations::{frag_coord_to_ndc, position_ndc_to_world, perspective_camera_near},
};

const LAMPS: u32 = 24u;
struct Air {
    sun: vec4<f32>,
    shaft: vec4<f32>,
    lit: vec4<f32>,
    shade: vec4<f32>,
    veil: vec4<f32>,
    beam: vec4<f32>,
    ahead: vec4<f32>,
    curve: vec4<f32>,
    count: vec4<f32>,
    lamps: array<vec4<f32>, 48>,
}
@if(MARCH) @group(2) @binding(1) var noise_sampler: sampler;
@group(2) @binding(2) var<uniform> air: Air;
@if(MARCH) @group(2) @binding(3) var billows: texture_3d<f32>;
@if(LAY) @group(2) @binding(0) var lit: texture_2d<f32>;
@if(LAY) @group(2) @binding(4) var haze: texture_2d<f32>;

/// The pixel that a block of four is worked out for.
fn pixel_of(block: vec2<i32>) -> vec2<i32> {
    return min(block * 2 + 1, vec2<i32>(textureDimensions(depth_prepass_texture)) - 1);
}

@if(MARCH)
fn sunny(p: vec3<f32>, depth: f32) -> f32 {
    let cascade = get_cascade_index(0u, -depth);
    if cascade >= lights.directional_lights[0].num_cascades { return 1.0; }
    let at = world_to_directional_light_local(0u, cascade, vec4(p, 1.0));
    if at.w == 0.0 { return 1.0; }
    return sample_shadow_map_hardware(at.xy, at.z, i32(lights.directional_lights[0].depth_texture_base_index + cascade));
}
/// How much more light goes on than the same in all directions.
@if(MARCH)
fn forward(c: f32, g: f32) -> f32 {
    return (1.0 - g * g) / pow(max(1.0 + g * g - 2.0 * g * c, 1e-3), 1.5);
}

const FLOOR: f32 = 850.0;
const DEEP: f32 = 950.0;
/// Thickness of the cloud at a point, `up` 0 at its foot to 1 at its top.
@if(MARCH)
fn cloud(p: vec3<f32>, up: f32, fine: bool) -> f32 {
    let q = p + vec3(air.shade.w, 0.0, air.shade.w * 0.4);
    let field = textureSampleLevel(billows, noise_sampler, vec3(q.xz * 0.000043, 0.37), 0.0).r;
    let cover = air.lit.w + (field - 0.5) * 0.75;
    let body = smoothstep(0.0, 0.12, up) * (1.0 - smoothstep(0.35 + 0.5 * cover, 1.0, up));
    var d = textureSampleLevel(billows, noise_sampler, q * vec3(0.00024, 0.00034, 0.00024), 0.0).r;
    d = d * body - (1.0 - cover) * 0.72;
    if fine && d > 0.0 {
        d -= (1.0 - textureSampleLevel(billows, noise_sampler, q * 0.0013, 0.0).g) * 0.19 * (1.0 - 0.5 * air.lit.w);
    }
    return saturate(d * 3.4);
}
/// Colour of the clouds along a ray, and how much of the sky they leave.
@if(MARCH)
fn clouds(dir: vec3<f32>, jitter: f32) -> vec4<f32> {
    let slant = 1.0 / (dir.y + 0.05);
    let steps = air.count.z;
    let stride = DEEP * slant / steps;
    let sun = air.sun.xyz;
    let c = dot(dir, sun);
    let glow = 0.72 + 0.28 * forward(c, 0.72);
    var sum = vec3(0.0);
    var left = 1.0;
    for (var i = 0.0; i < steps; i += 1.0) {
        let up = (i + jitter) / steps;
        let p = vec3(view.world_position.x, 0.0, view.world_position.z) + vec3(dir.x, 0.0, dir.z) * (FLOOR + DEEP * up) * slant + vec3(0.0, FLOOR + DEEP * up, 0.0);
        let d = cloud(p, up, true);
        if d < 0.01 { continue; }
        // What stands between here and the sun.
        var above = 0.0;
        for (var k = 0; k < 3; k++) {
            let far = array(70.0, 190.0, 420.0)[k];
            let higher = up + sun.y * far / DEEP;
            if higher < 1.0 { above += cloud(p + sun * far, higher, false) * array(1.0, 1.4, 2.0)[k]; }
        }
        let reach = max(exp(-above * 1.15), 0.32 * exp(-above * 0.3));
        let color = air.lit.rgb * reach * glow + air.shade.rgb * (0.55 + 0.45 * up);
        let gone = exp(-d * min(stride, 260.0) * 0.017);
        sum += color * left * (1.0 - gone);
        left *= gone;
        if left < 0.02 { left = 0.0; break; }
    }
    // Clouds near the horizon sink into the haze.
    let near = smoothstep(0.012, 0.13, dir.y);
    return vec4(sum * near, mix(1.0, left, near));
}

@if(MARCH)
@fragment
fn march(in: FullscreenVertexOutput) -> @location(0) vec4<f32> {
    let pixel = pixel_of(vec2<i32>(in.position.xy));
    let depth = textureLoad(depth_prepass_texture, pixel, 0);
    let eye = view.world_position;
    let way = position_ndc_to_world(frag_coord_to_ndc(vec4(vec2<f32>(pixel) + 0.5, max(depth, 1e-5), 1.0))) - eye;
    let far = length(way);
    let dir = way / far;
    // Another start each frame. The antialiasing averages them.
    let turn = in.position.xy + 5.588238 * f32(globals.frame_count % 64u);
    let jitter = fract(52.9829189 * fract(dot(turn, vec2(0.06711056, 0.00583715))));
    var light = vec3(0.0);
    var left = 1.0;

    if depth == 0.0 {
        if air.veil.w > 0.0 {
            // Above a lit city the night is navy, and tawny over the roofs.
            let low = pow(1.0 - saturate(dir.y), 5.0);
            light = mix(air.veil.rgb, vec3(0.062, 0.042, 0.032), low * 0.8);
            left = 1.0 - air.veil.w;
        }
        if dir.y > 0.012 {
            let over = clouds(dir, jitter);
            light = light * over.a + over.rgb;
            left *= over.a;
        }
    }

    let steps = air.count.y;
    let reach = min(far, 150.0);
    let thick = air.shaft.w;
    if thick > 0.0 || air.beam.w > 0.0 {
        let facing = -dot(dir, vec3(view.world_from_view[2].xyz));
        var sun = 0.0;
        var beam = 0.0;
        var last = 0.0;
        for (var i = 0.0; i < steps; i += 1.0) {
            let next = reach * pow((i + 1.0) / steps, 1.6);
            let t = mix(last, next, jitter);
            let p = eye + dir * t;
            let long = next - last;
            last = next;
            if thick > 0.0 { sun += sunny(p, t * facing) * long; }
            if air.beam.w > 0.0 {
                let v = p - air.beam.xyz;
                let d2 = dot(v, v);
                let cone = smoothstep(0.90, 0.992, dot(v, air.ahead.xyz) * inverseSqrt(max(d2, 1e-3)));
                beam += cone / (d2 + 2.5) * long;
            }
        }
        let c = dot(dir, air.sun.xyz);
        light += air.shaft.rgb * thick * sun * (0.32 + 0.3 * forward(c, 0.7));
        left *= exp(-thick * 0.5 * reach);
        light += vec3(1.0, 0.86, 0.62) * beam * air.beam.w * 2.5;
    }

    // Haze round a lamp, summed along the whole ray at once.
    for (var i = 0u; i < min(u32(air.count.x), LAMPS); i++) {
        let lamp = air.lamps[i * 2u];
        let v = lamp.xyz - eye;
        let b = dot(v, dir);
        let h = sqrt(max(dot(v, v) - b * b, 0.09));
        if h > lamp.w { continue; }
        let sum = (atan((far - b) / h) + atan(b / h)) / h;
        let under = lamp.xyz - (eye + dir * clamp(b, 0.0, far));
        let cone = 0.1 + 0.9 * smoothstep(0.0, 0.75, under.y / max(length(under), 0.05));
        light += air.lamps[i * 2u + 1u].rgb * sum * cone * (1.0 - smoothstep(0.55, 1.0, h / lamp.w));
    }
    return vec4(light, left);
}

@if(LAY)
@fragment
fn lay(in: FullscreenVertexOutput) -> @location(0) vec4<f32> {
    let pixel = vec2<i32>(in.position.xy);
    let picture = textureLoad(lit, pixel, 0);
    let near = perspective_camera_near();
    let here = near / max(textureLoad(depth_prepass_texture, pixel, 0), 1e-5);
    let size = vec2<i32>(textureDimensions(haze));
    let at = (in.position.xy - 1.5) * 0.5;
    let corner = vec2<i32>(floor(at));
    let f = fract(at);
    var sum = vec4(0.0);
    var total = 0.0;
    for (var i = 0; i < 4; i++) {
        let o = vec2(i & 1, i >> 1u);
        let block = clamp(corner + o, vec2(0), size - 1);
        let there = near / max(textureLoad(depth_prepass_texture, pixel_of(block), 0), 1e-5);
        let side = mix(1.0 - f, f, vec2<f32>(o));
        let w = (side.x * side.y + 0.002) / (0.02 + abs(there - here) / here);
        sum += textureLoad(haze, block, 0) * w;
        total += w;
    }
    let over = sum / total;
    var color = max(picture.rgb * over.a + over.rgb, vec3(0.0));
    // Contrast like that of film: by the ratio to a middle grey, so that no
    // shade ever falls to black.
    let grey = max(dot(color, vec3(0.2126, 0.7152, 0.0722)), 1e-5);
    let ratio = grey / air.curve.y;
    color = mix(vec3(grey), color, mix(air.curve.z, 1.0, smoothstep(0.0, 0.9, ratio)));
    // Highlights are left to the tonemapping.
    color *= pow(min(ratio, 3.0), air.curve.x - 1.0);
    return vec4(color, picture.a);
}
