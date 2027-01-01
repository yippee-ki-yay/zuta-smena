//! How the rider moves: walking, waving, opening the door, sitting. Hands,
//! feet and hips have a target each, and the limbs follow. From
//! src/taxi/passenger-pose.ts and passenger-rig.ts, for the bones of the crowd.
use crate::crowd::{BONES, Bones, CHEST, HEAD, HIPS, L_BICEP, L_THIGH, R_BICEP, R_THIGH, euler};
use bevy::math::{Affine3A, Quat, Vec2, Vec3};
use std::f32::consts::PI;
use zuta_sim::figure::Look;

type Floor<'a> = &'a dyn Fn(f32, f32) -> f32;
const fn v(x: f32, y: f32, z: f32) -> Vec3 { Vec3::new(x, y, z) }
fn mix(a: f32, b: f32, t: f32) -> f32 { a + (b - a) * t }
pub fn ease(a: f32, b: f32, x: f32) -> f32 {
    let f = ((x - a) / (b - a)).clamp(0., 1.);
    f * f * (3. - 2. * f)
}
fn curve(t: f32, keys: &[[f32; 4]]) -> Vec3 {
    let n = keys.len() - 1;
    let mut j = 1;
    while j < n && t > keys[j][0] { j += 1 }
    let (a, b, prev, next) = (keys[j - 1], keys[j], keys[j.max(2) - 2], keys[(j + 1).min(n)]);
    let d = b[0] - a[0];
    let f = ((t - a[0]) / d).clamp(0., 1.);
    let u = 1. - f;
    let coord = |k: usize| {
        // Tangents vanish at local extrema, a planted foot among them.
        let m = if (a[k] - prev[k]) * (b[k] - a[k]) > 0. { (b[k] - prev[k]) / (b[0] - prev[0]) } else { 0. };
        let l = if (next[k] - b[k]) * (b[k] - a[k]) > 0. { (next[k] - a[k]) / (next[0] - a[0]) } else { 0. };
        a[k] * u * u * (1. + 2. * f) + b[k] * f * f * (1. + 2. * u) + f * u * d * (m * u - l * f)
    };
    v(coord(1), coord(2), coord(3))
}
/// How far the door is open, shared with the car.
pub fn swing(t: f32) -> f32 { ease(0.94, 1.62, t) * (1. - ease(2.94, 3.48, t)) }
/// Getting out goes through the same moves backwards.
pub fn reverse_time(s: f32) -> f32 {
    if s <= 0.55 { 3.48 - s * 0.54 / 0.55 } else if s <= 1.94 { 2.94 - (s - 0.55) * 1.32 / 1.39 } else { (1.62 - (s - 1.94) * 0.68 / 0.62).max(0.) }
}
pub fn seat_load(t: f32) -> f32 { ease(1.871, 2.429, t) }

