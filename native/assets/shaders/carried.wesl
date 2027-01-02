// Umbrellas, shopping bags and raised hoods of the people in the street.
import super::crowd_data::ramp;
import bevy_pbr::render::mesh_functions::{get_world_from_local, get_previous_world_from_local, mesh_normal_local_to_world, get_tag};
import bevy_pbr::render::view_transformations::position_world_to_clip;
import bevy_pbr::render::mesh_view_bindings::view;
@if(DEFERRED_PREPASS) import bevy_pbr::render::pbr_types::pbr_input_new;
@if(DEFERRED_PREPASS) import bevy_pbr::render::mesh_types::MESH_FLAGS_SHADOW_RECEIVER_BIT;
@if(DEFERRED_PREPASS) import bevy_pbr::deferred::functions::deferred_gbuffer_from_pbr_input;
@if(DEFERRED_PREPASS) import bevy_pbr::prepass::io::FragmentOutput;
@if(DEFERRED_PREPASS && MOTION_VECTOR_PREPASS) import bevy_pbr::render::pbr_prepass_functions::calculate_motion_vector;

/// x of the first entry is how wet it is. Then for each thing: open now, open a
/// frame ago, goods, pattern; its colour and how thick ribs are; its second colour.
@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<storage, read> things: array<vec4<f32>>;

// As in tools/carried.mts.
const CLOTH: u32 = 1u;
const RIB: u32 = 2u;
const STRETCHER: u32 = 3u;
const RUNNER: u32 = 4u;
const HOOD: u32 = 5u;
const GOODS: u32 = 6u;
const METAL: u32 = 1u;
const GRIP: u32 = 2u;
const CORD: u32 = 3u;
const BREAD: u32 = 4u;
const LEEK: u32 = 5u;
const TOP: f32 = 0.87;
const RIB_LENGTH: f32 = 0.56;
const PANEL: f32 = 0.785398;

struct Vertex {
    @builtin(instance_index) instance: u32,
    @location(0) position: vec3<f32>,
    @location(1) normal: vec3<f32>,
    /// How it moves, then along the rib or shade, angle of the rib, across the panel.
    @location(2) data: vec4<f32>,
    /// What it is made of, and how thick where it is thin.
    @location(3) made: vec2<f32>,
}
struct Varyings {
    @builtin(position) clip: vec4<f32>,
    @if(DEFERRED_PREPASS) @location(0) world: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(1) past: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(2) normal: vec3<f32>,
    /// Along the rib, across the panel, shade.
    @if(DEFERRED_PREPASS) @location(3) at: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(4) @interpolate(flat) what: vec4<u32>,
}

