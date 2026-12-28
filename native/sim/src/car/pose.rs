use super::math::{atan2, unit, Quat, Vec3};
use super::types::VehicleState;

/// Present the two most recent 120 Hz poses at the display's cadence. Keeping
/// the camera and wheels on the same timeline avoids repeated frames on a
/// fast monitor and alternating short/long steps when the GPU is busy.
/// No prediction through walls. Simulation consumers always get the latest
/// committed state, including the current gear, forces and impact events.
#[derive(Clone, Debug, Default)]
pub struct DisplayPose {
    p: Vec3,
    q: Quat,
    last_travel: [f64; 4],
    last_roll: [f64; 4],
    steer: f64,
    ready: bool,
}

impl DisplayPose {
    pub fn reset(&mut self) { self.ready = false }

    pub fn capture(&mut self, state: &VehicleState, origin: Vec3, p: Vec3, q: Quat, steer: f64) {
        self.p = origin.add(p);
        self.q = q;
        self.steer = steer;
        self.last_travel = state.travel;
        self.last_roll = state.wheel_roll;
        self.ready = true;
    }

    pub fn sample(&self, state: &VehicleState, phase: f64) -> VehicleState {
        let mut pose = state.clone();
        if !self.ready { return pose }
        let a = unit(phase);
        pose.x = self.p.x + a * (state.x - self.p.x);
        pose.y = self.p.y + a * (state.y - self.p.y);
        pose.z = self.p.z + a * (state.z - self.p.z);
        let q = Quat::slerp(self.q, state.quaternion, a);
        pose.quaternion = q;
        pose.heading = atan2(-2.0 * (q.x * q.z + q.w * q.y), 1.0 - 2.0 * (q.x * q.x + q.y * q.y));
        pose.steer = self.steer + a * (state.steer - self.steer);
        pose.roll = 0.0;
        for i in 0..4 {
            pose.travel[i] = self.last_travel[i] + a * (state.travel[i] - self.last_travel[i]);
            pose.wheel_roll[i] = self.last_roll[i] + a * (state.wheel_roll[i] - self.last_roll[i]);
            pose.roll += 0.25 * pose.wheel_roll[i];
        }
        pose
    }
}
