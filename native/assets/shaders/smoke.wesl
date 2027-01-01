// Smoke in the taxi, see src/driver/smoke.rs: a band for the thread over the
// cigarette, flakes of ash, and a box in which each ray is walked through the
// breath. All of it takes its light from the cabin, the street and the sun.
import super::cabin::{hearth, indoors};
import super::gloss::Sheen;
import bevy_pbr::render::{
    mesh_functions::get_world_from_local,
    mesh_view_bindings::{view, globals, lights, depth_prepass_texture},
    shadow_sampling::sample_shadow_map_hardware,
    shadows::{get_cascade_index, world_to_directional_light_local},
    view_transformations::{position_world_to_clip, perspective_camera_near},
};

/// The driver's numbers, see driver.wesl, and behind them those of the smoke.
@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<storage, read> frame: array<vec4<f32>>;
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var<uniform> sheen: Sheen;
/// Folded sheets in red, a soft drift in green.
@group(constants::MATERIAL_BIND_GROUP) @binding(2) var curls: texture_3d<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(3) var curl_sampler: sampler;

const POINTS: u32 = 38u;
const KNOTS: u32 = 10u;
const ROOM: u32 = 8u + POINTS + 2u * KNOTS;
fn told(k: u32) -> vec4<f32> { return frame[arrayLength(&frame) - ROOM + k]; }

struct Vertex {
    @builtin(instance_index) instance: u32,
    @location(0) position: vec3<f32>,
    /// Thread: number of the point, -1 or 1. Ash: 100 and up, corner, 1. Box: its corners.
    @location(1) what: vec3<f32>,
}
struct Varyings {
    @builtin(position) clip: vec4<f32>,
    /// In the car.
    @location(0) cab: vec3<f32>,
    @location(1) world: vec3<f32>,
    /// Along the thread, across it, how much of it there is, and 1 for ash.
    @location(2) thread: vec4<f32>,
    @location(3) color: vec3<f32>,
    /// The eye in the car.
    @location(4) @interpolate(flat) eye: vec3<f32>,
    @location(5) @interpolate(flat) instance: u32,
}

/// Axes of the car. Its parts are never scaled.
fn axes(instance: u32) -> mat3x3<f32> {
    let m = get_world_from_local(instance);
    return mat3x3(m[0].xyz, m[1].xyz, m[2].xyz);
}
fn turned(a: vec3<f32>, v: vec3<f32>) -> vec3<f32> {
    let s = sin(a);
    let c = cos(a);
    var p = vec3(v.x * c.z - v.y * s.z, v.x * s.z + v.y * c.z, v.z);
    p = vec3(p.x * c.y + p.z * s.y, p.y, p.z * c.y - p.x * s.y);
    return vec3(p.x, p.y * c.x - p.z * s.x, p.y * s.x + p.z * c.x);
}

