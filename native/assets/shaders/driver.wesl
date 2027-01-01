// The driver: body, arms, hands, watch and cigarette. The processor poses him
// (src/driver.rs), this bends the skin, dresses it and paints it. Materials
// follow src/driver/{anatomy,coachwork,watch-dial,cigarette}.ts.
import super::cabin::shelter;
import super::gloss::{Sheen, around, drift, passed};
import bevy_pbr::render::mesh_functions::{get_tag, get_world_from_local, get_previous_world_from_local, mesh_normal_local_to_world};
import bevy_pbr::render::view_transformations::position_world_to_clip;
@if(DEFERRED_PREPASS) import bevy_pbr::render::mesh_view_bindings::view;
@if(DEFERRED_PREPASS) import bevy_pbr::render::pbr_types::pbr_input_new;
@if(DEFERRED_PREPASS) import bevy_pbr::render::mesh_types::MESH_FLAGS_SHADOW_RECEIVER_BIT;
@if(DEFERRED_PREPASS) import bevy_pbr::deferred::functions::deferred_gbuffer_from_pbr_input;
@if(DEFERRED_PREPASS) import bevy_pbr::prepass::io::FragmentOutput;
@if(DEFERRED_PREPASS && MOTION_VECTOR_PREPASS) import bevy_pbr::render::pbr_prepass_functions::calculate_motion_vector;

// See src/driver.rs for the layout: everything twice, now and a picture ago.
@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<storage, read> frame: array<vec4<f32>>;
/// Nine poses of the hand (place, and the normal in bytes), then the cross
/// sections of both arms. Their last ring names a corner of the hand.
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var<storage, read> poses: array<vec4<u32>>;
@group(constants::MATERIAL_BIND_GROUP) @binding(2) var portrait: texture_2d<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(3) var repeat_sampler: sampler;
@group(constants::MATERIAL_BIND_GROUP) @binding(4) var arms: texture_2d<f32>;
/// Slope in RG, roughness in B, hollows in A: 2 yarn, 3 pores, 4 metal.
@group(constants::MATERIAL_BIND_GROUP) @binding(5) var grain: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(6) var<uniform> sheen: Sheen;

const HANDS: u32 = 4u;
const THINGS: u32 = 12u;
const ARMS: u32 = 16u;
const RINGS: u32 = 40u;
const ARM: u32 = 2u + RINGS * 3u;
const MOMENT: u32 = ARMS + 2u * ARM;
const SIDES: u32 = 113u;
const BAND: u32 = 29u;

// The finish of a corner: the driver's own model, then what bake-driver.mts adds.
const SKIN: i32 = 0;
const LENS: i32 = 1;
const GOLD: i32 = 2;
const HAIR: i32 = 3;
const COTTON: i32 = 4;
const TERRY: i32 = 5;
const HAND: i32 = 8;
const FOREARM: i32 = 9;
const STEEL: i32 = 10;
const DIAL: i32 = 11;
const PAPER: i32 = 12;
const TROUSERS: i32 = 13;

/// The skin where arm and shoulder meet, which neither picture shows the same.
const SHOULDER = vec3<f32>(0.545, 0.219, 0.104);
const LIPS = vec3<f32>(-0.344, 1.048, 0.024);
const NECK = vec3<f32>(-0.344, 0.964, 0.151);

struct Vertex {
    @builtin(instance_index) instance: u32,
    @location(0) position: vec3<f32>,
    @location(1) normal: vec3<f32>,
    /// Alpha is the finish and, after the point, how far it follows the head.
    @location(2) color: vec4<f32>,
    @location(3) uv: vec2<f32>,
    /// Back of the hand and nail. For rigid things heat, and which one.
    @if(LIMBS) @location(4) detail: vec2<f32>,
}
struct Varyings {
    @builtin(position) clip: vec4<f32>,
    @if(DEFERRED_PREPASS) @location(0) world: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(1) past: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(2) normal: vec3<f32>,
    /// In the pose it was modelled in, for what sticks to the surface.
    @if(DEFERRED_PREPASS) @location(3) rest: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(4) rest_normal: vec3<f32>,
    /// In the car.
    @if(DEFERRED_PREPASS) @location(5) cab: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(6) color: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(7) uv: vec4<f32>,
    @if(DEFERRED_PREPASS) @location(8) @interpolate(flat) finish: i32,
    @if(DEFERRED_PREPASS) @location(9) @interpolate(flat) instance: u32,
}

fn rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

