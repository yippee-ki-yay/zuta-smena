//! What a crash does to the car that was hit: it slides, bounces off whatever
//! is in the way and drives on if it can. Couriers put a foot down or fall.
//! From src/traffic/impact.ts.
use super::single_file::Crowd;
use super::flow::{Mind, Resume, Scene};
use crate::car::math::{cos, exp, hypot, sign, sin};
use crate::fleet::{BICYCLE, DIMENSIONS, FleetCar, courier};
use crate::gap::{MovingShape, Pedestrian, obstacle_gap, separation};
use crate::roads::js::{clamp, clamp01};
use crate::tumble::{self, delta, topple};
use crate::{Collider, Surface};

/// A courier who has been nudged and is catching the bike.
#[derive(Clone, Copy, Debug)]
pub struct Balance { heading: f64, look: f64, held: f64, brake: f64 }
impl Balance {
    /// Turn toward the side of the bump once the rider has a foot down.
    pub(super) fn glance(&self) -> f64 { self.look * clamp01(self.held / 0.24) * clamp01((1.05 - self.held) / 0.34) }
}

fn steady(a: &mut FleetCar, m: &mut Mind, vx: f64, vz: f64, spin: f64) {
    let kick = hypot(vx - a.vx, vz - a.vz);
    // Resting contacts from the Yugo must not perpetually restart the timer.
    if m.balance.is_some() && kick < 0.24 && (spin - a.omega).abs() < 0.32 { return }
    let h = m.balance.map_or(a.heading, |b| b.heading);
    let (s, c) = (sin(h), cos(h));
    // A rider can countersteer and plant a foot after a nudge. Limit the speed
    // the solver would give a free, very light rigid body.
    let limit = (a.speed.max(0.) + 1.25).min(if a.kind == BICYCLE { 7.6 } else { 14. });
    let (forward, side) = (clamp(vx * s - vz * c, -1.4, limit), clamp(vx * c + vz * s, -2.8, 2.8));
    let brake = if a.kind == BICYCLE { 4.4 } else { 5.8 };
    m.balance = Some(Balance { heading: h, look: if side < -0.06 { 0.9 } else { -0.9 }, held: 0., brake });
    let wait = m.resume.as_ref().map_or(0., |r| r.wait).max(1.18);
    if let Some(route) = m.route.take().or_else(|| m.resume.take().map(|r| r.route)) { m.resume = Some(Resume { route, wait }) }
    m.crashed = true;
    a.braking = true;
    (m.target, a.stuck) = (0., 0.);
    (a.vx, a.vz) = (s * forward + c * side, -c * forward + s * side);
    a.speed = forward.max(0.);
    a.omega = clamp(spin * 0.52, -1.42, 1.42);
}

/// The Yugo's contact solver has already exchanged momentum. Keep the
/// resulting velocity and yaw, including the tangential part of a scrape.
pub fn shove(a: &mut FleetCar, m: &mut Mind, vx: f64, vz: f64, spin: f64, mild: bool) {
    if a.fall.is_some() { return }
    if courier(a.kind) {
        if mild { return steady(a, m, vx, vz, spin) }
        topple(a, vx, vz, spin);
        (m.route, m.resume, m.balance) = (None, None, None);
        m.crashed = true;
        m.target = 0.;
        return;
    }
    let route = m.route.take();
    if !mild { m.resume = None } else if let Some(route) = route { m.resume = Some(Resume { route, wait: 0.55 }) }
    m.crashed = true;
    a.braking = true;
    (a.vx, a.vz, a.omega) = (vx, vz, spin);
}

fn brake(v: f64, rate: f64, t: f64) -> f64 { sign(v) * (v.abs() - rate * t).max(0.) }
fn countersteer(a: &mut FleetCar, b: &Balance, t: f64) {
    let (s, c) = (sin(b.heading), cos(b.heading));
    let (f, r) = (a.vx * s - a.vz * c, a.vx * c + a.vz * s);
    let (forward, right) = (brake(f, b.brake, t), brake(r, 5.2, t));
    // Integrate only up to the stop, including inside the final substep.
    let along = (f + forward) * 0.5 * t.min(f.abs() / b.brake);
    let across = (r + right) * 0.5 * t.min(r.abs() / 5.2);
    a.x += s * along + c * across;
    a.z += -c * along + s * across;
    a.vx = s * forward + c * right;
    a.vz = -c * forward + s * right;
    // Critically damp yaw back toward the pre-impact course.
    let k = 5.2;
    let turn = delta(b.heading, a.heading);
    let (v, decay) = (a.omega + k * turn, exp(-k * t));
    a.heading = b.heading + (turn + v * t) * decay;
    a.omega = (a.omega - k * v * t) * decay;
}

