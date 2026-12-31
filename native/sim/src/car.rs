//! The car: powertrain, tyres, suspension and contacts. A port of
//! src/physics.ts. The game computes springs, tyres, anti-roll, brakes and
//! drag itself at 120 Hz. Rapier integrates the body and solves collisions.
pub mod contacts;
pub mod drift;
pub mod math;
pub mod pose;
pub mod powertrain;
pub mod righting;
pub mod shape;
pub mod steering;
pub mod types;
pub mod tyre;
pub mod wheels;

pub use shape::{chassis_of, shape_of, Cab, Shape as CarShape, CARS};
pub use types::*;

use crate::{Ground, Nearby};
use contacts::Contacts;
use math::unit;
use powertrain::DT;
use wheels::RunningGear;

/// Reset to a street position before the first step.
#[derive(Default)]
pub struct Physics {
    pub state: VehicleState,
    contacts: Contacts,
    car: RunningGear,
    remaining: f64,
    /// Bottle seconds metered in the last step(), including partial ticks.
    pub nitro_used: f64,
}

impl Physics {
    pub fn new() -> Physics { Physics::default() }

    /// World metres, y at road level, heading clockwise from north in radians.
    /// The ground tells which way the car leans on a slope from the start.
    pub fn reset(&mut self, x: f64, y: f64, z: f64, heading: f64, speed: f64, ground: &dyn Ground) {
        self.remaining = 0.0;
        self.nitro_used = 0.0;
        self.state.braking = false;
        self.state.brake = 0.0;
        self.car.reset(&mut self.state, &mut self.contacts, ground, x, y, z, heading, speed);
    }

    /// A visual sample only. Never feed this back to the simulation.
    pub fn render_state(&self) -> VehicleState { self.car.display.sample(&self.state, self.remaining / DT) }

    /// Lift the car by this much, turned about its middle, and let it go at a
    /// speed. The tests of the web game reach into the solver for this.
    #[doc(hidden)]
    pub fn toss(&mut self, height: f64, rotation: math::Quat, velocity: math::Vec3, omega: math::Vec3) {
        self.contacts.set_translation(math::vec3(0.0, height, 0.0));
        self.contacts.set_rotation(rotation);
        self.contacts.set_linvel(velocity);
        self.contacts.set_angvel(omega);
    }

    /// Model one 70 kg passenger. The animation supplies the supported fraction.
    pub fn set_passenger(&mut self, seated: f64) {
        let load = unit(seated);
        self.contacts.set_passenger(70.0 * load, 0.68 * (1.0 - load));
    }

    /// Fit the running gear with other parts. Takes effect on the next tick.
    pub fn tune(&mut self, setup: &Setup) { self.car.tune(setup) }

    /// Another car around the same driver. Follow with a reset.
    pub fn fit(&mut self, chassis: &Chassis) {
        self.contacts.fit(chassis);
        self.car.fit(chassis);
    }

    pub fn mass(&self) -> f64 { self.contacts.mass() }

    /// On a fast display some frames only update the visual pose.
    pub fn will_step(&self, dt: f64) -> bool { dt > 0.0 && self.remaining + dt + 1e-10 >= DT }

    pub fn set_transmission(&mut self, next: Transmission) {
        self.car.power.mode(next, self.state.speed);
        self.read();
    }
    /// An error is a line to show to the driver.
    pub fn shift(&mut self, target: Gear, clutch: f64) -> Result<(), String> {
        let result = self.car.power.select(target, self.state.speed, clutch);
        self.read();
        result
    }
    pub fn kill_engine(&mut self) {
        self.car.power.kill();
        self.car.righting.end();
        self.read();
    }
    /// Stop the engine, as an empty tank does.
    pub fn cut(&mut self) {
        self.car.power.cut();
        self.read();
    }
    pub fn start(&mut self, clutch: f64) -> Result<(), String> {
        let result = self.car.power.restart(clutch);
        self.read();
        result
    }
    fn read(&mut self) { self.car.read(&mut self.state, &self.contacts) }

    /// Supply elapsed seconds. Never replay a long stall after a tab switch.
    pub fn step(&mut self, dt: f64, input: &DriveInput, nitro_seconds: f64, ground: &dyn Ground, nearby: &dyn Nearby) -> &VehicleState {
        self.state.impacts.clear();
        self.state.pothole = None;
        self.nitro_used = 0.0;
        if !(dt > 0.0) { return &self.state }
        let available = if input.nitro && nitro_seconds.is_finite() { f64::max(0.0, nitro_seconds) } else { 0.0 };
        self.remaining += f64::min(dt, 0.25);
        if self.remaining + 1e-10 >= DT {
            self.contacts.sync(nearby, self.remaining);
            while self.remaining + 1e-10 >= DT {
                self.nitro_used += self.car.step(input, &mut self.state, ground, &mut self.contacts, available - self.nitro_used);
                self.remaining -= DT;
            }
            self.read();
        }
        &self.state
    }
}
