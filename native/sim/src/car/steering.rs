use super::drift::Drift;
use super::math::{atan2, clamp, exp, hypot, pow, sign, unit};
use super::powertrain::{DT, FRONT_WEIGHT, HALF_BASE};
use super::types::DriveInput;

/// Road-wheel angle of the centreline bicycle model. The inner and outer
/// wheels get their separate Ackermann angles at the suspension uprights.
pub const PARK_LOCK: f64 = 0.526;

/// Leave the whole rack available while parking, in either direction. Blend
/// in the speed-sensitive limit continuously from a brisk jog up to about
/// 35 km/h. A junction taken at 20 km/h still has grip in hand, so the
/// driver keeps most of the lock there instead of running wide.
pub fn steering_lock(speed: f64) -> f64 {
    let u = unit((speed.abs() - 3.2) / 6.4);
    let blend = u * u * (3.0 - 2.0 * u);
    0.029 + (PARK_LOCK - 0.029) / (1.0 + 0.0177 * speed * speed * blend)
}

/// A longer car needs more lock to get round the same corner.
pub fn lock_for(wheelbase: f64) -> f64 { pow(wheelbase / (2.0 * HALF_BASE), 0.75) }

/// The steering column is driven at 120 Hz. The first part of a key press is
/// for positioning within a lane. A continuous press reaches the stop in
/// about a fifth of a second, so the nose turns in as the key goes down.
/// The driver can use more of the rack to catch the tail in a slide.
#[derive(Clone, Debug)]
pub struct Steering {
    pub angle: f64,
    /// Lock and quickness of the rack, against the stock car.
    pub gain: f64,
    /// More lock for a longer wheelbase, and the wheelbase itself.
    pub reach: f64,
    pub base: f64,
    axis: f64,
    jolt: f64,
    push: f64,
}

impl Default for Steering {
    fn default() -> Self {
        Steering { angle: 0.0, gain: 1.0, reach: 1.0, base: 2.0 * HALF_BASE, axis: 0.0, jolt: 0.0, push: 0.0 }
    }
}

impl Steering {
    pub fn reset(&mut self) {
        self.angle = 0.0; self.axis = 0.0; self.jolt = 0.0; self.push = 0.0;
    }

    /// Something knocked the front wheels aside, by this many radians to the right.
    pub fn kick(&mut self, angle: f64) { self.push = clamp(self.push + angle, -0.06, 0.06); }

    pub fn step(&mut self, input: &DriveInput, forward: f64, side: f64, yaw: f64, drift: &Drift) {
        // The driver works against the wheel as it was before a knock.
        self.angle -= self.jolt;
        let speed = forward.abs();
        let stop = PARK_LOCK * self.reach;
        let lock = f64::min(stop, steering_lock(hypot(forward, side)) * self.gain * self.reach);
        let command = clamp(input.steer, -1.0, 1.0);
        // The centre of mass naturally moves sideways in a tight turn. Only
        // offer opposite lock if the back contact patches are also sliding.
        let front_side = side + yaw * (1.0 - FRONT_WEIGHT) * self.base;
        let rear_side = side - yaw * FRONT_WEIGHT * self.base;
        let reference = f64::max(forward, 4.0);
        let sliding = atan2(side, reference);
        let caster = atan2(front_side, reference);
        let rear = atan2(rear_side, reference);
        let skid = f64::min(sliding.abs(), rear * sign(side));
        let slipping = unit((forward - 3.0) / 3.0) * unit((skid - 0.055) / 0.1);
        let catch_angle = if command * sliding > 0.0 { slipping * f64::min(stop, caster.abs()) } else { 0.0 };
        let fast = unit((speed - 1.0) / 14.0);
        // Reverse across centre faster than winding on in the same direction.
        if input.digital_steer {
            let reversal = self.axis * command < 0.0;
            let slew = if command == 0.0 { 9.5 } else if reversal { 11.0 } else { 5.4 - 1.5 * fast + 4.8 * catch_angle };
            self.axis += clamp(command - self.axis, -slew * DT, slew * DT);
        } else { self.axis = command }
        let u = self.axis;
        let shaped = if input.digital_steer { u * (1.0 - (0.18 + 0.34 * fast) * (1.0 - u.abs())) } else { u };
        // Trail steers the fronts towards their direction of travel when the
        // driver loosens their grip. Opposite lock follows a sliding rear axle.
        let sign_ = sign(sliding);
        let catch_up = 0.275 * f64::max(0.0, yaw * sign_);
        let trail = sign(caster) * f64::min(caster.abs(), f64::max(0.0, sliding.abs() - catch_up));
        let following = slipping * if command * sliding > 0.0 { 1.0 } else { 0.83 * (1.0 - shaped.abs()) };
        let mut target = clamp(shaped * lock + trail * following, -stop, stop);
        if drift.hold != 0.0 { target += (clamp(caster + drift.bite, -stop, stop) - target) * drift.hold }
        let unwind = target * self.angle <= 0.0 || target.abs() < self.angle.abs();
        // Keys have no travel of their own, so the driver's hands move faster
        // for them than they follow a stick that is already being eased over.
        let keys = input.digital_steer;
        let rate = f64::max(f64::max(
            if unwind { f64::max(0.96, lock * if keys { 7.5 } else { 5.7 }) }
            else { f64::max(if keys { 0.9 } else { 0.51 }, f64::min(lock * if keys { 5.6 } else { 3.65 }, 1.92)) },
            slipping * 2.4),
            drift.hold * 4.0,
        ) * self.gain;
        let response = if keys { 30.0 } else if unwind { 19.0 } else { 16.5 };
        self.angle += clamp((target - self.angle) * (1.0 - exp(-DT * response)), -rate * DT, rate * DT);
        if target == 0.0 && self.angle.abs() < 1e-6 { self.angle = 0.0 }
        if input.direct_steer { self.angle = command * stop }
        // A knock arrives over a few hundredths of a second and is held off again
        // in about a fifth.
        self.push *= exp(-DT * 9.0);
        self.jolt += (self.push - self.jolt) * (1.0 - exp(-DT * 45.0));
        if self.push.abs() + self.jolt.abs() < 1e-5 { self.push = 0.0; self.jolt = 0.0 }
        let turned = clamp(self.angle + self.jolt, -stop, stop);
        self.jolt = turned - self.angle;
        self.angle = turned;
    }
}
