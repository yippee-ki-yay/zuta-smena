//! What goes into the car and what comes out of it.
use super::math::Quat;
use crate::Surface;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Transmission { #[default] Auto, Manual, Clutch }

/// -1 is reverse, 0 neutral, then up to 9 forward gears.
pub type Gear = i32;

/// Pedals in [0,1], steering in [-1,1] with positive to the right.
#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct DriveInput {
    /// Keys and touch buttons can only request zero or full input.
    pub digital_steer: bool,
    /// Calibrated physical wheel driving the rack without speed or slide assistance.
    pub direct_steer: bool,
    pub digital_pedals: bool,
    /// Clutch pedal travel, 0 up to 1 fully depressed.
    pub clutch: f64,
    pub throttle: f64,
    pub brake: f64,
    pub steer: f64,
    pub handbrake: bool,
    /// Hold a handbrake slide at an angle set by the steering instead of locking the rear wheels.
    pub drift: bool,
    /// Request nitrous while accelerating in a forward gear.
    pub nitro: bool,
    /// Prevent the brake pedal from selecting reverse after coming to a stop.
    pub brake_only: bool,
}

/// What the parts on the car change, as factors on the stock Yugo unless said otherwise.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Setup {
    pub grip: f64,
    /// Share of the grip lost in the rain that is still lost.
    pub wet: f64,
    pub rolling: f64,
    pub steer: f64,
    /// Duration of a gear change.
    pub shift: f64,
    pub torque: f64,
    pub drag: f64,
    /// Newtons for each (m/s)². None on the stock car.
    pub downforce: f64,
    pub anti_roll: f64,
    pub spring: f64,
    /// Share of the grip lost on cobbles and grass that is won back, 0 to 1.
    pub rough: f64,
    /// Overall gearing. A taller one trades pull for revs.
    pub gearing: f64,
    /// Forward gears in the box, 4 to 9.
    pub gears: i32,
    /// Pressure the brakes can put on the discs.
    pub brakes: f64,
    /// An engine that backs off when a front tyre spins.
    pub traction: bool,
}

impl Setup {
    pub const STOCK: Setup = Setup {
        grip: 1.0, wet: 1.0, rolling: 1.0, steer: 1.0, shift: 1.0, torque: 1.0, drag: 1.0, downforce: 0.0,
        anti_roll: 1.0, spring: 1.0, rough: 0.0, gearing: 1.0, gears: 4, brakes: 1.0, traction: false,
    };
}
impl Default for Setup { fn default() -> Self { Setup::STOCK } }

/// The outline of a car, in metres from the middle of its axles at road level.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Chassis {
    pub half_base: f64,
    pub half_track: f64,
    /// Bumpers, and the highest and lowest points the body rests on.
    pub front: f64,
    pub back: f64,
    pub half: f64,
    pub belt: f64,
    pub roof: f64,
    /// Front and rear end of the roof.
    pub roof_front: f64,
    pub roof_back: f64,
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Impact {
    /// The collider that was hit, or None for the ground ('@ground' in the web version).
    pub id: Option<u64>,
    /// World point of contact, then point relative to the axle midpoint.
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub local_x: f64,
    pub local_z: f64,
    /// Damage severity [0, 1], normal closing speed (m/s), normal impulse (N s).
    pub energy: f64,
    pub speed: f64,
    pub impulse: f64,
    /// Resulting motion of the other object. Spin is clockwise in radians per second.
    pub vx: f64,
    pub vz: f64,
    pub spin: f64,
    /// Taken by a tyre and its suspension. Costs condition but leaves no dent.
    pub wheel: bool,
}

/// A front tyre dropped into a pothole, on this side: -1 left, 1 right.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Jolt { pub size: f64, pub side: f64 }

/// Live state, updated in place. Wheel arrays are ordered FL, FR, RL, RR.
#[derive(Clone, Debug, PartialEq)]
pub struct VehicleState {
    /// Ground-level model origin when the suspension is at rest.
    pub x: f64,
    pub y: f64,
    pub z: f64,
    /// Radians, 0 faces -Z, positive towards +X.
    pub heading: f64,
    pub quaternion: Quat,
    pub vx: f64,
    pub vy: f64,
    pub vz: f64,
    /// Longitudinal velocity in m/s. Negative in reverse.
    pub speed: f64,
    pub rpm: f64,
    pub gear: Gear,
    pub transmission: Transmission,
    pub clutch: f64,
    pub shifting: bool,
    pub stalled: bool,
    /// Live nitrous pressure, from 0 (off) to 1 (full).
    pub boost: f64,
    /// Vertical suspension deflection in metres. Positive is compression.
    pub travel: [f64; 4],
    /// Per-wheel signed tread speeds in m/s and integrated angles in radians.
    pub wheel_speeds: [f64; 4],
    pub wheel_roll: [f64; 4],
    /// Normal forces (N), signed slip ratios and slip angles (rad, +right).
    pub wheel_load: [f64; 4],
    pub slip_ratios: [f64; 4],
    pub slip_angles: [f64; 4],
    pub wheel_surfaces: [Surface; 4],
    /// Road condition multipliers from the surface under each tyre.
    pub wheel_grip: [f64; 4],
    /// Cumulative wheel rotation in radians.
    pub roll: f64,
    /// Front road-wheel angle in radians.
    pub steer: f64,
    pub braking: bool,
    /// Filtered foot-brake line pressure [0, 1]. The handbrake only sets braking.
    pub brake: f64,
    /// Loudest skid and individual skid intensities [0, 1].
    pub slip: f64,
    pub skids: [f64; 4],
    pub grounded: bool,
    /// Lying on its roof or side, or being rolled back onto its wheels.
    pub overturned: bool,
    pub surface: Surface,
    /// Vehicle-right velocity in m/s and clockwise yaw rate in rad/s.
    pub side_speed: f64,
    pub yaw_rate: f64,
    /// Sprung mass acceleration in g, positive driving forward or cornering right.
    pub longitudinal_g: f64,
    pub lateral_g: f64,
    /// Actual filtered engine demand, including the torque cut during shifts.
    pub engine_load: f64,
    /// Set for the last step() only.
    pub pothole: Option<Jolt>,
    /// Cleared at each call to step().
    pub impacts: Vec<Impact>,
}

impl Default for VehicleState {
    fn default() -> Self {
        VehicleState {
            x: 0.0, y: 0.0, z: 0.0, heading: 0.0, quaternion: Quat::IDENTITY, vx: 0.0, vy: 0.0, vz: 0.0,
            speed: 0.0, rpm: 880.0, gear: 1, transmission: Transmission::Auto, clutch: 0.0,
            shifting: false, stalled: false, boost: 0.0, travel: [0.0; 4],
            wheel_speeds: [0.0; 4], wheel_roll: [0.0; 4], wheel_load: [0.0; 4],
            slip_ratios: [0.0; 4], slip_angles: [0.0; 4], wheel_surfaces: [Surface::Road; 4],
            wheel_grip: [1.0; 4], roll: 0.0, steer: 0.0, braking: false, brake: 0.0, slip: 0.0,
            skids: [0.0; 4], grounded: true, overturned: false, surface: Surface::Road, side_speed: 0.0, yaw_rate: 0.0,
            longitudinal_g: 0.0, lateral_g: 0.0, engine_load: 0.0, pothole: None, impacts: Vec::new(),
        }
    }
}