@vertex
fn vertex(v: Vertex) -> Varyings {
    var out: Varyings;
    let car = get_world_from_local(v.instance);
    let sort = told(0u).xyz;
    let eye = (view.world_position - car[3].xyz) * axes(v.instance) + sort;
    var p = vec3(0.0);
    @if(CLOUD) { p = mix(told(6u).xyz, told(7u).xyz, v.what); }
    @else {
        if v.what.z > 0.5 {
            // A flake tumbles and is soon taken by the wind, the heavy ones later.
            let source = told(3u);
            let t = told(4u).x;
            if t >= 0.0 {
                let i = v.what.x - 100.0;
                let spark = f32(i < 1.5);
                let phase = i * 2.4 + told(4u).y * 3.18;
                let size = mix(0.0038 - (i - 2.0) * 0.000295, 0.00228, spark);
                let tau = 0.047 + size * 27.0;
                let push = tau * (1.0 - exp(-t / tau));
                let air = t - push;
                let flutter = 0.024 * sin(phase * 3.72 + t * 23.0) * (1.0 - exp(-t * 8.0));
                let shard = array(vec3(-0.9, 0.0, 0.34), vec3(0.14, 0.3, 0.67), vec3(1.0, 0.0, -0.16), vec3(0.52, -0.23, -0.67), vec3(-0.48, 0.16, -0.42));
                let corner = u32(v.what.y);
                p = vec3(
                    source.x - (1.7 + 0.46 * cos(phase)) * push - (0.12 + 0.021 * abs(source.w)) * air,
                    source.y + (0.46 * sin(phase) - 0.39) * push - 9.81 * tau * air + flutter,
                    source.z - (0.02 + 0.45 * cos(phase * 1.45)) * push + (0.32 + source.w * 0.62) * air + flutter,
                );
                out.thread = vec4(0.0, 0.0, (1.0 - smoothstep(0.34, 0.88, t)) * (1.0 - smoothstep(1.2, 2.55, abs(p.z))), 1.0);
                p += turned(vec3(phase + 21.0 * t, 2.7 * phase - t * 14.0, 0.9 * phase + 36.0 * t), shard[corner]) * size;
                let heat = spark * 4.6 * (1.0 - smoothstep(0.04, 0.38 + 0.11 * i, t));
                out.color = vec3(1.0, 0.117, 0.003) * heat + (0.64 + 0.3 * cos(phase + t * 26.0)) * select(0.81, 1.4, corner == 1u) * 0.35 * light_at(p);
            }
        } else {
            let i = u32(v.what.x);
            let at = told(8u + i);
            let u = v.what.x / f32(POINTS - 1u);
            let along = told(8u + min(i + 1u, POINTS - 1u)).xyz - told(8u + max(i, 1u) - 1u).xyz;
            let to_eye = eye - at.xyz;
            let across = cross(along, to_eye);
            // Never so narrow that it falls between the pixels.
            let wide = 0.0027 + 0.0046 * u + 0.0235 * u * u;
            let pixel = length(to_eye) * 2.0 / (view.clip_from_view[1][1] * view.viewport.w);
            let drawn = max(wide, 2.4 * pixel);
            p = at.xyz + across / max(length(across), 1e-7) * v.what.y * drawn;
            out.thread = vec4(u, v.what.y, at.w * wide / drawn, 0.0);
        }
    }
    out.cab = p;
    out.world = (car * vec4(p - sort, 1.0)).xyz;
    out.clip = position_world_to_clip(out.world);
    out.eye = eye;
    out.instance = v.instance;
    return out;
}

/// Light that comes from all around: little in the cabin, and the dials at night.
fn light_at(p: vec3<f32>) -> vec3<f32> {
    let sky = sheen.low.rgb * 0.62 + sheen.high.rgb * 0.3;
    let cabin = sky * mix(0.28, 0.78, smoothstep(0.6, 1.05, p.y)) + hearth(p, vec3(0.0), sheen.low.rgb, told(2u).w) * 1.4;
    return mix(sky, cabin, indoors(p));
}
/// The sun where it falls in through the panes. Smoke shines most against it.
fn sun_at(world: vec3<f32>, dir: vec3<f32>) -> vec3<f32> {
    let sun = told(2u).rgb;
    if sun.r <= 0.0 { return vec3(0.0); }
    let depth = (view.view_from_world * vec4(world, 1.0)).z;
    let cascade = get_cascade_index(0u, depth);
    if cascade >= lights.directional_lights[0].num_cascades { return sun; }
    let at = world_to_directional_light_local(0u, cascade, vec4(world, 1.0));
    if at.w == 0.0 { return sun; }
    let c = dot(dir, lights.directional_lights[0].direction_to_light);
    let g = 0.45;
    let lobe = (1.0 - g * g) / pow(max(1.0 + g * g - 2.0 * g * c, 1e-3), 1.5);
    return sun * (0.35 + 0.4 * lobe) * sample_shadow_map_hardware(at.xy, at.z, i32(lights.directional_lights[0].depth_texture_base_index + cascade));
}
/// Metres along the ray to whatever stands there.
fn wall(pixel: vec2<f32>, dir: vec3<f32>) -> f32 {
    let depth = textureLoad(depth_prepass_texture, vec2<i32>(pixel), 0);
    return perspective_camera_near() / max(depth, 1e-6) / max(-dot(dir, view.world_from_view[2].xyz), 0.05);
}

