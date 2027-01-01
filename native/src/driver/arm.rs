//! Shoulder, elbow and the rings of skin between shoulder and wrist.
//! From src/driver/{arm-ik,wrist,anatomy}.ts. Everything is in the car's frame.
use super::{pose::Hand, smooth};
use bevy::prelude::*;

const UPPER: f32 = 0.292;
const FORE: f32 = 0.264;
pub const RINGS: usize = 40;
/// The ring in the middle of the watch strap.
const BAND: usize = 29;
/// Where the rings lie, the elbow at 1 and the wrist at 2.
pub const STATIONS: [f32; RINGS] = [
    -0.09, 0., 0.1, 0.23, 0.36, 0.49, 0.6, 0.71, 0.8, 0.87, 0.93, 0.97, 1., 1.035, 1.08, 1.135, 1.19, 1.25, 1.31, 1.37, 1.43, 1.49, 1.55, 1.61,
    1.67, 1.72, 1.75, 1.765, 1.78, 1.8, 1.82, 1.837, 1.858, 1.89, 1.92, 1.944, 1.962, 1.978, 1.991, 2.,
];
// The palm ends here, in the hand's own frame, and curves toward the arm.
const JOINT: Vec3 = Vec3::new(0.0168, -0.0187, 0.09365);
const FLEX: f32 = 0.03;
const BENDS: [f32; 9] = [0.566, 0.29, 0.1, 0.1, 0.01, 0.075, 0.15, 0.158, 0.566];

fn soft(x: f32, width: f32) -> f32 {
    if x < -width { 0. } else if x > width { x } else { (x + width).powi(2) / (4. * width) }
}
fn cross_out(v: Vec3, n: Vec3) -> Vec3 { v - n * (v.dot(n) / n.length_squared()) }

/// Where the hand meets the arm, and which way it faces there.
pub fn carpus(hand: &Hand) -> (Vec3, Quat) {
    let joint = |bend: f32| {
        let r = (JOINT.z - FLEX) / bend;
        Vec4::new(JOINT.y + (bend.cos() - 1.) * r, FLEX + bend.sin() * r, bend.sin(), bend.cos())
    };
    let first = joint(BENDS[0]);
    let m = hand.mix.iter().zip(&BENDS[1..]).fold(first, |m, (w, b)| m + (joint(*b) - first) * *w);
    (hand.at + hand.turn * Vec3::new(JOINT.x * hand.sign, m.x, m.y), hand.turn * Quat::from_rotation_x(m.z.atan2(m.w)))
}