/// Whether someone will be under the car `t` seconds from now.
fn pedestrian_ahead(a: &MovingShape, people: &[Pedestrian], t: f64) -> bool {
    if people.is_empty() { return false }
    let (pad, s, c) = (if t != 0. { 0.56 } else { 0.32 }, sin(a.heading), cos(a.heading));
    people.iter().any(|b| {
        if (b.y - a.y).abs() > 2.45 || (b.x - a.x).abs() > 7. || (b.z - a.z).abs() > 7. { return false }
        let (x, z) = (b.x + t * b.pace * sin(b.heading) - a.x, b.z - t * b.pace * cos(b.heading) - a.z);
        (x * c + z * s).abs() < a.width * 0.5 + pad && (x * s - z * c).abs() < a.length * 0.5 + pad
    })
}

/// Check the first metre before handing control back to the route planner.
/// A contact behind the rider must still allow them to pull away.
fn clear_to_ride(g: &Scene, i: usize, cars: &[FleetCar]) -> bool {
    let a = MovingShape::of(&cars[i]);
    let (s, c) = (sin(a.heading), cos(a.heading));
    let mut walls = vec![];
    g.town.obstacles(a.x, a.z, 3., &mut walls);
    let taxi = MovingShape::taxi(g.taxi, g.cab);
    [0.2, 0.4, 0.6, 0.8, 1.].into_iter().all(|t| {
        let p = MovingShape { x: a.x + t * t * s, z: a.z - t * t * c, ..a };
        if g.roads.ground(p.x, p.z, p.y).surface == Surface::Water || pedestrian_ahead(&p, g.people, t) { return false }
        if walls.iter().any(|w| { let next = obstacle_gap(&p, w); next < 0.1 && next <= obstacle_gap(&a, w) }) { return false }
        let hit = |b: &MovingShape, vx: f64, vz: f64| {
            if (b.y - a.y).abs() > 2.45 { return false }
            let (x, z) = (p.x - t * vx, p.z - t * vz);
            if (x - b.x).abs() > 13. || (z - b.z).abs() > 13. { return false }
            let next = separation(&MovingShape { x, z, ..p }, b);
            next < 0.18 && next <= separation(&a, b)
        };
        !cars.iter().enumerate().any(|(j, b)| j != i && hit(&MovingShape::of(b), b.vx, b.vz)) && !hit(&taxi, g.taxi.vx, g.taxi.vz)
    })
}

// Secondary contact with a vehicle, wall or post during a slide. Use the
// outward normal of the separating axis, leaving tangent motion intact.
fn rebound(cars: &mut [FleetCar], minds: &mut [Mind], i: usize, gap: impl Fn(&MovingShape) -> f64, other: Option<usize>) {
    let d = 0.004;
    let at = MovingShape::of(&cars[i]);
    let slope = |a: MovingShape, b: MovingShape| gap(&a) - gap(&b);
    let nx = slope(MovingShape { x: at.x + d, ..at }, MovingShape { x: at.x - d, ..at });
    let nz = slope(MovingShape { z: at.z + d, ..at }, MovingShape { z: at.z - d, ..at });
    let norm = hypot(nx, nz);
    let (bx, bz) = other.map_or((0., 0.), |j| (cars[j].vx, cars[j].vz));
    let a = &mut cars[i];
    a.omega *= 0.24;
    if norm < 1e-7 { (a.vx, a.vz) = (0., 0.); return }
    let (nx, nz) = (nx / norm, nz / norm);
    let closing = (a.vx - bx) * nx + (a.vz - bz) * nz;
    if closing >= 0. { return }
    let m = DIMENSIONS[a.kind].mass;
    let inv = other.map_or(0., |j| 1. / DIMENSIONS[cars[j].kind].mass);
    let impulse = -1.10 * closing / (1. / m + inv);
    let a = &mut cars[i];
    a.vx += nx * impulse / m;
    a.vz += nz * impulse / m;
    if impulse / m > 2.6 { minds[i].resume = None }
    if let Some(j) = other && impulse > 30. {
        let b = &mut cars[j];
        let (vx, vz, spin) = (b.vx - nx * impulse * inv, b.vz - nz * impulse * inv, b.omega);
        shove(b, &mut minds[j], vx, vz, spin, impulse * inv < 2.6);
    }
}

