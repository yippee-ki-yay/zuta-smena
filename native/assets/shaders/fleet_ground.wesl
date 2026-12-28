// The dark patch under every vehicle and the pools of its lamps on the road.
// One box around each, all in one mesh. The depth of the finished street says
// what lies in the box, so the light follows slopes, kerbs and the car ahead.
import bevy_pbr::render::mesh_view_bindings::view;
import bevy_pbr::render::view_transformations::{position_world_to_clip, position_ndc_to_world, frag_coord_to_ndc};
@if(DEPTH_PREPASS) import bevy_pbr::prepass::utils::prepass_depth;
@if(DEFERRED_PREPASS) import bevy_pbr::render::mesh_view_bindings::deferred_prepass_texture;
import bevy_pbr::deferred::types::{unpack_unorm4x8_, unpack_24bit_normal};
import bevy_render::utils::octahedral_decode;
import super::fleet_types::{Weather, Car, unlit_state};

@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<uniform> weather: Weather;
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var<storage, read> cars: array<Car>;

struct In {
    @location(0) corner: vec3<f32>,
    /// x: slot in `cars`.
    @location(1) slot: vec2<f32>,
}
struct Between {
    @builtin(position) position: vec4<f32>,
    @location(0) @interpolate(flat) slot: u32,
    /// How strong the patch and the lamps are at this distance.
    @location(1) @interpolate(flat) strength: vec2<f32>,
}

/// Lux on the road in the middle of the beams, and behind the tail lamps.
const LAMP: f32 = 260.0;
const TAIL: f32 = 22.0;
const LAMP_FAR: f32 = 80.0;
const PATCH_FAR: f32 = 170.0;

fn rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
    return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}

@vertex
fn vertex(in: In) -> Between {
    var out: Between;
    let slot = u32(in.slot.x + 0.5);
    let car = cars[slot];
    let state = car.lamp.x;
    let far = distance(view.world_position, car.place.xyz);
    var patch_ = select(0.0, 1.0 - smoothstep(PATCH_FAR * 0.6, PATCH_FAR, far), car.lamp.w > -0.5);
    // A bicycle's lamps light nothing but themselves.
    let lit = !unlit_state(state) && (weather.lamps > 0.0 || state > 1.5) && car.lamp.w != 1.0 && car.lamp.w > -0.5;
    let lamps = select(0.0, 1.0 - smoothstep(LAMP_FAR * 0.6, LAMP_FAR, far), lit);
    out.slot = slot;
    out.strength = vec2(patch_, lamps);
    if max(patch_, lamps) <= 0.0 {
        out.position = vec4(0.0, 0.0, -1.0, 1.0);
        return out;
    }
    let w = car.place.w;
    var lo = vec3(-0.75 * w, -0.45, -0.615 * car.length);
    var hi = vec3(0.75 * w, 0.4, 0.615 * car.length);
    if lamps > 0.0 {
        lo = vec3(-0.5 * w - 2.6, -0.9, -0.5 * car.length - 17.0);
        hi = vec3(0.5 * w + 2.6, 1.0, 0.5 * car.length + 4.0);
    }
    let world = car.place.xyz + rotate(car.turn, mix(lo, hi, in.corner));
    out.position = position_world_to_clip(world);
    return out;
}

/// Shade below a bicycle or scooter, in metres. Mirrors src/fleet-shadow.ts.
fn two_wheels(x: f32, z: f32, scooter: bool) -> f32 {
    let axle = select(select(-0.545, 0.545, z > 0.0), select(-0.694, 0.645, z > 0.0), scooter);
    let q = vec2(x, z - axle) / select(vec2(0.034, 0.058), vec2(0.064, 0.082), scooter);
    let tyre = dot(q, q);
    let support = 0.81 * exp(-tyre) + 0.16 * exp(-tyre * 0.19);
    let b = vec2(x, z - 0.052) / vec2(select(0.161, 0.245, scooter), 0.58);
    let body = select(0.21, 0.53, scooter) * exp(-dot(b, b));
    return 1.0 - (1.0 - support) * (1.0 - body);
}