#[derive(Clone, Copy, Default)]
struct Target { at: Vec3, toward: Vec3, q: Quat }
impl Target {
    fn blend(&mut self, at: Vec3, toward: Vec3, q: Quat, k: f32) {
        (self.at, self.toward, self.q) = (self.at.lerp(at, k), self.toward.lerp(toward, k), self.q.slerp(q, k));
    }
}
#[derive(Default)]
pub struct Act {
    hips: Vec3, hq: Quat, cq: Quat, gaze: Quat, feet: [Target; 2], arms: [Target; 2],
    /// How far the left and right fingers are closed.
    pub grip: [f32; 2],
    /// Where the head is turned on its own.
    pub turned: f32,
    /// How far the left and right hands lie on the thighs.
    rest: [f32; 2],
    seated: f32, breathe: f32, clock: f32, w: f32, h: f32,
}
const SIDES: [(usize, f32); 2] = [(0, -1.), (1, 1.)];
impl Act {
    pub fn size(&mut self, l: &Look) {
        self.h = if l.female { l.scale.clamp(0.907, 0.973) } else { l.scale.clamp(0.937, 1.017) } as f32;
        self.w = self.h * l.width.clamp(0.936, 1.051) as f32;
    }
    pub fn begin(&mut self, t: f32) { (self.clock, self.breathe, self.seated) = (t, (1.91 * t).sin() + 0.31 * (t * 1.147).sin(), 0.); self.grip = [0.12, 0.12]; self.rest = [0., 0.] }
    #[allow(clippy::too_many_arguments)]
    pub fn walk(&mut self, at: Vec2, yaw: f32, distance: f32, speed: f32, gaze: f32, hail: f32, floor: Floor) {
        let (h, w, b, t) = (self.h, self.w, self.breathe, self.clock);
        let (pace, run) = ((speed / 1.26).clamp(0., 1.), ((speed - 1.63) / 1.66).clamp(0., 1.));
        let f = (distance.abs() / (1.321 * h)) % 1.;
        let p = 2. * PI * f;
        let base = euler(0., yaw, 0.);
        let (step, side) = (p.cos() * pace, p.sin() * pace);
        let origin = v(at.x, floor(at.x, at.y), at.y);
        let place = |x: f32, y: f32, z: f32| base * v(x * w, y * h, z * h) + origin;
        self.hips = place(-0.023 * side + 0.013 * b * (1. - pace), 0.922 + 0.003 * b - (0.026 + 0.023 * (2. * p).cos()) * pace, 0.);
        self.hq = euler(0., yaw - 0.12 * step, 0.037 * side + 0.017 * b);
        self.cq = euler(-0.036 - 0.062 * pace - 0.126 * run, yaw + 0.13 * step - 0.065 * hail, 0.031 * side + 0.014 * b);
        self.gaze = euler(-0.047 - 0.018 * b - 0.045 * hail, yaw + gaze + 0.034 * step, 0.015 * b + 0.031 * hail);
        for (j, s) in SIDES {
            let phase = if j == 0 { f } else { (f + 0.5) % 1. };
            let air = ((phase - 0.565) / 0.435).clamp(0., 1.);
            let advance = pace * if phase < 0.565 { phase - 0.271 } else { 0.294 - 0.565 * ease(0., 1., air) };
            let pitch = pace * (0.16 * (1. - ease(0., 0.173, phase)) - 0.58 * ease(0.414, 0.601, phase) + 0.74 * ease(0.701, 0.959, phase));
            let lift = pace * ((0.066 * pitch.sin()).max(-0.166 * pitch.sin()) + (0.089 + 0.052 * run) * (air * PI).sin());
            let mut foot = place(s * 0.084 * (1. - 0.159 * pace), 0.089 + lift, advance * 1.321);
            foot.y += floor(foot.x, foot.z) - origin.y;
            self.feet[j] = Target { at: foot, toward: base * v(s * 0.156, 0., -1.), q: euler(pitch, yaw - s * 0.087, 0.) };
            let travel = -step * s * (0.176 + 0.048 * run);
            let wrist = place(s * (0.236 + 0.024 * pace), 0.885 + 0.014 * b + 0.053 * pace + 0.091 * run + 0.067 * step.abs(), travel - 0.073 - 0.052 * run);
            self.arms[j] = Target { at: wrist, toward: base * v(s * 0.021, -0.12, 1.), q: euler(0.063 + 0.24 * pace + step * s * 0.207, yaw, -s * 0.07) };
            if s > 0. && hail > 0. {
                let wave = 0.57 * (t * 6.137).sin() + 0.32 * (t * 9.37).sin();
                let raise = place(0.431 + 0.112 * wave, 1.86 + 0.053 * wave, -0.186 + 0.077 * (t * 2.673).sin());
                self.arms[j].blend(raise, base * v(0.59, -0.727, -0.49), euler(2.787, yaw + 0.762, 0.272 + 0.374 * wave), hail);
                self.grip[1] = mix(self.grip[1], -0.18, hail);
            }
        }
    }
    fn handle(&mut self, t: f32, inside: bool) {
        let contact = if inside { ease(2.442, 2.933, t) * (1. - ease(3.312, 3.49, t)) } else { ease(0.616, 0.955, t) * (1. - ease(1.449, 1.712, t)) };
        if contact <= 0. { return }
        let yaw = euler(0., 1.04 * swing(t), 0.);
        let (release, clear) = (ease(1.157, 1.358, t), ease(1.307, 1.587, t));
        let knob = if inside { v(-0.158, 0.596, 0.642) } else { v(0.059 - 0.308 * clear, 0.808 + 0.049 * release, 0.963 + 0.247 * release) };
        let knob = yaw * knob + v(0.73, 0., -0.648);
        let unit = if inside { v(0.522, -0.71, -0.436) } else { v(-0.781, -0.601, -0.211).lerp(v(0.31, -0.83, 0.25), release) };
        let unit = yaw * unit.normalize();
        let wrist = knob + unit * if inside { -0.126 } else { -0.142 };
        self.arms[1].blend(wrist, v(0.23, -0.664, 0.811), Quat::from_rotation_arc(Vec3::NEG_Y, unit), contact);
        self.grip[1] = mix(self.grip[1], 0.72, contact);
    }
    pub fn board(&mut self, t: f32, floor: Floor) {
        let f = ease(0.528, 0.921, t);
        if f == 0. { return }
        let near = floor(1.087, 0.211);
        let height = self.h * 0.879;
        let y = floor(1.305, 0.673) + height - 0.029;
        // A step back keeps them behind the edge of the door. Then they turn
        // toward the windscreen, lead with the left foot, duck under the roof
        // and lift the other foot over the sill.
        let p = curve(t, &[
            [0.74, 1.317, y, 0.664], [1.02, 1.261, y - 0.037, 0.682], [1.33, 1.429, y - 0.029, 0.716], [1.544, 1.436, y - 0.011, 0.569],
            [1.816, 1.157, height + near - 0.109, 0.314], [2.008, 0.911, 0.715, 0.217], [2.242, 0.639, 0.589, 0.142], [2.485, 0.454, 0.551, 0.104],
            [2.728, 0.409, 0.538, 0.113], [2.971, 0.419, 0.537, 0.106], [3.298, 0.347, 0.537, 0.122],
        ]);
        self.hips = self.hips.lerp(p, f);
        let o = curve(t, &[
            [0.78, -0.278, 1.184, -0.036], [1.025, -0.318, 1.032, -0.068], [1.326, -0.253, 0.537, -0.069], [1.574, -0.186, 0.193, 0.081],
            [1.896, -0.397, -0.034, -0.065], [2.111, -0.597, -0.382, -0.164], [2.344, -0.552, -0.314, -0.291], [2.538, -0.382, -0.317, -0.203],
            [2.79, -0.508, -0.092, -0.451], [2.99, -0.551, -0.061, -0.456], [3.146, -0.331, -0.052, -0.324], [3.353, 0.154, -0.062, 0.002], [3.5, 0.157, 0., 0.],
        ]);
        let yaw = o.y;
        self.hq = self.hq.slerp(euler(0., yaw * 0.81, 0.022), f);
        self.cq = self.cq.slerp(euler(o.x, yaw, o.z), f);
        let nod = -0.246 - ease(1.671, 2.079, t) * 0.181 + ease(2.269, 2.847, t) * 0.293;
        self.gaze = self.gaze.slerp(euler(nod, yaw + 0.347 * (1. - ease(1.066, 1.685, t)) - 0.826 * ease(2.603, 2.916, t), o.z * 0.61), f);
        self.seated = seat_load(t);
        let shoe = |x: f32, z: f32, up: f32| [x, floor(x, z) + 0.089 * self.h + up, z];
        let key = |t: f32, [x, y, z]: [f32; 3]| [t, x, y, z];
        let left = curve(t, &[
            key(0.779, shoe(1.193, 0.756, 0.)), key(1.268, shoe(1.193, 0.756, 0.)), key(1.498, shoe(1.193, 0.477, 0.098)), key(1.712, shoe(1.006, 0.147, 0.09)),
            [1.936, 0.827, 0.428, -0.043], [2.103, 0.546, 0.473, -0.231], [2.371, 0.303, 0.437, -0.322], [2.641, 0.252, 0.419, -0.373],
        ]);
        let right = curve(t, &[
            key(0.859, shoe(1.406, 0.622, 0.)), key(1.192, shoe(1.552, 0.822, 0.106)), key(1.352, shoe(1.572, 0.827, 0.)), key(1.604, shoe(1.511, 0.592, 0.136)),
            key(1.84, shoe(1.306, 0.273, 0.)), key(2.048, shoe(1.202, 0.162, 0.)), key(2.259, shoe(1.043, 0.093, 0.092)),
            [2.471, 0.857, 0.414, -0.051], [2.666, 0.663, 0.489, -0.199], [2.929, 0.497, 0.417, -0.337], [3.29, 0.455, 0.418, -0.352],
        ]);
        self.feet[0].blend(left, v(-0.024, 0., -1.), euler(0.31 * ease(1.711, 2.133, t), yaw * 0.71 + 0.093, 0.), f);
        self.feet[1].blend(right, v(0.373, 0., -1.), euler(0.279 * ease(2.209, 2.667, t), yaw * 0.65 - 0.092, 0.), f);
        let a = curve(t, &[
            [0.81, 1.116, y, 0.866], [1.35, 1.114, y + 0.092, 0.635], [1.68, 1.145, y + 0.155, 0.353], [1.926, 0.905, 0.903, 0.308],
            [2.206, 0.566, 0.784, 0.236], [2.531, 0.223, 0.773, -0.061], [2.899, 0.201, 0.806, -0.127], [3.37, 0.233, 0.827, -0.142],
        ]);
        let b = curve(t, &[
            [0.78, 1.208, y + 0.096, 0.391], [1.31, 1.474, y + 0.084, 0.049], [1.63, 1.466, y + 0.128, 0.221], [1.931, 1.278, 0.938, -0.036],
            [2.302, 0.963, 0.818, -0.117], [2.613, 0.843, 0.795, -0.184], [2.907, 1.094, 0.714, -0.191], [3.349, 0.597, 0.728, -0.119], [3.5, 0.481, 0.819, -0.131],
        ]);
        self.arms[0].blend(a, v(-0.166, -0.68, 0.749), euler(1.066, yaw, 0.118), f);
        self.arms[1].blend(b, v(0.227, -0.724, 0.697), euler(1.117, yaw, -0.137), f);
        self.handle(t, false);
        self.handle(t, true);
        if t > 3.18 { self.ride(ease(3.18, 3.5, t), 0., 0., 0.) }
    }
    pub fn ride(&mut self, k: f32, talk: f32, roll: f32, nod: f32) {
        let (t, b) = (self.clock, self.breathe);
        let speech = (t * 6.274).sin() + 0.33 * (t * 10.013).sin();
        let glance = ease(0.813, 0.975, (0.93 * t).sin()) * ease(0.38, 0.84, (0.41 * t).sin());
        self.seated = mix(self.seated, 1., k);
        self.hips = self.hips.lerp(v(0.347, 0.537, 0.122), k);
        self.hq = self.hq.slerp(euler(0.038, 0.015 * talk, 0.), k);
        self.cq = self.cq.slerp(euler(0.153 + 0.013 * b + nod * 0.66, 0.206 * talk + 0.024 * glance, 0.017 * talk + roll * 0.57), k);
        let look = 0.084 * (0.731 * t).sin() + 1.316 * talk - 0.657 * glance * (1. - talk);
        self.gaze = self.gaze.slerp(euler(-0.05 + 0.024 * b + 0.05 * talk * speech + nod, look, -0.043 * talk * speech + 0.014 * b + roll), k);
        self.turned = look * k;
        for (j, s) in SIDES {
            self.grip[j] = mix(self.grip[j], 0.1 + 0.04 * (0.43 * t + s).sin(), k);
            self.rest[j] = k * if s < 0. { 1. - 0.9 * talk } else { 1. };
            let x = 0.347 + s * 0.096;
            self.feet[j].blend(v(x, 0.419, -0.362 + s * 0.01), v(s * 0.085, 0.061, -1.), euler(0.294, -s * 0.084, 0.), k);
            let mut hand = v(x + 0.013 * s, 0.792 - 0.003 * b, -0.138 + 0.009 * s);
            if s < 0. { hand += v(-0.013, 0.044 + 0.026 * (4.11 * t).sin(), -0.021) * talk }
            self.arms[j].blend(hand, v(0.253 * s, -0.89, 0.714), euler(1.47, 0.167 * s, -0.107 * s) * euler(0., 1.317 * s, 0.), k);
        }
    }
    /// Two more for the hands, which the street's people do without.
    pub fn hands(&self, l: &Look, m: &Bones) -> [Affine3A; 2] {
        SIDES.map(|(j, s)| {
            let wrist = v(s * if l.female { 0.205 } else { 0.221 }, 0.85, -0.057);
            let at = m[if j == 0 { L_BICEP } else { R_BICEP } + 1].transform_point3(wrist);
            Affine3A::from_scale_rotation_translation(v(self.w, self.h, self.h), self.arms[j].q, at) * Affine3A::from_translation(-wrist)
        })
    }
    /// The bones for these targets, in the frame they are in.
    pub fn solve(&mut self, l: &Look) -> Bones {
        let mut m = [Affine3A::IDENTITY; BONES];
        let (hips, waist, neck) = (v(0., 0.938, 0.), v(0., 1.086, 0.), v(0., 1.518, -0.014));
        let set = |joint: Vec3, at: Vec3, q: Quat, h: f32| Affine3A::from_scale_rotation_translation(v(self.w, h, self.h), q, at) * Affine3A::from_translation(-joint);
        m[HIPS] = set(hips, self.hips, self.hq, self.h);
        let c = m[HIPS].transform_point3(waist) - Vec3::Y * 0.033 * self.seated;
        m[CHEST] = set(waist, c, self.cq, self.h * (1. - 0.095 * self.seated + 0.004 * self.breathe));
        m[HEAD] = set(neck, m[CHEST].transform_point3(neck), self.gaze, self.h);
        let (arm, leg) = if l.female { (0.205, 0.088) } else { (0.221, 0.082) };
        let limb = |m: &mut Bones, k: usize, parent: usize, rest: [Vec3; 3], t: &Target| {
            let start = m[parent].transform_point3(rest[0]);
            let (l1, l2) = (self.h * rest[0].distance(rest[1]), self.h * rest[1].distance(rest[2]));
            let way = t.at - start;
            let d = way.length().clamp((l1 - l2).abs() + 0.005, l1 + l2 - 0.0001);
            let way = way.normalize_or(Vec3::NEG_Y);
            let along = (l1 * l1 + d * d - l2 * l2) / (2. * d);
            let bend = (t.toward - way * way.dot(t.toward)).try_normalize().unwrap_or_else(|| way.any_orthonormal_vector());
            let mid = start + way * along + bend * (l1 * l1 - along * along).max(0.).sqrt();
            let end = start + way * d;
            let turn = |a: Vec3, b: Vec3, to: Vec3| Quat::from_rotation_arc((b - a).normalize(), to.normalize());
            m[k] = set(rest[0], start, turn(rest[0], rest[1], mid - start), self.h);
            m[k + 1] = set(rest[1], mid, turn(rest[1], rest[2], end - mid), self.h);
            end
        };
        for (j, s) in SIDES {
            let (thigh, bicep) = if j == 0 { (L_THIGH, L_BICEP) } else { (R_THIGH, R_BICEP) };
            let ankle = v(s * leg, 0.089, 0.);
            let end = limb(&mut m, thigh, HIPS, [v(s * leg, 0.938, 0.), v(s * leg, 0.51, 0.), ankle], &self.feet[j]);
            m[thigh + 2] = set(ankle, end, self.feet[j].q, self.h);
            if self.rest[j] > 0. {
                // The palm lies on the cloth of the thigh, across it and a
                // little inward, so that the fingers bend over its side.
                let loose = l.colors[46 * 4 + 1];
                let on = m[thigh].transform_point3(v(s * (leg - 0.004), 0.655, -0.083 - loose));
                let up = (on - m[thigh].transform_point3(v(s * leg, 0.655, 0.))).normalize();
                let knee = m[thigh].transform_vector3(Vec3::NEG_Y).normalize();
                let ahead = (Quat::from_axis_angle(up, s * 0.5) * knee - up * 0.1).normalize();
                let x = (up - ahead * up.dot(ahead)).normalize() * s;
                let q = Quat::from_mat3(&bevy::math::Mat3::from_cols(x, -ahead, x.cross(-ahead)));
                let k = self.rest[j];
                self.arms[j].at = self.arms[j].at.lerp(on + up * 0.019 - ahead * 0.062, k);
                self.arms[j].q = self.arms[j].q.slerp(q, k);
            }
            limb(&mut m, bicep, CHEST, [v(s * arm * 0.868, 1.414, 0.), v(s * arm, 1.12, 0.014), v(s * arm, 0.85, -0.057)], &self.arms[j]);
        }
        m
    }
}
