// People: one mesh a sex and distance, fitted to each person and bent by their
// bones here. From src/people/ensemble.ts and surfaces.ts.
import super::crowd_data::{
    crowd, wardrobe, ramp, PEOPLE, ROW, PAST, SKIN, NOSE, LIPS, HAIR, TOP, TROUSERS, ZIP, SLEEVE, HOODIE, BACKPACK, BUCKLE,
    OWN, SHIRT, BAG, CHEST_PATCH, TAG, LONG_HAIR, PATTERN, GLOVE, DRAPE, COLLAR, LAPEL, CUFF, SCREEN, MOUTH, TIE, BUILD,
    SHAPE, STYLE, ACT, EYES, WHITES, FACE,
};
import bevy_pbr::render::mesh_functions::{get_world_from_local, get_previous_world_from_local, mesh_normal_local_to_world, get_tag};
import bevy_pbr::render::view_transformations::position_world_to_clip;
@if(DEFERRED_PREPASS) import bevy_pbr::render::mesh_view_bindings::view;
@if(DEFERRED_PREPASS) import bevy_pbr::render::pbr_types::pbr_input_new;
@if(DEFERRED_PREPASS) import bevy_pbr::render::mesh_types::MESH_FLAGS_SHADOW_RECEIVER_BIT;
@if(DEFERRED_PREPASS) import bevy_pbr::deferred::functions::deferred_gbuffer_from_pbr_input;
@if(DEFERRED_PREPASS) import bevy_pbr::prepass::io::FragmentOutput;
@if(DEFERRED_PREPASS && MOTION_VECTOR_PREPASS) import bevy_pbr::render::pbr_prepass_functions::calculate_motion_vector;

const HIPS: u32 = 0u;
const CHEST: u32 = 1u;
const HEAD: u32 = 2u;
const L_THIGH: u32 = 3u;
const R_THIGH: u32 = 6u;
const L_BICEP: u32 = 9u;

struct Vertex {
    @builtin(instance_index) instance: u32,
    @location(0) position: vec3<f32>,
    @location(1) normal: vec4<f32>,
    /// Two bones, how much of the second out of 255, garment.
    @location(2) rig: vec4<u32>,
    /// Which way loose clothes grow, and baked shade.
    @location(3) swell: vec4<f32>,
}
struct Varyings {
    @builtin(position) clip: vec4<f32>,
    @if(DEFERRED_PREPASS) @location(0) world: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(1) past: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(2) normal: vec3<f32>,
    /// Where on the garment, in the standing pose.
    @if(DEFERRED_PREPASS) @location(3) rest: vec3<f32>,
    @if(DEFERRED_PREPASS) @location(4) rest_normal: vec3<f32>,
    /// The cloth's colour, and light from a phone: on its screen, or below zero on the face.
    @if(DEFERRED_PREPASS) @location(5) color: vec4<f32>,
    @if(DEFERRED_PREPASS) @location(6) finish: vec4<f32>,
    @if(DEFERRED_PREPASS) @location(7) @interpolate(flat) row: u32,
    @if(DEFERRED_PREPASS) @location(8) @interpolate(flat) part: u32,
}

/// The rows of a 3 x 4 matrix.
struct Bone { x: vec4<f32>, y: vec4<f32>, z: vec4<f32> }
fn bone(row: u32, id: u32, past: u32) -> Bone {
    let at = PEOPLE + row * ROW + past + id * 3u;
    return Bone(crowd[at], crowd[at + 1u], crowd[at + 2u]);
}
fn blend(a: Bone, b: Bone, t: f32) -> Bone {
    return Bone(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t));
}
fn move_point(m: Bone, p: vec3<f32>) -> vec3<f32> {
    let q = vec4(p, 1.0);
    return vec3(dot(m.x, q), dot(m.y, q), dot(m.z, q));
}
fn skeleton(row: u32, rig: vec4<u32>, past: u32) -> Bone {
    let m = bone(row, rig.x, past);
    // Most corners follow one bone. Only joints pay for the second.
    if rig.z == 0u { return m; }
    return blend(m, bone(row, rig.y, past), f32(rig.z) / 255.0);
}

