//! What drivers do to each other and to the taxi: make way when it honks or
//! flashes, change lanes when they are impatient, start before the green and
//! lean on the horn. From src/traffic/drivers.ts.
use super::course::{Course, Waypoint};
use super::flow::{Mind, Scene};
use super::single_file::Crowd;
use super::yielding::Body;
use crate::car::math::{atan2, cos, hypot, sin};
use crate::fleet::{BUS, DIMENSIONS, FleetCar, courier};
use crate::gap::{MovingShape, obstacle_gap, separation};
use crate::roads::Roads;
use crate::roads::js::{Random, clamp, round, sq};
use crate::signals::{Phase, light_phase};

/// What the taxi tells the others.
#[derive(Clone, Copy, Debug, Default)]
pub struct Signals {
    pub horn: bool, pub flash: bool,
    /// The game itself holds the taxi still, for a fare or before the first move of a shift.
    pub waiting: bool,
    /// The blue lamp on the roof is turning.
    pub beacon: bool,
}
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Answer { Left, Right, Go, Retort }
/// How a car answered the taxi.
#[derive(Clone, Copy, Debug)]
pub struct Reply { pub kind: Answer, pub id: i64, pub x: f64, pub z: f64 }
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HonkKind { Tap, Double, Long }
/// A horn that asks nothing of the taxi.
#[derive(Clone, Copy, Debug)]
pub struct Honk { pub kind: HonkKind, pub id: i64, pub x: f64, pub z: f64 }

#[derive(Clone, Copy, Debug)]
pub struct Driver { pub bold: bool, pub try_at: f64, pub rush_until: f64, pub cool_until: f64, pub blink_at: f64, pub warn_at: f64 }
pub fn driver_for(id: i64, clock: f64) -> Driver {
    // Separate from the spawn stream so a honk doesn't reroll the next cars.
    let mut r = Random::new(id * 41731);
    Driver { bold: r.next() < 0.4, try_at: clock + 0.45 + r.next() * 2., rush_until: 0., cool_until: 0., blink_at: -10., warn_at: -15. }
}
/// How long one driver puts up with a blocked lane, and how far their
/// complaint has escalated. Buses have a temper too, but no Driver.
#[derive(Clone, Copy, Debug, Default)]
pub struct Temper { patience: f64, grudge: f64, limit: u32, held: f64, wait: f64, nags: u32, sighs: u32, next: f64, sore: f64 }
fn temper<'a>(a: &FleetCar, m: &'a mut Mind) -> &'a mut Temper {
    let bold = m.driver.is_some_and(|d| d.bold);
    m.temper.get_or_insert_with(|| {
        let (mut r, bus) = (Random::new(a.id * 7349 + 17), a.kind == BUS);
        let patience = if bus { 3.8 + r.next() * 2.2 } else if bold { 1.2 + r.next() * 0.7 } else { 1.7 + r.next() * 1.3 };
        Temper { patience, grudge: 3. + r.next() * 4.5, limit: if bus { 2 } else { 5 }, ..Temper::default() }
    })
}

fn size(kind: usize) -> (f64, f64) { let d = &DIMENSIONS[kind]; (d.length, d.width) }
fn near(a: (f64, f64), b: (f64, f64), r: f64) -> bool { sq(a.0 - b.0) + sq(a.1 - b.1) < r * r }
/// Whether a car at `pose` would stand closer than `gap` to something solid.
fn walled(s: &Scene, pose: &MovingShape, gap: f64) -> bool {
    let mut walls = vec![];
    s.town.obstacles(pose.x, pose.z, 4., &mut walls);
    walls.iter().any(|w| obstacle_gap(pose, w) < gap)
}
fn on_rails(s: &Scene, x: f64, z: f64, y: f64) -> bool { s.roads.rail_at.as_ref().is_some_and(|f| f(x, z, 1.15, y)) }