/// Shoulder and arm are two bodies that flow into one skin where they are this
/// close. Each works out how far to swell, so that both lie on that skin.
const FLOW: f32 = 0.085;
fn flow(a: f32, b: f32) -> f32 {
    let h = max(FLOW - abs(a - b), 0.0) / FLOW;
    return min(a, b) - h * h * FLOW * 0.25;
}
const CAP = vec3<f32>(0.088, 0.091, 0.09);
/// A point seen from the middle of the shoulder's cap, 1 on its surface.
fn cap(p: vec3<f32>, side: u32) -> vec3<f32> {
    return (p - vec3(-0.344 + select(-0.177, 0.177, side == 1u), 0.884, 0.151)) / CAP;
}
fn cap_gap(p: vec3<f32>, side: u32) -> f32 { return (length(cap(p, side)) - 1.0) * 0.09; }
/// From the middle of the upper arm to a point, and how far that is off the skin.
fn arm_gap(moment: u32, p: vec3<f32>, side: u32) -> vec4<f32> {
    let row = moment + ARMS + side * ARM;
    let first = frame[row + 5u].xyz;
    let whole = frame[row + 17u].xyz - first;
    let t = clamp(dot(p - first, whole) / dot(whole, whole), 0.0, 1.5);
    let off = p - first - whole * t;
    return vec4(off, length(off) - mix(0.076, 0.071, t));
}
/// Not in the cabin's own view, where the arms start behind the eye.
fn joined(moment: u32, side: u32) -> f32 {
    return 1.0 - smoothstep(0.30, 0.38, frame[moment + ARMS + side * ARM + 5u].z);
}
/// What lies under the other skin sinks back, so that only one of them shows.
fn on_top(gap: f32) -> f32 { return smoothstep(-0.045, -0.016, gap); }
fn towards(off: vec3<f32>, way: vec3<f32>, arm: f32, cap: f32) -> vec3<f32> {
    let share = clamp(0.5 + 0.5 * (arm - cap) / FLOW, 0.0, 1.0);
    return normalize(mix(normalize(off), way, share));
}

/// Chest, shoulders and head of the seated body.
/// `seam` is 1 where shoulder and arm meet.
struct Placed { at: vec3<f32>, normal: vec3<f32>, seam: f32 }
fn lean(moment: u32, y: f32) -> vec3<f32> {
    return frame[moment].xyz * smoothstep(0.58, 1.06, y);
}
fn seated(moment: u32, start: vec3<f32>, way: vec3<f32>, head: f32) -> Placed {
    let breath = frame[moment].w;
    let sway = frame[moment + 1u];
    let nod = frame[moment + 2u];
    var p = start;
    p = mix(p, LIPS + rotate(nod, p - LIPS), head);
    p = mix(p, NECK + rotate(sway, p - NECK), head);
    // The ribs rise and the belly comes forward.
    let chest = smoothstep(0.635, 0.866, start.y) * (1.0 - head);
    p += vec3(0.0, 0.0042, -0.0034) * breath * chest;
    p.z -= 0.0035 * breath * smoothstep(0.58, 0.68, start.y) * (1.0 - smoothstep(0.72, 0.84, start.y)) * (1.0 - smoothstep(0.0, 0.1, start.z));
    var n = mix(way, rotate(sway, way), head);
    let side = u32(start.x > -0.344);
    var seam = 0.0;
    if head == 0.0 && start.y < 1.0 {
        let share = joined(moment, side) * smoothstep(0.06, 0.11, abs(start.x + 0.344));
        let first = arm_gap(moment, start, side).w;
        if share > 0.0 && first < FLOW {
            var swell = 0.0;
            for (var k = 0; k < 4; k++) { swell -= flow(swell, arm_gap(moment, start + way * swell, side).w); }
            swell = clamp(swell, 0.0, 0.04) * on_top(first) * share;
            // His shadow falls from the bare body, or the shoulder would draw a
            // dark line on the arm where the two meet.
            @if(!DEFERRED_PREPASS) { swell = 0.0; }
            p += way * swell;
            let arm = arm_gap(moment, start + way * swell, side);
            n = normalize(mix(n, towards(arm.xyz, way, arm.w, swell), share * (1.0 - smoothstep(0.4, 1.0, abs(arm.w - swell) / FLOW))));
            seam = share * (1.0 - smoothstep(0.0, 0.065, arm.w - swell));
        }
    }
    return Placed(p + lean(moment, start.y), n, seam);
}

fn cast_point(v: u32, pose: u32) -> vec3<f32> { return bitcast<vec3<f32>>(poses[pose * corners() + v].xyz); }
fn cast_normal(v: u32, pose: u32) -> vec3<f32> { return unpack4x8snorm(poses[pose * corners() + v].w).xyz; }
/// How many corners a hand has: the arms take the rest of the buffer.
fn corners() -> u32 { return (arrayLength(&poses) - 2u * RINGS * SIDES) / 9u; }

