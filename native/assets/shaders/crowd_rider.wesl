// The taxi's own rider, seen from the next seat, and the few people of the
// street who are close by. The same wardrobe and bones as everybody's, on the
// finer bodies of tools/{rider,street}.mts: eyes, lips, nails and hairs are
// painted here, where they lie in the standing pose.
import super::crowd_data::{
    crowd, wardrobe, garment, alike, ramp, PEOPLE, ROW, PAST, OWN, OWN_ROW, SKIN, LIPS, HAIR, TOP, TROUSERS, SLEEVE, CUFF, COLLAR, LAPEL,
    SHIRT, GLASSES, LENS, BEARD, LONG_HAIR, TIED_HAIR, BUILD, SHAPE, STYLE, DRAPE, GLOVE, HOODIE, ACT, SCREEN, IRIS, AGE, LEFT, RIGHT, WEATHER, HAIRDO,
    CUTS, NO_CUT, ZIP, HAT, FOLD,
};
import super::crowd::{
    Bone, move_point, tailor, paint, folds, cloths, cloth_sampler, shaved, repeats, soaks, mist, hash, sieve, finish, visage, drape, lapels, mane, ribs, bounce, cool,
};
import super::cabin::shelter;
import bevy_pbr::render::mesh_functions::{get_world_from_local, get_previous_world_from_local, mesh_normal_local_to_world, get_tag};
import bevy_pbr::render::view_transformations::position_world_to_clip;
import bevy_pbr::render::mesh_view_bindings::view;
import bevy_pbr::render::pbr_types::pbr_input_new;
import bevy_pbr::render::mesh_types::MESH_FLAGS_SHADOW_RECEIVER_BIT;
import bevy_pbr::deferred::functions::deferred_gbuffer_from_pbr_input;
import bevy_pbr::prepass::io::FragmentOutput;
@if(MOTION_VECTOR_PREPASS) import bevy_pbr::render::pbr_prepass_functions::calculate_motion_vector;

const HIPS: u32 = 0u;
const CHEST: u32 = 1u;
const HEAD: u32 = 2u;
const L_THIGH: u32 = 3u;
const L_BICEP: u32 = 9u;
const L_HAND: u32 = 13u;
// The kinds of tools/rider.mts.
const HAND: u32 = 1u;
const FACE: u32 = 2u;
const STRAND: u32 = 3u;
const BELT: u32 = 4u;
const VEIL: u32 = 5u;
const CAP: u32 = 6u;
const EAR: u32 = 7u;
const BUN: u32 = 8u;
const HULL: u32 = 9u;
const STRAP: u32 = 10u;
/// Height of the line between the lips.
const SEAM: f32 = 1.5655;

struct Vertex {
    @builtin(instance_index) instance: u32,
    @location(0) position: vec3<f32>,
    /// Normal, and the kind of corner in sixteenths.
    @location(1) normal: vec4<f32>,
    /// Two bones, how much of the second out of 255, garment.
    @location(2) rig: vec4<u32>,
    /// Which way loose clothes grow, and baked shade.
    @location(3) swell: vec4<f32>,
    /// Where jaw, closed fingers or a hat take a corner, and how far that turns it.
    @location(4) bend: vec4<f32>,
    /// Places on nails, lips and locks.
    @location(5) mark: vec4<f32>,
}
struct Varyings {
    @builtin(position) clip: vec4<f32>,
    @location(0) world: vec3<f32>,
    @location(1) past: vec3<f32>,
    @location(2) normal: vec3<f32>,
    @location(3) rest: vec3<f32>,
    @location(4) rest_normal: vec3<f32>,
    /// Colour of the cloth and the share of the sky that gets here.
    @location(5) color: vec4<f32>,
    @location(6) finish: vec4<f32>,
    @location(7) mark: vec4<f32>,
    /// How far elbow, knee and hip are bent. Baked shade.
    @location(8) flex: vec4<f32>,
    @location(9) @interpolate(flat) row: u32,
    @location(10) @interpolate(flat) part: u32,
    @location(11) @interpolate(flat) kind: u32,
    @location(12) @interpolate(flat) instance: u32,
    @location(13) glow: f32,
}