/// Fit the shared mesh to one person: waist, trouser cut, jacket volume, face,
/// hair length, relaxed or closed fingers, and the speaking jaw.
fn tailor(start: vec3<f32>, row: u32, rig: vec4<u32>, swell: vec3<f32>, act: vec4<f32>) -> vec3<f32> {
    var p = start;
    let part = rig.w;
    let build = wardrobe(row, BUILD);
    let torso = rig.x <= CHEST;
    if part == TROUSERS || part == CUFF {
        let leg = 1.0 - ramp(0.72, 0.92, p.y);
        p += swell * build.y * leg * (1.0 + 0.8 * ramp(0.5, 0.1, p.y));
    } else if part == TOP || part == SLEEVE || part == DRAPE || part == COLLAR {
        var share = 1.0;
        if part == COLLAR { share = 0.4; } else if part == SLEEVE { share = 0.66; }
        p += swell * build.z * share * ramp(1.49, 1.40, p.y);
    } else if part == ZIP || part == LAPEL || part == HOODIE || part == CHEST_PATCH {
        p.z -= build.z * step(p.z, 0.0) * ramp(1.49, 1.40, p.y);
    } else if torso && (part == BACKPACK || part == BUCKLE || part == TAG || part == BAG) {
        // Packs, bags and their straps ride on top of a padded jacket.
        let out = normalize(p.xz * vec2(1.0, 1.7) + vec2(0.0, 1e-5)) * (build.z * ramp(1.49, 1.40, p.y));
        p.x += out.x;
        p.z += out.y;
    }
    if part == DRAPE { p.y = 1.045 - (1.045 - p.y) * build.w; }
    // Under a skirt, dress or coat tails the hem of the top is tucked in.
    if part == TOP && p.y < 1.045 && wardrobe(row, DRAPE).a > 0.0 {
        let tuck = 1.0 - 0.07 * ramp(1.045, 1.0, p.y);
        p.x *= tuck;
        p.z *= tuck;
    }
    if torso && p.y > 0.86 && p.y < 1.4 {
        let up = (p.y - 1.075) / 0.135;
        let girth = build.x * exp(-up * up);
        p.x *= 1.0 + 0.13 * girth;
        p.z -= girth * 0.058 * ramp(0.05, -0.09, p.z);
    }
    if rig.x == HEAD {
        let form = wardrobe(row, SHAPE);
        p.x *= mix(1.0, form.x, ramp(1.50, 1.56, p.y)) * (1.0 + 0.085 * form.y * ramp(1.615, 1.54, p.y) * step(p.z, 0.03));
        if part == NOSE && p.y > 1.58 { p.z -= 0.004 * form.y; }
        p.z -= form.y * 0.005 * ramp(1.60, 1.55, p.y) * step(p.z, -0.05);
        if part == LONG_HAIR && p.y < 1.62 { p.y = 1.62 - (1.62 - p.y) * form.z; }
        // Eyes turn and shut: pupil and lashes are marked as hair.
        let pupil = part == HAIR && start.z < -0.0963 && abs(start.y - 1.6385) < 0.0035;
        let lash = part == HAIR && start.z < -0.0905 && start.y < 1.646 && start.y > 1.63;
        if pupil || lash || part == EYES || part == WHITES {
            let face = wardrobe(row, FACE);
            if pupil || part == EYES {
                p.x -= face.z * 0.0115;
                p.y += face.w * 0.009;
                p.z += (abs(p.x) - abs(start.x)) * 0.21;
            }
            // The iris has a round pupil painted on, the modelled one is a slit in the colour of the hair.
            p.z += select(0.0, 0.006, pupil);
            p.y = mix(p.y, 1.6352, face.y * select(0.95, 0.85, lash && !pupil));
        }
        if part == MOUTH {
            // The dark of the mouth hangs from the upper lip and opens down to the jaw.
            p.y -= act.x * 0.0105 * saturate((1.5648 - p.y) / 0.0056);
            p.z -= act.x * 0.0035;
        } else if part != LIPS && p.y < 1.589 && p.z < -0.032 {
            p.y -= act.x * 0.0105 * ramp(1.589, 1.558, p.y) * ramp(0.08, 0.02, abs(p.x)) * step(p.y, 1.5655);
        }
    } else if part == SKIN && p.y < 0.788 && rig.x >= L_BICEP {
        // Fingers roll up from the knuckles, evenly along their length, and a
        // fist goes no tighter than what it holds.
        let side = sign(p.x);
        let t = 0.788 - p.y;
        let bend = clamp(30.0 * select(act.z, act.y, side > 0.0), 0.01, 42.0);
        let a = bend * t;
        let dx = side * p.x - 0.213;
        p.x = side * (0.213 + dx * cos(a) - (1.0 - cos(a)) / bend);
        p.y = 0.788 - sin(a) / bend - dx * sin(a);
    }
    return p;
}

