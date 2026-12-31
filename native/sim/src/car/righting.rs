use super::contacts::{Contacts, YUGO_CHASSIS};
use super::math::{acos, clamp, hypot3, vec3, Vec3};
use super::powertrain::DT;
use super::types::Chassis;

/// On the roof: within 60° of upside down.
const ROOF: f64 = -0.5;
/// Either side faces the road within 30°, the cosine of that. Pitch alone cannot trigger this.
const SIDE: f64 = 0.8660254037844387;
/// Back within 45° of level, the springs do the rest.
const LEVEL: f64 = std::f64::consts::FRAC_1_SQRT_2;
/// How long it lies still before it is set back on its wheels.
pub const LIE: f64 = 1.6;
/// Wedged in: give up and let it settle before the next attempt.
const PATIENCE: f64 = 4.0;

/// Rolls a car stuck on its roof or side back onto its wheels where it lies.
/// It turns about its own length in contact with the road, so it needs no
/// more room than a car rolling over does, and obstacles still push it aside.
#[derive(Clone, Debug)]
pub struct Righting {
    pub chassis: Chassis,
    pub overturned: bool,
    still: f64,
    /// Seconds into the roll, or None while nothing is being done.
    elapsed: Option<f64>,
    over: bool,
    /// It has begun to turn the car, so it finishes the job from any angle.
    begun: bool,
}

impl Default for Righting {
    fn default() -> Self {
        Righting { chassis: YUGO_CHASSIS, overturned: false, still: 0.0, elapsed: None, over: false, begun: false }
    }
}

impl Righting {
    pub fn reset(&mut self) { *self = Righting { chassis: self.chassis, ..Righting::default() } }

    /// A written-off car stays as it fell, until the next reset.
    pub fn end(&mut self) {
        self.reset();
        self.over = true;
    }

    /// Before the solver runs. True while it is moving the car.
    #[allow(clippy::too_many_arguments)]
    pub fn step(&mut self, contacts: &mut Contacts, centre: Vec3, height: f64, normal: Vec3, up: Vec3, right: Vec3, forward: Vec3) -> bool {
        if self.over { return false }
        let (upright, side) = (up.dot(normal), right.dot(normal).abs());
        // A tumbling car passes through these angles too. Only lying there counts.
        if upright > LEVEL { self.begun = false }
        let elapsed = match self.elapsed {
            Some(t) => t,
            None => {
                let (v, w) = (contacts.linvel(), contacts.angvel());
                // A car balanced on its side can still be slowly tipping back on its own.
                let on_side = side >= SIDE;
                let resting = (upright < ROOF || on_side || self.begun)
                    && hypot3(v.x, v.y, v.z) < 0.8
                    && hypot3(w.x, w.y, w.z) < if on_side && !self.begun { 0.3 } else { 0.6 };
                self.still = if resting { self.still + DT } else { 0.0 };
                self.overturned = resting || self.begun;
                if self.still < LIE { return false }
                self.still = 0.0;
                self.begun = true;
                self.overturned = true;
                0.0
            }
        } + DT;
        self.elapsed = Some(elapsed);
        let angle = acos(clamp(upright, -1.0, 1.0));
        if angle < 0.05 || elapsed > PATIENCE {
            self.elapsed = None;
            contacts.set_linvel(Vec3::ZERO);
            contacts.set_angvel(Vec3::ZERO);
            return true;
        }
        // From the roof, roll sideways. End over end would take twice the room.
        // Always the same way round: the original means to pick the shorter one, but
        // compares the axis only after it has overwritten it.
        let axis = if upright < 0.0 { forward } else { up.cross(normal) };
        let turn = f64::min(f64::min(2.6, 0.3 + 4.0 * elapsed), 0.3 + 3.0 * angle);
        // The height at which the lowest corner of the car just touches the road.
        let (c, com, end) = (&self.chassis, contacts.centre.y, forward.dot(normal).abs());
        let clear = end * f64::max(-c.front, c.back) + f64::max(f64::max(
            side * c.half + com * upright,
            side * c.half - (c.belt - com) * upright),
            side * (c.half - 0.125) - (c.roof - com) * upright);
        let lift = clamp((height + clear - centre.y) * 10.0, -2.0, 2.0);
        let v = contacts.linvel();
        contacts.reset_forces();
        contacts.set_linvel(vec3(v.x * 0.95, lift, v.z * 0.95));
        contacts.set_angvel(axis.normalize().scale(turn));
        true
    }
}