// The nearest vehicle masks vehicles beyond it, even if this one is
// parked, coming the other way or busy completing a manoeuvre.
fn ahead(s: &Scene, cars: &[FleetCar], minds: &[Mind], mut range: f64, flash: bool) -> Option<usize> {
    let (t, sin, cos) = (s.taxi, sin(s.taxi.heading), cos(s.taxi.heading));
    let mut first = None;
    for (i, car) in cars.iter().enumerate() {
        if (car.y - t.y).abs() > 2.3 { continue }
        let (x, z) = (car.x - t.x, car.z - t.z);
        let d = x * sin - z * cos;
        if d <= 1. || d > range || (x * cos + z * sin).abs() > 1.86 { continue }
        first = Some(i);
        range = d;
    }
    let i = first?;
    let (car, m) = (&cars[i], &minds[i]);
    let busy = m.route.as_ref().is_none_or(|r| r.merge.is_some()) || car.kind == BUS || !flash && courier(car.kind) || m.crashed || car.parked
        || self::cos(car.heading - t.heading) < 0.8;
    (!busy).then_some(i)
}

// Check the whole destination gap, including a faster vehicle closing from
// behind. Other cars already changing lanes reserve their future space.
fn gap_clear(s: &Scene, cars: &[FleetCar], minds: &[Mind], i: usize, side: f64, next: &Course, fast: bool) -> bool {
    let a = &cars[i];
    let (sin, cos) = (sin(a.heading), cos(a.heading));
    let sweep = next.merge.as_ref().map_or(0., |m| m.end - next.s);
    let horizon = clamp(sweep / a.speed.max(6.), 1.75, 3.);
    let margin = if fast { 2.35 } else { 3.65 };
    let blocked = |b: &Body, course: Option<&Course>, taxi: bool| {
        if (b.y - a.y).abs() > 2.35 { return false }
        let (x, z) = (b.x - a.x, b.z - a.z);
        if x * x + z * z > 115. * 115. { return false }
        let (along, lateral) = (x * sin - z * cos, (x * cos + z * sin) * side);
        // A faster taxi can still catch the rear bumper just after the
        // lane change. Check the full three seconds that Junctions forecasts.
        let time = if taxi && along < 0. { 3. } else { horizon };
        let (dx, dz) = match course.filter(|c| c.merge.is_some()) {
            Some(c) => { let p = c.target(s.roads, b.speed * time); (p.x - b.x, p.z - b.z) }
            None => (b.vx * time, b.vz * time),
        };
        let lateral_end = lateral + (dx * cos + dz * sin) * side;
        if lateral.max(lateral_end) < 0.93 || lateral.min(lateral_end) > 5.55 { return false }
        let along_end = along + dx * sin - dz * cos - a.speed * time;
        let space = (DIMENSIONS[a.kind].length + b.length) * 0.5 + margin;
        along.min(along_end) < space + 2. && along.max(along_end) > -space
    };
    if blocked(&Body::taxi(s.taxi, s.cab, 3.49), None, true)
        || cars.iter().zip(minds).enumerate().any(|(j, (b, m))| j != i && blocked(&Body::car(b, m), m.route.as_deref(), false)) { return false }
    for p in s.people {
        if !p.crossing || (p.y - a.y).abs() > 2.35 { continue }
        let (x, z) = (p.x - a.x, p.z - a.z);
        let d = x * sin - z * cos;
        if d > 0. && d < sweep + 7. && (x * cos + z * sin).abs() < 9. { return false }
    }
    let mut d = 2.;
    while d < sweep + 5. {
        let p = next.target(s.roads, d);
        if on_rails(s, p.x, p.z, p.y) { return false }
        let q = next.target(s.roads, d + 1.);
        if walled(s, &MovingShape::kind(a.id, a.kind, p.x, p.y, p.z, atan2(q.x - p.x, p.z - q.z)), 0.25) { return false }
        d += 3.;
    }
    true
}

fn switch_lane(s: &Scene, cars: &[FleetCar], minds: &mut [Mind], i: usize, fast: bool, prompt: bool) -> Option<Answer> {
    let a = &cars[i];
    let route = minds[i].route.as_deref()?;
    if a.speed < 3.2 || minds[i].driver.is_none() || route.merge.is_some() { return None }
    // Yield to the right where possible. Impatient drivers prefer passing
    // on the left, but will happily undertake if that's the open lane.
    let first: i8 = if fast { -1 } else { 1 };
    let (side, next) = [first, -first].into_iter().find_map(|side| {
        // Flashing asks for a quicker sweep, never a smaller safety gap.
        let next = route.change_lane(s.roads, Some(Crowd { minds, me: None }), side, a.speed, a.id * 2119 + round(s.clock * 10.) as i64, fast || prompt)?;
        gap_clear(s, cars, minds, i, side as f64, &next, fast).then_some((side, next))
    })?;
    minds[i].route = Some(Box::new(next));
    let d = minds[i].driver.as_mut()?;
    d.blink_at = s.clock;
    d.try_at = s.clock + 6.;
    Some(if side < 0 { Answer::Left } else { Answer::Right })
}