/// What only those drawn finely have.
fn own(row: u32) -> u32 { return OWN + u32(wardrobe(row, IRIS).w + 0.5) * OWN_ROW; }
fn limb(row: u32, id: u32, past: u32) -> Bone {
    var at = PEOPLE + row * ROW + past + id * 3u;
    if id >= L_HAND { at = own(row) + (id - L_HAND) * 3u + select(0u, 6u, past > 0u); }
    return Bone(crowd[at], crowd[at + 1u], crowd[at + 2u]);
}
/// Where two bones meet, in the standing pose.
fn joint(row: u32, a: u32, b: u32, side: f32) -> vec3<f32> {
    let female = wardrobe(row, AGE).w;
    let low = min(a, b);
    let high = max(a, b);
    let arm = side * mix(0.221, 0.205, female);
    let leg = side * mix(0.082, 0.088, female);
    if high >= L_HAND { return vec3(arm, 0.85, -0.057); }
    if high >= L_BICEP {
        if low == CHEST { return vec3(arm * 0.868, 1.414, 0.0); }
        return vec3(arm, 1.12, 0.014);
    }
    if high >= L_THIGH {
        if low == HIPS { return vec3(leg, 0.938, 0.0); }
        if low == L_THIGH || low == L_THIGH + 3u { return vec3(leg, 0.51, 0.0); }
        return vec3(leg, 0.089, 0.0);
    }
    if high == HEAD { return vec3(0.0, 1.518, -0.014); }
    return vec3(0.0, 1.086, 0.0);
}
/// Between two bones, turned about their joint and not merely mixed: a bent
/// elbow or knee would lose half its thickness.
fn skeleton(row: u32, rig: vec4<u32>, side: f32, past: u32) -> Bone {
    let a = limb(row, rig.x, past);
    if rig.z == 0u || rig.x == rig.y { return a; }
    let b = limb(row, rig.y, past);
    let t = f32(rig.z) / 255.0;
    let x = mix(a.x.xyz, b.x.xyz, t);
    let y = mix(a.y.xyz, b.y.xyz, t);
    let z = mix(a.z.xyz, b.z.xyz, t);
    let long = vec3(length(vec3(a.x.x, a.y.x, a.z.x)), length(vec3(a.x.y, a.y.y, a.z.y)), length(vec3(a.x.z, a.y.z, a.z.z)));
    let v = normalize(vec3(x.y, y.y, z.y));
    let c = vec3(x.x, y.x, z.x);
    let u = normalize(c - v * dot(v, c));
    let w = cross(u, v) * long.z;
    let uu = u * long.x;
    let vv = v * long.y;
    let j = joint(row, rig.x, rig.y, side);
    let to = mix(move_point(a, j), move_point(b, j), t);
    let rx = vec3(uu.x, vv.x, w.x);
    let ry = vec3(uu.y, vv.y, w.y);
    let rz = vec3(uu.z, vv.z, w.z);
    return Bone(vec4(rx, to.x - dot(rx, j)), vec4(ry, to.y - dot(ry, j)), vec4(rz, to.z - dot(rz, j)));
}
fn rotate(m: Bone, n: vec3<f32>) -> vec3<f32> { return vec3(dot(m.x.xyz, n), dot(m.y.xyz, n), dot(m.z.xyz, n)); }
/// Nine months: a round belly that pushes cloth and belt ahead of it, in z, and
/// how steeply it does, in x and y.
struct Belly { at: vec3<f32>, slope: vec2<f32> }
fn carry(row: u32, p: vec3<f32>, rest: vec3<f32>) -> Belly {
    if wardrobe(row, BUILD).x <= 1.005 || wardrobe(row, IRIS).w > 0.5 { return Belly(p, vec2(0.0)); }
    let q = vec2(rest.x / 0.150, (rest.y - 1.105) / select(0.135, 0.165, rest.y < 1.105));
    let r = dot(q, q);
    let round = exp(-r * (0.55 + 0.75 * r));
    let front = ramp(0.05, -0.05, rest.z);
    let deep = 0.145 * round * front;
    let steep = -deep * (1.1 + 3.0 * r) * q / vec2(0.150, select(0.135, 0.165, rest.y < 1.105));
    return Belly(vec3(p.x * (1.0 + 0.24 * round), p.y, p.z - deep), steep);
}
fn veiled(row: u32) -> bool {
    let c = wardrobe(row, LONG_HAIR);
    return c.a > 0.0 && min(c.r, min(c.g, c.b)) > 0.8;
}

@vertex
fn vertex(v: Vertex) -> Varyings {
    var out: Varyings;
    let row = get_tag(v.instance);
    let part = v.rig.w;
    let kind = u32(v.normal.w * 16.0 + 0.5);
    let mine = own(row);
    let life = crowd[mine + 12u];
    let grip = crowd[mine + 13u];
    var tint = garment(row, part);
    let act = wardrobe(row, ACT);
    let form = wardrobe(row, SHAPE);
    let shaven = form.w > 0.5 && form.w < 1.5;
    if kind == BELT { tint = vec4(0.018, 0.018, 0.021, grip.w); }
    if (kind == VEIL && !veiled(row)) || (kind == STRAND && part == LONG_HAIR && veiled(row)) { tint.a = 0.0; }
    if shaven && part == HAIR { tint.a = 0.0; }
    // A hood or a scarf over the head covers the ears.
    if kind == EAR && wardrobe(row, RIGHT).w > 0.5 { tint.a = 0.0; }
    if kind == HAND {
        let glove = wardrobe(row, GLOVE);
        if glove.a > 0.0 { tint = vec4(glove.rgb, tint.a); }
    }
    if tint.a <= 0.0 {
        out.clip = vec4(2.0, 2.0, 2.0, 1.0);
        return out;
    }
    let side = sign(v.position.x);
    var n = v.normal.xyz;
    var rig = v.rig;
    if kind >= FACE && kind != BELT && kind < HULL { rig.x = HEAD; }
    if kind == BELT || kind == STRAP { rig.w = TOP; }
    var p = tailor(v.position, row, rig, v.swell.xyz, vec4(0.0), mine == OWN);
    if kind == STRAP { p += v.swell.xyz * wardrobe(row, BUILD).z * 0.3; }
    if kind == BELT || ((kind == 0u || kind == STRAP) && v.rig.x <= CHEST && part != SHIRT) {
        let round = carry(row, p, v.position);
        p = round.at;
        n = normalize(n + n.z * vec3(round.slope, 0.0));
    }
    if rig.x == HEAD && (kind == FACE || kind == EAR) {
        // The light goes with the shape of the face.
        let e = 0.004;
        let q = v.position;
        let here = visage(q, row);
        let dx = (visage(q + vec3(e, 0.0, 0.0), row) - here) / e;
        let dy = (visage(q + vec3(0.0, e, 0.0), row) - here) / e;
        let dz = (visage(q + vec3(0.0, 0.0, e), row) - here) / e;
        n = normalize(cross(dy, dz) * n.x + cross(dz, dx) * n.y + cross(dx, dy) * n.z);
    }
    if kind == HAND {
        let g = select(grip.y, grip.x, side > 0.0);
        p += v.bend.xyz * g;
        let c = cos(v.bend.w * g);
        let s = sin(v.bend.w * g);
        n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
    } else if kind == FACE || (kind == CAP && part == BEARD) {
        p += v.bend.xyz * life.x;
    } else if kind == STRAND || kind == CAP || kind == HULL {
        // A hat presses the hair flat, and a hood all of it.
        p += v.bend.xyz * 0.94 * max(f32(form.w > 1.5) * ramp(1.64, 1.672, v.position.y), wardrobe(row, RIGHT).w);
    }
    var at = p;
    var was = p;
    var pose: Bone;
    if part == DRAPE {
        let hung = drape(row, p, 0u);
        pose = hung.turn;
        at = hung.at;
        was = drape(row, p, PAST).at;
    } else {
        pose = skeleton(row, v.rig, side, 0u);
        at = move_point(pose, p);
        was = move_point(skeleton(row, v.rig, side, PAST), p);
    }
    n = rotate(pose, n);
    if kind == BELT {
        // Past shoulder and hip it runs straight to where the car holds it.
        // On the way it bulges over the hip.
        let bulge = n * 0.11 * v.mark.w * (1.0 - v.mark.w);
        at = mix(at, v.bend.xyz, v.mark.w) + bulge;
        was = mix(was, v.bend.xyz, v.mark.w) + bulge;
    }
    let world = (get_world_from_local(v.instance) * vec4(at, 1.0)).xyz;
    out.clip = position_world_to_clip(world);
    out.world = world;
    out.past = (get_previous_world_from_local(v.instance) * vec4(was, 1.0)).xyz;
    out.normal = mesh_normal_local_to_world(n, v.instance);
    out.rest = v.position;
    out.rest_normal = v.normal.xyz;
    out.mark = v.mark;
    // The belt is drawn across from the door to the buckle.
    if kind == BELT { out.mark.w = at.x - mix(0.66, 0.06, grip.w); }
    out.row = row;
    out.part = part;
    out.kind = kind;
    out.instance = v.instance;
    // Aboard, this frame is that of the car.
    out.color = vec4(tint.rgb, mix(1.0, min(1.0, 1.5 * shelter(at, normalize(n))), grip.z));
    out.flex = vec4(select(wardrobe(row, LEFT), wardrobe(row, RIGHT), side > 0.0).xyz, v.swell.w);
    // A lit screen, and its light on the face.
    out.glow = 0.0;
    if part == SCREEN { out.glow = act.w; } else if v.rig.x == HEAD || kind == FACE { out.glow = -act.w * ramp(-0.02, -0.09, v.position.z) * ramp(1.76, 1.6, v.position.y); }
    out.finish = finish(row, part);
    return out;
}