@fragment
fn fragment(in: Between) -> @location(0) vec4<f32> {
    let car = cars[in.slot];
    var depth = 0.0;
    @if(DEPTH_PREPASS) { depth = prepass_depth(in.position, 0u); }
    if depth <= 0.0 { return vec4(0.0, 0.0, 0.0, 1.0); }
    let world = position_ndc_to_world(frag_coord_to_ndc(vec4(in.position.xy, depth, 1.0)));
    let p = rotate(vec4(-car.turn.xyz, car.turn.w), world - car.place.xyz);
    let w = car.place.w;
    let half = 0.5 * car.length;
    var color = vec3(0.06);
    var n = vec3(0.0, 1.0, 0.0);
    @if(DEFERRED_PREPASS) {
        let surface = textureLoad(deferred_prepass_texture, vec2<i32>(in.position.xy), 0);
        color = pow(unpack_unorm4x8_(surface.r).rgb, vec3(2.2));
        n = octahedral_decode(unpack_24bit_normal(surface.a));
    }
    // Lux from the lamps, and the share of all other light that stays.
    var light = vec3(0.0);
    var open = 1.0;

    if in.strength.x > 0.0 {
        var shade = 0.0;
        let x = abs(p.x) / (0.75 * w);
        let z = abs(p.z) / (0.615 * car.length);
        if x < 1.0 && z < 1.0 {
            if car.lamp.w > 0.5 {
                shade = two_wheels(abs(p.x), -p.z, car.lamp.w > 1.5);
            } else {
                let q = length(vec2(max(0.0, x - 0.37) * 1.72, max(0.0, z - 0.592) * 2.58));
                let body = 0.65 * (1.0 - smoothstep(0.06, 1.0, q));
                let tyre = (x - 0.55) * 8.7 * (x - 0.55) * 8.7 + (z - 0.50) * 13.3 * (z - 0.50) * 13.3;
                let support = 0.82 * exp(-tyre) + 0.15 * exp(-tyre * 0.22);
                shade = 1.0 - (1.0 - body) * (1.0 - support);
            }
            // The road, not the sills of the car itself.
            shade *= (1.0 - smoothstep(0.08, 0.35, abs(p.y))) * smoothstep(0.3, 0.75, n.y);
        }
        open = 1.0 - shade * in.strength.x;
    }

    if in.strength.y > 0.0 {
        let state = car.lamp.x;
        let braking = modulo(state, 2.0) > 0.5;
        // Two dipped beams that run into one, cut off below the driver's eyes.
        let d = -p.z - half;
        if d > 0.0 {
            let spread = 0.42 + 0.20 * d;
            let apart = 0.35 * w * (1.0 - smoothstep(1.5, 7.0, d));
            let off = (abs(p.x) - apart) / spread;
            let reach = smoothstep(0.1, 2.2, d) * (1.0 - smoothstep(5.0, 17.0, d));
            let below = 1.0 - smoothstep(0.62, 0.95, p.y);
            let forward = rotate(car.turn, vec3(0.0, 0.0, -1.0));
            let meets = saturate(0.55 * n.y - dot(n, forward));
            let flash = select(1.0, 2.6, state > 1.5);
            light += vec3(1.0, 0.90, 0.70) * (LAMP * flash * exp(-off * off * 1.3) * reach * below * meets);
        }
        let b = p.z - half;
        if b > 0.0 && weather.lamps > 0.0 {
            let off = p.x / (0.55 * w + 0.35 * b);
            let red = select(TAIL, TAIL * 5.0, braking) * exp(-off * off * 1.5) * exp(-b * 0.75) * smoothstep(0.0, 0.25, b) * (1.0 - smoothstep(3.0, 4.0, b));
            light += vec3(1.0, 0.03, 0.008) * red * (1.0 - smoothstep(0.7, 1.0, p.y));
        }
        light *= in.strength.y;
    }
    // Alpha is what remains of the picture below.
    return vec4(color * light * (view.exposure / 3.14159), open);
}
fn modulo(a: f32, b: f32) -> f32 { return a - b * floor(a / b); }