fn give_room(s: &Scene, cars: &[FleetCar], minds: &mut [Mind], i: usize) -> bool {
    let a = &cars[i];
    let Some(mut route) = minds[i].route.take() else { return false };
    // Don't sidestep into a parked car, a scooter filtering alongside or
    // a car already committed to the same space.
    let neighbors: Vec<usize> = (0..cars.len())
        .filter(|&j| j != i && (cars[j].y - a.y).abs() < 2.35 && near((cars[j].x, cars[j].z), (a.x, a.z), 75.)).collect();
    let made = route.keep_right(s.roads, a.kind, a.speed, |p, bearing, d| {
        if on_rails(s, p.x, p.z, p.y) { return false }
        if s.people.iter().any(|b| (b.y - p.y).abs() < 2.35 && near((p.x, p.z), (b.x, b.z), 2.4)) { return false }
        let pose = MovingShape::kind(a.id, a.kind, p.x, p.y, p.z, bearing);
        let time = d / a.speed;
        for &j in &neighbors {
            let b = &cars[j];
            let (x, z) = match minds[j].route.as_deref().filter(|r| r.merge.is_some()) {
                Some(r) => { let q = r.target(s.roads, b.speed * time); (q.x, q.z) }
                None => (b.x + b.vx * time, b.z + b.vz * time),
            };
            if (x - p.x).abs() > 10. || (z - p.z).abs() > 10. { continue }
            if separation(&pose, &MovingShape::kind(b.id, b.kind, x, b.y, z, b.heading)) < 0.34 { return false }
        }
        !walled(s, &pose, 0.28)
    });
    minds[i].route = Some(route);
    made
}

// Some drivers anticipate the green by a second and a half. Only
// release a waiting car in an empty junction. The normal crosswalk and
// junction forecasts still run after this speed decision.
fn jump_start(s: &Scene, cars: &[FleetCar], minds: &mut [Mind], i: usize) {
    let Some(route) = minds[i].route.as_deref_mut() else { return };
    route.early = None;
    let a = &cars[i];
    if a.speed > 4.9 || route.merge.is_some() { return }
    let ready = |q: &&Waypoint| {
        let stop_at = q.d - route.s - DIMENSIONS[a.kind].length * 0.5 - q.clearance - 0.34;
        if route.blocked == Some(q.id) || stop_at > 1.5 || stop_at < -1.1 || s.roads.road(q.path.seg).bits & 8 != 0
            || light_phase(s.clock, q.axis(s.roads)) != Phase::Red || light_phase(s.clock + 1.55, q.axis(s.roads)) != Phase::Green { return false }
        let close = |x: f64, y: f64, z: f64, range: f64| (y - q.y).abs() < 2.6 && near((x, z), (q.x, q.z), range);
        if s.people.iter().any(|p| p.crossing && close(p.x, p.y, p.z, 18.)) { return false }
        let conflict = |x: f64, y: f64, z: f64, heading: f64, speed: f64, vx: f64, vz: f64| {
            if !close(x, y, z, 15. + speed.abs() * 2.3) { return false }
            let (dx, dz) = (x - a.x, z - a.z);
            // Ignore a queue waiting behind us, or a car in the same direction
            // already moving away from the junction.
            !(cos(heading - a.heading) > 0.91 && (dx * sin(a.heading) - dz * cos(a.heading) < 1. || (x - q.x) * vx + (z - q.z) * vz > 0.))
        };
        let t = s.taxi;
        !conflict(t.x, t.y, t.z, t.heading, t.speed, t.vx, t.vz)
            && !cars.iter().enumerate().any(|(j, b)| j != i && conflict(b.x, b.y, b.z, b.heading, b.speed, b.vx, b.vz))
    };
    let early = route.line[route.current + 1..].iter().take_while(|q| q.d - route.s <= 20.).find(|q| q.stop & 1 != 0).filter(ready).map(|q| q.id);
    route.early = early;
}

