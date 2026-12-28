//! People and two-wheelers knocked off their feet. From src/traffic/tumble.ts.
//!
//! Where a car is wanted as `&[MovingShape]`, give all of traffic, the one that
//! moves too: it is told apart by its id. Trams do not exist here.
use crate::car::math::{atan2, cos, exp, hypot, sin};
use crate::car::{shape::Cab, types::VehicleState};
use crate::fleet::{BICYCLE, DIMENSIONS, FleetCar};
use crate::gap::{MovingShape, obstacle_gap, separation};
use crate::roads::{Roads, js::{clamp, clamp01, mix}};
use crate::town::Town;
use crate::{Collider, Surface};
use std::f64::consts::PI;

/// Someone thrown. The position is that of the hips.
#[derive(Clone, Copy, Debug, Default)]
pub struct Thrown {
    pub x: f64, pub y: f64, pub z: f64, pub vx: f64, pub vy: f64, pub vz: f64,
    pub heading: f64, pub pitch: f64,
    /// 1 on the back, -1 on the face, with the body turned to `course`.
    pub flat: f64, pub course: f64,
    /// Seconds since they were last hit, and how far they are back on their feet, 0 to 1.
    pub age: f64, pub up: f64,
}
/// A bicycle or scooter that has been knocked over, and its rider.
#[derive(Clone, Copy, Debug, Default)]
pub struct Fall { pub side: f64, pub rate: f64, pub hop: f64, pub height: f64, pub wheel: f64, pub rider: Thrown }

/// Closing speed in m/s that takes someone off their feet or their bike.
pub const KNOCK: f64 = 1.6;
/// Kilograms the taxi feels of whoever it hits. They fly off, so it is far less than they weigh.
pub const SOFT_MASS: f64 = 42.;
/// Hips above the soles, and above the road when lying down.
pub const HIPS: f64 = 0.94;
const THICKNESS: f64 = 0.15;
/// How far over a machine lies, resting on its pedal or footboard and the end of its handlebar.
const LYING: f64 = 1.38;
fn rest(kind: usize) -> f64 { if kind == BICYCLE { 0.12 } else { 0.15 } }
/// Longest anyone stays down, and the time it takes to get up.
const DAZED: f64 = 2.7; const RISING: f64 = 1.5;

/// The taxi, which pushes aside whoever lies in front of it.
#[derive(Clone, Copy)]
pub struct Taxi<'a> { pub state: &'a VehicleState, pub cab: &'a Cab }

/// The turn from one bearing to another, as V8 rounds it.
pub(crate) fn delta(a: f64, b: f64) -> f64 { atan2(sin(b - a), cos(b - a)) }

fn launch(r: &mut Thrown, vx: f64, vz: f64) {
    let speed = hypot(vx, vz);
    let way = if speed > 0.2 { atan2(vx, -vz) } else { r.heading };
    r.vx = vx; r.vz = vz; r.vy = clamp(1.3 + 0.17 * speed, 1.6, 4.);
    r.flat = if cos(delta(r.heading, way)) < 0. { 1. } else { -1. };
    // Whichever way they face, the head leads.
    r.course = if r.flat > 0. { way + PI } else { way };
    r.age = 0.; r.up = 0.;
}

/// Someone knocked off their feet, or off the saddle, and thrown clear of the car to one side.
pub fn fling(x: f64, y: f64, z: f64, heading: f64, vx: f64, vz: f64) -> Thrown {
    let mut r = Thrown { x, y: y + HIPS, z, heading, flat: 1., ..Default::default() };
    launch(&mut r, vx, vz);
    r
}
/// Knock a courier over. The machine and the rider each keep going with
/// the speed the bumper gave them, and part to the same side of the car.
/// The caller lets go of the route, the target speed and what else its drivers
/// remember, and marks the car as crashed, unless it was down already.
pub fn topple(a: &mut FleetCar, vx: f64, vz: f64, spin: f64) {
    if a.fall.is_some() { return }
    let (c, s) = (cos(a.heading), sin(a.heading));
    let across = (vx - a.vx) * c + (vz - a.vz) * s;
    let full = hypot(vx, vz);
    let speed = full.min(17.);
    let k = speed / if full != 0. { full } else { 1. };
    let side = if across.abs() > 0.25 { if across > 0. { 1. } else { -1. } } else if a.id % 2 != 0 { 1. } else { -1. };
    let (vx, vz) = (vx * k, vz * k);
    // Sideways out of the path of the car, the rider further than the machine.
    let out = 0.35 + 0.1 * speed;
    let rider = fling(a.x, a.y, a.z, a.heading, vx * 1.04 + c * side * out * 1.7, vz * 1.04 + s * side * out * 1.7);
    a.fall = Some(Box::new(Fall {
        side, rate: 1.5 + 0.16 * speed, hop: 0.5 + 0.07 * speed, height: 0.,
        wheel: a.speed.max(speed * 0.6) / DIMENSIONS[a.kind].radius, rider,
    }));
    a.braking = false;
    a.speed = 0.; a.stuck = 0.;
    a.vx = vx * 0.94 + c * side * out; a.vz = vz * 0.94 + s * side * out;
    a.omega = clamp(spin + side * (0.8 + 0.13 * speed), -4.5, 4.5);
}