fn hand_at(moment: u32, side: u32, v: u32) -> vec3<f32> {
    let row = moment + HANDS + side * 4u;
    let place = frame[row];
    var left = 1.0;
    var p = vec3(0.0);
    for (var k = 0u; k < 8u; k++) {
        let w = frame[row + 2u + k / 4u][k % 4u];
        if abs(w) > 1e-4 { p += w * cast_point(v, k + 1u); left -= w; }
    }
    p += left * cast_point(v, 0u);
    return place.xyz + rotate(frame[row + 1u], p * vec3(place.w, 1.0, 1.0));
}
fn hand_normal(moment: u32, side: u32, v: u32) -> vec3<f32> {
    let row = moment + HANDS + side * 4u;
    var left = 1.0;
    var n = vec3(0.0);
    for (var k = 0u; k < 8u; k++) {
        let w = frame[row + 2u + k / 4u][k % 4u];
        if abs(w) > 1e-4 { n += w * cast_normal(v, k + 1u); left -= w; }
    }
    n += left * cast_normal(v, 0u);
    return rotate(frame[row + 1u], normalize(n) * vec3(frame[row].w, 1.0, 1.0));
}

/// A point of the arm: ring `j` from shoulder to wrist, `i` round it.
fn arm_at(moment: u32, side: u32, j: u32, i: u32) -> vec3<f32> {
    let section = poses[9u * corners() + (side * RINGS + j) * SIDES + i];
    // The last ring is the rim of the hand itself, so no gap can open.
    if j == RINGS - 1u { return hand_at(moment, side, section.z); }
    let row = moment + ARMS + side * ARM;
    let centre = frame[row + 2u + j * 3u].xyz;
    let across = frame[row + 3u + j * 3u].xyz;
    let up = frame[row + 4u + j * 3u].xyz;
    let t = frame[row + 2u + j * 3u].w;
    var q = bitcast<vec2<f32>>(section.xy);
    let pivot = frame[row];
    let bend = frame[row + 1u].xy;
    if pivot.w < 0.081 && t >= bend.x && t <= bend.y {
        // Soft flesh inside a tightly folded elbow gives way instead of crossing itself.
        let inside = normalize(pivot.xyz - centre);
        let h = vec2(dot(across, inside), dot(up, inside));
        let d = dot(h, q);
        let knee = 0.69 * pivot.w;
        let k = 0.185 * pivot.w;
        if d > knee { q += h * (knee + k * tanh((d - knee) / k) - d); }
    }
    let turn = vec2(cos(0.728), sin(0.728));
    if side == 0u {
        let under = 1.0 - smoothstep(0.038, 0.084, abs(t - 1.8));
        let w = vec2(q.x * turn.x - q.y * turn.y, q.x * turn.y + q.y * turn.x) / vec2(0.0362, 0.033);
        q *= mix(1.0, 1.0 / max(length(w), 1e-4), under);
    }
    var p = centre + across * q.x + up * q.y;
    if side == 0u && j >= 22u {
        // The strap presses a shallow groove.
        let band = row + 2u + BAND * 3u;
        let axis = normalize(cross(frame[band + 1u].xyz, frame[band + 2u].xyz));
        let high = frame[band + 2u].xyz * turn.x + frame[band + 1u].xyz * turn.y;
        let wide = normalize(cross(high, axis));
        let d = p - frame[band].xyz;
        let z = abs(dot(d, axis));
        let a = vec2(dot(d, wide), dot(d, high));
        let dial = smoothstep(0.017, 0.024, a.y) * (1.0 - smoothstep(0.019, 0.025, abs(a.x)));
        let width = 0.011 + 0.01 * dial;
        let r = length(a / vec2(0.0362, 0.033));
        if z < 0.039 && r > 0.997 {
            p += (wide * a.x + high * a.y) * (0.9985 / r - 1.0) * (1.0 - smoothstep(width, width + 0.018, z));
        }
    }
    if t < 0.95 {
        let out = normalize(across * q.x + up * q.y);
        let first = cap_gap(p, side);
        var swell = 0.0;
        for (var k = 0; k < 4; k++) { swell -= flow(swell, cap_gap(p + out * swell, side)); }
        p += out * clamp(swell, 0.0, 0.04) * on_top(first) * joined(moment, side);
    }
    // The shoulder goes with the body, the elbow stays where the hand needs it.
    return p + lean(moment, p.y) * (1.0 - smoothstep(0.4, 0.95, t));
}
fn arm_normal(moment: u32, side: u32, j: u32, i: u32) -> vec3<f32> {
    let along = arm_at(moment, side, min(j + 1u, RINGS - 1u), i) - arm_at(moment, side, max(j, 1u) - 1u, i);
    let across = arm_at(moment, side, j, select(i + 1u, 1u, i == SIDES - 1u)) - arm_at(moment, side, j, select(i - 1u, SIDES - 2u, i == 0u));
    return normalize(cross(across, along));
}
fn limb(moment: u32, v: Vertex, detail: vec2<f32>, finish: i32) -> vec3<f32> {
    if finish == HAND { return hand_at(moment, u32(v.position.y), u32(v.position.x)); }
    if finish == FOREARM { return arm_at(moment, u32(v.position.y), u32(v.position.x) / SIDES, u32(v.position.x) % SIDES); }
    let row = moment + THINGS + 2u * u32(detail.y);
    var p = v.position;
    // Flicked ash is gone from the tip, and grows back.
    if finish == PAPER { p.y -= max(0.0, p.y - 0.07285) * frame[2u * MOMENT].w * 0.92; }
    return frame[row].xyz + rotate(frame[row + 1u], p);
}
/// How close a corner of the arm is to the shoulder.
fn arm_seam(at: vec3<f32>, v: Vertex) -> f32 {
    let side = u32(v.position.y);
    if v.position.x >= f32(12u * SIDES) { return 0.0; }
    return joined(0u, side) * (1.0 - smoothstep(0.0, 0.065, cap_gap(at - lean(0u, at.y), side)));
}
fn limb_normal(v: Vertex, detail: vec2<f32>, finish: i32, at: vec3<f32>, seam: f32) -> vec3<f32> {
    if finish == HAND { return hand_normal(0u, u32(v.position.y), u32(v.position.x)); }
    if finish == FOREARM {
        let side = u32(v.position.y);
        let j = u32(v.position.x) / SIDES;
        let i = u32(v.position.x) % SIDES;
        if j == RINGS - 1u { return hand_normal(0u, side, poses[9u * corners() + (side * RINGS + j) * SIDES + i].z); }
        let skin = arm_normal(0u, side, j, i);
        if seam == 0.0 { return skin; }
        let p = at - lean(0u, at.y);
        let arm = arm_gap(0u, p, side);
        return normalize(mix(skin, towards(arm.xyz, normalize(cap(p, side) / CAP), arm.w, cap_gap(p, side)), seam));
    }
    return rotate(frame[THINGS + 2u * u32(detail.y) + 1u], v.normal);
}