// Bumper gap to a body squarely in the lane ahead, measured the way the
// car-following rule does. Infinity when the lane ahead is clear.
fn gap_ahead(a: &FleetCar, b: &Body) -> f64 {
    let (x, z) = (b.x - a.x, b.z - a.z);
    if x.abs() > 14. || z.abs() > 14. || (b.y - a.y).abs() > 2.3 { return f64::INFINITY }
    let (sn, cs) = (sin(a.heading), cos(a.heading));
    let along = x * sn - z * cs;
    if along < 0.05 { return f64::INFINITY }
    let (length, width) = size(a.kind);
    let (p, q) = (cos(a.heading - b.heading).abs(), sin(a.heading - b.heading).abs());
    if (x * cs + z * sn).abs() > (width + b.width * p + b.length * q) * 0.5 + 0.27 { return f64::INFINITY }
    along - (b.length * p + b.width * q + length) * 0.5
}
/// The taxi as that rule and the horns measure it.
fn taxi(s: &Scene) -> Body { Body::taxi(s.taxi, s.cab, 3.5) }

/// The nearest car within reach that this one is queued behind.
fn leader(cars: &[FleetCar], minds: &[Mind], i: usize, mut reach: f64) -> Option<usize> {
    let mut lead = None;
    for (j, b) in cars.iter().enumerate() {
        if j == i { continue }
        let gap = gap_ahead(&cars[i], &Body::car(b, &minds[j]));
        if gap < reach { lead = Some(j); reach = gap }
    }
    lead
}

#[derive(PartialEq)]
enum Light { None, Green, Held }
/// The first signal still ahead on a driver's own route.
fn signal_ahead(g: &Roads, a: &FleetCar, r: &Course, clock: f64, range: f64) -> Light {
    let half = DIMENSIONS[a.kind].length * 0.5;
    for q in &r.line[r.current + 1..] {
        let d = q.d - r.s;
        if d > range { break }
        if q.stop & 1 == 0 || d - half - q.clearance - 0.34 < -1.1 { continue }
        return if r.blocked == Some(q.id) || light_phase(clock, q.axis(g)) != Phase::Green { Light::Held } else { Light::Green };
    }
    Light::None
}

/// Someone on a crossing ahead. Nobody sounds a horn at them.
fn yielding(s: &Scene, a: &FleetCar, reach: f64) -> bool {
    let (sin, cos) = (sin(a.heading), cos(a.heading));
    s.people.iter().any(|p| {
        if !p.crossing || (p.y - a.y).abs() > 2.4 { return false }
        let (x, z) = (p.x - a.x, p.z - a.z);
        let d = x * sin - z * cos;
        d > 0. && d < reach && (x * cos + z * sin).abs() < 8.
    })
}

// A queue, a wreck or a car lying across the taxi's lane, or traffic
// crossing its nose that it has to give way to. Gaps run bumper to
// bumper, so a bus ahead counts from its tail and not from its middle.
fn taxi_waits(s: &Scene, cars: &[FleetCar], i: usize) -> bool {
    let (t, sn, cs, long) = (s.taxi, sin(s.taxi.heading), cos(s.taxi.heading), taxi(s).length);
    cars.iter().enumerate().any(|(j, b)| {
        if j == i || b.parked || (b.y - t.y).abs() > 2.3 { return false }
        let (x, z) = (b.x - t.x, b.z - t.z);
        if x * x + z * z > 22. * 22. { return false }
        let (d, side) = (x * sn - z * cs, (x * cs + z * sn).abs());
        if d < 1. { return false }
        let ((length, width), p, q) = (size(b.kind), cos(b.heading - t.heading).abs(), sin(b.heading - t.heading).abs());
        b.speed < 3. && d - (length * p + width * q + long) * 0.5 < 8.5 && side < (width * p + length * q) * 0.5 + 0.95
            || b.speed > 1.5 && side < 9. && d < 16. && p < 0.75
    })
}