@if(!CLOUD)
@fragment
fn fragment(in: Varyings) -> @location(0) vec4<f32> {
    if in.thread.w > 0.5 { return vec4(in.color, 1.0) * in.thread.z; }
    let u = in.thread.x;
    let x = in.thread.y;
    let clock = told(1u).w;
    // It leaves the coal as one thread, which spreads to a veil with two folds.
    let born = clock - 1.27 * u;
    let a = born * 8.51 + sin(21.6 * u - clock) * 1.15;
    let split = min(1.0, u * 3.2);
    let first = split * 0.42 * sin(a);
    let second = split * 0.5 * sin(a * 0.64 + 2.8);
    let s1 = (x - first) * mix(2.9, 4.2, split);
    let s2 = (x - second) * mix(4.7, 5.6, split);
    let between = smoothstep(min(first, second) - 0.16, min(first, second) + 0.1, x) * (1.0 - smoothstep(max(first, second) - 0.1, max(first, second) + 0.16, x));
    let fold = textureSampleLevel(curls, curl_sampler, vec3(x * 0.11 * split + 0.2, born * 0.55, u * 0.35), 0.0).rg;
    let sheet = between * split * 0.4 * (0.35 + 1.1 * fold.r);
    let density = (0.71 * exp(-s1 * s1) + 0.53 * exp(-s2 * s2) + sheet) * (1.0 - x * x) * mix(1.0, 0.45 + 1.1 * fold.g, split);
    let way = in.world - view.world_position;
    let far = length(way);
    let dir = way / max(far, 1e-4);
    let fade = smoothstep(0.1, 0.26, far) * (1.0 - smoothstep(2.6, 4.6, far)) * smoothstep(0.0, 0.006, wall(in.clip.xy, dir) - far);
    let alpha = min(0.34 * in.thread.z * pow(1.0 - min(u, 1.0), 1.18) * (1.0 + 0.19 * cos(a * 1.52)) * density * fade, 0.6);
    // Fresh smoke is bluish. Right over the coal it catches its glow.
    let off = in.cab - told(5u).xyz;
    let coal = vec3(0.5, 0.1, 0.012) * told(4u).z / (1.0 + 4200.0 * dot(off, off));
    let light = light_at(in.cab) * 1.25 + sun_at(in.world, dir) + coal;
    return vec4(light * vec3(0.86, 0.96, 1.1), 1.0) * alpha;
}