@vertex
fn vertex(v: Vertex) -> Varyings {
    var out: Varyings;
    let finish = i32(floor(v.color.a + 0.02));
    var now = Placed(v.position, v.normal, 0.0);
    @if(LIMBS) { now.at = limb(0u, v, v.detail, finish); }
    @else {
        let head = saturate((v.color.a - f32(finish)) / 0.9);
        if finish != TROUSERS { now = seated(0u, v.position, v.normal, head); }
    }
    let world = (get_world_from_local(v.instance) * vec4(now.at, 1.0)).xyz;
    out.clip = position_world_to_clip(world);
    @if(DEFERRED_PREPASS) {
        var was = v.position;
        @if(LIMBS) {
            was = limb(MOMENT, v, v.detail, finish);
            if finish == FOREARM { now.seam = arm_seam(now.at, v); }
            now.normal = limb_normal(v, v.detail, finish, now.at, now.seam);
        }
        @else {
            if finish != TROUSERS { was = seated(MOMENT, v.position, v.normal, head).at; }
        }
        out.world = world;
        out.past = (get_previous_world_from_local(v.instance) * vec4(was, 1.0)).xyz;
        out.normal = mesh_normal_local_to_world(now.normal, v.instance);
        out.cab = now.at;
        out.rest = v.position;
        out.rest_normal = v.normal;
        out.color = v.color.rgb;
        out.uv = vec4(v.uv, now.seam, 0.0);
        @if(LIMBS) {
            if finish != FOREARM { out.uv = vec4(v.uv, v.detail); }
            if finish == HAND {
                out.rest = cast_point(u32(v.position.x), 0u);
                out.rest_normal = cast_normal(u32(v.position.x), 0u);
            } else if finish == FOREARM {
                out.rest = vec3(v.uv * vec2(0.576, 0.627), 0.0);
                out.rest_normal = vec3(0.0, 0.0, 1.0);
            }
        }
        out.finish = finish;
        out.instance = v.instance;
    }
    return out;
}