// Oncoming cars about to pass on the taxi's left. A taxi waiting to turn
// across them has a reason to stand, so the driver behind gives it longer.
fn oncoming_stream(s: &Scene, cars: &[FleetCar], i: usize) -> bool {
    let (t, sin, cos) = (s.taxi, sin(s.taxi.heading), cos(s.taxi.heading));
    cars.iter().enumerate().any(|(j, b)| {
        if j == i || b.parked || (b.y - t.y).abs() > 2.3 { return false }
        // How fast it is coming down the road towards the taxi.
        let closing = b.vz * cos - b.vx * sin;
        if closing < 1.5 || closing < 0.75 * hypot(b.vx, b.vz) { return false }
        let (x, z) = (b.x - t.x, b.z - t.z);
        let (d, side) = (x * sin - z * cos, x * cos + z * sin);
        d > 0. && d < 6. + closing * 3.2 && side < -0.9 && side > -7.
    })
}

#[derive(Clone, Copy)]
struct Pending { id: i64, at: f64, until: f64, range: f64, roll: f64, flash: bool, answered: bool }
#[derive(Default)]
pub struct Drivers {
    horn: bool, flash: bool,
    next: f64,
    serial: i64,
    last_complaint: f64,
    /// Horns to come: who, when, and where they were when it was decided.
    queue: Vec<(f64, Honk)>,
    sounded: i64,
    heard: f64, hush: f64, grumble: f64,
    pending: Option<Pending>,
}
impl Drivers {
    pub fn new() -> Self { Drivers { last_complaint: -6., ..Default::default() } }

    /// What the car ahead makes of the taxi's horn and lights.
    pub fn respond(&mut self, s: &Scene, cars: &[FleetCar], minds: &mut [Mind], input: Signals) -> Option<Reply> {
        let (clock, Signals { horn, flash, .. }) = (s.clock, input);
        // The blue lamp asks everyone in reach, one car after another.
        let lamp = input.beacon && !flash && !horn && self.pending.is_none() && clock >= self.next && s.taxi.speed > 2.5;
        let pull = flash && !self.flash || lamp;
        let tap = horn && !self.horn;
        (self.horn, self.flash) = (horn, flash);
        // A driver may ignore a horn. The light signal is a separate, explicit
        // request to pass. It takes priority even just after a refused honk.
        if pull || tap && self.pending.is_none() && clock >= self.next {
            let range = if lamp { 80. } else if pull { 55. } else { 35. };
            if let Some(i) = ahead(s, cars, minds, range, pull) {
                let id = cars[i].id;
                let driver = if courier(cars[i].kind) { None } else { Some(minds[i].driver.get_or_insert_with(|| driver_for(id, clock))) };
                if let Some(q) = self.pending.as_mut().filter(|q| pull && q.id == id && q.flash) { q.until = clock + 3.6 }
                else if pull || driver.as_ref().is_some_and(|d| clock >= d.cool_until) {
                    self.serial += 1;
                    let mut r = Random::new(id * 5113 + self.serial * 911);
                    let at = clock + if pull { 0.14 + r.next() * 0.11 } else { 0.17 + r.next() * 0.26 };
                    self.pending = Some(Pending { id, at, range, roll: r.next(), flash: pull, until: clock + 3.6, answered: false });
                    self.next = clock + if lamp { 0.55 } else { 1.25 };
                    if let Some(d) = driver { d.cool_until = clock + 3.5 + r.next() * 1.5 }
                }
            }
        }
        let Some(mut q) = self.pending else {
            return if !horn && !flash && clock >= self.next { self.protest(s, cars, minds) } else { None };
        };
        if clock < q.at { return None }
        self.pending = None;
        let i = ahead(s, cars, minds, q.range + 6., q.flash).filter(|&i| cars[i].id == q.id)?;
        let a = &cars[i];
        let reply = |kind| Some(Reply { kind, id: a.id, x: a.x, z: a.z });
        let Some(bold) = minds[i].driver.map(|d| d.bold) else {
            // Couriers keep to the edge of the carriageway. Never send them into
            // another lane, or turn a bicycle into a speeding car.
            return if q.flash && courier(a.kind) && give_room(s, cars, minds, i) { reply(Answer::Go) } else { None };
        };
        if q.flash || q.roll < 0.73 - if bold { 0.18 } else { 0. } {
            if let Some(lane) = switch_lane(s, cars, minds, i, false, q.flash) { return reply(lane) }
            // Keep looking for a gap if traffic blocks a requested move. Stay
            // in the regular following and junction forecasts the whole time.
            let again = q.flash && clock < q.until;
            if again {
                q.at = clock + 0.18;
                let d = minds[i].driver.as_mut()?;
                d.try_at = d.try_at.max(q.at + 0.06);
            }
            let keep = |q| if again { Some(q) } else { None };
            self.pending = keep(q);
            if q.answered { return None }
            let space = q.flash && give_room(s, cars, minds, i);
            q.answered = true;
            let m = &mut minds[i];
            let wanted = m.route.as_ref()?.speed(s.roads, clock, a, m.manner());
            if m.target > (a.speed - 0.45).max(2.5) && wanted > a.speed - 0.45 {
                let d = m.driver.as_mut()?;
                d.rush_until = clock + 4.5;
                d.try_at = d.try_at.max(d.rush_until);
                self.pending = keep(q);
                return reply(Answer::Go);
            }
            if space { self.pending = keep(q); return reply(Answer::Go) }
        }
        if !q.flash && (q.roll > (if bold { 0.68 } else { 0.88 }) || q.roll < 0.23) { return reply(Answer::Retort) }
        None
    }

