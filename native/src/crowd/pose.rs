//! Where every joint is. From src/people/{ensemble,gestures,rider,dodge}.ts.
//! Bones move points from the neutral standing pose: feet at 0, facing -Z.
use bevy::math::{Affine3A, EulerRot, Mat3, Mat3A, Quat, Vec3, Vec3A};
use std::f32::consts::{PI, TAU};
use zuta_sim::{
    figure::{Activity, Dodge, Figure, Hold},
    look::Fabric,
    people::dodge::{blend, stance_at},
};

pub const BONES: usize = 13;
pub type Bones = [Affine3A; BONES];
pub const HIPS: usize = 0;
pub const CHEST: usize = 1;
pub const HEAD: usize = 2;
pub const L_THIGH: usize = 3;
pub const L_FOOT: usize = 5;
pub const R_THIGH: usize = 6;
pub const R_FOOT: usize = 8;
pub const L_BICEP: usize = 9;
pub const R_BICEP: usize = 11;

/// Heights of the joints.
const HIP: f32 = 0.938;
const KNEE: f32 = 0.51;
const ANKLE: f32 = 0.089;
pub const CRANK_Y: f32 = 0.30;
pub const CRANK_Z: f32 = 0.104;
pub const CRANK: f32 = 0.17;

fn mix(a: f32, b: f32, t: f32) -> f32 { a + (b - a) * t }
pub fn smooth(a: f32, b: f32, v: f32) -> f32 {
    let t = ((v - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn ease(v: f64) -> f32 { smooth(0., 1., v as f32) }
/// `Euler(x, y, z, 'YXZ')` of three.js.
pub fn euler(x: f32, y: f32, z: f32) -> Quat { Quat::from_euler(EulerRot::YXZ, y, x, z) }
/// Half the distance between hip and shoulder joints.
fn thigh_x(female: bool) -> f32 { if female { 0.088 } else { 0.082 } }
fn arm_x(female: bool) -> f32 { if female { 0.205 } else { 0.221 } }

/// Turn the bone about its joint and put that joint at `at`.
fn bind(turn: Quat, joint: Vec3, at: Vec3) -> Affine3A {
    let m = Mat3A::from_quat(turn);
    Affine3A { matrix3: m, translation: Vec3A::from(at) - m * Vec3A::from(joint) }
}
/// The same, for a joint that hangs on another bone.
fn hang(m: &mut Bones, k: usize, parent: usize, joint: Vec3, turn: Quat) {
    m[k] = bind(turn, joint, m[parent].transform_point3(joint));
}

/// How one figure stands: its bones, and what a leap does to the whole body.
#[derive(Clone, Copy, Default)]
pub struct Pose { pub bones: Bones, pub pitch: f32, pub rise: f32, pub shift: f32 }

pub fn pose(a: &Figure, clock: f64) -> Pose {
    let mut p = Pose::default();
    if a.delivery.is_some() || a.fall.is_some() { rider(&mut p.bones, a, clock) }
    else if let Some(d) = a.dodge { dodge(&mut p, a, d, clock) }
    else { walk(&mut p.bones, a, clock) }
    p
}

fn leg(m: &mut Bones, s: f32, female: bool, t: f32, pace: f32, step: f32, slope: f32) {
    const L1: f32 = HIP - KNEE;
    const L2: f32 = KNEE - ANKLE;
    let (k, x) = (if s < 0. { L_THIGH } else { R_THIGH }, s * thigh_x(female));
    let hip = m[HIPS].transform_point3(Vec3::new(x, HIP, 0.));
    let r = ((t - 0.55) / 0.45).clamp(0., 1.);
    // During stance, ankle velocity cancels the forward travel of the root.
    // During swing, the toe clears the ground and the heel reaches forward.
    let forward = (if t < 0.55 { t - 0.25 } else { 0.30 - 0.55 * smooth(0., 0.97, r) }) * step * pace;
    let pitch = pace * (0.225 * (1. - smooth(0., 0.13, t)) - 0.59 * smooth(0.36, 0.57, t) + 0.82 * smooth(0.66, 0.96, t));
    let lift = pace * ((0.072 * pitch.sin()).max(-0.193 * pitch.sin()) + 0.107 * (PI * r).sin());
    let foot_y = ANKLE + lift - forward * slope;
    let target_x = x * (1. - 0.24 * pace);
    let (vertical, side, dz) = (hip.y - foot_y, target_x - hip.x, hip.z - forward);
    let d = Vec3::new(vertical, side, dz).length().min(L1 + L2 - 0.0001).max(0.36);
    let (phi, tilt) = (dz.atan2(vertical), side.atan2(vertical));
    let upper = phi + ((L1 * L1 + d * d - L2 * L2) / (2. * L1 * d)).clamp(-1., 1.).acos();
    let lower = phi - ((L2 * L2 + d * d - L1 * L1) / (2. * L2 * d)).clamp(-1., 1.).acos();
    m[k] = bind(euler(upper, 0., tilt), Vec3::new(x, HIP, 0.), hip);
    hang(m, k + 1, k, Vec3::new(x, KNEE, 0.), euler(lower, 0., tilt));
    hang(m, k + 2, k + 1, Vec3::new(x, ANKLE, 0.), euler(pitch + slope, -s * 0.055, 0.));
}

fn walk(m: &mut Bones, a: &Figure, clock: f64) {
    let look = &*a.look;
    let p = (a.pace as f32 / 1.07).clamp(0., 1.);
    let t = (a.phase - a.phase.floor()) as f32;
    let v = t * TAU;
    let (cycle, beat) = (v.cos() * p, v.sin() * p);
    let alarm = (a.alarm as f32).clamp(0., 1.);
    let run = ((a.pace as f32 - 1.5) / 1.2).clamp(0., 1.);
    let idle = (clock * 1.82 + look.seed * 0.011).sin() as f32;
    let still = idle * (1. - p);
    let lean = (a.lean as f32).clamp(-0.12, 0.12);
    let centre = 0.930 - (0.022 + 0.022 * (2. * v).cos()) * p + still * 0.003;
    m[HIPS] = bind(
        euler(0., -0.138 * cycle, 0.037 * beat + 0.032 * still),
        Vec3::Y * HIP,
        Vec3::new(-0.026 * beat + 0.012 * still, centre, 0.),
    );
    let bend = -0.028 - 0.055 * p - 0.125 * run - lean.min(0.);
    let turn = 0.132 * cycle;
    let chest = euler(bend, turn, 0.033 * beat + lean);
    hang(m, CHEST, HIPS, Vec3::Y * 1.086, chest);
    let gaze = (a.head_turn as f32).clamp(-1.09, 1.09);
    let nod = head(a.activity.as_ref());
    hang(m, HEAD, CHEST, Vec3::new(0., 1.518, -0.014), euler(
        -0.062 - 0.031 * still - 0.08 * alarm + nod.pitch,
        -gaze * nod.yaw + 0.03 * cycle,
        lean + 0.019 * idle + nod.tilt,
    ));
    for s in [-1., 1f32] {
        leg(m, s, look.female, if s < 0. { t } else { (t + 0.5) % 1. }, p, (look.stride / look.scale) as f32, a.slope as f32);
        let (k, x) = (if s < 0. { L_BICEP } else { R_BICEP }, s * arm_x(look.female));
        let upper = -0.096 + cycle * s * (0.31 + 0.21 * run) - 0.23 * alarm;
        let lower = upper + 0.19 + 0.057 * p + 0.43 * run + 0.45 * alarm;
        let roll = s * (0.03 + 0.018 * idle + 0.035 * p + 0.33 * alarm);
        let (mut up, mut low) = (euler(upper, turn * 0.4, roll), euler(lower, 0.02, roll - s * 0.115));
        gesture(a, s, clock, chest, &mut up, &mut low);
        hang(m, k, CHEST, Vec3::new(x * 0.868, 1.414, 0.), up);
        hang(m, k + 1, k, Vec3::new(x, 1.12, 0.014), low);
    }
}

// ---- hands ------------------------------------------------------------------

/// Props and finger poses, as the shader's `ACT` entry wants them.
pub struct Holding { pub phone: bool, pub screen: f32, pub cup: bool, pub right: f32, pub left: f32, pub speech: f32 }
pub fn holding(a: &Figure) -> Holding {
    let Some(s) = &a.activity else {
        let phone = a.look.phone;
        return Holding { phone, screen: 0., cup: false, right: if phone { 0.06 } else { 0.3 }, left: 0.3, speech: 0. };
    };
    // A phone lies flat against the palm, so the fingers behind it stay nearly straight.
    let curl = |h: Hold| match h {
        Hold::Bag => 1.5,
        Hold::Coffee => 0.95,
        Hold::Strap => 1.25,
        Hold::Talk => 0.2,
        Hold::Call | Hold::Text | Hold::Photo => 0.06,
        _ => 0.3,
    };
    let (r, l) = (ease(s.right.weight), ease(s.left.weight));
    let phone = matches!(s.right.hold, Hold::Call | Hold::Text | Hold::Photo) && s.right.weight > 0.12;
    Holding {
        phone,
        // The lit screen never shows without the phone behind it.
        screen: if phone && s.right.hold != Hold::Call { r } else { 0. },
        cup: s.left.hold == Hold::Coffee && s.left.weight > 0.05,
        right: mix(0.3, curl(s.right.hold), r),
        left: mix(0.3, curl(s.left.hold), l),
        speech: s.speech as f32,
    }
}
struct Nod { pitch: f32, yaw: f32, tilt: f32 }
/// Head pitch, yaw toward the hands and tilt toward a held phone.
fn head(s: Option<&Activity>) -> Nod {
    let mut out = Nod { pitch: 0., yaw: 1., tilt: 0. };
    let Some(s) = s else { return out };
    let w = ease(s.right.weight);
    out.pitch = s.nod as f32;
    match s.right.hold {
        Hold::Text => (out.pitch, out.yaw) = (out.pitch - 0.43 * w, 1. - 0.72 * w),
        Hold::Photo => (out.pitch, out.yaw) = (out.pitch - 0.03 * w, 1. - 0.9 * w),
        Hold::Call => (out.tilt, out.yaw) = (-0.085 * w, 1. - 0.35 * w),
        _ => {}
    }
    // The cup comes up in front of the chest, so the face meets it there.
    let sip = ease(s.sip);
    out.pitch += 0.11 * sip;
    out.yaw *= 1. - 0.9 * sip;
    out
}

/// A frame whose Y runs along `d` and whose Z faces `n` as nearly as it can.
fn frame(d: Vec3, n: Vec3) -> Quat {
    let z = (n - d * n.dot(d)).normalize();
    Quat::from_mat3(&Mat3::from_cols(d.cross(z), d, z))
}
/// Palm, the way it faces and the way the elbow points, beside the chest at rest.
fn target(hold: Hold, s: f32, a: &Figure, clock: f64) -> [Vec3; 3] {
    let (seed, colors) = (a.look.seed, &a.look.colors);
    let wave = |rate: f64, share: f64| (clock * rate + seed * share).sin() as f32;
    let sway = wave(1.1, 1.);
    // A belly or a padded jacket pushes the front of the body out. Hands that
    // rest on it move out with it.
    let build = Fabric::Build as usize * 4;
    let (heavy, padding) = (colors[build], colors[build + 2]);
    let front = |y: f32| 0.058 * heavy * (-((y - 1.075) / 0.135).powi(2)).exp() + padding;
    let v = Vec3::new;
    let three = match hold {
        Hold::Call => [v(0.134, 1.552, -0.036), v(-1., 0.06, 0.12), v(0.16, -0.62, -1.)],
        Hold::Text => [v(0.06, 1.315 + 0.004 * sway, -0.28), v(-0.1, 0.35, 0.9), v(0.5, -1., 0.35)],
        Hold::Photo => [v(0.055, 1.6 + 0.004 * sway, -0.4), v(-0.02, -0.05, 1.), v(0.75, -1., 0.1)],
        Hold::Talk => {
            let (w, u) = (wave(2.9, 1.), wave(4.3, 1.3));
            [v(0.205 + 0.05 * w, 1.155 + 0.055 * u, -0.30 - 0.03 * w), v(-0.62, 0.7 + 0.25 * w, 0.2), v(0.5, -1., 0.5)]
        }
        Hold::Cross => {
            let y = if s > 0. { 1.175 } else { 1.215 };
            let out = 1.3 * front(y) + 0.9 * padding;
            // The elbows come forward too, so the forearms lie across the belly and not through it.
            [v(-0.095, y, (if s > 0. { -0.185 } else { -0.205 }) - out), v(0., -0.12, 1.), v(0.8, -1., -0.1 - 5. * out)]
        }
        Hold::Pocket => [
            v(0.128 * (1. + 0.13 * heavy * 0.64), 0.985, -0.062 - 0.5 * front(0.985)), v(-0.7, 0.1, 0.6), v(0.75, -0.2, 0.85),
        ],
        Hold::Strap => [v(0.122, 1.315, -0.168 - front(1.315)), v(-0.35, 0., 1.), v(0.55, -1., 0.2)],
        Hold::Coffee => {
            let sip = ease(a.activity.map_or(0., |s| s.sip));
            [v(0.185 - 0.125 * sip, 1.145 + 0.375 * sip, -0.285 + 0.055 * sip), v(-1., 0.05, 0.15), v(0.45, -1., 0.45)]
        }
        _ => [v(0.232, 0.775, -0.018), v(-1., 0., 0.), v(0.2, 0., 1.)],
    };
    three.map(|p| v(p.x * s, p.y, p.z))
}
/// Blend one arm from its walking swing toward what the hand does. Solved
/// beside the chest at rest and turned with it, which keeps a phone at the ear
/// through every step and sway.
fn gesture(a: &Figure, s: f32, clock: f64, chest: Quat, upper: &mut Quat, lower: &mut Quat) {
    let (mut hold, mut w) = a.activity.map_or((Hold::Free, 0.), |b| {
        let hand = if s < 0. { b.left } else { b.right };
        (hand.hold, ease(hand.weight))
    });
    if a.activity.is_none() && s > 0. && a.look.phone && a.alarm == 0. { (hold, w) = (Hold::Call, 1.) }
    if hold == Hold::Free || w <= 0. { return }
    let [palm, facing, pole] = target(hold, s, a, clock);
    // Limb lengths, and the rest directions: down the sleeve, each palm facing the thigh.
    let ax = s * arm_x(a.look.female);
    let (down, on) = (Vec3::new(ax * 0.132, -0.294, 0.014), Vec3::new(0., -0.354, -0.080));
    let (l1, l2, thigh) = (down.length(), on.length(), Vec3::new(-s, 0., 0.));
    // From the shoulder to the centre of the palm.
    let line = palm - Vec3::new(ax * 0.868, 1.414, 0.);
    let reach = line.length().clamp((l1 - l2).abs() + 0.002, l1 + l2 - 0.002);
    let line = line.normalize();
    let along = (l1 * l1 - l2 * l2 + reach * reach) / (2. * reach);
    let pole = (pole - line * pole.dot(line)).normalize();
    let elbow = line * along + pole * (l1 * l1 - along * along).max(0.).sqrt();
    // The elbow is a hinge. Its axle sets the roll of the upper arm, so the
    // sleeve keeps its width there, and only the forearm turns the palm.
    let axle = pole.cross(line) * -s;
    let up = chest * frame(elbow.normalize(), axle) * frame(down.normalize(), thigh).inverse();
    let low = chest * frame((line * reach - elbow).normalize(), facing) * frame(on.normalize(), thigh).inverse();
    // Blend the bend of the elbow rather than where the forearm points. The
    // hand then rises in front of the body instead of swinging round the back.
    let (bend, goal) = (upper.inverse() * *lower, up.inverse() * low);
    *upper = upper.slerp(up, w);
    *lower = *upper * bend.slerp(goal, w);
}

// ---- couriers, and anyone knocked over ----------------------------------------

/// Two bones from `start` to `goal` through a joint that bends toward `pole`.
fn limb(m: &mut Bones, k: usize, rest: [Vec3; 3], start: Vec3, goal: Vec3, pole: Vec3) {
    let (upper, lower) = (rest[0].distance(rest[1]), rest[1].distance(rest[2]));
    let line = goal - start;
    let distance = line.length().max(0.001);
    let line = line / distance;
    let d = distance.clamp((upper - lower).abs() + 0.00001, upper + lower - 0.00001);
    let t = (upper * upper - lower * lower + d * d) / (2. * d);
    let pole = (pole - line * pole.dot(line)).normalize();
    let middle = start + line * t + pole * (upper * upper - t * t).max(0.).sqrt();
    m[k] = bind(Quat::from_rotation_arc((rest[1] - rest[0]).normalize(), (middle - start).normalize()), rest[0], start);
    m[k + 1] = bind(Quat::from_rotation_arc((rest[2] - rest[1]).normalize(), (goal - middle).normalize()), rest[1], middle);
}

/// A courier in the saddle, or anyone from the blow until they stand again.
fn rider(m: &mut Bones, a: &Figure, clock: f64) {
    let on = a.delivery.unwrap_or_default();
    let thrown = a.fall.or(on.thrown);
    let (motor, pedal, cadence, foot) = (on.motor, on.pedal as f32, on.cadence as f32, on.foot as f32);
    // Off the saddle, arms and legs fly out, then come down as they stand up.
    let out = thrown.map_or(0., |t| (t.age as f32 / 0.35).clamp(0., 1.));
    let loose = if a.fall.is_some() { 1. } else { out };
    // A pedestrian starts from standing.
    let up = a.fall.map_or(thrown.map_or(0., |t| t.up as f32), |t| (t.up as f32).max(1. - out));
    let female = a.look.female;
    let breath = (2.34 * clock + a.look.seed).sin() as f32;
    let sway = pedal.sin() * cadence;
    let bend = mix(if motor { -0.142 } else { -0.45 }, -0.7 * (up * PI).sin() - 0.03, loose) + breath * 0.008 + sway * 0.009;
    let v = Vec3::new;
    let seat = v(0.009 * sway - 0.011 * foot, if motor { 0.865 } else { 0.996 }, if motor { 0.122 } else { 0.226 });
    let hips = Vec3::Y * HIP;
    m[HIPS] = bind(euler(bend * 0.35, 0., sway * 0.021), hips, seat.lerp(hips, loose));
    hang(m, CHEST, HIPS, Vec3::Y * 1.086, euler(bend, 0.032 * sway, sway * 0.037));
    hang(m, HEAD, CHEST, v(0., 1.518, -0.014), euler(-0.068 + 0.021 * breath, -a.head_turn as f32, 0.018 * sway));
    for s in [-1., 1f32] {
        let (k, x) = (if s < 0. { L_THIGH } else { R_THIGH }, s * thigh_x(female));
        let down = if s < 0. { foot } else { 0. };
        let rest = [v(x, HIP, 0.), v(x, KNEE, 0.), v(x, ANKLE, 0.)];
        let start = m[HIPS].transform_point3(rest[0]);
        let y = if motor { 0.257 } else { CRANK_Y + s * CRANK * pedal.cos() + 0.012 };
        let z = if motor { -0.081 } else { CRANK_Z - s * CRANK * pedal.sin() };
        let pitch = if motor { 0. } else { -0.064 + 0.12 * s * pedal.cos() };
        let mut goal = v(s * 0.133, y + 0.089 - 0.085 * pitch.sin(), z + 0.085);
        if loose > 0. {
            goal = goal.lerp(v(s * mix(0.27, 0.13, up), 0.089 + (if s > 0. { 0.2 } else { 0.05 }) * (1. - up), 0.), loose);
        } else if down > 0. {
            goal = goal.lerp(v(-0.246, if motor { 0.092 } else { 0.167 }, 0.085), down);
        }
        limb(m, k, rest, start, goal, v(s * if motor { 0.27 } else { 0.135 }, 0., -1.));
        let tip = if loose > 0. { -0.5 * loose * (1. - up) }
            else { pitch * (1. - down) - (if motor { 0. } else { 0.38 }) * down };
        hang(m, k + 2, k + 1, rest[2], euler(tip, -s * 0.034, 0.));
        let (arm, ax) = (if s < 0. { L_BICEP } else { R_BICEP }, s * arm_x(female));
        let rest = [v(ax * 0.868, 1.414, 0.), v(ax, 1.12, 0.014), v(ax, 0.779, -0.066)];
        let start = m[CHEST].transform_point3(rest[0]);
        let mut goal = if motor { v(s * 0.32, 1.059, -0.369) } else { v(s * 0.275, 1.05, -0.398) };
        if loose > 0. {
            let high = mix(if s > 0. { 1.66 } else { 1.2 }, 0.8, up);
            goal = goal.lerp(v(s * mix(0.62, 0.28, up), high, mix(0.05, -0.07, up)), loose);
        }
        limb(m, arm, rest, start, goal, v(s * 0.61, -1., 0.68));
    }
}

// ---- leaping or rolling clear of a car ------------------------------------------

/// The parts of the body that can touch the ground: bone, point and thickness.
const TOUCHING: [(usize, [f32; 3], f32); 9] = [
    (HEAD, [0., 1.67, 0.], 0.12), (CHEST, [0., 1.42, 0.02], 0.13), (HIPS, [0., 0.95, 0.02], 0.14),
    (L_THIGH, [-0.085, KNEE, 0.], 0.06), (R_THIGH, [0.085, KNEE, 0.], 0.06),
    (L_FOOT, [-0.085, 0., 0.05], 0.), (R_FOOT, [0.085, 0., 0.05], 0.),
    (L_FOOT, [-0.085, 0., -0.17], 0.), (R_FOOT, [0.085, 0., -0.17], 0.),
];
fn dodge(out: &mut Pose, a: &Figure, d: Dodge, clock: f64) {
    let w = blend(&d) as f32;
    let m = &mut out.bones;
    walk(m, a, clock);
    let usual = *m;
    let k = stance_at(d.roll, d.age);
    let [lift, pitch, thigh, shin, split, bend, arm, fore, wide] = [k.lift, k.pitch, k.thigh, k.shin, k.split, k.bend, k.arm, k.fore, k.out].map(|v| v as f32);
    let female = a.look.female;
    let v = Vec3::new;
    m[HIPS] = bind(euler(bend * 0.3, 0., 0.), Vec3::Y * HIP, Vec3::Y * HIP);
    hang(m, CHEST, HIPS, Vec3::Y * 1.086, euler(bend, 0., 0.));
    // The chin goes down to the chest in a roll and stays up in a leap.
    hang(m, HEAD, CHEST, v(0., 1.518, -0.014), euler(bend * if d.roll { 1.35 } else { 0.4 } - 0.04, 0., 0.));
    for s in [-1., 1f32] {
        let (k, x) = (if s < 0. { L_THIGH } else { R_THIGH }, s * thigh_x(female));
        let low = shin + s * split * 0.6;
        hang(m, k, HIPS, v(x, HIP, 0.), euler(thigh + s * split, 0., s * 0.05));
        hang(m, k + 1, k, v(x, KNEE, 0.), euler(low, 0., s * 0.03));
        // Flat on the ground, or pointing along the shin in the air.
        let tumbling = if d.roll { ((pitch / -TAU).clamp(0., 1.) * PI).sin() } else { 0. };
        let toe = mix(-pitch, low - 0.5, (lift * 5. + tumbling).clamp(0., 1.));
        hang(m, k + 2, k + 1, v(x, ANKLE, 0.), euler(toe, 0., 0.));
        let (k, x) = (if s < 0. { L_BICEP } else { R_BICEP }, s * arm_x(female));
        hang(m, k, CHEST, v(x * 0.868, 1.414, 0.), euler(arm + s * split * 0.4, 0., s * wide));
        hang(m, k + 1, k, v(x, 1.12, 0.014), euler(fore + s * split * 0.4, 0., s * wide * 0.7));
    }
    for (b, u) in m.iter_mut().zip(usual) {
        b.matrix3 = u.matrix3 * (1. - w) + b.matrix3 * w;
        b.translation = u.translation.lerp(b.translation, w);
    }
    let (sin, cos) = pitch.sin_cos();
    let low = TOUCHING.iter().fold(f32::INFINITY, |low, (b, p, r)| {
        let p = m[*b].transform_point3(Vec3::from(*p));
        low.min(p.y * cos - p.z * sin - r)
    });
    (out.pitch, out.rise, out.shift) = (pitch, lift - low, HIP * sin);
}