/// What a pattern on the surface does: slope along x, y, z at rest, roughness
/// and hollows, both around 0.
struct Grain { slope: vec3<f32>, rough: f32, hollow: f32 }
fn weave(layer: i32, tiles: f32, p: vec3<f32>, n: vec3<f32>, dx: vec3<f32>, dy: vec3<f32>) -> Grain {
    var w = n * n;
    w *= w;
    w *= w;
    w /= max(1e-5, w.x + w.y + w.z);
    let q = p * tiles;
    let a = textureSampleGrad(grain, repeat_sampler, q.zy, layer, dx.zy * tiles, dy.zy * tiles);
    let b = textureSampleGrad(grain, repeat_sampler, q.xz, layer, dx.xz * tiles, dy.xz * tiles);
    let c = textureSampleGrad(grain, repeat_sampler, q.xy, layer, dx.xy * tiles, dy.xy * tiles);
    let u = (a.xy * 2.0 - 1.0) * w.x;
    let v = (b.xy * 2.0 - 1.0) * w.y;
    let t = (c.xy * 2.0 - 1.0) * w.z;
    let ink = a.ba * w.x + b.ba * w.y + c.ba * w.z - 0.5;
    return Grain(vec3(v.x + t.x, u.y + t.y, u.x + v.y), ink.x, ink.y);
}
/// Tilt `n` down a slope measured at rest.
fn tilt(n: vec3<f32>, slope: vec3<f32>, dx: vec3<f32>, dy: vec3<f32>, world_dx: vec3<f32>, world_dy: vec3<f32>) -> vec3<f32> {
    let a = cross(world_dy, n);
    let b = cross(n, world_dx);
    let det = dot(world_dx, a);
    let grad = (dot(dx, slope) * a + dot(dy, slope) * b) * sign(det) / max(1e-10, abs(det));
    return normalize(n + grad * inverseSqrt(1.0 + 3.0 * dot(grad, grad)));
}
fn luma(c: vec3<f32>) -> f32 { return dot(c, vec3(0.3, 0.6, 0.1)); }

/// A straight mark on the dial from `a` to `b`, in pixels of a 320 wide face.
fn baton(at: vec2<f32>, turn: f32, a: f32, b: f32, width: f32, tip: f32, soft: f32) -> f32 {
    let way = vec2(sin(turn * 6.28318), cos(turn * 6.28318));
    let along = dot(at, way);
    let wide = 0.5 * mix(width, tip, saturate((along - a) / (b - a)));
    return 1.0 - smoothstep(-soft, soft, max(abs(at.x * way.y - at.y * way.x) - wide, max(a - along, along - b)));
}
fn watch_face(uv: vec2<f32>, blur: f32, seconds: f32, night: f32) -> vec3<f32> {
    let at = (uv - 0.5) * 320.0;
    let soft = max(0.7, blur * 320.0);
    let angle = atan2(at.x, at.y) / 6.28318;
    let ray = 0.5 - 0.5 * cos((angle + 0.06) * 8.0 * 3.14159);
    var c = mix(vec3(0.02), vec3(0.115, 0.125, 0.145), ray) * mix(1.0, 0.25, night);
    let steel = mix(vec3(0.8, 0.84, 0.87), vec3(0.12, 0.14, 0.15), night);
    let lume = mix(vec3(0.9, 0.92, 0.82), vec3(0.4, 1.0, 0.64), night);
    let minute = round(angle * 60.0) / 60.0;
    let hour = round(angle * 12.0) / 12.0;
    c = mix(c, steel, baton(at, minute, 137.0, 146.0, 2.2, 2.2, soft) * (1.0 - smoothstep(4.0, 8.0, soft)));
    c = mix(c, steel, baton(at, hour, 108.0, 145.0, 9.0, 9.0, soft));
    c = mix(c, lume, baton(at, hour, 112.0, 141.0, 4.4, 4.4, soft));
    let h = seconds / 43200.0;
    let m = seconds / 3600.0;
    c = mix(c, vec3(0.005), 0.6 * max(baton(at + vec2(-2.5, 2.5), h, -20.0, 82.0, 13.0, 8.0, soft + 3.0), baton(at + vec2(-2.5, 2.5), m, -24.0, 124.0, 10.0, 6.0, soft + 3.0)));
    c = mix(c, steel, baton(at, h, -20.0, 82.0, 13.0, 8.0, soft));
    c = mix(c, lume, baton(at, h, 22.0, 76.0, 6.5, 4.0, soft));
    c = mix(c, steel, baton(at, m, -24.0, 124.0, 10.0, 6.0, soft));
    c = mix(c, lume, baton(at, m, 22.0, 117.0, 5.0, 3.0, soft));
    c = mix(c, vec3(0.8, 0.095, 0.045), baton(at, seconds / 60.0, -34.0, 132.0, 2.6, 2.6, soft));
    return mix(c, steel, 1.0 - smoothstep(8.0 - soft, 8.0 + soft, length(at)));
}