/// Something loose on the ground: its place and its speed.
struct Loose<'a> { x: &'a mut f64, y: f64, z: &'a mut f64, vx: &'a mut f64, vz: &'a mut f64 }

/// Keep something light out of the car. The bumper carries it along and sheds it to one side.
fn pushed(p: Loose, taxi: &Taxi, margin: f64) -> bool {
    let (car, cab) = (taxi.state, taxi.cab);
    if (p.y - car.y).abs() > 1.7 { return false }
    let (s, c, dx, dz) = (sin(car.heading), cos(car.heading), *p.x - car.x, *p.z - car.z);
    let (across, along) = (dx * c + dz * s, dx * s - dz * c);
    let (nose, tail, flank) = (1.8 + cab.ahead + margin, 1.75 + cab.behind + margin, 0.8 + cab.wider / 2. + margin);
    if along > nose || along < -tail || across.abs() > flank { return false }
    let side = if across < 0. { -1. } else { 1. };
    let (front, back, edge) = (nose - along, along + tail, flank - across.abs());
    let (lateral, ahead, forward) = (*p.vx * c + *p.vz * s, *p.vx * s - *p.vz * c, car.vx * s - car.vz * c);
    let mut sideways = side * (side * lateral).max(1.2 + 0.13 * forward.abs());
    let mut onward = ahead;
    if edge <= front.min(back) { *p.x += side * edge * c; *p.z += side * edge * s }
    else if front <= back { *p.x += front * s; *p.z -= front * c; onward = ahead.max(forward) }
    else { *p.x -= back * s; *p.z += back * c; onward = ahead.min(forward); sideways = lateral }
    *p.vx = onward * s + sideways * c;
    *p.vz = -onward * c + sideways * s;
    true
}

/// Slide over the ground until something solid is in the way.
fn skid(p: Loose, heading: f64, dt: f64, kind: usize, roads: &Roads, walls: &[Collider], bodies: &[MovingShape], own: Option<i64>) {
    let from = MovingShape::kind(0, kind, *p.x, p.y, *p.z, heading);
    let to = MovingShape { x: *p.x + *p.vx * dt, z: *p.z + *p.vz * dt, ..from };
    let blocked = roads.ground(to.x, to.z, p.y).surface == Surface::Water
        || walls.iter().any(|w| { let gap = obstacle_gap(&to, w); gap < 0.02 && gap < obstacle_gap(&from, w) - 1e-6 })
        || bodies.iter().any(|b| {
            if own == Some(b.id) || (b.x - *p.x).abs() > 13. || (b.z - *p.z).abs() > 13. || (b.y - p.y).abs() > 2. { return false }
            let gap = separation(&to, b);
            gap < 0.02 && gap < separation(&from, b) - 1e-6
        });
    if blocked { *p.vx *= -0.18; *p.vz *= -0.18; return }
    *p.x = to.x; *p.z = to.z;
}
fn drag(vx: &mut f64, vz: &mut f64, rate: f64, dt: f64) {
    let v = hypot(*vx, *vz);
    let k = if v > rate * dt { 1. - rate * dt / v } else { 0. };
    *vx *= k; *vz *= k;
}

fn machine(a: &mut FleetCar, f: &mut Fall, dt: f64, roads: &Roads) {
    // Tip over, bounce once on the handlebar and come to rest.
    f.rate += (5. + 9. * sin(a.roll).abs()) * dt;
    a.roll -= f.side * f.rate * dt;
    if -a.roll * f.side > LYING { a.roll = -f.side * LYING; f.rate = if f.rate > 2.4 { -0.24 * f.rate } else { 0. } }
    f.hop -= 9.81 * dt; f.height += f.hop * dt;
    if f.height < 0. { f.height = 0.; f.hop = if f.hop < -1.4 { -0.22 * f.hop } else { 0. } }
    a.heading += a.omega * dt;
    if f.height == 0. { drag(&mut a.vx, &mut a.vz, 6.2, dt); a.omega *= exp(-dt * 2.6) }
    // A wheel in the air keeps turning for a while.
    a.spin += f.wheel * dt; f.wheel *= exp(-dt * 0.6);
    a.y = roads.ground(a.x, a.z, a.y).y + 0.03 + f.height + rest(a.kind) * sin(a.roll).abs();
}