/// Move a car that has been hit, until it stops or drives on.
pub fn slide(g: &Scene, i: usize, dt: f64, cars: &mut [FleetCar], minds: &mut [Mind], walls: &mut Vec<Collider>) {
    if cars[i].fall.is_some() {
        let bodies: Vec<MovingShape> = cars.iter().map(MovingShape::of).collect();
        return tumble::tumble(&mut cars[i], dt, g.roads, g.town, &bodies, Some(tumble::Taxi { state: g.taxi, cab: g.cab }));
    }
    let balance = minds[i].balance;
    let a = &cars[i];
    let d = DIMENSIONS[a.kind];
    let taxi = MovingShape::taxi(g.taxi, g.cab);
    // At the peak of the wobble the yaw rate can be zero for one frame.
    let correcting = balance.filter(|b| b.held < 0.8).map_or(0., |b| delta(b.heading, a.heading).abs() * 5.2);
    let travel = dt * (hypot(a.vx, a.vz) + (a.omega.abs() + correcting) * d.length * 0.5);
    if travel > 0.0001 {
        walls.clear();
        g.town.obstacles(a.x, a.z, travel + d.length * 0.5 + 1., walls);
        let steps = (travel / 0.16).ceil().max(1.);
        let h = dt / steps;
        for _ in 0..steps as usize {
            let a = &mut cars[i];
            let before = MovingShape::of(a);
            match &balance {
                Some(b) => countersteer(a, b, h),
                None => { a.x += h * a.vx; a.z += h * a.vz; a.heading += h * a.omega }
            }
            let now = MovingShape::of(a);
            let ground = g.roads.ground(a.x, a.z, a.y);
            let water = ground.surface == Surface::Water;
            let mut blocked = water || balance.is_some() && (pedestrian_ahead(&now, g.people, 0.) || (now.y - taxi.y).abs() < 2.45 && {
                let next = separation(&now, &taxi);
                next < 0.015 && next < separation(&before, &taxi) - 1e-6
            });
            let hit = cars.iter().enumerate().find_map(|(j, b)| {
                if j == i || (now.x - b.x).abs() > 13. || (now.z - b.z).abs() > 13. || (now.y - b.y).abs() > 2.45 { return None }
                let b = MovingShape::of(b);
                let next = separation(&now, &b);
                (next < 0.015 && next < separation(&before, &b) - 1e-6).then_some((j, b))
            });
            if let Some((j, b)) = hit {
                if balance.is_none() { rebound(cars, minds, i, |a| separation(a, &b), Some(j)) }
                blocked = true;
            }
            if !blocked && let Some(w) = walls.iter().find(|w| {
                let next = obstacle_gap(&now, w);
                next < 0.015 && next < obstacle_gap(&before, w) - 1e-6
            }) {
                if balance.is_none() { rebound(cars, minds, i, |a| obstacle_gap(a, w), None) }
                blocked = true;
            }
            let a = &mut cars[i];
            if blocked {
                (a.x, a.z, a.heading) = (before.x, before.z, before.heading);
                if balance.is_some() || water { (a.vx, a.vz, a.omega) = (0., 0., 0.) }
                break;
            }
            a.y = ground.y + 0.03;
            let (s, c) = (sin(a.heading), cos(a.heading));
            a.spin += if balance.is_some() { ((a.x - before.x) * s - (a.z - before.z) * c) / d.radius } else { h * (a.vx * s - a.vz * c) / d.radius };
        }
        let a = &mut cars[i];
        if balance.is_none() {
            let damp = exp(-dt * if minds[i].resume.is_some() { 0.83 } else { 1.63 });
            a.vx *= damp;
            a.vz *= damp;
            a.omega *= exp(-dt * 2.25);
        }
        a.speed = a.vx * sin(a.heading) - a.vz * cos(a.heading);
    } else if dt > 0. {
        let a = &mut cars[i];
        (a.speed, a.vx, a.vz, a.omega) = (0., 0., 0., 0.);
    }
    let (a, m) = (&mut cars[i], &mut minds[i]);
    if let Some(b) = &mut m.balance {
        let side = a.vx * cos(b.heading) + a.vz * sin(b.heading);
        let lean = clamp(side * 0.083 - 0.045 * a.omega, -0.19, 0.19) + 0.042 * clamp01(1. - a.speed.abs());
        a.roll += (lean - a.roll) * (1. - exp(-dt * 9.));
        a.speed = a.speed.max(0.);
        if hypot(a.vx, a.vz) > 0.03 { return }
        b.held += dt;
        a.stuck += dt;
    }
    let Some(resume) = &mut m.resume else { return };
    resume.wait -= dt;
    if resume.wait > 0. { return }
    if balance.is_some() && !clear_to_ride(g, i, cars) {
        resume.wait = 0.35;
        return;
    }
    let (a, Some(Resume { mut route, .. })) = (&mut cars[i], m.resume.take()) else { return };
    if route.rejoin(g.roads, a) {
        m.balance = None;
        m.crashed = false;
        (a.stuck, a.omega) = (0., 0.);
        a.speed = a.speed.max(0.);
        m.target = a.speed;
        route.place_among(g.roads, Some(Crowd { minds, me: Some(i) }), a, 0.);
        minds[i].route = Some(route);
    }
}