    // An impatient driver will sometimes object if the taxi cuts into
    // their braking space. Predict the lateral gap before sounding a horn
    // so an ordinary pass in the next lane and a queue at rest stay quiet.
    fn protest(&mut self, s: &Scene, cars: &[FleetCar], minds: &mut [Mind]) -> Option<Reply> {
        let (t, clock) = (s.taxi, s.clock);
        if clock - self.last_complaint < 4. || t.speed.abs() < 3.5 { return None }
        for (a, m) in cars.iter().zip(minds) {
            let Some(d) = &mut m.driver else { continue };
            if clock - d.warn_at < 9. || m.route.is_none() || a.parked || m.crashed || a.speed < 6. || (a.y - t.y).abs() > 1.6 { continue }
            let (x, z) = (t.x - a.x, t.z - a.z);
            if x * x + z * z > 17. * 17. { continue }
            let (sn, cs) = (sin(a.heading), cos(a.heading));
            let gap = x * sn - z * cs - (taxi(s).length + DIMENSIONS[a.kind].length) * 0.5;
            if !(0.18..=13.).contains(&gap) { continue }
            let approach = a.speed - (t.vx * sn - t.vz * cs);
            if approach <= 3.1 { continue }
            let time = gap / approach;
            if time > 1.02 { continue }
            let sideways = x * cs + z * sn;
            let offset = sideways + time * (t.vx * cs + t.vz * sn);
            if sideways.abs() > 2.55 || offset.abs() > 1.27 { continue }
            d.warn_at = clock;
            self.last_complaint = clock;
            if d.bold { return Some(Reply { kind: Answer::Retort, id: a.id, x: a.x, z: a.z }) }
            // A calmer driver flashes, often with a short horn, and leaves it
            // there. That is no argument for the cab to talk about.
            if self.roll(a).next() < 0.6 { self.queue.push((clock, Honk { kind: HonkKind::Tap, id: a.id, x: a.x, z: a.z })) }
            return None;
        }
        None
    }

    // Separate from both the spawn stream and the replies to the taxi's
    // own signals, so an extra horn never changes who moves over.
    fn roll(&mut self, a: &FleetCar) -> Random {
        self.sounded += 1;
        Random::new(a.id * 7349 + self.sounded * 613)
    }

    /// The taxi has hit this car. Called before the impact takes its route away.
    pub fn struck(&mut self, a: &FleetCar, m: &mut Mind, clock: f64) {
        if a.parked || m.crashed || m.route.is_none() || courier(a.kind) { return }
        let t = temper(a, m);
        if clock < t.sore { return }
        t.sore = clock + 6.;
        t.next = clock + 3.;
        let at = clock + 0.2 + self.roll(a).next() * 0.3;
        self.queue.push((at, Honk { kind: HonkKind::Long, id: a.id, x: a.x, z: a.z }));
    }

