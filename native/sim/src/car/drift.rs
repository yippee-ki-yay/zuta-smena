use super::math::{atan2, clamp, sign, unit};
use super::powertrain::DT;
use super::types::DriveInput;

/// Slide held with the wheel right over, in radians between the nose and the way the car travels.
const ANGLE: f64 = 0.7;
/// Slip angle at which the front tyres pull hardest. More only scrubs.
const BITE: f64 = 0.2;

/// A key can only pull the handbrake all the way, which spins the car within
/// a second. This driver works the lever and the wheel like a rally driver
/// instead: lock the rear axle to break it loose, let it roll while it slides,
/// and hold the slide on the front wheels. The tyres still do all the work.
#[derive(Clone, Debug, Default)]
pub struct Drift {
    /// Travel of the handbrake lever, 0 to 1.
    pub lever: f64,
    /// Share of the steering taken over, 0 to 1.
    pub hold: f64,
    /// Front wheel angle away from their direction of travel, positive to the right.
    pub bite: f64,
    last: f64,
}

impl Drift {
    pub fn reset(&mut self) { *self = Drift::default() }

    pub fn step(&mut self, input: &DriveInput, forward: f64, side: f64) {
        let slide = atan2(side, f64::max(forward, 3.0));
        let swing = clamp((slide - self.last) / DT, -4.0, 4.0);
        self.last = slide;
        self.lever = if input.handbrake { 1.0 } else { 0.0 };
        self.hold = 0.0;
        // With the footbrake down as well, the lever is all the player's. That
        // still turns the car around on the spot.
        if !input.handbrake || !input.drift || input.brake > 0.05 { return }
        let pace = unit((forward - 3.0) / 3.0);
        if pace == 0.0 { return }
        let steer = clamp(input.steer, -1.0, 1.0);
        // Turning right, the tail goes out to the left and the car slides left.
        let wanted = -ANGLE * steer;
        let room = if steer != 0.0 { wanted.abs() - slide * sign(wanted) } else { -slide.abs() };
        let ease = unit((room + 0.4 * (1.0 - steer.abs())) / 0.4);
        self.lever = 1.0 - pace * (1.0 - ease);
        self.hold = pace * unit((slide.abs() - 0.06) / 0.12);
        self.bite = clamp(1.1 * (slide - wanted) + 0.5 * swing, -BITE, BITE);
    }
}