/// A soft line, 1 in its middle. `pow` may not take what is below 0.
fn bump(x: f32) -> f32 { return exp(-x * x); }

/// What a painted place looks like.
struct Look {
    color: vec3<f32>,
    rough: f32,
    /// Mirrors this much of the usual.
    shine: f32,
    glow: vec3<f32>,
    /// How much of the eye's own round shape to take instead of the normal.
    ball: f32,
    round: vec3<f32>,
}

/// Eyes, brows, lips, cheeks: places on the head at rest.
fn face(start: Look, at: vec3<f32>, n: vec3<f32>, mark: vec4<f32>, row: u32, pixel: f32, sky: f32) -> Look {
    var out = start;
    let life = crowd[own(row) + 12u];
    let world = crowd[0];
    let self_ = vec4(0.0, wardrobe(row, IRIS).xyz);
    let years = wardrobe(row, AGE);
    let female = years.w;
    let old = years.x;
    let skin = wardrobe(row, SKIN).rgb;
    let hair = wardrobe(row, HAIR).rgb;
    let u = abs(at.x);
    let side = select(-1.0, 1.0, at.x > 0.0);
    let front = step(at.z, -0.045);
    let grain = mist(at.xy * 900.0 + at.z * 500.0);
    // Blood near the skin: cheeks, tip of the nose, chin, ears.
    let cheek = (vec2(u, at.y) - vec2(0.043, 1.601)) * vec2(46.0, 56.0);
    let tip = (at - vec3(0.0, 1.599, -0.117)) * vec3(75.0, 85.0, 70.0);
    let chin = (at.xy - vec2(0.0, 1.535)) * vec2(60.0, 70.0);
    let blush = front * (0.85 * exp(-dot(cheek, cheek)) + 0.9 * exp(-dot(tip, tip)) + 0.3 * exp(-dot(chin, chin)));
    out.color *= mix(vec3(1.0), vec3(1.11, 0.86, 0.83), blush);
    out.color *= mix(vec3(1.0), vec3(1.03, 1.01, 0.93), ramp(1.665, 1.7, at.y) * front);
    // Thin skin round the eyes.
    let socket = vec2(u - 0.030, at.y - 1.6345) * vec2(48.0, 78.0);
    out.color *= mix(vec3(1.0), vec3(0.9, 0.8, 0.8), front * 0.45 * exp(-dot(socket, socket)));
    // The forehead and nose are a little oily.
    out.rough -= 0.09 * front * ramp(0.03, 0.0, u) * ramp(1.58, 1.6, at.y);
    // What a razor leaves, and hair shorn to the skin.
    let bare = (1.0 - female) * front * ramp(1.586, 1.573, at.y + 0.035 * ramp(0.02, 0.055, u) * -1.0) * ramp(1.5, 1.525, at.y);
    let form = wardrobe(row, SHAPE).w;
    let shorn = form > 0.5 && form < 1.5;
    // On top of an old head nothing is left to shave.
    let scalp = ramp(0.0, 0.35, mark.w + 0.12 * (grain - 0.5)) * select(0.35, mix(0.62, 0.16, old * ramp(1.67, 1.72, at.y)), shorn);
    let stubble = max(bare * 0.3, scalp) * (0.6 + 0.8 * step(0.45, mist(at.xy * 2300.0 + at.z * 2100.0)));
    out.color = mix(out.color, hair * 0.8 + skin * 0.1, saturate(stubble));
    if at.z > -0.03 { return out; }
    // ---- the years ----
    // Lines across the forehead, from nose to mouth, beside and below the eyes.
    let fine_ = ramp(0.0042, 0.0012, pixel);
    let sag = 0.004 * (u / 0.05) * (u / 0.05) + 0.0012 * sin(u * 120.0 + 1.0);
    let rows = (at.y - 1.681 + sag) / 0.0105;
    let crease = (fract(rows + 0.5) - 0.5) * 0.0105 / 0.0008;
    var lines = 0.5 * bump(crease) * step(-0.5, rows) * step(rows, 2.5) * ramp(0.05, 0.028, u);
    let reach = clamp((1.598 - at.y) / 0.038, 0.0, 1.0);
    let fold_x = mix(0.0175, 0.0335, reach) + 0.003 * sin(reach * 3.14159);
    let beside_ = (u - fold_x) / (0.0011 + 0.0009 * reach);
    lines += 0.85 * bump(beside_) * ramp(1.603, 1.595, at.y) * ramp(1.553, 1.565, at.y);
    let crow = vec2(u - 0.0475, at.y - 1.637);
    let turned = atan2(crow.y, crow.x);
    lines += 0.55 * bump((fract(turned / 0.42 + 0.5) - 0.5) * 0.42 * length(crow) / 0.0007) * ramp(0.001, 0.005, crow.x) * ramp(0.019, 0.009, crow.x) * step(abs(turned), 1.0);
    let bag = (at.y - 1.6265 + 9.0 * (u - 0.031) * (u - 0.031)) / 0.0011;
    lines += 0.6 * bump(bag) * ramp(0.017, 0.009, abs(u - 0.031));
    // Even the young have a trace of the fold and the bag.
    let worn = (0.06 + 0.8 * old) * fine_;
    out.color *= mix(vec3(1.0), vec3(0.66, 0.55, 0.53), saturate(lines * worn));
    // Freckles for some, spots for the old.
    let spots = mist(at.xy * 330.0 + at.z * 210.0);
    let some = 0.6 * step(0.9, fract(self_.y * 91.7 + skin.g * 37.3)) * ramp(0.25, 0.45, skin.g);
    out.color *= mix(vec3(1.0), vec3(0.80, 0.66, 0.56), fine_ * max(some * ramp(0.62, 0.85, spots) * exp(-dot(cheek, cheek) * 0.35), ramp(0.55, 1.0, old) * 0.6 * ramp(0.80, 0.92, mist(at.xy * 150.0 + at.z * 90.0))));

    // ---- brows ----
    let way = (u - 0.0095) / 0.0405;
    if way > -0.1 && way < 1.1 && abs(at.y - 1.657) < 0.014 {
        let middle = 1.6535 + 0.0078 * sin(way * 2.3) - 0.0032 * way * way;
        let thick = mix(0.0032, 0.0028, female) * (0.45 + 1.1 * ramp(1.15, 0.25, way)) * ramp(-0.08, 0.1, way) * ramp(1.08, 0.72, way);
        let off = (at.y - middle) / max(thick, 1e-4);
        let hairs = mist(vec2(u * 0.9 + (at.y - middle) * mix(-0.9, 0.9, saturate(way * 2.0)), 3.0) * vec2(1900.0, 1.0) + vec2(0.0, off * 0.8));
        let cover = ramp(1.25, 0.35, abs(off) + 0.55 * (hairs - 0.5)) * mix(0.62 + 0.38 * hairs, 0.8, ramp(0.0004, 0.0012, pixel));
        out.color = mix(out.color, mix(hair, vec3(0.05, 0.028, 0.02), 0.45 - 0.25 * years.z) * 0.62, cover * mix(0.95, 0.85, female));
        out.rough = mix(out.rough, 0.6, cover);
    }

    // ---- eyes ----
    let ex = u - 0.031;
    let ey = at.y - 1.638;
    let t = ex / 0.0152;
    if abs(t) < 1.6 && abs(ey) < 0.0175 {
        let arch = pow(max(0.0, 1.0 - t * t), 0.72);
        let tilt = 0.0009 * t;
        let wide = 0.0066 * arch * (1.0 - 0.08 * t) + tilt;
        let low = -0.0046 * arch * (1.0 + 0.12 * t) + tilt;
        // The lid follows a look up or down, and comes down to blink.
        let top = mix(wide + 0.0032 * life.w * arch, low + 0.0002, life.y);
        let soft = max(pixel * 0.75, 0.00018);
        let within = 1.0 - smoothstep(0.97, 1.02, abs(t));
        let open = smoothstep(-soft, soft, min(top - ey, ey - low)) * within;
        let over = ey - top;
        let lash = mix(hair, vec3(0.012, 0.008, 0.007), 0.85) * 0.5;
        // The fold over the lid, its shine, and its shade for some.
        let fold = (ey - wide - 0.0036 * (0.35 + 0.65 * arch)) / 0.0009;
        out.color *= 1.0 - 0.42 * exp(-fold * fold) * ramp(1.35, 0.8, abs(t)) * (1.0 - 0.6 * life.y);
        let lid = ramp(0.0045, 0.002, over) * step(0.0, over) * ramp(1.2, 0.9, abs(t));
        out.color *= mix(vec3(1.0), vec3(0.84, 0.72, 0.72), lid * mix(0.35, 0.85, female));
        // Eyeball.
        let gaze = vec2(-life.z * side, life.w) * 0.0108;
        let q = vec2(ex, ey - 0.0006) - gaze;
        let r = length(q);
        let size = 0.0061;
        let angle = atan2(q.y, q.x);
        let sharp = max(pixel, 0.00022);
        let disc = 1.0 - smoothstep(size - sharp, size + sharp, r);
        let pupil = 1.0 - smoothstep(-sharp, sharp, r - mix(0.0021, 0.0029, world.w));
        let rays = mist(vec2(angle * 9.0, r * 260.0)) * 0.6 + mist(vec2(angle * 23.0, r * 90.0)) * 0.5;
        var iris = self_.yzw * (0.62 + 0.95 * rays);
        // The one in the next seat is looked in the eye.
        let star = f32(own(row) == OWN);
        iris = mix(iris, self_.yzw * mix(vec3(1.9, 1.5, 1.0), vec3(2.1, 1.7, 1.1), star) + mix(0.004, 0.01, star), mix(0.45, 0.55, star) * ramp(0.0046, 0.0028, r));
        iris *= 1.0 - 0.82 * ramp(0.0046, 0.0061, r);
        // Light falls in from above and gathers at the far side.
        iris *= 0.8 + 0.75 * ramp(0.002, -0.004, q.y);
        var white = mix(mix(vec3(0.42, 0.385, 0.36), vec3(0.47, 0.43, 0.40), star), vec3(0.40, 0.21, 0.18), 0.75 * ramp(0.72, 1.0, abs(t)));
        white *= 1.0 - 0.3 * ramp(0.25, 0.95, abs(t));
        var ball = mix(mix(white, iris, disc), vec3(0.003), disc * pupil);
        ball *= mix(0.34, 1.0, smoothstep(0.0, 0.0036, top - ey)) * mix(0.72, 1.0, smoothstep(0.0, 0.0012, ey - low));
        // The moist edge of the lower lid.
        let brim = bump((ey - low) / 0.0006) * within * (1.0 - life.y);
        out.color = mix(out.color, ball, open);
        out.color = mix(out.color, skin * vec3(0.95, 0.68, 0.64), 0.6 * brim);
        let glint = ramp(0.0011 + sharp, 0.0005, length(q - vec2(-0.0017 * side, 0.0021))) + 0.35 * ramp(0.0009 + sharp, 0.0003, length(q - vec2(0.0019 * side, -0.0020)));
        out.glow = vec3(0.92, 0.97, 1.0) * glint * open * world.y * 0.62 * (0.35 + 0.65 * sky);
        out.rough = mix(out.rough, 0.13, open);
        // Too small to tell, a mirrored sky would only bleach it.
        let close = max(star, ramp(0.0016, 0.0006, pixel));
        out.glow *= close;
        out.shine = mix(out.shine, mix(0.35, 1.15, close), open);
        out.ball = open;
        out.round = normalize(vec3(side * ex / 0.0165, ey / 0.0155, -1.0) - vec3(side * q.x, q.y, 0.0) * disc * 28.0);
        // Lashes: a dark rim, and hairs that sweep out of it.
        let rim = mix(0.0007, 0.00115, female) * (0.55 + 0.45 * ramp(-1.0, 0.9, t));
        let edge = ramp(rim + soft, rim * 0.4, abs(over - rim * 0.35)) * ramp(1.16, 1.0, abs(t));
        let sweep = (ex - over * 0.75 * t) / 0.00095;
        let each = ramp(0.5, 0.12, abs(fract(sweep) - 0.5) * 1.3 + 0.25 * saturate(over / 0.0045));
        let reach = mix(0.0022, 0.0046, female) * (0.6 + 0.55 * ramp(-0.8, 0.9, t)) * (0.75 + 0.5 * hash(vec2(floor(sweep), 4.0)));
        let hairs = step(0.0, over) * ramp(reach, reach * 0.35, over) * mix(each, 0.4, ramp(0.0003, 0.0007, pixel)) * ramp(1.25, 1.0, abs(t));
        let under = bump((ey - low + 0.0006) / 0.0006) * ramp(1.1, 0.9, abs(t)) * mix(0.28, 0.45, female);
        let dark = saturate(max(edge * 0.94, hairs * mix(0.4, 0.8, female)) + under * (1.0 - brim));
        out.color = mix(out.color, lash, dark);
        out.glow *= 1.0 - dark;
        out.ball *= 1.0 - dark;
    }

    // ---- lips ----
    let k = u / 0.0238;
    let line = SEAM + 3.0 * u * u;
    let inside = mark.z * step(0.02, mark.x) * step(mark.x, 0.985) * ramp(0.01, 0.06, life.x);
    if k < 1.25 && abs(at.y - SEAM) < 0.014 {
        let shape = pow(max(0.0, 1.0 - k * k), 0.62);
        let bow = 0.0012 * bump(u / 0.0026) - 0.0007 * bump((u - 0.0055) / 0.003);
        let high = line + mix(0.0056, 0.0066, female) * shape - bow;
        let deep = line - mix(0.0074, 0.0088, female) * shape;
        let soft = mix(0.0012, 0.0006, female) + pixel;
        let cover = smoothstep(-soft, soft, min(high - at.y, at.y - deep)) * step(k, 1.0);
        // Lipstick is a red with blue in it. Bare lips are brown, and close to the
        // skin: any darker and the glare on the windscreen turns them purple.
        let paint = wardrobe(row, LIPS).rgb;
        let bare = select(0.7, 0.15, paint.b > paint.g);
        let lip = mix(paint, skin * vec3(0.90, 0.60, 0.53), mix(0.55, bare, female));
        let creases = mist(vec2(at.x * 900.0, at.y * 120.0));
        out.color = mix(out.color, lip * (0.84 + 0.26 * creases), cover * 0.92);
        out.rough = mix(out.rough, mix(0.44, 0.33, female) + 0.1 * creases, cover);
        out.shine = mix(out.shine, 1.05, cover);
        let crack = (at.y - line) / (0.0007 + pixel * 0.5);
        out.color *= 1.0 - 0.72 * exp(-crack * crack) * ramp(1.16, 0.95, k) * (1.0 - inside);
        // The corner of the mouth.
        let corner = vec2(k - 1.03, (at.y - line) / 0.004) * vec2(9.0, 1.3);
        out.color *= 1.0 - 0.3 * exp(-dot(corner, corner));
    }
    if inside > 0.0 {
        let across = abs(fract(at.x / 0.0074) - 0.5) * 2.0;
        // The biting edge of the upper teeth, a little round on each.
        let edge = 0.30 - 0.05 * across * across - 0.10 * k * k;
        let teeth = ramp(edge + 0.05, edge, mark.x) * ramp(0.03, 0.07, mark.x) * ramp(0.9, 0.6, k);
        // Seen from the side, most of an open mouth is the wet inside of the
        // lower lip.
        let tongue = ramp(0.5, 0.8, mark.x);
        var hollow = mix(vec3(0.06, 0.014, 0.010), vec3(0.40, 0.13, 0.10), tongue * 0.9);
        hollow = mix(hollow, vec3(0.42, 0.385, 0.32) * (1.0 - 0.7 * ramp(0.78, 1.0, across)) * (1.0 - 0.75 * k) * ramp(0.02, 0.16, mark.x), teeth);
        out.color = mix(out.color, hollow, inside);
        out.rough = mix(out.rough, 0.35, inside);
        out.shine = mix(out.shine, 0.5, inside);
    }
    // Nostrils.
    let hole = vec2((u - 0.0063) / 0.0036, (at.z + 0.1065) / 0.0062);
    out.color *= 1.0 - 0.86 * ramp(1.15, 0.45, length(hole)) * ramp(-0.2, -0.55, n.y) * ramp(1.586, 1.588, at.y) * ramp(1.597, 1.594, at.y);
    return out;
}