    // Horns that ask nothing of the taxi: a blocked lane, a bump, a cut-in,
    // a wrong-way taxi and the odd grumble in a queue. One driver at a time,
    // so a jam sounds impatient without turning into a wall of noise.
    pub fn vent(&mut self, s: &Scene, cars: &[FleetCar], minds: &mut [Mind], think: bool, waiting: bool, out: &mut Vec<Honk>) {
        let (clock, hush) = (s.clock, &mut self.hush);
        self.queue.retain(|&(at, mut honk)| {
            if clock < at { return true }
            // One horn at a time here too. A second driver hit in the same
            // crash waits for the first to finish, and a late one lets it go.
            if clock < *hush { return clock <= at + 1.6 }
            if let Some(a) = cars.iter().find(|a| a.id == honk.id) { (honk.x, honk.z) = (a.x, a.z) }
            out.push(honk);
            *hush = clock + 1.2;
            false
        });
        if !think { return }
        let dt = (clock - self.heard).min(0.3);
        self.heard = clock;
        if dt <= 0. { return }
        let (t, body) = (s.taxi, taxi(s));
        for (i, a) in cars.iter().enumerate() {
            // Parked and crashed cars have no route. Couriers ring nothing.
            let Some(route) = minds[i].route.as_deref() else { continue };
            if courier(a.kind) { continue }
            let (x, z) = (t.x - a.x, t.z - a.z);
            if x * x + z * z > 70. * 70. { continue }
            if a.speed > 0.5 {
                // Crawling behind a dawdling taxi wears on a driver as well.
                if a.speed < 4.5 && t.speed.abs() > 0.3 && t.speed.abs() < 3.5
                    && a.speed < 0.35 * route.speed(s.roads, clock, a, minds[i].manner()) && gap_ahead(a, &body) < 3.8 + 0.61 * a.speed {
                    self.behind_taxi(s, cars, minds, i, dt, waiting, true, out);
                    continue;
                }
                if a.speed > 1.5 && let Some(m) = &mut minds[i].temper { (m.held, m.nags, m.sighs) = (0., 0, 0) }
                if a.speed > 2. && minds[i].driver.is_some() && clock >= self.hush { self.oncoming(s, a, &mut minds[i], x, z, out) }
                continue;
            }
            if gap_ahead(a, &body) < 2.4 { self.behind_taxi(s, cars, minds, i, dt, waiting, false, out) }
            else if minds[i].driver.is_some() && a.stuck > 1. { self.in_queue(s, cars, minds, i, dt, out) }
        }
    }

    // Held up by the taxi with the road ahead of it open: a tap, then a
    // double with the headlights, then the driver leans on the horn.
    #[allow(clippy::too_many_arguments)]
    fn behind_taxi(&mut self, s: &Scene, cars: &[FleetCar], minds: &mut [Mind], i: usize, dt: f64, waiting: bool, crawl: bool, out: &mut Vec<Honk>) {
        let (a, clock) = (&cars[i], s.clock);
        let manner = minds[i].manner();
        let Some(route) = minds[i].route.as_deref() else { return };
        let light = signal_ahead(s.roads, a, route, clock, 34.);
        let held = !waiting && (light == Light::Held || route.speed(s.roads, clock, a, manner) < 2.2 || yielding(s, a, 24.) || taxi_waits(s, cars, i));
        let m = temper(a, &mut minds[i]);
        if waiting {
            // A fare is getting in or out. Nobody blames the driver for that.
            (m.held, m.nags) = (0., 0);
            return;
        }
        if held { m.held = 0.; return }
        // A crawl is easier to bear than a standstill, and a taxi giving way
        // to oncoming cars is given about three times as long.
        m.held += dt * if crawl { 0.5 } else if oncoming_stream(s, cars, i) { 0.35 } else { 1. };
        // Nobody waits long behind a car asleep at a green light.
        let due = if m.nags != 0 { m.wait } else if light == Light::Green && !crawl { 0.65 + 0.3 * m.patience } else { m.patience };
        if m.held < due || clock < m.next || clock < self.hush { return }
        let mut r = self.roll(a);
        out.push(Honk { kind: match m.nags { 0 => HonkKind::Tap, 1 => HonkKind::Double, _ => HonkKind::Long }, id: a.id, x: a.x, z: a.z });
        m.nags += 1;
        m.held = 0.;
        // After a few goes the driver gives up for a while.
        m.wait = if m.nags >= m.limit { 20. + r.next() * 10. } else if m.nags == 1 { 1.5 + r.next() * 1.1 }
            else if m.nags == 2 { 2.2 + r.next() * 1.4 } else { 5. + r.next() * 3.5 };
        self.hush = clock + 1.1 + r.next() * 0.9;
        if m.nags > 1 && let Some(d) = &mut minds[i].driver { d.warn_at = clock }
    }