@if(CLOUD)
struct Spot { near: f32, age: f32, thick: f32, off: vec3<f32> }
/// The stretch of the breath that is nearest, measured in its own widths.
@if(CLOUD)
fn stretch(p: vec3<f32>) -> Spot {
    var best = Spot(9.0, 0.0, 0.0, vec3(0.0));
    var a = told(8u + POINTS);
    var was = told(9u + POINTS).xy;
    for (var k = 1u; k < KNOTS; k++) {
        let b = told(8u + POINTS + 2u * k);
        let now = told(9u + POINTS + 2u * k).xy;
        let way = b.xyz - a.xyz;
        let t = saturate(dot(p - a.xyz, way) / max(dot(way, way), 1e-6));
        let off = (p - a.xyz - way * t) / mix(a.w, b.w, t);
        let near = length(off);
        if near < best.near {
            let here = mix(was, now, t);
            best = Spot(near, here.y, here.x, off);
        }
        a = b;
        was = now;
    }
    return best;
}
@if(CLOUD)
@fragment
fn fragment(in: Varyings) -> @location(0) vec4<f32> {
    let dir = normalize(in.cab - in.eye);
    let across = axes(in.instance) * dir;
    // From where to where is there smoke? A ball round each stretch of the
    // breath tells. Most rays through the box meet none and end here.
    // `low` and `high` hold all of it and change smoothly from ray to ray, so
    // that the steps between them show no seam.
    var start = 99.0;
    var end = 0.0;
    var low = 99.0;
    var high = 0.0;
    var was = told(8u + POINTS);
    var thick = told(9u + POINTS).x;
    for (var k = 1u; k < KNOTS; k++) {
        let now = told(8u + POINTS + 2u * k);
        let here = told(9u + POINTS + 2u * k).x;
        let to = (was.xyz + now.xyz) * 0.5 - in.eye;
        let wide = distance(was.xyz, now.xyz) * 0.5 + 1.25 * max(was.w, now.w);
        let along = dot(to, dir);
        let miss = wide * wide - dot(to, to) + along * along;
        if max(thick, here) > 0.0005 {
            low = min(low, along - wide);
            high = max(high, along + wide);
            if miss > 0.0 {
                let half_way = sqrt(miss);
                start = min(start, along - half_way);
                end = max(end, along + half_way);
            }
        }
        was = now;
        thick = here;
    }
    start = max(start, 0.09);
    let solid = wall(in.clip.xy, across);
    end = min(end, solid);
    if end <= start { return vec4(0.0); }
    // Another start each frame. The antialiasing averages them.
    let turn = in.clip.xy + 5.588238 * f32(globals.frame_count % 64u);
    // On the move it follows the street behind the smoke, and less must do.
    let noise = fract(52.9829189 * fract(dot(turn, vec2(0.06711056, 0.00583715))));
    let jitter = 0.5 + (noise - 0.5) * mix(1.0, 0.4, told(1u).x);
    // Without the sun there is no edge of light to find.
    let steps = select(8, 12, told(2u).r > 0.0);
    // The lamps of the street, which shine in from everywhere.
    let lamps = 1.25 + 2.4 * told(1u).y;
    let clock = told(1u).w;
    low = max(low, 0.09);
    let stride = (high - low) / f32(steps);
    let strong = mix(150.0, 72.0, told(0u).w);
    var sum = vec3(0.0);
    var left = 1.0;
    for (var i = i32((start - low) / stride); i < steps; i++) {
        let t = low + (f32(i) + jitter) * stride;
        let room = saturate((solid - t) / stride + 0.5);
        if t > end + stride || room <= 0.0 { break; }
        let p = in.eye + dir * t;
        let s = stretch(p);
        if s.near > 1.25 || s.thick < 0.0005 { continue; }
        // Curls travel with the air that carries them, widen with it and turn slowly.
        let born = clock - s.age;
        let angle = born * 2.3 + s.age * 1.5;
        let sn = sin(angle);
        let cs = cos(angle);
        let q = vec3(s.off.x * cs - s.off.y * sn, s.off.x * sn + s.off.y * cs, s.off.z) * 0.17 + vec3(0.0, s.age * 0.05, born * 0.62);
        let large = textureSampleLevel(curls, curl_sampler, q, 0.0).rg;
        let small = textureSampleLevel(curls, curl_sampler, q * 2.3 + vec3(0.3, s.age * 0.16, 0.0), 0.0).rg;
        // A whole jet at the lips, soon torn to rolls and then to veils.
        let torn = smoothstep(0.0, 0.2, s.age);
        let soft = (large.g - 0.5) * 2.0 + (small.g - 0.5) * 1.1;
        let edge = s.near + (soft * 1.1 - 0.06) * torn;
        let body = (1.0 - smoothstep(0.1, 1.0, edge)) * (1.0 - smoothstep(0.95, 1.25, s.near));
        let fold = large.r * 0.6 + small.r * 0.55;
        let wisps = mix(1.0, 0.2 + 2.9 * smoothstep(0.2, 0.95, fold) * smoothstep(0.2, 0.95, fold), torn);
        // Right under the eye the jet itself would be a blot. From the seat it
        // is seen once it has opened.
        let opened = mix(1.0, 0.04 + 0.96 * smoothstep(0.03, 0.62, s.age), told(0u).w);
        let d = s.thick * body * wisps * strong * opened * smoothstep(0.1, 0.27, t) * room;
        if d <= 0.0 { continue; }
        let gone = exp(-d * stride);
        let world = view.world_position + across * t;
        // Its top is open to the light, its inside is not.
        let open = clamp(0.8 + 0.3 * s.off.y + 0.9 * soft, 0.4, 1.35);
        let light = (light_at(p) * lamps + sun_at(world, across)) * open;
        sum += light * left * (1.0 - gone);
        left *= gone;
        if left < 0.03 { break; }
    }
    return vec4(sum * vec3(0.95, 0.985, 1.03), 1.0 - left);
}
