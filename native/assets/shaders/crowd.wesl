// People: one mesh a sex and distance, fitted to each person and bent by their
// bones here. From src/people/ensemble.ts and surfaces.ts.
import super::crowd_data::{
    crowd, wardrobe, garment, alike, ramp, PEOPLE, ROW, PAST, SKIN, LIPS, HAIR, TOP, TROUSERS, ZIP, SLEEVE, HOODIE, BEARD, BACKPACK, BUCKLE,
    SHIRT, BAG, CHEST_PATCH, TAG, LONG_HAIR, PATTERN, GLOVE, DRAPE, COLLAR, LAPEL, CUFF, SCREEN, TIE, BUILD, SHAPE, STYLE, ACT,
    FOLD, HAT, SHOE, BOOT, HOOD_UP, KERCHIEF, CUTS, HAIRDO, AGE, FACE_A, FACE_B, IRIS, TOP_CLOTH, LEG_CLOTH, LEFT, RIGHT, WEATHER,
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
    /// How far inside its edge hair is, and the way to the scalp below it.
    /// On a head how far above the hairline, all in parts of 127.
    @location(4) mark: vec4<f32>,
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
    /// How far elbow, knee and hip are bent, and how far inside its edge hair is.
    @if(DEFERRED_PREPASS) @location(9) flex: vec4<f32>,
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

/// Everyone has a nose, chin and cheeks of their own, and the years pull at them.
fn visage(start: vec3<f32>, row: u32) -> vec3<f32> {
    var p = start;
    if p.y < 1.46 { return p; }
    let a = wardrobe(row, FACE_A);
    let b = wardrobe(row, FACE_B);
    let old = wardrobe(row, AGE).x;
    let u = abs(p.x);
    let side = sign(p.x);
    let front = ramp(-0.03, -0.075, p.z);
    let flat = vec4(u / 0.0175, (u - 0.049) / 0.026, (u - 0.031) / 0.021, u / 0.027);
    let wide = exp(-flat * flat);
    let nose = front * wide.x * ramp(1.577, 1.591, p.y) * ramp(1.663, 1.635, p.y);
    p.z -= nose * (0.0048 * a.x + 0.003 * old);
    p.x *= 1.0 + 0.24 * a.y * nose;
    p.y -= nose * ramp(1.625, 1.6, p.y) * (0.0026 * old + 0.002 * a.x);
    let chin = front * ramp(1.562, 1.532, p.y) * ramp(1.49, 1.515, p.y);
    p.y -= chin * 0.0065 * a.z;
    p.z -= chin * 0.0042 * a.z;
    let cheek = (p.y - 1.588) / 0.026;
    let jowl = (p.y - 1.545) / 0.019;
    p.x += side * ramp(0.03, -0.045, p.z) * (0.0052 * a.w * exp(-cheek * cheek) + 0.0042 * old * exp(-jowl * jowl)) * ramp(0.02, 0.04, u);
    let level = (p.y - 1.638) / 0.017;
    let eye = front * wide.z * exp(-level * level);
    p.x += side * 0.0021 * b.x * eye;
    p.y += (p.y - 1.638) * 0.2 * b.y * eye;
    let mouth = (p.y - 1.5655) / 0.0095;
    let lips = front * wide.w * exp(-mouth * mouth);
    p.y += (p.y - 1.5655) * 0.32 * b.z * lips;
    p.x *= 1.0 + 0.13 * b.z * lips;
    // A thick neck or a thin one.
    p.x *= 1.0 + 0.09 * b.w * ramp(1.56, 1.535, p.y) * ramp(1.46, 1.49, p.y) * ramp(0.09, 0.07, u);
    return p;
}

/// Fit the shared mesh to one person: waist, trouser cut, jacket volume, face,
/// hair length, relaxed or closed fingers, and the speaking jaw.
fn tailor(start: vec3<f32>, row: u32, rig: vec4<u32>, swell: vec3<f32>, act: vec4<f32>, rider: bool) -> vec3<f32> {
    var p = start;
    let part = rig.w;
    let build = wardrobe(row, BUILD);
    let skirt = !rider && wardrobe(row, STYLE).w > 0.5 && wardrobe(row, DRAPE).a > 0.0;
    let torso = rig.x <= CHEST;
    if part == TROUSERS || part == CUFF {
        let leg = 1.0 - ramp(0.72, 0.92, p.y);
        // Inside a boot they are slim.
        let boot = f32(wardrobe(row, BOOT).a > 0.0) * ramp(0.285, 0.25, p.y);
        p += swell * (build.y * leg * (1.0 + 0.8 * ramp(0.5, 0.1, p.y)) * (1.0 - boot) - 0.017 * boot);
        // A raised thigh would come through a skirt or coat at the hip.
        if !rider && wardrobe(row, DRAPE).a > 0.0 { p -= swell * 0.06 * ramp(0.72, 0.84, p.y); }
    } else if part == TOP || part == SLEEVE || part == DRAPE || part == COLLAR {
        var share = 1.0;
        // However thick the jumper, a skirt's waistband draws it in.
        if skirt && part == TOP { share = 1.0 - ramp(1.11, 1.055, p.y); }
        if part == COLLAR { share = 0.4; } else if part == SLEEVE { share = mix(0.66, 1.0, ramp(0.99, 1.12, p.y)); }
        p += swell * build.z * share * ramp(1.49, 1.40, p.y);
    } else if part == ZIP || part == HOODIE || part == CHEST_PATCH {
        p.z -= build.z * step(p.z, 0.0) * ramp(1.49, 1.40, p.y);
    } else if torso && (part == BACKPACK || part == BUCKLE || part == TAG || part == BAG) {
        // Packs, bags and their straps ride on top of a padded jacket.
        let out = normalize(p.xz * vec2(1.0, 1.7) + vec2(0.0, 1e-5)) * (build.z * ramp(1.49, 1.40, p.y));
        p.x += out.x;
        p.z += out.y;
    }
    if part == DRAPE { p.y = 1.045 - (1.045 - p.y) * build.w; }
    // Under a skirt, dress or coat tails the hem of the top is tucked in.
    // A skirt's waistband lies over it, and holds it in from a little above.
    if part == TOP && p.y < 1.085 && wardrobe(row, DRAPE).a > 0.0 {
        var tuck = 1.0 - 0.12 * ramp(1.045, 1.015, p.y);
        if skirt { tuck = 1.0 - 0.01 * ramp(1.075, 1.05, p.y) - 0.15 * ramp(1.047, 1.01, p.y); }
        if rider { tuck = 1.0 - 0.11 * ramp(1.052, 1.03, p.y); }
        p.x *= tuck;
        p.z *= tuck;
    }
    if part == DRAPE && skirt { p += vec3(swell.x, 0.0, swell.z) * 0.002 * ramp(1.0, 1.03, start.y); }
    if part == TROUSERS && skirt && p.y > 0.97 {
        let tuck = 1.0 - 0.22 * ramp(0.97, 1.01, p.y);
        p.x *= tuck;
        p.z *= tuck;
    }
    // The cloth of a skirt or coat hangs from the thighs, and is round the waist too.
    if (torso || (part == DRAPE && !rider)) && p.y > 0.86 && p.y < 1.4 {
        let up = (p.y - 1.075) / 0.135;
        let girth = build.x * exp(-up * up);
        p.x *= 1.0 + 0.13 * girth;
        p.z -= girth * 0.058 * ramp(0.05, -0.09, p.z);
    }
    // Arms are thinner in their sleeves, or elbows would show.
    if part == SKIN && rig.x >= L_BICEP && wardrobe(row, SLEEVE).a > 0.0 { p -= swell * 0.014 * ramp(0.856, 0.885, p.y); }
    if rig.x == HEAD {
        let form = wardrobe(row, SHAPE);
        p.x *= mix(1.0, form.x, ramp(1.50, 1.56, p.y)) * (1.0 + 0.085 * form.y * ramp(1.615, 1.54, p.y) * step(p.z, 0.03));
        p.z -= form.y * 0.005 * ramp(1.60, 1.55, p.y) * step(p.z, -0.05);
        p = visage(p, row);
        if part == LONG_HAIR && p.y < 1.62 { p.y = 1.62 - (1.62 - p.y) * form.z; }
        if part == SKIN && p.y < 1.589 && p.z < -0.032 {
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

/// Layer, roughness, metal and relief.
fn finish(row: u32, part: u32) -> vec4<f32> {
    let like = alike(part);
    if like == TOP || like == SLEEVE || like == COLLAR || like == LAPEL || like == HOODIE { return wardrobe(row, TOP_CLOTH); }
    if like == TROUSERS || like == CUFF { return wardrobe(row, LEG_CLOTH); }
    // Coat tails are of the coat, a skirt has a cloth of its own.
    if part == DRAPE && wardrobe(row, STYLE).w < 0.5 { return wardrobe(row, TOP_CLOTH); }
    // A cap is woven, a beanie a thick knit.
    if part == KERCHIEF || (part == HAT && wardrobe(row, FOLD).a <= 0.0) { return vec4(3.0, 0.82, 0.0, 0.3); }
    return crowd[1u + like];
}

@vertex
fn vertex(v: Vertex) -> Varyings {
    var out: Varyings;
    let row = get_tag(v.instance);
    let part = v.rig.w;
    let like = alike(part);
    var tint = garment(row, part);
    // A hood or a scarf over the head covers the ears.
    if u32(v.normal.w * 16.0 + 0.5) == 7u && wardrobe(row, RIGHT).w > 0.5 { tint.a = 0.0; }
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
    // Straps follow the cloth below them, see tools/rider.mts for the kinds.
    let strap = v.normal.w * 16.0 > 9.5;
    if grip <= 0.0 { fitted = tailor(v.position, row, vec4(v.rig.xyz, select(part, TOP, strap)), v.swell.xyz, act, false); }
    if strap { fitted += v.swell.xyz * wardrobe(row, BUILD).z * 0.3; }
    let scalp = wardrobe(row, SHAPE).w;
    let flex = select(wardrobe(row, LEFT), wardrobe(row, RIGHT), v.position.x > 0.0);
    // A hat presses the hair flat, and a hood all of it.
    if like == HAIR {
        let press = max(f32(scalp > 1.5) * ramp(1.64, 1.672, v.position.y), wardrobe(row, RIGHT).w);
        fitted += v.mark.yzw * 0.05 * 0.94 * press;
        // And behind the forehead it has to stay within the hood.
        if part >= CUTS && wardrobe(row, HOOD_UP).a > 0.0 { fitted = mix(fitted, vec3(0.0, 1.66, 0.02), 0.14 * ramp(-0.06, -0.02, v.position.z)); }
    }

    @if(!DEFERRED_PREPASS) {
        // As the shadow of a close body it keeps inside the sleeves, or a bent
        // elbow would be scratched by it.
        if like == TOP || like == SLEEVE { fitted -= v.normal.xyz * 0.017 * (1.0 - wardrobe(row, LEFT).w); }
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
        out.flex = vec4(flex.xyz, v.mark.x);
        out.color = vec4(v.swell.w * tint.rgb, 0.0);
        if part == SCREEN {
            out.color.a = act.w;
        } else if v.rig.x == HEAD {
            out.color.a = -act.w * ramp(-0.02, -0.09, v.position.z) * ramp(1.76, 1.6, v.position.y);
        }
        out.finish = finish(row, part);
    }
    return out;
}

/// The pictures of tools/cloth.mts: skin, hair, knit, twill, hide, brushed
/// metal, smooth, wool, nylon, thick knit, denim.
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var cloths: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(2) var cloth_sampler: sampler;

/// How often a picture repeats in a metre.
fn repeats(layer: i32) -> f32 {
    switch layer {
        case 0: { return 22.0; }
        case 2: { return 15.0; }
        case 3, 10: { return 18.0; }
        case 4: { return 11.0; }
        case 8: { return 5.5; }
        case 9: { return 9.5; }
        default: { return 12.0; }
    }
}
/// 1 for what soaks up rain, a little for what sheds it.
fn soaks(layer: i32) -> f32 {
    if layer == 2 || layer == 3 || layer == 7 || layer == 9 || layer == 10 { return 1.0; }
    return select(0.0, 0.35, layer == 8);
}

fn hash(p: vec2<f32>) -> f32 {
    let q = fract(p * vec2(0.1031, 0.1131));
    let r = q + dot(q, q.yx + 33.33);
    return fract((r.x + r.y) * (r.x * 7.13 + 1.7));
}
/// Smooth luck, 0 to 1.
fn mist(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = smoothstep(vec2(0.0), vec2(1.0), p - i);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
/// Another threshold for each pixel and frame. The history of past frames
/// makes half-covered pixels of it.
fn sieve(at: vec2<f32>) -> f32 {
    let p = at + 5.588238 * crowd[0].z;
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

/// Across and along the hairs, by the cut. In hairs, and in finger widths.
fn comb(at: vec3<f32>, n: vec3<f32>, cut: u32) -> vec2<f32> {
    if cut == 0u || cut == 1u {
        // From the parting down to both sides, and a little back.
        let down = abs(atan2(at.x + 0.018, at.y - 1.62)) * ramp(1.58, 1.64, at.y);
        let round = select(at.z, at.x, abs(n.z) > abs(n.x) && at.y < 1.62);
        return vec2(mix(round, at.z, ramp(1.6, 1.66, at.y)) * 1700.0 - down * 90.0 + 12.0 * sin(at.y * 30.0), at.y * 26.0 + 40.0 * step(at.x, -0.018));
    }
    if cut == 2u || cut == 11u { return vec2((at.x + at.z) * 900.0 + 40.0 * sin(at.y * 95.0 + at.z * 60.0), (at.y + at.x * 0.6) * 70.0); }
    if cut == 4u || cut == 5u {
        // Every hair runs to the knot, and down the tail.
        if at.z > 0.115 { return vec2(at.x * 1500.0 + 14.0 * sin(at.y * 37.0), at.y * 30.0); }
        return vec2(atan2(at.x, at.y - select(1.645, 1.675, cut == 5u)) * 130.0 + 3.0 * sin(at.z * 45.0), at.z * 26.0);
    }
    let round = atan2(at.x, 0.03 - at.z);
    if cut == 10u && at.y > 1.70 { return vec2(at.x * 1700.0 + 60.0 * at.z, at.z * 30.0); }
    if cut == 8u || cut == 13u || cut == 10u { return vec2(mix(round * 130.0, at.z * 1500.0 + at.x * 500.0, ramp(1.70, 1.725, at.y)) + 5.0 * sin(at.y * 60.0), at.y * 34.0 + at.x * 20.0); }
    return vec2(round * 130.0 + 6.0 * sin(at.y * 45.0 + round * 3.0), at.y * 30.0);
}
/// Above zero where a razor leaves the beard: all of it, round the mouth, or
/// over the lip alone.
fn shaved(at: vec3<f32>, kind: f32) -> f32 {
    // Under the nose it follows the lip.
    let u = abs(at.x);
    let top = (1.5845 - 7.0 * u * u - at.y) / 0.004 + 12.0 * ramp(0.026, 0.036, u);
    if kind < 1.5 { return top; }
    let round = (1.0 - length(vec2(at.x / 0.033, (at.y - 1.548) / 0.040))) * 2.2;
    if kind < 2.5 { return min(round, top); }
    return min(min(round + 0.4, top), (at.y - 1.5685) / 0.005);
}
struct Mane { color: vec3<f32>, tilt: vec2<f32>, strand: f32 }
/// Hair seen from some way off: strands, a soft ring of light, white hairs.
fn mane(start: vec3<f32>, at: vec3<f32>, n: vec3<f32>, row: u32, pixel: f32) -> Mane {
    let cut = u32(wardrobe(row, HAIRDO).a + 0.5);
    let run = comb(at, n, cut);
    let locks = mist(run * vec2(0.13, 0.35) + 31.0);
    let seen = 1.0 - smoothstep(0.0008, 0.0035, pixel);
    let strand = mix(0.5, mist(run * vec2(0.55, 1.0)), seen);
    let fine = mix(0.5, mist(run * vec2(1.25, 1.0) + 17.0), seen);
    let grey = wardrobe(row, AGE).z;
    var color = mix(start, vec3(0.40, 0.385, 0.36) * (0.6 + 0.4 * strand), grey * ramp(0.25, 0.75, fine * 0.6 + locks * 0.4));
    let hoop = (at.y - 1.728 - 0.016 * (strand - 0.5) - 0.022 * (locks - 0.5)) / 0.017;
    color *= (0.62 + 0.4 * strand + 0.3 * fine) * (0.8 + 0.4 * locks) * (1.0 + 0.55 * exp(-hoop * hoop));
    return Mane(color, vec2(strand - 0.5, fine - 0.5), strand);
}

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
    if garb == HOODIE && at.y > 1.56 && at.z > -0.1 {
        // A hood that is up is sewn of two halves, with a stitch beside the seam.
        let soft = 0.45 * wide.x;
        let seen = ramp(0.006, 0.002, wide.x);
        cloth *= 1.0 - seen * (0.45 * ramp(0.0016 + soft, 0.0004, across) + 0.16 * ramp(0.0011 + soft, 0.0003, abs(across - 0.0065)));
    }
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

/// By night lamps and windows are thrown back at people from walls and paving,
/// more from the side and below than from above, which gives a face its form.
/// Skin and hair, which are small and looked at, get more of it than cloth.
fn bounce(n: vec3<f32>, street: f32, flesh: f32) -> vec3<f32> {
    let side = 0.5 + 0.5 * dot(n, vec3(0.74, -0.32, 0.59));
    let other = 0.5 + 0.5 * dot(n, vec3(-0.80, -0.20, -0.56));
    return vec3(0.096, 0.077, 0.057) * crowd[0].w * street * (0.30 + 1.05 * side * side + 0.45 * other * other) * (1.0 + 1.2 * flesh);
}
/// Low sun and lamps are yellow enough without the skin: less of its own red.
fn cool(color: vec3<f32>, flesh: f32) -> vec3<f32> {
    let light = dot(color, vec3(0.3, 0.55, 0.15));
    return mix(color, mix(vec3(light), color, 0.72) * vec3(0.93, 1.0, 1.10), flesh * crowd[PEOPLE - 1u].x);
}

/// A beanie is knitted in ribs that run together at its top.
fn ribs(at: vec3<f32>, pixel: f32) -> f32 {
    let round = atan2(at.x, at.z - 0.01);
    let k = select(44.0, 22.0, at.y > 1.768);
    return 1.0 + (0.34 * sin(round * k) - 0.06) * (1.0 - smoothstep(0.002, 0.007, pixel));
}

/// Lapels, sewn to a collar with a notch between them: colour, and how the
/// cloth rises at their edge.
fn lapels(start: vec3<f32>, row: u32, at: vec3<f32>, style: vec4<f32>, shade: f32, pixel: f32) -> vec4<f32> {
    if at.z > 0.0 || at.y < 1.2 || style.x < 0.5 || style.x > 2.5 { return vec4(start, 0.0); }
    let cloth = wardrobe(row, LAPEL);
    if cloth.a <= 0.0 { return vec4(start, 0.0); }
    let open = select(0.026 + 0.03 * smoothstep(1.24, 1.47, at.y), (at.y - 1.205) * 0.285, style.x < 1.5);
    let notch = at.y - 1.398 - 0.35 * (abs(at.x) - open - 0.03);
    let broad = select(0.004 + 0.044 * ramp(1.2, 1.37, at.y), 0.034, notch > 0.0);
    let off = abs(at.x) - open - broad;
    let soft = 0.0007 + 0.5 * pixel;
    let on = (1.0 - smoothstep(-soft, soft, off)) * step(open, abs(at.x));
    let rim = off / (0.0014 + pixel);
    let gap = notch / (0.0009 + 0.5 * pixel);
    let color = mix(start, cloth.rgb * shade, on) * (1.0 - 0.5 * exp(-(rim - 0.6) * (rim - 0.6))) * (1.0 - 0.45 * exp(-gap * gap) * on);
    return vec4(color, -sign(at.x) * 0.8 * exp(-rim * rim));
}

/// Features of a face a few steps away and farther, as wide as a pixel allows.
fn mask(start: vec3<f32>, at: vec3<f32>, n: vec3<f32>, above: f32, row: u32, pixel: f32) -> vec3<f32> {
    var color = start;
    let skin = wardrobe(row, SKIN).rgb;
    let hair = wardrobe(row, HAIR).rgb;
    let age = wardrobe(row, AGE);
    let u = abs(at.x);
    let front = step(at.z, -0.045);
    // Hair shorn or grown thin darkens the scalp.
    color = mix(color, hair * 0.7 + skin * 0.3, ramp(0.0, 0.3, above) * 0.35);
    // Under a full head of hair, whose own edge is too coarse to be seen.
    let cut = u32(wardrobe(row, HAIRDO).a + 0.5);
    if cut < 12u || cut == 14u {
        let root = above + 0.10 * (mist(vec2(at.x * 420.0, at.z * 420.0)) - 0.5);
        color = mix(color, wardrobe(row, HAIRDO).rgb * 0.72, smoothstep(-0.02, 0.10 + pixel * 12.0, root));
    }
    // The shade of a razor.
    let bare = (1.0 - age.w) * front * ramp(1.582, 1.568, at.y - 0.035 * ramp(0.02, 0.055, u)) * ramp(1.5, 1.525, at.y);
    color = mix(color, hair * 0.5 + skin * 0.4, 0.26 * bare);
    if at.z > -0.045 || at.y < 1.5 { return color; }
    let cheek = (vec2(u, at.y) - vec2(0.043, 1.601)) * vec2(46.0, 56.0);
    let tip = vec2(u, at.y - 1.599) * vec2(75.0, 85.0);
    color *= mix(vec3(1.0), vec3(1.10, 0.85, 0.82), 0.85 * exp(-dot(cheek, cheek)) + 0.7 * exp(-dot(tip, tip)));
    let soft = 0.0012 + pixel * 0.7;
    let thin = 1.0 / (1.0 + pixel * 220.0);
    // Brows.
    let way = (u - 0.029) / 0.0195;
    let brow = (at.y - 1.6575 + 0.0028 * way * way) / (0.0022 + soft);
    color = mix(color, hair * 0.5 + 0.008, 0.85 * thin * exp(-brow * brow) * ramp(1.25, 0.8, abs(way)));
    // Lids and lashes round white and iris.
    let eye = vec2((u - 0.031) / (0.0155 + 0.3 * pixel), (at.y - 1.6378) / (0.0050 + soft));
    let socket = exp(-dot(eye, eye) * 0.55);
    color *= mix(vec3(1.0), vec3(0.74, 0.62, 0.60), 0.7 * socket);
    // They blink and look about like those of the close bodies.
    let alive = wardrobe(row, WEATHER);
    let lid = mix(1.4, -1.2, alive.y);
    let open = ramp(1.1, 0.7, length(eye)) * ramp(lid, lid - 0.3, eye.y);
    let gaze = vec2(-alive.z * sign(at.x), alive.w) * 0.0108;
    let iris = ramp(0.0066 + pixel * 0.5, 0.0044, length(vec2(u - 0.031, at.y - 1.6385) - gaze));
    color = mix(color, mix(vec3(0.27, 0.245, 0.225), wardrobe(row, IRIS).rgb * 0.5, iris), open * 0.9);
    let lash = (at.y - 1.6455 + 0.0075 * alive.y + 9.0 * (u - 0.031) * (u - 0.031)) / (0.0009 + soft);
    color *= 1.0 - 0.75 * thin * exp(-lash * lash) * ramp(1.35, 1.0, abs(eye.x));
    // Lips and the line between them.
    let lips = vec2(u / 0.0235, (at.y - 1.5645 - 2.0 * u * u) / (0.0068 + soft));
    let paint = wardrobe(row, LIPS).rgb;
    color = mix(color, mix(paint, skin * vec3(0.90, 0.60, 0.53), mix(0.55, 0.35, age.w)), 0.8 * ramp(1.15, 0.75, length(lips)));
    let crack = (at.y - 1.5655 - 3.0 * u * u) / (0.0006 + soft * 0.6);
    color *= 1.0 - 0.55 * thin * exp(-crack * crack) * ramp(1.15, 0.9, lips.x);
    // Shade in the nostrils, under the lip and beside an old mouth.
    let hole = vec2((u - 0.0063) / (0.003 + 0.4 * soft), (at.y - 1.5925) / (0.0024 + 0.5 * soft));
    color *= 1.0 - 0.6 * thin * exp(-dot(hole, hole)) * ramp(0.1, -0.35, n.y);
    let under = vec2(u, at.y - 1.5525) * vec2(55.0, 190.0);
    color *= 1.0 - 0.2 * exp(-dot(under, under));
    let furrow = (u - 0.0235 - 0.42 * (1.585 - at.y)) / (0.0016 + soft);
    return color * (1.0 - 0.3 * thin * age.x * exp(-furrow * furrow) * ramp(1.602, 1.59, at.y) * ramp(1.552, 1.566, at.y));
}

@if(DEFERRED_PREPASS)
@fragment
fn fragment(in: Varyings) -> FragmentOutput {
    let at = in.rest;
    let dx = dpdx(at);
    let dy = dpdy(at);
    let world_dx = dpdx(in.world);
    let world_dy = dpdy(in.world);
    let garb = alike(in.part);
    @if(LOOSE) { if sieve(in.clip.xy) < 1.0 - wardrobe(in.row, LEFT).w { discard; } }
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
    let fabric = soaks(layer);
    // Projected in the standing pose, so threads stay on shoulders, faces and
    // fingers as they move.
    let scale = vec3(1.0, 1.0 - 0.72 * hair, 1.0) * repeats(layer);
    let cut = at * scale;
    var w = in.rest_normal * in.rest_normal;
    w = w * w / max(1e-8, dot(w, w));
    let mx = textureSampleGrad(cloths, cloth_sampler, cut.zy, layer, dx.zy * scale.zy, dy.zy * scale.zy);
    let my = textureSampleGrad(cloths, cloth_sampler, cut.xz, layer, dx.xz * scale.xz, dy.xz * scale.xz);
    let mz = textureSampleGrad(cloths, cloth_sampler, cut.xy, layer, dx.xy * scale.xy, dy.xy * scale.xy);
    let ink = mx.ba * w.x + my.ba * w.y + mz.ba * w.z - 0.5;
    var color = cloth * (1.0 + ink.y * mix(0.57, 0.25, max(skin, hair)));
    var rough = in.finish.y;
    if garb == TOP { color = lapels(color, in.row, at, style, 0.9, 0.5 * (length(world_dx) + length(world_dy))).rgb; }
    let pixel = 0.5 * (length(world_dx) + length(world_dy));
    if (garb == HAT || garb == FOLD) && wardrobe(in.row, FOLD).a > 0.0 { color *= ribs(at, pixel); }
    var tilt = vec3(0.0);
    if garb == HAIR {
        let hairs = mane(color, at, in.rest_normal, in.row, pixel);
        tilt = vec3(hairs.tilt.x, 0.0, hairs.tilt.y) * 0.3;
        // It thins out towards its edge, over skin or a shorn neck.
        var inside = in.flex.w;
        if in.part == BEARD { inside = min(inside, shaved(at, wardrobe(in.row, AGE).y)); }
        let edge = ramp(0.02, 0.5, inside - 0.35 * (hairs.strand - 0.5));
        color = mix(wardrobe(in.row, SKIN).rgb * 0.8, hairs.color, edge);
    } else if layer == 0 && at.y > 1.47 {
        color = mask(color, at, in.rest_normal, in.flex.w, in.row, pixel);
    }
    let damp = crowd[0].x * wardrobe(in.row, WEATHER).x * (0.94 * fabric + 0.64 * hair);
    color = cool(color, max(skin, 0.6 * hair));
    color *= 1.0 - 0.42 * damp;
    rough = clamp(rough + 0.26 * ink.x - 0.2 * damp, 0.09, 1.0);

    // Threads and pores tilt the surface the way they run on it.
    var n = normalize(in.normal);
    var gathered = vec4(0.0);
    // Folds show on people a few steps away.
    if garb == TOP || garb == SLEEVE || garb == TROUSERS { gathered = folds(at, garb, in.flex.xyz, pixel); }
    color *= 1.0 + gathered.w;
    let gx = (mx.rg * 2.0 - 1.0) * w.x;
    let gy = (my.rg * 2.0 - 1.0) * w.y;
    let gz = (mz.rg * 2.0 - 1.0) * w.z;
    let relief = vec3(gy.x + gz.x, gx.y + gz.y, gx.x + gy.y) * in.finish.w * (1.0 - 0.6 * hair) + tilt - 0.8 * gathered.xyz;
    let a = cross(world_dy, n);
    let b = cross(n, world_dx);
    let det = dot(world_dx, a);
    let slope = (dot(relief, dx) * a + dot(relief, dy) * b) * sign(det) / max(1e-10, abs(det));
    if skin > 0.0 && at.y > 1.5 {
        // Light spreads under the skin and evens out small hollows.
        n = normalize(mix(n, normalize(in.normal), 0.3));
    }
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
    pbr.material.emissive = vec4(max(glow, 0.0) * vec3(0.34, 0.44, 0.58) + color * (vec3(0.055, 0.075, 0.105) * max(-glow, 0.0) + bounce(n, 1.0, max(skin, 0.7 * hair))), 0.0);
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