@fragment
fn fragment(in: Varyings) -> FragmentOutput {
    let at = in.rest;
    let dx = dpdx(at);
    let dy = dpdy(at);
    let world_dx = dpdx(in.world);
    let world_dy = dpdy(in.world);
    let mark_x = dpdx(in.mark.xy);
    let mark_y = dpdy(in.mark.xy);
    let garb = alike(in.part);
    let kind = in.kind;
    let beard = in.part == BEARD;
    let pixel = 0.5 * (length(world_dx) + length(world_dy));
    let mine = own(in.row);
    let world = vec4(crowd[mine + 14u].x, crowd[0].yzw);
    let luck = sieve(in.clip.xy);
    @if(LOOSE) { if luck > world.x { discard; } }

    let layer = i32(in.finish.x + 0.5);
    let skin = f32(layer == 0);
    let hair = f32(layer == 1);
    let fabric = soaks(layer);
    var sky = in.color.a;
    var n = normalize(in.normal);
    let to_eye = normalize(view.world_position - in.world);
    if (kind == STRAND || kind == BELT || kind == VEIL) && dot(n, to_eye) < 0.0 { n = -n; }
    let smooth_n = select(n, -n, dot(n, to_eye) < 0.0);
    // Turns a slope along the standing body into one of the posed surface.
    let a = cross(world_dy, n);
    let b = cross(n, world_dx);
    let det = dot(world_dx, a);
    let over = sign(det) / max(1e-10, abs(det));

    var style = vec4(0.0);
    if garb == TOP || garb == SLEEVE || garb == TROUSERS || garb == DRAPE {
        style = wardrobe(in.row, STYLE);
        if garb == DRAPE && style.w > 0.5 { style = vec4(0.0, style.y, 0.0, style.w); }
    }
    var look = Look(in.color.rgb * mix(in.flex.w, 1.0, 0.8 * skin), in.finish.y, 1.0, vec3(0.0), 0.0, vec3(0.0));
    var relief = vec3(0.0);
    if kind == STRAND || kind == CAP || kind == BUN || kind == VEIL || kind == BELT {
        var across = in.mark.x;
        var tilt = vec2(0.0);
        if kind == STRAND {
            // A dozen hairs to a lock, each with its own length.
            let count = 11.0;
            let sway = 0.35 * sin(in.mark.y * 9.0 + in.mark.z * 40.0) * in.mark.y;
            let q = (across * 0.5 + 0.5) * count + sway;
            let wide = max(abs(mark_x.x) + abs(mark_y.x), 1e-5) * 0.5 * count;
            let id = hash(vec2(floor(q), in.mark.z * 91.0 + 7.0));
            let f = fract(q) - 0.5;
            let half = mix(0.62, 0.16, pow(in.mark.y, 1.6)) * ramp(1.0, 0.86, in.mark.y + 0.3 * id * in.mark.y);
            let hairs = (1.0 - smoothstep(half - 0.5 * wide, half + 0.5 * wide, abs(f)));
            var cover = mix(hairs, saturate(half * 1.7), smoothstep(0.6, 1.4, wide));
            cover *= ramp(0.0, 0.07, in.mark.y) * ramp(1.04, 0.85, abs(across));
            @if(LOOSE) { if cover < luck * 0.94 + 0.03 { discard; } }
            let seen = 1.0 - smoothstep(0.4, 1.2, wide);
            look.color = mix(look.color, vec3(0.42, 0.405, 0.38), wardrobe(in.row, AGE).z * step(0.45, fract(id * 7.31)));
            look.color *= mix(1.0, 0.66 + 0.66 * id, 0.4 + 0.6 * seen) * (1.0 + 0.14 * in.mark.y) * (0.85 + 0.3 * (in.mark.z * 0.5 + 0.5));
            look.color *= mix(1.0, 0.7 + 0.3 * (1.0 - smoothstep(0.1, 0.5, abs(f))), seen);
            tilt = vec2(f * 1.5 * seen + across * 0.25, (id - 0.5) * 0.5);
            look.rough = 0.44 + 0.12 * id;
        } else if kind == CAP || kind == BUN {
            // Hair close to the head runs back and down.
            let about = atan2(at.x, -at.z);
            var run = vec2(about * 170.0 + 5.0 * sin(at.y * 60.0 + about * 3.0), at.y * 34.0 + 2.0 * about);
            if kind == BUN { run = vec2((in.mark.x * 3.0 + in.mark.y * 1.3) * 26.0, in.mark.x * 7.0); }
            if !beard && wardrobe(in.row, TIED_HAIR).a > 0.0 {
                // Combed back: every hair runs to the knot.
                run = vec2(atan2(at.x, at.y - 1.645) * 120.0 + 3.0 * sin(at.z * 45.0), at.z * 26.0);
            }
            let parted = !beard && wardrobe(in.row, AGE).w > 0.5 && wardrobe(in.row, LONG_HAIR).a > 0.0 && !veiled(in.row);
            if parted {
                // From the parting down to both sides, and a little back.
                let down = abs(atan2(at.x + 0.018, at.y - 1.62));
                run = vec2(at.z * 190.0 - down * 11.0 + 2.0 * sin(down * 5.0), down * 5.0 + 20.0 * step(at.x, -0.018));
            }
            if beard { run = vec2(about * 130.0 + 4.0 * sin(at.y * 210.0), at.y * 260.0 + about * 30.0); }
            let strand = mist(run);
            let fine = mist(run * vec2(2.3, 1.0) + 17.0);
            var edge = in.mark.x - (0.25 + 0.5 * strand) * select(0.5, 0.75, beard);
            if parted { edge = in.mark.x - 0.5 * mist(vec2(run.x * 0.5, run.y * 6.0)); }
            if beard { edge = min(edge, shaved(at, wardrobe(in.row, AGE).y)); }
            @if(LOOSE) { if kind == CAP && smoothstep(-0.2, 0.25, edge) < luck * 0.9 + 0.05 { discard; } }
            let seen = 1.0 - smoothstep(0.0008, 0.003, pixel);
            look.color *= mix(0.9, 0.55 + 0.5 * strand + 0.3 * fine, seen);
            look.rough = 0.5 + 0.15 * fine;
            relief = vec3(strand - 0.5, 0.0, fine - 0.5) * 0.35 * seen;
        } else if kind == VEIL {
            // Net: half of it lets the eye through.
            let hem = ramp(0.955, 0.965, in.mark.y) + ramp(0.955, 0.965, abs(in.mark.x));
            @if(LOOSE) { if luck > 0.5 + 0.3 * ramp(0.12, 0.0, in.mark.y) + hem { discard; } }
            look.rough = 0.85;
            look.shine = 0.4;
        } else {
            // The belt: ribs along it, sewn edges.
            @if(LOOSE) { if in.mark.w < 0.0 { discard; } }
            let rib = abs(fract(across * 9.0) - 0.5) * 2.0;
            look.color *= 0.8 + 0.4 * rib;
            look.color *= 1.0 - 0.35 * ramp(0.05, 0.02, abs(abs(across) - 0.84));
            look.rough = 0.62;
            look.shine = 0.8;
        }
        if tilt.x != 0.0 || tilt.y != 0.0 {
            let g = (mark_x.x * a + mark_y.x * b) * over;
            let h = (mark_x.y * a + mark_y.y * b) * over;
            n = normalize(n - g / max(length(g), 1e-5) * tilt.x - h / max(length(h), 1e-5) * tilt.y);
        }
    } else if kind == HULL {
        let hairs = mane(look.color, at, in.rest_normal, in.row, pixel);
        // Single hairs end at the hairline, each at its own place.
        let edge = in.mark.x - 0.42 * hairs.strand;
        @if(LOOSE) { if smoothstep(-0.16, 0.12, edge) < luck * 0.92 + 0.04 { discard; } }
        look.color = hairs.color;
        look.rough = 0.46 + 0.12 * hairs.strand;
        relief = vec3(hairs.tilt.x, 0.0, hairs.tilt.y) * 0.5;
    } else if fabric > 0.0 || garb == TOP || garb == SLEEVE || garb == DRAPE {
        look.color = paint(look.color, in.row, garb, at, in.rest_normal, abs(dx) + abs(dy), style);
    }
    if (garb == HAT || garb == FOLD) && wardrobe(in.row, FOLD).a > 0.0 { look.color *= ribs(at, pixel); }
    if kind == STRAP { look.color *= 1.0 - 0.3 * bump((abs(in.mark.x) - 0.78) / 0.07) * ramp(0.004, 0.0015, pixel); }
    if garb == TOP {
        let sewn = lapels(look.color, in.row, at, style, in.flex.w, pixel);
        look.color = sewn.rgb;
        relief.x += sewn.w;
    }
    @if(LOOSE) { if (garb == GLASSES && at.z < -0.09) || garb == LENS {
        // A wire rim with glass in it, which is half there.
        let r = length((vec2(abs(at.x), at.y) - vec2(0.036, 1.638)) / vec2(0.031, 0.022));
        if garb == GLASSES && abs(at.x) > 0.0085 && r < 0.86 { discard; }
        if garb == LENS && (r > 0.9 || (luck > 0.42 && mine == OWN)) { discard; }
    } }

    // ---- cloth, pores and hide, from the street's own pictures ----
    let scale = vec3(1.0, 1.0 - 0.72 * hair, 1.0) * repeats(layer);
    let cut = at * scale;
    var w = in.rest_normal * in.rest_normal;
    w = w * w / max(1e-8, dot(w, w));
    let mx = textureSampleGrad(cloths, cloth_sampler, cut.zy, layer, dx.zy * scale.zy, dy.zy * scale.zy);
    let my = textureSampleGrad(cloths, cloth_sampler, cut.xz, layer, dx.xz * scale.xz, dy.xz * scale.xz);
    let mz = textureSampleGrad(cloths, cloth_sampler, cut.xy, layer, dx.xy * scale.xy, dy.xy * scale.xy);
    let ink = mx.ba * w.x + my.ba * w.y + mz.ba * w.z - 0.5;
    look.color *= 1.0 + ink.y * mix(0.57, 0.3, hair);
    look.rough += 0.26 * ink.x;
    let gx = (mx.rg * 2.0 - 1.0) * w.x;
    let gy = (my.rg * 2.0 - 1.0) * w.y;
    let gz = (mz.rg * 2.0 - 1.0) * w.z;
    relief += vec3(gy.x + gz.x, gx.y + gz.y, gx.x + gy.y) * in.finish.w * (1.0 - 0.5 * hair - 0.35 * fabric);

    if garb == TOP || garb == SLEEVE || garb == TROUSERS || garb == CUFF || garb == COLLAR || garb == LAPEL {
        let crease = folds(at, garb, in.flex.xyz, pixel);
        relief -= crease.xyz;
        look.color *= 1.0 + crease.w;
        // Seams: round the arm, down the flank, and the turned hem.
        let u = abs(at.x);
        let plain = f32(style.z != 1.0);
        if garb == TOP && u > 0.1 {
            let arm = u - (0.158 - 0.35 * max(0.0, 1.4 - at.y) + 0.9 * max(0.0, at.y - 1.425)) ;
            let near = ramp(1.335, 1.35, at.y) * plain;
            let seam = arm / (0.0011 + pixel * 0.5);
            look.color *= 1.0 - 0.34 * exp(-seam * seam) * near * ramp(0.006, 0.002, pixel);
            relief.x -= sign(at.x) * 0.5 * seam * exp(-seam * seam) * near * ramp(0.004, 0.001, pixel);
        }
        // Knitted ribs at waist and wrist.
        if style.z == 0.0 && i32(style.x + 0.5) == 0 && i32(style.y + 0.5) != 2 {
            let ribbed = select(0.0, ramp(0.945, 0.94, at.y), garb == TOP) + select(0.0, ramp(0.9, 0.895, at.y), garb == SLEEVE);
            let about = select(atan2(at.x, -at.z) * 0.16, atan2(u - 0.213, -at.z - 0.054) * 0.04, garb == SLEEVE);
            let wave = about * 1250.0;
            let seen = ribbed * ramp(0.0022, 0.0008, pixel);
            look.color *= 1.0 - 0.24 * seen * (0.5 - 0.5 * cos(wave));
            relief += vec3(-at.z, 0.0, at.x) * seen * sin(wave) * 2.2;
            look.color *= 1.0 - 0.3 * ribbed * ramp(0.0012 + pixel, 0.0, abs(at.y - select(0.94, 0.895, garb == SLEEVE)));
        }
    }
    if kind == FACE {
        look = face(look, at, in.rest_normal, in.mark, in.row, pixel, sky);
    } else if kind == EAR {
        look.color *= vec3(1.06, 0.84, 0.8);
    } else if kind == HAND {
        // Knuckles, creases, and nails.
        let back = in.mark.z;
        let joints = bump((in.mark.w - 0.47) / 0.045) + 0.8 * bump((in.mark.w - 0.77) / 0.035);
        look.color *= mix(vec3(1.0), vec3(1.05, 0.83, 0.79), saturate(0.55 * joints * step(0.01, in.mark.w) + 0.6 * ramp(0.8, 1.0, in.mark.w)));
        let lines = sin(in.mark.w * 210.0) * joints * ramp(0.0014, 0.0004, pixel);
        look.color *= 1.0 - 0.1 * max(0.0, lines) * ramp(0.1, 0.5, abs(back));
        relief.y += lines * 0.16;
        let soft = 0.06 + pixel * 90.0;
        let v = in.mark.y;
        let long = min(ramp(-0.02 - soft, soft, v - 0.16 * in.mark.x * in.mark.x), ramp(1.0, 0.9, v));
        let nail = f32(wardrobe(in.row, GLOVE).a <= 0.0) * long * ramp(0.86, 0.86 - soft, abs(in.mark.x)) * ramp(0.1, 0.35, back);
        let female = wardrobe(in.row, AGE).w;
        let polish = mix(look.color * vec3(1.12, 0.98, 0.95) + 0.03, wardrobe(in.row, LIPS).rgb * 1.05, female * 0.9);
        let rim = long * ramp(1.02, 0.9, abs(in.mark.x)) * ramp(0.1, 0.35, back) * (1.0 - nail);
        look.color *= 1.0 - 0.3 * rim;
        look.color = mix(look.color, mix(polish, vec3(0.62, 0.56, 0.5), ramp(0.86, 0.9, v) * (1.0 - female)), nail * 0.9);
        look.rough = mix(look.rough, 0.24, nail);
        // Veins and tendons show a little on the back of the hand.
        look.color *= 1.0 - 0.05 * mist(at.zy * vec2(90.0, 30.0)) * ramp(0.0, 0.5, in.rest_normal.x * sign(at.x));
    }

    if mine != OWN { look.color = cool(look.color, max(skin, 0.6 * hair) * (1.0 - look.ball)); }
    let damp = crowd[0].x * wardrobe(in.row, WEATHER).x * (0.94 * fabric + 0.64 * hair) * ramp(0.2, 0.9, sky);
    look.color *= 1.0 - 0.42 * damp;
    let rough = clamp(look.rough - 0.2 * damp, 0.09, 1.0);

    let slope = (dot(relief, dx) * a + dot(relief, dy) * b) * over;
    n = normalize(n + slope * min(1.0, 0.62 * inverseSqrt(max(1e-8, dot(slope, slope)))));
    if kind == FACE {
        // Light spreads under the skin and evens out small hollows.
        let round = normalize((at - vec3(0.0, 1.615, -0.02)) * vec3(1.0, 0.8, 1.0));
        let head = limb(in.row, HEAD, 0u);
        n = normalize(mix(n, normalize(mesh_normal_local_to_world(rotate(head, round), in.instance)), 0.3));
    }
    if look.ball > 0.0 {
        let head = limb(in.row, HEAD, 0u);
        n = normalize(mix(n, normalize(mesh_normal_local_to_world(rotate(head, look.round), in.instance)), look.ball));
    }
    // Stitched channels of a padded jacket catch light in rows.
    if style.z == 1.0 && (garb == TOP || garb == SLEEVE) {
        let line = (at.y + select(0.0, 0.02, garb == SLEEVE)) / 0.066;
        let puff = fract(line) - 0.5;
        let detail = 1.0 - smoothstep(0.16, 0.5, (abs(dx.y) + abs(dy.y)) / 0.066);
        n = normalize(n + vec3(0.0, 1.0, 0.0) * puff * 1.15 * detail);
        look.color *= 1.0 - 0.42 * detail * smoothstep(0.4, 0.5, abs(puff));
    }
    let facing = dot(n, to_eye);
    if facing < 0.06 { n = normalize(n + to_eye * (0.06 - facing)); }
    // No cloth is as white as paint, and skin in the low sun would burn out.
    let light = dot(look.color, vec3(0.3, 0.55, 0.15));
    look.color *= mix(vec3(1.0), vec3(0.78, 0.70, 0.66), skin * ramp(0.12, 0.45, light) * (1.0 - look.ball));
    look.color *= mix(1.0, 0.56, ramp(0.2, 0.9, light) * (1.0 - look.ball));
    // The little sky that gets in is not that blue: seats, roof and skin
    // throw it about.
    look.color *= mix(mix(vec3(1.12, 1.0, 0.84), vec3(1.05, 1.04, 0.97), skin), vec3(1.0), ramp(0.2, 0.95, sky));

    var pbr = pbr_input_new();
    pbr.flags = MESH_FLAGS_SHADOW_RECEIVER_BIT;
    pbr.frag_coord = in.clip;
    pbr.world_position = vec4(in.world, 1.0);
    pbr.world_normal = n;
    pbr.N = n;
    pbr.V = to_eye;
    pbr.material.base_color = vec4(clamp(look.color, vec3(0.0), vec3(1.0)), 1.0);
    // Light that has been under the skin comes out red.
    // Seats, panels and shirt throw light back at who sits there, and by night
    // the dials do. None of it would reach a face from the sky alone.
    let aboard = crowd[mine + 13u].z;
    let ahead = 0.5 + 0.5 * dot(in.rest_normal, vec3(0.0, -0.35, -0.94));
    let fill = aboard * ramp(0.98, 0.55, sky) * (1.0 - 0.6 * look.ball) * mix(vec3(0.17, 0.155, 0.14) * world.y, vec3(0.16, 0.135, 0.10) * ahead * ahead, world.w);
    pbr.material.emissive = vec4(look.glow + max(in.glow, 0.0) * vec3(0.34, 0.44, 0.58) + look.color * (max(-in.glow, 0.0) * vec3(0.055, 0.075, 0.105) + fill + bounce(n, 1.0 - aboard, max(skin, 0.7 * hair) * (1.0 - look.ball)) + skin * (1.0 - look.ball) * vec3(0.04, 0.012, 0.006) * world.y * sky), 0.0);
    pbr.material.perceptual_roughness = rough;
    pbr.material.metallic = in.finish.z;
    pbr.diffuse_occlusion = vec3(sky);
    pbr.material.reflectance = vec3(0.5 * look.shine * sqrt((1.0 - 0.36 * skin - 0.51 * fabric - 0.3 * hair) * sky));

    var out: FragmentOutput;
    out.deferred = deferred_gbuffer_from_pbr_input(pbr);
    out.deferred_lighting_pass_id = pbr.material.deferred_lighting_pass_id;
    @if(NORMAL_PREPASS) { out.normal = vec4(smooth_n * 0.5 + vec3(0.5), 1.0); }
    @if(MOTION_VECTOR_PREPASS) { out.motion_vector = calculate_motion_vector(vec4(in.world, 1.0), vec4(in.past, 1.0)); }
    return out;
}