/// Picks an elbow on the circle where the two bones meet. The shoulder gives a
/// little for a long reach.
#[derive(Default)]
pub struct Joint {
    pub draw: f32,
    pub flick: f32,
    follow: Vec3,
    prior: Option<Vec3>,
}
impl Joint {
    pub fn reset(&mut self) { self.prior = None }
    fn solve(&mut self, sign: f32, wrist: Vec3, q: Quat, dt: f32) -> (Vec3, Vec3) {
        let (draw, flick, smoking) = (self.draw, self.flick, self.draw + self.flick);
        let (end, thumb) = (q * Vec3::NEG_Z, q * Vec3::Y);
        let base = Vec3::new(-0.344 + sign * 0.176, 0.907, 0.164);
        let mut shoulder = base;
        // Retract the shoulder as the hand nears the face. For a low,
        // outstretched reach it drops and comes forward with the hand.
        let short = 1. - smooth(wrist.distance(base), 0.1, 0.294);
        let low = smooth(0.775 - wrist.y, 0., 0.31);
        shoulder.z += short * 0.072 - 0.035 * low;
        shoulder.y += short * 0.018 - 0.043 * low;
        let span = wrist.distance(shoulder);
        let axis = (wrist - shoulder) / span;
        let reach = soft(span - 0.537, 0.024) - soft(0.185 - span, 0.022);
        shoulder += axis * reach;
        let d = span - reach;
        let along = 0.5 * (d + (UPPER * UPPER - FORE * FORE) / d);
        let sag = (UPPER * UPPER - along * along).max(0.).sqrt();
        let centre = shoulder + axis * along;
        // Carry "elbow down" along from a reach straight ahead. Projecting a
        // fixed point would flip the elbow on the way to the hand brake.
        let mut down = Quat::from_rotation_arc(Vec3::NEG_Z, axis) * Vec3::new(sign * 0.238, -1., 0.).normalize();
        if sign < 0. {
            let press = (1. - smoking) * smooth(end.x, 0.53, 0.93);
            down += Vec3::new(-0.77, 0.35, 0.) * press;
        }
        if smoking > 0. {
            let guide = Vec3::new(-draw * 0.596 - flick * 0.617, draw * 0.78 + flick * 0.683, -draw * 0.08 + flick * 0.081) - centre * smoking;
            down = down * (1. - smoking) + guide * 4.1;
        }
        down = cross_out(down, axis).normalize();
        let side = axis.cross(down).normalize();
        let (amount, axial) = (sag / FORE, (d - along) / FORE);
        // The elbow leads the turn of the thumb: bending the wrist sideways
        // costs more than bending it up.
        let (mut phi, stiff) = (0f32, 1.2 + smoking * 3.8);
        for _ in 0..3 {
            let (y, x) = phi.sin_cos();
            let aim = axis * axial - down * (amount * x) - side * (amount * y);
            let slope = down * (amount * y) - side * (amount * x);
            let (dev, dv) = (aim.dot(thumb), slope.dot(thumb));
            let error = phi * stiff + 2.1 * dev * dv - 0.73 * slope.dot(end);
            phi = (phi - error / (stiff + 2.1 * dv * dv + 0.73 * amount * amount)).clamp(-0.6, 0.6);
        }
        let mut elbow = centre + down * (sag * phi.cos()) + side * (sag * phi.sin());
        // A small roll of the shoulder ends a reach that would push the palm sideways.
        let front = (wrist - elbow).normalize();
        let angle = end.dot(front).clamp(-1., 1.).acos();
        let turn = (soft(angle - 0.32, 0.18) * 0.6).clamp(0., 0.42) * (1. - 0.85 * smoking);
        if turn > 0. {
            elbow = wrist - Quat::from_axis_angle(front.cross(end).normalize(), turn) * front * FORE;
        }
        // The elbow trails a little, the same at 30 and at 120 pictures a second.
        let mut lag = Vec3::ZERO;
        if let Some(prior) = self.prior.filter(|p| dt > 0. && p.distance(elbow) < 0.18) {
            let tau = 0.021;
            let e = (-dt / tau).exp();
            let mix = tau / dt * (1. - e);
            lag = (self.follow - prior) * e + (prior - elbow) * mix;
            let error = lag.length();
            lag = if error > 0.000012 { lag * (0.022 * (error / 0.022).tanh() / error) } else { Vec3::ZERO };
        }
        self.prior = Some(elbow);
        self.follow = elbow + lag;
        if lag != Vec3::ZERO { elbow = wrist + (self.follow - wrist).normalize() * FORE }
        // Clear of the door and of the right trouser leg.
        let x = if sign < 0. { elbow.x + soft(-0.618 - elbow.x, 0.016) } else { elbow.x + soft(-0.2 + 0.108 * low - elbow.x, 0.025) };
        if (x - elbow.x).abs() > 1e-7 {
            let dx = x - wrist.x;
            let flat = (elbow - wrist).with_x(0.).normalize() * (FORE * FORE - dx * dx).max(0.0001).sqrt();
            elbow = wrist + flat.with_x(dx);
        }
        // Low enough to leave the road, the door mirror and the phone in view.
        let lower = |elbow: Vec3, near: f32, cap: f32, width: f32| {
            let drop = near * soft(elbow.y - cap, width);
            if drop <= 0. { return elbow }
            let (dx, dy) = (elbow.x - wrist.x, elbow.y - drop - wrist.y);
            wrist + Vec3::new(dx, dy, (FORE * FORE - dx * dx - dy * dy).max(0.0001).sqrt())
        };
        if sign < 0. {
            let near = (1. - smooth(elbow.z, -0.035, 0.061)) * (1. - smooth(elbow.x, -0.543, -0.459));
            elbow = lower(elbow, near, 0.757 - 0.024 * smooth(wrist.y, 0.84, 0.903), 0.021);
        } else {
            let near = smooth(wrist.y, 0.835, 0.872) * smooth(wrist.z, -0.272, -0.238) * (1. - smooth(wrist.z, -0.19, -0.13));
            elbow = lower(elbow, near, 0.76, 0.012);
        }
        (elbow + (shoulder - elbow).normalize() * UPPER, elbow)
    }
}

