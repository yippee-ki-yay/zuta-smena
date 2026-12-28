//! The couriers on their bicycles and scooters, and whoever lies on the
//! ground. From src/people/rider.ts, without the posing.
use super::{Fallen, RIDERS};
use crate::car::{math::{atan2, cos, exp, sin}, types::VehicleState};
use crate::figure::{Figure, Ride};
use crate::fleet::{FleetCar, SCOOTER, courier};
use crate::look;
use crate::roads::js::{clamp, clamp01, sq};
use crate::tumble::{HIPS, Thrown, delta};
use std::{f64::consts::PI, sync::Arc};

/// Lay the figure where the body is. A figure is placed by its feet, a body by its hips.
pub fn follow(a: &mut Figure, t: &Thrown, dt: f64, eye: &VehicleState) {
    let lie = sin(t.pitch) * HIPS;
    a.heading = t.heading;
    a.x = t.x + lie * sin(t.heading); a.z = t.z - lie * cos(t.heading);
    a.y = t.y - HIPS * cos(t.pitch);
    let look = if t.up > 0.7 { clamp(delta(t.heading, atan2(eye.x - t.x, t.z - eye.z)), -0.9, 0.9) } else { 0.4 * sin(a.look.seed) };
    a.head_turn += (look - a.head_turn) * (1. - exp(-dt * 5.));
}

#[derive(Default)]
pub struct Riders {
    /// In the order of the cars, each with the id of its machine.
    pub all: Vec<(i64, Figure)>,
    old: Vec<(i64, Figure)>,
    serial: u64,
}
/// Seconds that a courier looks back at a horn or a flash.
const HORN: f64 = 0.88; const FLASH: f64 = 0.82;
impl Riders {
    pub fn reset(&mut self) { self.all.clear() }
    fn seat(&mut self, car: &FleetCar) -> Figure {
        let seed = (11377 + car.id * 721) as f64;
        let mut look = look::look(seed);
        let motor = car.kind == SCOOTER;
        look::courier(&mut look, motor);
        self.serial += 1;
        let ride = Ride { motor, pedal: seed % 6.28, foot: if car.speed < 0.6 { 1. } else { 0. }, spin: car.spin, ..Default::default() };
        Figure { id: RIDERS + self.serial, look: Arc::new(look), delivery: Some(ride), ..Default::default() }
    }
    /// `glances` has how far a courier who has just been bumped looks round, by the id of the machine.
    pub fn update<'a>(&mut self, cars: impl Iterator<Item = &'a FleetCar>, dt: f64, eye: &VehicleState, horn: bool, flash: bool,
        glances: &[(i64, f64)], fallen: &mut Vec<Fallen>) {
        std::mem::swap(&mut self.all, &mut self.old);
        for car in cars {
            if !courier(car.kind) || car.parked { continue }
            let mut a = match self.old.iter().position(|q| q.0 == car.id) { Some(k) => self.old.swap_remove(k).1, None => self.seat(car) };
            a.x = car.x; a.y = car.y; a.z = car.z; a.heading = car.heading;
            let mut r = a.delivery.unwrap_or_default();
            if let Some(f) = &car.fall {
                let t = &f.rider;
                follow(&mut a, t, dt, eye);
                if r.thrown.is_none() { fallen.push(Fallen { id: a.id, x: a.x, z: a.z, female: a.look.female, seed: a.look.seed }) }
                r.thrown = Some(*t);
                r.machine = Some([car.x, car.y, car.z, car.heading, car.pitch, car.roll]);
                r.pitch = t.pitch; r.roll = 0.;
                r.cadence *= exp(-dt * 4.);
                a.delivery = Some(r);
                self.all.push((car.id, a));
                continue;
            }
            r.pitch = car.pitch; r.roll = car.roll;
            // The freewheel lets a braking cyclist coast. Start on a high pedal after a stop.
            if !r.motor {
                let gain = if car.braking { 0. } else { clamp01((car.speed - 0.26) / 1.1) };
                r.cadence += (gain - r.cadence) * (1. - exp(-dt * 8.));
                r.pedal = (r.pedal + (car.spin - r.spin).max(0.) * r.cadence / 2.4) % (PI * 2.);
                if car.speed < 0.55 && r.foot < 0.94 { r.pedal += delta(r.pedal, -0.65) * dt * 2.4 }
            }
            r.spin = car.spin;
            r.foot += (clamp01(1. - car.speed / 0.9) - r.foot) * (1. - exp(-dt * 10.));
            if horn && sq(car.x - eye.x) + sq(car.z - eye.z) < 14. * 14. { r.glance = HORN }
            if flash && delta(eye.heading, car.heading).abs() < 0.66 {
                let (x, z, c, f) = (car.x - eye.x, car.z - eye.z, cos(eye.heading), sin(eye.heading));
                let ahead = x * f - z * c;
                if ahead > 1. && ahead < 42. && (x * c + z * f).abs() < 2.5 { r.glance = FLASH }
            }
            r.glance = (r.glance - dt).max(0.);
            let bumped = glances.iter().find(|g| g.0 == car.id).map_or(0., |g| g.1);
            let target = if bumped != 0. { bumped }
                else if r.glance > 0. { clamp(delta(car.heading, atan2(eye.x - car.x, car.z - eye.z)), -0.82, 0.82) }
                else { -r.roll * 0.88 + sin(car.spin * 0.06 + a.look.seed) * 0.063 };
            a.head_turn += (target - a.head_turn) * (1. - exp(-dt * 6.));
            a.delivery = Some(r);
            self.all.push((car.id, a));
        }
        self.old.clear();
    }
}