/// A folding umbrella: shaft and ribs draw out while it opens.
fn drawn(open: f32) -> f32 { return mix(0.4, 1.0, ramp(0.0, 0.55, open)); }
/// A point of a rib: metres from the shaft, and height.
fn rib(s: f32, open: f32) -> vec2<f32> {
    let bend = mix(0.03, 1.5 - 0.25 * s, ramp(0.1, 1.0, open));
    let l = RIB_LENGTH * s * drawn(open);
    return vec2(l * sin(bend) + 0.006, TOP * drawn(open) - l * cos(bend));
}
/// The cloth is flat from rib to rib, drawn in at the hem, and hangs in folds
/// while it is shut.
fn cloth(s: f32, base: f32, f: f32, open: f32) -> vec3<f32> {
    let bow = 4.0 * f * (1.0 - f);
    let p = rib(s * (1.0 - 0.055 * bow * s), open);
    let turn = (f - 0.5) * PANEL;
    let flat = mix(1.0, cos(0.5 * PANEL) / cos(turn), 0.85);
    let wide = p.x * mix(1.0, flat, open) + (1.0 - open) * bow * s * 0.02;
    let a = base + f * PANEL;
    return vec3(wide * sin(a), p.y - 0.008 * bow * s * open, -wide * cos(a));
}
/// The middle of something thin, or the place of anything else.
fn place(v: Vertex, kind: u32, open: f32, thick: f32) -> vec3<f32> {
    if kind == CLOTH { return cloth(v.data.y, v.data.z, v.data.w, open); }
    if kind == RIB {
        let p = rib(v.data.y, open) - vec2(0.0, 0.0035);
        return vec3(p.x * sin(v.data.z), p.y, -p.x * cos(v.data.z));
    }
    if kind == STRETCHER || kind == RUNNER {
        let joint = rib(0.45, open);
        let low = joint.y - sqrt(max(0.0004, 0.0784 * drawn(open) * drawn(open) - joint.x * joint.x));
        if kind == RUNNER { return v.position * vec3(thick, 1.0, thick) + vec3(0.0, low, 0.0); }
        let p = mix(vec2(0.007, low), joint - vec2(0.0, 0.004), v.data.y);
        return vec3(p.x * sin(v.data.z), p.y, -p.x * cos(v.data.z));
    }
    if kind == HOOD {
        // It lies folded down the back, and swings up about the nape.
        let t = 1.25 * (1.0 - open);
        let hinge = vec3(0.0, -0.04, 0.05);
        var q = v.position - hinge;
        q.y *= mix(0.72, 1.0, open);
        return hinge + vec3(q.x, q.y * cos(t) - q.z * sin(t), q.y * sin(t) + q.z * cos(t));
    }
    if kind == 0u && u32(v.made.x + 0.5) == METAL && v.position.y > 0.07 {
        return vec3(v.position.x, v.position.y * drawn(open), v.position.z);
    }
    return v.position;
}

@vertex
fn vertex(v: Vertex) -> Varyings {
    var out: Varyings;
    let entry = 1u + get_tag(v.instance) * 3u;
    let state = things[entry];
    let thick = things[entry + 1u].w;
    let kind = u32(v.data.x + 0.5);
    if kind == GOODS && state.z < 0.5 {
        out.clip = vec4(2.0, 2.0, 2.0, 1.0);
        return out;
    }
    let world_from_local = get_world_from_local(v.instance);
    var at = place(v, kind, state.x, thick);
    var n = v.normal;
    if kind == CLOTH {
        let e = 0.01;
        let s = clamp(v.data.y, 0.03, 0.985);
        let f = clamp(v.data.w, e, 1.0 - e);
        let along = cloth(s + e, v.data.z, f, state.x) - cloth(s - e, v.data.z, f, state.x);
        let across = cloth(s, v.data.z, f + e, state.x) - cloth(s, v.data.z, f - e, state.x);
        let up = cross(across, along);
        n = up / max(1e-9, length(up));
    }
    // Ribs and cords never get thinner than most of a pixel, or they would glitter.
    var wide = 0.0;
    if v.made.y > 0.0 {
        let eye = length((world_from_local * vec4(at, 1.0)).xyz - view.world_position);
        let pixel = 2.0 * eye / max(1.0, view.viewport.w * view.clip_from_view[1][1]);
        wide = clamp(0.5 * pixel, v.made.y, 0.011);
        // Ribs fade into the cloth before the simpler model comes.
        if kind == RIB || kind == STRETCHER { wide *= thick; }
    }
    let world = (world_from_local * vec4(at + v.normal * wide, 1.0)).xyz;
    out.clip = position_world_to_clip(world);
    @if(DEFERRED_PREPASS) {
        let was = place(v, kind, state.y, thick) + v.normal * wide;
        out.world = world;
        out.past = (get_previous_world_from_local(v.instance) * vec4(was, 1.0)).xyz;
        out.normal = mesh_normal_local_to_world(n, v.instance);
        out.at = vec3(v.data.y, v.data.w, 1.0);
        if kind == 0u || kind == HOOD || kind == GOODS { out.at = vec3(v.position.yz, v.data.y); }
        out.what = vec4(entry, kind, u32(v.made.x + 0.5), u32(v.data.z / PANEL + 0.5));
    }
    return out;
}