/// Where the front (way -1) or back (way 1) of a thigh crosses the height of a
/// hanging cloth point, with two centimetres to spare.
fn thigh_reach(thigh: Bone, p: vec3<f32>, level: f32, way: f32) -> f32 {
    let s = move_point(thigh, vec3(p.x, p.y, way * 0.11));
    let along = clamp((s.y - level) / max(thigh.y.y, 0.5), -0.3, p.y - 0.47);
    return s.z - thigh.z.y * along;
}
struct Hung { at: vec3<f32>, turn: Bone }
/// Cloth hangs straight from the hips. A thigh that swings far enough to reach
/// it pushes it out, as a knee does to a coat, and no further.
fn drape(row: u32, p: vec3<f32>, past: u32) -> Hung {
    let hips = bone(row, HIPS, past);
    var h = move_point(hips, p);
    if p.y > 0.95 { return Hung(h, hips); }
    let left = bone(row, L_THIGH, past);
    let right = bone(row, R_THIGH, past);
    let lf = thigh_reach(left, p, h.y, -1.0);
    let rf = thigh_reach(right, p, h.y, -1.0);
    let lb = thigh_reach(left, p, h.y, 1.0);
    let rb = thigh_reach(right, p, h.y, 1.0);
    let facing = ramp(0.07, -0.07, p.z);
    let pushed = (mix(max(h.z, max(lb, rb)), min(h.z, min(lf, rf)), facing) - h.z) * ramp(0.95, 0.9, p.y);
    h.z += pushed;
    // A pushed panel leans with the thigh behind it, and is lit that way.
    let lean = 0.6 * min(abs(pushed) / 0.08, 1.0);
    var use_left = (lb > rb);
    if facing > 0.5 { use_left = (lf < rf); }
    if use_left { return Hung(h, blend(hips, left, lean)); }
    return Hung(h, blend(hips, right, lean));
}
/// Only couriers wear gloves. Wrap the palm around a level grip, with the
/// fingertips below the bar.
fn grasp(pose: Bone, rest: vec3<f32>, original: vec3<f32>, w: f32) -> vec3<f32> {
    let side = sign(rest.x);
    let grip = move_point(pose, vec3(side * w, 0.779, -0.066));
    let theta = 0.27 + (0.825 - rest.y) * 32.0;
    let radius = 0.032 + clamp(abs(rest.x) - w, -0.017, 0.017);
    let p = grip + vec3(side * (rest.z + 0.066), sin(theta) * radius, cos(theta) * radius);
    return mix(p, original, ramp(0.811, 0.85, rest.y));
}