@if(DEFERRED_PREPASS)
@fragment
fn fragment(in: Varyings, @builtin(front_facing) front: bool) -> FragmentOutput {
    let dx = dpdx(in.rest);
    let dy = dpdy(in.rest);
    let world_dx = dpdx(in.world);
    let world_dy = dpdy(in.world);
    let to_eye = normalize(view.world_position - in.world);
    let uv = in.uv.xy;
    let uv_dx = dpdx(uv);
    let uv_dy = dpdy(uv);
    let blur = abs(uv_dx) + abs(uv_dy);
    var n = normalize(in.normal);
    let body = in.finish < HAND || in.finish == TROUSERS;
    if body && !front { n = -n; }
    let smooth_n = n;

    let lights = frame[2u * MOMENT];
    var color = in.color;
    var glow = vec3(0.0);
    var rough = 0.8;
    var metal = 0.0;
    /// Against the usual 4 percent.
    var shine = 1.0;
    var skin = 0.0;
    let car = get_world_from_local(in.instance);
    let along = passed(get_tag(in.instance), in.cab.z);
    let to_car = transpose(mat3x3(car[0].xyz, car[1].xyz, car[2].xyz));

    switch in.finish {
        case SKIN: {
            let paint = textureSampleGrad(portrait, repeat_sampler, uv, uv_dx, uv_dy).rgb;
            // Hair, brows and stubble stand out from the skin they are painted on.
            let texel = vec2(1.0 / 1024.0, 1.0 / 1536.0);
            let east = textureSampleGrad(portrait, repeat_sampler, uv + vec2(texel.x, 0.0), uv_dx, uv_dy).rgb;
            let south = textureSampleGrad(portrait, repeat_sampler, uv + vec2(0.0, texel.y), uv_dx, uv_dy).rgb;
            let grey = 1.0 - smoothstep(0.25, 0.55, (max(paint.r, paint.g) - paint.b) / max(paint.r, 0.02));
            let dark = 1.0 - smoothstep(0.05, 0.34, paint.r);
            let hair = max(grey, dark);
            let pores = weave(3, 13.889, in.rest, in.rest_normal, dx, dy);
            let close = 1.0 - smoothstep(0.0012, 0.006, blur.x + blur.y);
            color = mix(color * paint, SHOULDER, in.uv.z) * (1.0 + pores.hollow * 0.3 * (1.0 - hair));
            let bump = vec2(luma(east) - luma(paint), luma(south) - luma(paint)) * close * mix(0.35, 1.5, hair);
            let along = bump.x * uv_dx.x * 1024.0 + bump.y * uv_dx.y * 1536.0;
            let down = bump.x * uv_dy.x * 1024.0 + bump.y * uv_dy.y * 1536.0;
            let a = cross(world_dy, n);
            let b = cross(n, world_dx);
            let det = dot(world_dx, a);
            let grad = (along * a + down * b) * sign(det) / max(1e-10, abs(det)) * 0.0011;
            n = normalize(n - grad * inverseSqrt(1.0 + 2.0 * dot(grad, grad)));
            n = tilt(n, pores.slope * 0.119 * (1.0 - hair), dx, dy, world_dx, world_dy);
            // Nose, forehead and scalp are a little oily.
            let oily = smoothstep(1.09, 1.19, in.rest.y) * (1.0 - smoothstep(-0.02, 0.12, in.rest.z));
            rough = mix(0.55 - 0.13 * oily, 0.78, hair) + pores.rough * 0.34;
            shine = mix(0.8, 0.3, hair);
            skin = 1.0 - hair;
        }
        case HAND, FOREARM: {
            let paint = textureSampleGrad(arms, repeat_sampler, uv, uv_dx, uv_dy).rgb;
            var share = 1.0;
            if in.finish == FOREARM {
                color = mix(SHOULDER, color, smoothstep(0.33, 0.50, uv.y));
                // The hair thins out above the elbow instead of ending there.
                let thin = (drift(uv * vec2(90.0, 50.0)) - 0.5) * 0.09;
                share = smoothstep(0.455, 0.66, uv.y + thin);
            }
            if in.finish == HAND { share = in.uv.z * (1.0 - 0.86 * in.uv.w); }
            color *= mix(vec3(1.0), paint, share);
            let pores = weave(3, 13.889, in.rest, in.rest_normal, dx, dy);
            let nail = select(0.0, in.uv.w, in.finish == HAND);
            color *= 1.0 + pores.hollow * 0.3 * (1.0 - nail);
            n = tilt(n, pores.slope * 0.119 * (1.0 - nail), dx, dy, world_dx, world_dy);
            rough = mix(0.55 + pores.rough * 0.34, 0.3, nail);
            shine = 0.8;
            skin = 1.0 - 0.5 * nail;
        }
        case LENS: {
            // Green glass with a street in it.
            let high = uv.y * 2.0 - 1.0;
            let facing = saturate(dot(n, to_eye));
            let r = to_car * reflect(-to_eye, n);
            // The roof cuts off the sky, the screen in front lets the street in.
            let open = (1.0 - smoothstep(0.38, 0.62, r.y)) * (1.0 - smoothstep(-0.2, 0.35, r.z + 0.4 * (1.0 - abs(r.x))));
            let share = 0.2 + 0.7 * pow(1.0 - facing, 4.0);
            color = mix(vec3(0.004, 0.012, 0.009), vec3(0.03, 0.045, 0.026), 1.0 - smoothstep(-1.0, 0.3, high));
            glow = around(sheen, r, along, 0.02) * share * mix(0.06, 1.0, open) * vec3(0.9, 1.0, 0.86);
            rough = 0.12;
            shine = 0.12;
        }
        case GOLD: {
            let brushed = weave(4, 9.0, in.rest, in.rest_normal, dx, dy);
            // Metal shows what stands around it, which the engine knows only
            // for the open street: here mostly the windscreen.
            let r = to_car * reflect(-to_eye, n);
            let open = (1.0 - smoothstep(0.45, 0.75, r.y)) * (1.0 - smoothstep(-0.1, 0.5, r.z + 0.3 * (1.0 - abs(r.x))));
            let street = around(sheen, r, along, 0.12);
            glow = (mix(street, vec3(luma(street)), 0.6) * mix(0.08, 0.5, open) + sheen.low.rgb * 0.05) * vec3(0.95, 0.56, 0.17);
            color = vec3(0.36, 0.2, 0.055);
            rough = 0.3 + 0.2 * brushed.rough;
            metal = 1.0;
        }
        case HAIR: {
            rough = 0.72;
            shine = 0.3;
        }
        case COTTON: {
            // Ribbed knit, gathered into a plain band with a double seam.
            var q = uv * 100.0;
            // The distance to the armhole jumps at the widest part of the belly.
            if in.rest.y < 0.76 { q.y = max(q.y, 20.0); }
            let rib = q.x / 4.6;
            let fine = blur * 100.0;
            let close = 1.0 - smoothstep(0.2, 0.65, fine.x / 4.6);
            let knit = smoothstep(8.5, 10.0, q.y) * smoothstep(0.575, 0.58, in.rest.y);
            let wale = cos(6.283185 * rib);
            let stitch = cos(6.283185 * (q.y / 1.9 + 0.5 * floor(rib))) * (1.0 - smoothstep(0.25, 0.6, fine.y / 1.9));
            // Armholes and hem are turned in and sewn twice.
            let low = (in.rest.y - 0.5628) * 1000.0;
            let thread = min(min(abs(q.y - 8.8), abs(q.y - 6.9)), min(abs(low - 13.0), abs(low - 16.0)));
            let seam = 1.0 - smoothstep(0.35, 0.75 + fine.y, thread);
            color *= (1.0 + (0.17 * wale + 0.05 * stitch) * close * knit - 0.05 * knit) * (1.0 - 0.3 * seam);
            n = tilt(n, vec3(sin(6.283185 * rib) * 0.0005 * close * knit, 0.0, 0.0), vec3(uv_dx * 100.0, 0.0), vec3(uv_dy * 100.0, 0.0), world_dx, world_dy);
            // Worn thin over the belly, a little of the skin shows.
            color *= mix(vec3(1.0), vec3(1.0, 0.93, 0.88), 0.5 * smoothstep(0.5, 0.95, dot(n, to_eye)));
            rough = 0.94;
            shine = 0.35;
        }
        case TERRY: {
            // Loops of terry, two woven stripes and a flat hem.
            let q = uv * 100.0;
            let edge = 0.35 + blur.y * 100.0;
            let h = q.y + 0.5 * sin(q.x * 1.9) + 0.35 * sin(q.x * 4.3);
            let stripe = smoothstep(-edge, edge, h - 19.0) * smoothstep(-edge, edge, 25.5 - h) + smoothstep(-edge, edge, h - 32.0) * smoothstep(-edge, edge, 38.5 - h);
            let pile = smoothstep(3.0, 5.0, q.y) * (1.0 - 0.65 * stripe);
            let loops = weave(2, 15.0, in.rest, in.rest_normal, dx, dy);
            color *= mix(vec3(0.026, 0.124, 0.138), vec3(0.76, 0.68, 0.47), stripe) * max(1.0 + 1.5 * loops.hollow * mix(0.5, 1.0, pile), 0.3);
            n = tilt(n, loops.slope * (0.18 + 0.4 * pile), dx, dy, world_dx, world_dy);
            // Light catches in the loops at the edge.
            color *= 1.0 + 1.1 * pile * pow(1.0 - saturate(abs(dot(smooth_n, to_eye))), 2.0);
            rough = 1.0;
            shine = 0.15;
        }
        case STEEL: {
            let brushed = weave(4, 9.0, in.rest, in.rest_normal, dx, dy);
            rough = 0.26 + 0.25 * brushed.rough;
            metal = 1.0;
        }
        case DIAL: {
            color = watch_face(uv, blur.y, lights.x, smoothstep(0.3, 0.9, lights.y));
            glow = color * 0.3 * lights.y;
            rough = 0.16;
        }
        case PAPER: {
            // Cork with a gold ring, paper, the char line and the coal.
            let high = uv.y;
            let soft = blur.y + 0.002;
            let cork = 1.0 - smoothstep(0.314 - soft, 0.314 + soft, high);
            let fleck = weave(1, 40.0, in.rest, in.rest_normal, dx, dy);
            color *= mix(vec3(0.9), vec3(0.6, 0.245, 0.063) * (1.0 + 1.6 * fleck.hollow), cork);
            color = mix(color, vec3(0.75, 0.5, 0.2), 1.0 - smoothstep(0.003, 0.005 + soft, abs(high - 0.3)));
            let hot = in.uv.z;
            glow = vec3(1.63, 0.161, 0.009) * lights.z * hot * hot * 1.6;
            rough = 0.86;
            shine = 0.4;
        }
        case TROUSERS: {
            let threads = weave(2, 11.0, in.rest, in.rest_normal, dx, dy);
            // Black cloth in a dark footwell needs help to read as legs.
            color = color * 2.0 + vec3(0.03, 0.033, 0.042);
            color *= 1.0 + 0.9 * threads.hollow;
            n = tilt(n, threads.slope * 0.22, dx, dy, world_dx, world_dy);
            rough = 0.95;
            shine = 0.3;
        }
        default: {
            // Belt and toothpick.
            rough = 0.6;
            shine = 0.5;
        }
    }

    let cab_n = to_car * n;
    var sky = shelter(in.cab, cab_n);
    if in.finish == TROUSERS { sky = max(sky, 0.3); }
    if skin > 0.0 {
        // Light that went in comes out redder, most of all at the edges.
        let rim = pow(1.0 - saturate(abs(dot(smooth_n, to_eye))), 3.0);
        color *= mix(1.0, 0.86, skin) * (1.0 + skin * (vec3(0.05, 0.0, 0.0) + rim * vec3(0.24, 0.05, 0.0)));
        n = normalize(mix(n, smooth_n, 0.25));
        let coal = in.cab - (frame[THINGS + 2u].xyz + rotate(frame[THINGS + 3u], vec3(0.0, 0.0725, 0.0)));
        glow += color * vec3(0.167, 0.029, 0.007) * lights.z * (0.2 + 0.8 * lights.y) / (1.0 + 1260.0 * dot(coal, coal));
    }
    if metal == 0.0 && in.finish != DIAL && in.finish != LENS {
        // What seats, trim and the street throw back, a little more from the panes.
        let grey = vec3(luma(sheen.low.rgb));
        let panes = 0.72 + 0.3 * max(-cab_n.z, 0.0) + 0.3 * abs(cab_n.x) + 0.12 * cab_n.y;
        glow += color * mix(grey, sheen.low.rgb, 0.5) * vec3(1.06, 1.0, 0.9) * mix(0.03, 0.115, smoothstep(0.3, 1.0, in.cab.y)) * panes * (1.0 + 0.35 * skin);
    }
    if in.finish != DIAL && in.finish != LENS {
        // At night the street lamps come in from the left and the dials from ahead.
        let side = smoothstep(-0.32, 1.0, dot(cab_n, vec3(-0.806, 0.29, -0.516)));
        let dash = smoothstep(-0.21, 1.0, dot(cab_n, vec3(0.58, -0.23, -0.781)));
        glow += color * lights.y * smoothstep(0.66, 1.05, in.cab.y) * (vec3(0.095, 0.077, 0.060) * side + vec3(0.04, 0.066, 0.105) * dash);
    }
    if metal > 0.0 { color *= mix(0.35, 1.0, sky); }
    let facing = dot(n, to_eye);
    if facing < 0.05 { n = normalize(n + to_eye * (0.05 - facing)); }

    var pbr = pbr_input_new();
    pbr.flags = MESH_FLAGS_SHADOW_RECEIVER_BIT;
    pbr.frag_coord = in.clip;
    pbr.world_position = vec4(in.world, 1.0);
    pbr.world_normal = n;
    pbr.N = n;
    pbr.V = to_eye;
    pbr.material.base_color = vec4(max(color, vec3(0.0)), 1.0);
    pbr.material.emissive = vec4(glow, 0.0);
    pbr.material.perceptual_roughness = clamp(rough, 0.08, 1.0);
    pbr.material.metallic = metal;
    // Light goes in and out of skin, which lifts the shade inside the cabin.
    pbr.diffuse_occlusion = vec3(min(1.0, sky * (1.0 + 0.35 * skin)));
    pbr.material.reflectance = vec3(0.5 * sqrt(shine * sky));

    var out: FragmentOutput;
    out.deferred = deferred_gbuffer_from_pbr_input(pbr);
    out.deferred_lighting_pass_id = pbr.material.deferred_lighting_pass_id;
    @if(NORMAL_PREPASS) { out.normal = vec4(smooth_n * 0.5 + vec3(0.5), 1.0); }
    @if(MOTION_VECTOR_PREPASS) { out.motion_vector = calculate_motion_vector(vec4(in.world, 1.0), vec4(in.past, 1.0)); }
    return out;
}