@if(DEFERRED_PREPASS)
@fragment
fn fragment(in: Varyings, @builtin(front_facing) front: bool) -> FragmentOutput {
    let kind = in.what.y;
    let made = in.what.z;
    let state = things[in.what.x];
    let pixel = max(fwidth(in.at.x), 1e-5);
    let wet = things[0].x;
    var color = things[in.what.x + 1u].rgb;
    let second = things[in.what.x + 2u].rgb;
    var rough = 0.78;
    var metal = 0.0;
    let to_eye = normalize(view.world_position - in.world);
    var n = normalize(in.normal);
    if kind == CLOTH {
        // Cloth has two sides, and its own shape says which one is up.
        if !front { n = -n; }
        let pattern = i32(state.w + 0.5);
        if pattern == 1 && (in.what.w & 1u) == 1u { color = second; }
        let edge = smoothstep(0.84 - pixel, 0.84 + pixel, in.at.x) * (1.0 - smoothstep(0.93 - pixel, 0.93 + pixel, in.at.x));
        if pattern == 2 { color = mix(color, second, edge); }
        // Seams over the ribs, and the hem.
        let seam = min(in.at.y, 1.0 - in.at.y) * in.at.x * 0.44;
        let thread = max(0.0016, 0.25 * pixel);
        color *= 1.0 - 0.3 * ramp(thread * 2.0, thread, seam) * ramp(0.02, 0.004, pixel);
        color *= 1.0 - 0.25 * smoothstep(0.975, 0.985, in.at.x) * ramp(0.02, 0.004, pixel);
        // The underside is darker, and day comes through the weave.
        if !front { color *= 0.62; }
        rough = mix(0.62, 0.34, wet);
    } else if kind == HOOD {
        if !front { n = -n; color *= 0.45; }
        color *= in.at.z * mix(1.0, 0.8, wet);
        rough = mix(0.9, 0.72, wet);
    } else if made == METAL {
        color = vec3(0.34, 0.35, 0.36);
        rough = 0.36;
        metal = 0.85;
    } else if made == GRIP {
        color = second * 0.5 + vec3(0.012);
        rough = 0.55;
    } else if made == CORD {
        color = mix(color, vec3(0.5, 0.42, 0.32), 0.5) * 0.8;
    } else if made == BREAD {
        color = vec3(0.52, 0.27, 0.10) * mix(0.75, 1.25, smoothstep(0.35, 0.65, abs(fract(in.at.x * 34.0 + in.at.y * 8.0) - 0.5) * 2.0));
    } else if made == LEEK {
        color = mix(vec3(0.42, 0.52, 0.2), vec3(0.10, 0.22, 0.07), ramp(-0.08, 0.03, in.at.x));
        rough = 0.5;
    } else {
        // Paper: a fold line near the foot, and darker where the rain got it.
        color *= in.at.z;
        color *= 1.0 - 0.22 * wet;
        rough = mix(0.8, 0.5, wet);
    }
    let facing = dot(n, to_eye);
    if facing < 0.05 { n = normalize(n + to_eye * (0.05 - facing)); }

    var pbr = pbr_input_new();
    pbr.flags = MESH_FLAGS_SHADOW_RECEIVER_BIT;
    pbr.frag_coord = in.clip;
    pbr.world_position = vec4(in.world, 1.0);
    pbr.world_normal = n;
    pbr.N = n;
    pbr.V = to_eye;
    pbr.material.base_color = vec4(color, 1.0);
    pbr.material.perceptual_roughness = rough;
    pbr.material.metallic = metal;
    pbr.material.reflectance = vec3(0.45);
    var out: FragmentOutput;
    out.deferred = deferred_gbuffer_from_pbr_input(pbr);
    out.deferred_lighting_pass_id = pbr.material.deferred_lighting_pass_id;
    @if(NORMAL_PREPASS) { out.normal = vec4(n * 0.5 + vec3(0.5), 1.0); }
    @if(MOTION_VECTOR_PREPASS) { out.motion_vector = calculate_motion_vector(vec4(in.world, 1.0), vec4(in.past, 1.0)); }
    return out;
}