@vertex
fn vertex(v: Vertex) -> Varyings {
    var out: Varyings;
    let row = get_tag(v.instance);
    let part = v.rig.w;
    var tint = wardrobe(row, part);
    // A garment this person is not wearing falls outside the picture at once.
    if tint.a <= 0.0 {
        out.clip = vec4(2.0, 2.0, 2.0, 1.0);
        return out;
    }
    let act = wardrobe(row, ACT);
    var grip = 0.0;
    if v.position.y < 0.856 && part == SKIN && v.rig.x >= L_BICEP {
        let glove = wardrobe(row, GLOVE);
        grip = glove.a;
        if grip > 0.0 { tint = vec4(glove.rgb, tint.a); }
    }
    var fitted = v.position;
    if grip <= 0.0 { fitted = tailor(v.position, row, v.rig, v.swell.xyz, act); }
    let scalp = wardrobe(row, SHAPE).w;
    let shaven = part == HAIR && v.position.y > 1.53 && (v.position.y > 1.67 || v.position.z > -0.07);
    if shaven {
        if scalp > 1.5 && v.position.y > 1.66 {
            fitted *= vec3(0.93, 0.994, 0.9);
        } else if scalp > 0.5 && scalp < 1.5 {
            fitted *= vec3(0.965, 1.0, 0.965);
            fitted.y -= 0.004;
        }
    }

    var pose: Bone;
    var at: vec3<f32>;
    if part == DRAPE {
        let hung = drape(row, fitted, 0u);
        pose = hung.turn;
        at = hung.at;
    } else {
        pose = skeleton(row, v.rig, 0u);
        at = move_point(pose, fitted);
        if grip > 0.0 { at = grasp(pose, v.position, at, grip); }
    }
    let world = (get_world_from_local(v.instance) * vec4(at, 1.0)).xyz;
    out.clip = position_world_to_clip(world);

    @if(DEFERRED_PREPASS) {
        var was: vec3<f32>;
        if part == DRAPE {
            was = drape(row, fitted, PAST).at;
        } else {
            let old = skeleton(row, v.rig, PAST);
            was = move_point(old, fitted);
            if grip > 0.0 { was = grasp(old, v.position, was, grip); }
        }
        out.world = world;
        out.past = (get_previous_world_from_local(v.instance) * vec4(was, 1.0)).xyz;
        let n = v.normal.xyz;
        out.normal = mesh_normal_local_to_world(vec3(dot(pose.x.xyz, n), dot(pose.y.xyz, n), dot(pose.z.xyz, n)), v.instance);
        out.rest = v.position;
        out.rest_normal = n;
        out.row = row;
        out.part = part;
        out.color = vec4(v.swell.w * tint.rgb, 0.0);
        if part == SCREEN {
            out.color.a = act.w;
        } else if v.rig.x == HEAD {
            out.color.a = -act.w * ramp(-0.02, -0.09, v.position.z) * ramp(1.76, 1.6, v.position.y);
        }
        out.finish = crowd[1u + part];
        if part == TOP || part == SLEEVE || part == DRAPE || part == COLLAR || part == LAPEL {
            let style = wardrobe(row, STYLE);
            // A skirt or dress keeps its plain weave. Jackets set the finish.
            if part != DRAPE || style.w < 0.5 {
                if style.z == 1.0 { out.finish = vec4(out.finish.x, 0.46, 0.0, 0.1); }
                if style.z == 2.0 { out.finish = vec4(4.0, 0.41, 0.0, 0.3); }
                if style.z == 3.0 { out.finish = vec4(out.finish.x, 0.93, 0.0, 0.42); }
            }
        }
        if shaven && scalp > 0.5 && scalp < 1.5 {
            out.color = vec4(wardrobe(row, SKIN).rgb * (0.55 + 0.45 * v.swell.w), out.color.a);
            out.finish = vec4(0.0, 0.44, 0.0, 0.15);
        }
    }
    return out;
}

/// Skin, hair, knit, twill, hide, brushed metal and smooth fittings: normal in
/// RG, roughness in B, pigment in A.
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var cloths: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(2) var cloth_sampler: sampler;

/// Folds of cloth in the standing pose: which way they slope, and how much
/// lighter or darker they are. `flex` tells how far elbow, knee and hip are
/// bent, which gathers the cloth there. `pixel` is metres to a pixel.
fn crease(p: vec3<f32>, garb: u32, flex: vec3<f32>) -> f32 {
    let u = abs(p.x);
    let side = sign(p.x);
    let drift = 1.7 * sin(p.y * 23.0 + p.z * 31.0 + side * 2.0) + 1.1 * sin(u * 47.0 - p.y * 11.0);
    if garb == TROUSERS || garb == CUFF {
        let knee = (p.y - 0.5) / 0.085;
        let hip = (p.y - 0.865) / 0.075;
        let hem = (p.y - 0.14) / 0.06;
        return 0.0036 * exp(-knee * knee) * (0.3 + flex.y) * sin(p.y * 165.0 + drift + p.z * 34.0)
            + 0.0044 * exp(-hip * hip) * (0.2 + flex.z) * sin(p.y * 118.0 - u * 74.0 + drift)
            + 0.0022 * exp(-hem * hem) * sin(p.y * 190.0 + drift)
            + 0.0009 * sin(p.y * 61.0 + p.z * 43.0 + drift);
    }
    if u > 0.17 || garb == SLEEVE {
        let elbow = (p.y - 1.115) / 0.075;
        let wrist = (p.y - 0.92) / 0.05;
        return 0.0036 * exp(-elbow * elbow) * (0.3 + flex.x) * sin(p.y * 172.0 - p.z * 46.0 + drift)
            + 0.0022 * exp(-wrist * wrist) * sin(p.y * 205.0 + p.z * 30.0 + drift)
            + 0.0011 * sin(p.y * 74.0 + p.z * 52.0 + drift);
    }
    let waist = (p.y - 1.03) / 0.11;
    let pit = vec2(u - 0.145, p.y - 1.325) / vec2(0.05, 0.075);
    return 0.0038 * exp(-waist * waist) * (0.25 + flex.z) * sin(p.y * 112.0 + 1.6 * drift + p.x * 9.0)
        + 0.0024 * exp(-dot(pit, pit)) * sin(p.y * 55.0 + u * 70.0 + drift)
        + 0.0008 * sin(p.y * 52.0 - p.x * 31.0 + drift);
}
fn folds(p: vec3<f32>, garb: u32, flex: vec3<f32>, pixel: f32) -> vec4<f32> {
    let seen = 1.0 - smoothstep(0.003, 0.009, pixel);
    if seen <= 0.0 { return vec4(0.0); }
    let h = crease(p, garb, flex);
    let e = 0.0008;
    let g = vec3(crease(p + vec3(e, 0.0, 0.0), garb, flex), crease(p + vec3(0.0, e, 0.0), garb, flex), crease(p + vec3(0.0, 0.0, e), garb, flex)) - h;
    return vec4(g / e, h * 42.0) * seen;
}