fn body(r: &mut Thrown, dt: f64, roads: &Roads, taxi: Option<&Taxi>) {
    r.age += dt;
    if r.up > 0. || r.age > DAZED && hypot(r.vx, r.vz) < 0.05 {
        // The feet stay where they are and the hips come up over them.
        let reach = |p: f64| -sin(p) * HIPS;
        let before = reach(r.pitch);
        r.up = (r.up + dt / RISING).min(1.);
        r.pitch = r.flat * PI / 2. * (1. - r.up * r.up * (3. - 2. * r.up));
        let moved = reach(r.pitch) - before;
        r.x += moved * sin(r.heading); r.z -= moved * cos(r.heading);
        if r.up == 1. && let Some(t) = taxi {
            r.heading += clamp(delta(r.heading, atan2(t.state.x - r.x, r.z - t.state.z)), -dt * 3., dt * 3.);
        }
    } else {
        let ease = 1. - exp(-dt * 7.);
        r.pitch += (r.flat * PI / 2. - r.pitch) * ease;
        r.heading += delta(r.heading, r.course) * ease;
    }
    let g = roads.ground(r.x, r.z, r.y - 0.5).y + 0.03;
    let floor = g + HIPS * cos(r.pitch) + THICKNESS * sin(r.pitch).abs();
    r.vy -= 9.81 * dt; r.y += r.vy * dt;
    if r.y <= floor {
        r.y = floor;
        r.vy = if r.vy < -2.2 { -0.25 * r.vy } else { 0. };
        drag(&mut r.vx, &mut r.vz, if r.up > 0. { 9. } else { 7.4 }, dt);
    }
}

/// What stands within reach of something that slides, if it does.
fn around(town: &dyn Town, x: f64, z: f64, speed: f64, dt: f64) -> Vec<Collider> {
    let mut out = vec![];
    if speed > 0.01 { town.obstacles(x, z, 3. + dt * speed, &mut out) }
    out
}
/// Move someone who has been knocked down, until they are back on their feet.
/// `own` is the id of the machine they came off, which is not in their way.
pub fn sprawl(r: &mut Thrown, dt: f64, roads: &Roads, town: &dyn Town, bodies: &[MovingShape], taxi: Option<Taxi>, own: Option<i64>) {
    if !(dt > 0.) { return }
    let speed = hypot(r.vx, r.vz);
    let walls = around(town, r.x, r.z, speed, dt);
    let steps = (dt * 60.).ceil();
    let h = dt / steps;
    for _ in 0..steps as usize {
        if speed > 0.01 {
            let heading = r.heading;
            skid(Loose { x: &mut r.x, y: r.y, z: &mut r.z, vx: &mut r.vx, vz: &mut r.vz }, heading, h, BICYCLE, roads, &walls, bodies, own);
        }
        body(r, h, roads, taxi.as_ref());
    }
    // Whoever is hit again goes down again.
    if let Some(t) = &taxi {
        let margin = mix(0.32 + 0.38 * clamp01(r.age / 0.4), 0.3, r.up);
        if pushed(Loose { x: &mut r.x, y: r.y, z: &mut r.z, vx: &mut r.vx, vz: &mut r.vz }, t, margin)
            && r.up > 0. && hypot(t.state.vx, t.state.vz) > 2.5 { launch(r, r.vx, r.vz) }
    }
}

/// Move a knocked-over machine and its rider, and keep both out of the taxi.
pub fn tumble(a: &mut FleetCar, dt: f64, roads: &Roads, town: &dyn Town, bodies: &[MovingShape], taxi: Option<Taxi>) {
    if !(dt > 0.) { return }
    let Some(mut f) = a.fall.take() else { return };
    let speed = hypot(a.vx, a.vz);
    let near = around(town, a.x, a.z, speed, dt);
    let steps = (dt * 60.).ceil();
    let h = dt / steps;
    for _ in 0..steps as usize {
        if speed > 0.01 {
            skid(Loose { x: &mut a.x, y: a.y, z: &mut a.z, vx: &mut a.vx, vz: &mut a.vz }, a.heading, h, a.kind, roads, &near, bodies, Some(a.id));
        }
        machine(a, &mut f, h, roads);
    }
    if let Some(t) = &taxi { pushed(Loose { x: &mut a.x, y: a.y, z: &mut a.z, vx: &mut a.vx, vz: &mut a.vz }, t, 0.42); }
    // Where the machine is by now does not matter to its own rider.
    sprawl(&mut f.rider, dt, roads, town, bodies, taxi, Some(a.id));
    a.fall = Some(f);
    a.speed = 0.; a.stuck += dt;
}