/// One cross section: its middle, and the two directions it is drawn in.
#[derive(Clone, Copy, Default)]
pub struct Ring { pub centre: Vec3, pub side: Vec3, pub up: Vec3 }
/// The arm as `driver.wesl` draws it.
#[derive(Clone)]
pub struct Arm {
    pub rings: [Ring; RINGS],
    /// Middle and radius of the bend at the elbow, and between which stations.
    pub pivot: Vec3,
    pub radius: f32,
    pub bend: [f32; 2],
    pub elbow: Vec3,
}
impl Default for Arm {
    fn default() -> Self { Self { rings: [Ring::default(); RINGS], pivot: Vec3::ZERO, radius: 1., bend: [1., 1.], elbow: Vec3::ZERO } }
}

pub fn arm(joint: &mut Joint, hand: &Hand, cabin: bool, dt: f32) -> Arm {
    let (wrist, frame) = carpus(hand);
    let (shoulder, elbow) = joint.solve(hand.sign, wrist, frame, dt);
    let end = frame * Vec3::NEG_Z;
    // From the seat the arm runs on past the camera instead of showing its end.
    let root = if cabin { Vec3::new(-0.344 + hand.sign * 0.14, 0.851, (elbow.z + 0.14).max(0.45)) } else { shoulder };
    let (upper, length) = (elbow.distance(root), wrist.distance(elbow));
    let (a, b) = ((elbow - root) / upper, (wrist - elbow) / length);
    let bend = end - b;
    // The bend starts farther up the arm when the elbow is folded tightly.
    let cosine = a.dot(b).clamp(-0.99999, 0.99999);
    let sweep = cosine.acos();
    let tangent = (sweep * 0.5).tan();
    let cut = (0.073 * tangent).clamp(0.052, (0.654 * upper).min(0.62 * length));
    let radius = cut / tangent;
    let (before, after) = (elbow - a * cut, elbow + b * cut);
    let hinge = (b - a * cosine).normalize();
    let (a0, a1, span) = (1. - cut / upper, 1. + cut / length, length - cut);
    let mut out = Arm { pivot: before + hinge * radius, radius, bend: [a0, a1], elbow, ..default() };
    let mut axes = [Vec3::ZERO; RINGS];
    for (j, t) in STATIONS.into_iter().enumerate() {
        (out.rings[j].centre, axes[j]) = if t < a0 {
            (root + (elbow - root) * t, a)
        } else if t < a1 {
            let (sn, cs) = (sweep * (t - a0) / (a1 - a0)).sin_cos();
            (before + a * (radius * sn) + hinge * (radius * (1. - cs)), (a * cs + hinge * sn).normalize())
        } else {
            let v = (t - a1) / (2. - a1);
            (after.lerp(wrist, v) + bend * (span * v * v * (v - 1.)), (b + bend * (v * (3. * v - 2.))).normalize())
        };
    }
    // Carried back from the palm, so nothing flips as the hand rolls over. The
    // crease of the elbow stays on its hinge and the skin turns in between.
    let mut up = frame * Vec3::Y;
    let thumb = Quat::from_rotation_arc(end, b) * up;
    let crease = cross_out(shoulder - elbow, b).normalize();
    let roll = b.dot(thumb.cross(crease)).atan2(thumb.dot(crease));
    let mut weight = 0.;
    for j in (0..RINGS).rev() {
        if j < RINGS - 1 { up = Quat::from_rotation_arc(axes[j + 1], axes[j]) * up }
        let factor = 1. - smooth(STATIONS[j], 1.03, 1.728);
        if factor != weight { up = Quat::from_axis_angle(axes[j], roll * (factor - weight)) * up }
        weight = factor;
        (out.rings[j].side, out.rings[j].up) = (up.cross(axes[j]).normalize(), up);
    }
    out
}
impl Arm {
    /// The watch sits toward the thumb of the left wrist.
    pub fn watch(&self) -> (Vec3, Quat) {
        let r = &self.rings[BAND];
        let (sn, cs) = 0.728f32.sin_cos();
        let y = r.up * cs + r.side * sn;
        let z = r.side.cross(r.up).normalize();
        (r.centre + y * 0.033, Quat::from_mat3(&Mat3::from_cols(y.cross(z).normalize(), y, z)))
    }
}