/// Openings, seams and weaves are painted where they lie on the garment at
/// rest. They stay attached as it moves and add no geometry.
fn paint(start: vec3<f32>, row: u32, garb: u32, at: vec3<f32>, normal: vec3<f32>, wide: vec3<f32>, style_in: vec4<f32>) -> vec3<f32> {
    var cloth = start;
    let style = style_in;
    let across = abs(at.x);
    let fine = wide.x + 0.0008;
    let rise = wide.y + 0.0008;
    let front = step(at.z, -0.02);
    let shell = garb == TOP || garb == DRAPE;
    let cut = i32(style.x + 0.5);
    if shell || garb == SLEEVE {
        let stripe = wardrobe(row, PATTERN);
        let weave = i32(stripe.a + 0.5);
        if weave == 1 {
            let edge = abs(at.y - 1.325 + 0.006 * sin(at.x * 23.0 + at.z * 12.0));
            var band = 1.0 - smoothstep(0.047, 0.051, edge);
            band += 1.0 - smoothstep(0.002, 0.006, abs(edge - 0.063));
            cloth = mix(cloth, stripe.rgb, 0.85 * band * step(1.0, at.y));
        } else if weave == 2 {
            let t = abs(fract(at.y / 0.036) - 0.5) * 0.036;
            cloth = mix(cloth, stripe.rgb, 0.8 * mix(ramp(0.0065 + rise, 0.0065 - rise, t), 0.36, smoothstep(0.006, 0.02, rise)));
        } else if weave == 3 {
            var around = atan2(at.x, -at.z) * 0.16;
            if garb == SLEEVE { around = at.z; }
            let grid = abs(fract(vec2(around, at.y) / 0.066) - 0.5);
            let side = abs(grid - 0.36);
            let line = vec2(ramp(0.17, 0.13, grid.x), ramp(0.17, 0.13, grid.y)) * 0.42
                + vec2(ramp(0.03, 0.012, side.x), ramp(0.03, 0.012, side.y)) * 0.3;
            cloth = mix(cloth, stripe.rgb, mix((line.x + line.y) * 0.72, 0.25, smoothstep(0.012, 0.04, rise)));
        }
    }
    if shell && front > 0.0 && cut > 0 {
        var shirt = wardrobe(row, SHIRT).rgb * (0.72 + 0.28 * smoothstep(0.0, 0.05, across));
        if cut == 1 {
            let v = (at.y - 1.205) * 0.285 - across;
            let inside = smoothstep(-fine, fine, v) * step(1.0, at.y);
            let necktie = wardrobe(row, TIE);
            if necktie.a > 0.5 {
                shirt = mix(shirt, necktie.rgb, ramp(fine, -fine, across - 0.016 - 0.012 * ramp(1.42, 1.2, at.y)));
            }
            cloth = mix(cloth * (1.0 - 0.34 * ramp(0.012, 0.0, abs(v))), shirt, inside);
            // Overlapping front edge and two buttons.
            let seam = ramp(0.003 + fine, 0.001, abs(at.x - 0.012)) * step(at.y, 1.205);
            let button = min(length(vec2(at.x + 0.006, at.y - 1.17)), length(vec2(at.x + 0.006, at.y - 1.075)));
            cloth *= 1.0 - 0.5 * seam;
            cloth *= 1.0 - 0.62 * ramp(0.0085 + fine, 0.0065, button);
        } else if cut == 2 {
            let gap = 0.026 + 0.03 * smoothstep(1.24, 1.47, at.y) + 0.022 * ramp(1.12, 0.9, at.y) - across;
            cloth = mix(
                cloth * (1.0 - 0.45 * ramp(0.014, 0.0, abs(gap))),
                shirt * (1.0 - 0.45 * ramp(0.02, 0.0, gap)),
                smoothstep(-fine, fine, gap),
            );
        } else {
            let edge = ramp(0.0025 + fine, 0.0008, abs(across - 0.014));
            let knob = length(vec2(at.x, (fract(at.y / 0.085) - 0.5) * 0.085));
            cloth *= 1.0 - 0.23 * edge;
            cloth = mix(cloth, cloth * 0.42 + 0.05, ramp(0.0055 + fine, 0.004, knob));
        }
    }
    if garb == TROUSERS || garb == SLEEVE {
        let kind = i32(style.y + 0.5);
        let outer = smoothstep(0.55, 0.72, sign(at.x) * normal.x);
        if kind == 2 {
            // Two stripes down a track suit.
            let off = at.z - select(0.006, -0.02, garb == SLEEVE);
            let t = min(abs(off), abs(abs(off) - 0.015));
            cloth = mix(cloth, vec3(0.79, 0.78, 0.74), outer * ramp(0.0044 + wide.z, 0.0036, t));
        } else if kind == 1 && garb == TROUSERS {
            let leg = (across - 0.085) / 0.034;
            let thigh = (at.y - 0.72) / 0.13;
            let knee = (at.y - 0.49) / 0.05;
            let worn = exp(-leg * leg) * front * (exp(-thigh * thigh) + 0.62 * exp(-knee * knee));
            cloth *= 1.0 + 0.62 * worn;
            cloth *= 1.0 - 0.32 * outer * ramp(0.0035 + wide.z, 0.001, abs(at.z - 0.006));
            cloth *= 1.0 - 0.3 * front * ramp(0.004 + rise, 0.001, abs(at.y - 0.885 + (across - 0.06) * 0.42)) * step(0.035, across) * step(across, 0.135);
        }
    }
    return cloth;
}