    // The taxi coming the wrong way down this driver's lane.
    fn oncoming(&mut self, s: &Scene, a: &FleetCar, mind: &mut Mind, x: f64, z: f64, out: &mut Vec<Honk>) {
        let (t, clock) = (s.taxi, s.clock);
        if (a.y - t.y).abs() > 1.6 || cos(a.heading - t.heading) > -0.8 { return }
        let (sin, cos) = (sin(a.heading), cos(a.heading));
        let pace = t.vx * sin - t.vz * cos;
        if pace > -2.5 { return }
        let gap = x * sin - z * cos - (taxi(s).length + DIMENSIONS[a.kind].length) * 0.5;
        if !(1.5..=30.).contains(&gap) { return }
        let (time, sideways) = (gap / (a.speed - pace), x * cos + z * sin);
        if time > 2.3 || sideways.abs() > 2.4 || (sideways + time * (t.vx * cos + t.vz * sin)).abs() > 1.15 { return }
        let m = temper(a, mind);
        if clock < m.next { return }
        let mut r = self.roll(a);
        m.next = clock + 5. + r.next() * 3.;
        self.hush = clock + 1.1 + r.next() * 0.9;
        if let Some(d) = &mut mind.driver { d.warn_at = clock }
        out.push(Honk { kind: if time < 1.1 { HonkKind::Long } else { HonkKind::Double }, id: a.id, x: a.x, z: a.z });
    }

    // Stuck behind a driver who has no signal or crossing to wait for.
    // Some drivers just sigh, and each horn takes longer than the last.
    fn in_queue(&mut self, s: &Scene, cars: &[FleetCar], minds: &mut [Mind], i: usize, dt: f64, out: &mut Vec<Honk>) {
        let (a, clock) = (&cars[i], s.clock);
        if clock < temper(a, &mut minds[i]).next { return }
        let blame = leader(cars, minds, i, 3.).filter(|&l| {
            minds[l].route.is_some() && cars[l].speed <= 0.3 && !yielding(s, a, 34.)
                && minds[i].route.as_deref().is_some_and(|r| signal_ahead(s.roads, a, r, clock, 75.) != Light::Held)
        }).is_some_and(|l| {
            // The one to blame heads the queue, or sits across it. A driver
            // boxed in by the same queue is as stuck as this one. Behind the
            // taxi's own complainant, join in only once that driver has started.
            if gap_ahead(&cars[l], &taxi(s)) < 3.2 { return minds[l].temper.is_some_and(|t| t.nags != 0) }
            leader(cars, minds, l, 3.2).filter(|&n| n != i).is_none_or(|n| cos(cars[n].heading - cars[l].heading) < 0.75)
        });
        let m = temper(a, &mut minds[i]);
        if !blame { m.held = 0.; return }
        m.held += dt;
        if m.held < m.grudge || clock < self.hush || clock < self.grumble { return }
        let mut r = self.roll(a);
        m.held = 0.;
        m.next = clock + (9. + r.next() * 9.) * (1. + 0.5 * m.sighs as f64);
        self.grumble = clock + 2. + r.next() * 2.5;
        if r.next() > 0.75 { return }
        m.sighs += 1;
        self.hush = clock + 1.1 + r.next() * 0.9;
        out.push(Honk { kind: if r.next() < 0.72 { HonkKind::Tap } else { HonkKind::Double }, id: a.id, x: a.x, z: a.z });
    }
}

/// A bold driver starts early and looks for a faster lane.
pub fn impatient(s: &Scene, cars: &[FleetCar], minds: &mut [Mind], i: usize) {
    jump_start(s, cars, minds, i);
    let (a, clock) = (&cars[i], s.clock);
    let m = &mut minds[i];
    let (Some(d), Some(route)) = (&mut m.driver, m.route.as_deref()) else { return };
    if clock < d.try_at || route.merge.is_some() || a.speed < 3.5 { return }
    let mut r = Random::new(a.id * 2909 + round(d.try_at * 100.) as i64);
    d.try_at = clock + 1. + r.next() * 1.3;
    let limit = s.roads.road(route.line[route.current + 1].path.seg).limit;
    if m.target < limit / 3.6 * 1.08 || r.next() < 0.28 { switch_lane(s, cars, minds, i, true, false); }
}