struct Live { color: vec3<f32>, rough: f32, glint: f32 }
/// What a face and hands have besides their shape, for people a few steps away:
/// lids, iris, the line between the lips, warm cheeks, nails.
fn features(start: vec3<f32>, rough: f32, garb: u32, at: vec3<f32>, n: vec3<f32>, pixel: f32, close: f32) -> Live {
    var color = start;
    var out = Live(start, rough, 0.0);
    let u = abs(at.x);
    let eye = vec2(u - 0.031, at.y - 1.638);
    let front = step(at.z, -0.05);
    if garb == WHITES {
        // In the shade of the lid, and red in the corners.
        color = vec3(0.45, 0.41, 0.38) * mix(0.42, 1.0, ramp(0.0045, 0.0005, eye.y));
        color *= mix(vec3(1.0), vec3(0.85, 0.5, 0.45), ramp(0.008, 0.0135, abs(eye.x)));
        out.rough = 0.16;
    } else if garb == EYES {
        let r = length(eye);
        color *= 0.55 + 1.5 * ramp(0.0036, 0.0022, r) * (0.75 + 0.25 * sin(atan2(eye.y, eye.x) * 17.0));
        color *= 1.0 - 0.9 * ramp(0.0021, 0.0016, r);
        color *= mix(0.5, 1.0, ramp(0.004, 0.0, eye.y));
        out.rough = 0.12;
        out.glint = 0.55 * close * ramp(0.0011 + 0.5 * pixel, 0.0004, length(at.xy - vec2(sign(at.x) * 0.031 - 0.0014, 1.6398)));
    } else if garb == LIPS && at.y < 1.58 {
        let line = (at.y - 1.566 - 5.0 * u * u) / 0.0011;
        color = mix(color, color.ggg * vec3(1.9, 0.95, 0.85), 0.25);
        color *= (1.0 - 0.6 * exp(-line * line)) * (0.9 + 0.1 * sin(at.x * 2600.0) * ramp(0.0012, 0.0004, pixel));
        out.rough = 0.36;
    } else if at.y > 1.5 && at.z < 0.03 {
        // Thin skin round the eyes, the fold of the lid, blood in nose and ears.
        let socket = eye * vec2(44.0, 62.0);
        color *= mix(vec3(1.0), vec3(0.80, 0.66, 0.64), 0.8 * front * exp(-dot(socket, socket)));
        let fold = (eye.y - 0.0105 + 14.0 * eye.x * eye.x) / 0.0011;
        color *= 1.0 - 0.35 * front * exp(-fold * fold) * ramp(0.019, 0.013, abs(eye.x));
        let tip = vec2(u, at.y - 1.6) * vec2(60.0, 60.0);
        color *= mix(vec3(1.0), vec3(1.07, 0.84, 0.8), 0.75 * step(at.z, -0.1) * exp(-dot(tip, tip)) + 0.7 * step(0.071, u) * step(at.z, 0.02) * ramp(1.645, 1.63, at.y) * step(1.57, at.y));
        // Shade under nose, lower lip and jaw.
        let under = vec2(u, at.y - 1.5525) * vec2(55.0, 190.0);
        color *= 1.0 - 0.28 * front * exp(-dot(under, under));
        color *= 1.0 - 0.45 * step(at.z, -0.098) * ramp(-0.35, -0.8, n.y);
        out.rough -= 0.07 * front * ramp(0.03, 0.0, u) * ramp(1.58, 1.6, at.y);
    } else if at.y < 0.86 && u > 0.15 {
        // Warm knuckles, shade between the fingers, nails on the tips.
        let finger = abs(fract((at.z + 0.1045) / 0.019) - 0.5) * 2.0;
        let low = ramp(0.775, 0.755, at.y);
        color *= 1.0 - 0.4 * low * ramp(0.72, 1.0, finger) * step(-0.105, at.z);
        let joint = vec2(at.y - 0.768, at.y - 0.735) / vec2(0.009, 0.007);
        let back = ramp(0.1, 0.6, n.x * sign(at.x));
        color *= mix(vec3(1.0), vec3(1.06, 0.82, 0.78), back * (exp(-joint.x * joint.x) + 0.7 * exp(-joint.y * joint.y)) * 0.8);
        let nail = back * ramp(0.717, 0.7145, at.y) * ramp(0.62, 0.5, finger);
        color = mix(color, color * vec3(1.15, 1.05, 1.02) + 0.05, nail);
        out.rough = mix(rough, 0.3, nail);
    }
    out.color = mix(start, color, close);
    out.rough = mix(rough, out.rough, close);
    return out;
}

@if(DEFERRED_PREPASS)
@fragment
fn fragment(in: Varyings) -> FragmentOutput {
    let at = in.rest;
    let dx = dpdx(at);
    let dy = dpdy(at);
    let world_dx = dpdx(in.world);
    let world_dy = dpdy(in.world);
    let garb = in.part;
    var style = vec4(0.0);
    if garb == TOP || garb == DRAPE || garb == SLEEVE || garb == TROUSERS {
        style = wardrobe(in.row, STYLE);
        // A skirt or dress shares the cloth tube but has no coat opening.
        if garb == DRAPE && style.w > 0.5 { style = vec4(0.0, style.y, 0.0, style.w); }
    }
    let cloth = paint(in.color.rgb, in.row, garb, at, in.rest_normal, abs(dx) + abs(dy), style);

    let layer = i32(in.finish.x + 0.5);
    let skin = f32(layer == 0);
    let hair = f32(layer == 1);
    let fabric = f32(layer == 2 || layer == 3);
    // Projected in the standing pose, so threads stay on shoulders, faces and
    // fingers as they move.
    let scale = vec3(1.0, 1.0 - 0.72 * hair, 1.0) * mix(12.0, 9.0, fabric);
    var cut = at * scale;
    // Locks sweep back from the temple and down behind the ear.
    let crown = ramp(1.54, 1.76, at.y) * hair;
    cut.z += 0.71 * crown + hair * 0.046 * sin(9.0 * cut.y + at.x * 22.0);
    cut.x *= 1.0 + 0.23 * crown;
    var w = in.rest_normal * in.rest_normal;
    w = w * w / max(1e-8, dot(w, w));
    let mx = textureSampleGrad(cloths, cloth_sampler, cut.zy, layer, dx.zy * scale.zy, dy.zy * scale.zy);
    let my = textureSampleGrad(cloths, cloth_sampler, cut.xz, layer, dx.xz * scale.xz, dy.xz * scale.xz);
    let mz = textureSampleGrad(cloths, cloth_sampler, cut.xy, layer, dx.xy * scale.xy, dy.xy * scale.xy);
    let ink = mx.ba * w.x + my.ba * w.y + mz.ba * w.z - 0.5;
    var color = cloth * (1.0 + ink.y * (0.57 + 0.17 * hair));
    if layer == 0 && at.y > 1.5 {
        let cheek = (vec2(abs(at.x), at.y) - vec2(0.046, 1.598)) * vec2(38.0, 45.0);
        color *= 1.0 + vec3(0.095, -0.085, -0.049) * exp(-dot(cheek, cheek));
    }
    var rough = in.finish.y;
    var glint = 0.0;
    let pixel = 0.5 * (length(world_dx) + length(world_dy));
    let close = 1.0 - smoothstep(0.0016, 0.0045, pixel);
    if close > 0.0 && (layer == 0 || garb == EYES || garb == WHITES || garb == LIPS) { let live = features(color, rough, garb, at, in.rest_normal, pixel, close); color = live.color; rough = live.rough; glint = live.glint; }
    let damp = crowd[0].x * (0.94 * fabric + 0.64 * hair);
    color *= 1.0 - 0.21 * damp;
    rough = clamp(rough + 0.26 * ink.x - 0.13 * damp, 0.09, 1.0);

    // Threads and pores tilt the surface the way they run on it.
    var n = normalize(in.normal);
    var gathered = vec4(0.0);
    // Folds show on people a few steps away.
    if garb == TOP || garb == SLEEVE || garb == TROUSERS { gathered = folds(at, garb, vec3(0.5, 0.45, 0.25), pixel); }
    color *= 1.0 + gathered.w;
    let gx = (mx.rg * 2.0 - 1.0) * w.x;
    let gy = (my.rg * 2.0 - 1.0) * w.y;
    let gz = (mz.rg * 2.0 - 1.0) * w.z;
    let relief = vec3(gy.x + gz.x, gx.y + gz.y, gx.x + gy.y) * in.finish.w - 0.8 * gathered.xyz;
    let a = cross(world_dy, n);
    let b = cross(n, world_dx);
    let det = dot(world_dx, a);
    let slope = (dot(relief, dx) * a + dot(relief, dy) * b) * sign(det) / max(1e-10, abs(det));
    n = normalize(n + slope * min(1.0, 0.42 * inverseSqrt(max(1e-8, dot(slope, slope)))));
    // Stitched channels of a padded jacket catch light in rows.
    if style.z == 1.0 && (garb == TOP || garb == SLEEVE) {
        let row = (at.y + select(0.0, 0.02, garb == SLEEVE)) / 0.066;
        let puff = fract(row) - 0.5;
        let detail = 1.0 - smoothstep(0.16, 0.5, (abs(dx.y) + abs(dy.y)) / 0.066);
        n = normalize(n + vec3(0.0, 1.0, 0.0) * puff * 1.15 * detail);
        color *= 1.0 - 0.42 * detail * smoothstep(0.4, 0.5, abs(puff));
    }
    let to_eye = normalize(view.world_position - in.world);
    let facing = dot(n, to_eye);
    if facing < 0.06 { n = normalize(n + to_eye * (0.06 - facing)); }

    var pbr = pbr_input_new();
    pbr.flags = MESH_FLAGS_SHADOW_RECEIVER_BIT;
    pbr.frag_coord = in.clip;
    pbr.world_position = vec4(in.world, 1.0);
    pbr.world_normal = n;
    pbr.N = n;
    pbr.V = to_eye;
    pbr.material.base_color = vec4(max(color, vec3(0.0)), 1.0);
    // A phone lights its own screen and, faintly, the face above it.
    let glow = in.color.a;
    pbr.material.emissive = vec4(vec3(glint) * mix(0.15, 1.0, saturate(crowd[OWN + 14u].y)) + max(glow, 0.0) * vec3(0.34, 0.44, 0.58) + color * vec3(0.055, 0.075, 0.105) * max(-glow, 0.0), 0.0);
    pbr.material.perceptual_roughness = rough;
    pbr.material.metallic = in.finish.z;
    // Skin and cloth mirror less than the usual 4 percent.
    pbr.material.reflectance = vec3(0.5 * sqrt(1.0 - 0.36 * skin - 0.51 * fabric));

    var out: FragmentOutput;
    out.deferred = deferred_gbuffer_from_pbr_input(pbr);
    out.deferred_lighting_pass_id = pbr.material.deferred_lighting_pass_id;
    @if(NORMAL_PREPASS) { out.normal = vec4(normalize(in.normal) * 0.5 + vec3(0.5), 1.0); }
    @if(MOTION_VECTOR_PREPASS) { out.motion_vector = calculate_motion_vector(vec4(in.world, 1.0), vec4(in.past, 1.0)); }
    return out;
}
