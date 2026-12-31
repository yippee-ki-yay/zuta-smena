//! All cars of the neighbourhood: where they appear, how they follow each
//! other, who is parked at the kerb and what the taxi does to them. From the
//! second half of src/traffic.ts. There are no trams here.
use super::buses::{BusTrip, Buses};
use super::course::{Course, MIN_PARKING_LENGTH, Manner, Rng, Waypoint, courier_street};
use super::drivers::{Driver, Drivers, Honk, Reply, Signals, Temper, driver_for, impatient};
use super::impact::{Balance, shove, slide};
use super::lanes::Lanes;
use super::parking::{DORCOL, JGS, JGW, SLAVIJA_EAST, taxi_parking_reserved};
use super::single_file::{Crowd, single_file};
use super::yielding::{Body, Junctions, closing};
use crate::car::math::{atan2, cos, hypot, sin};
use crate::car::{shape::Cab, types::{Impact, VehicleState}};
use crate::fleet::{BICYCLE, BUS, DIMENSIONS, FleetCar, SCOOTER, courier};
use crate::gap::{MovingShape, Pedestrian, obstacle_gap};
use crate::roads::{RoadId, Roads, SegId, XZ, closest_t, d2_seg, kerbs::widened, on_seg};
use crate::roads::js::{Random, clamp, round};
use crate::signals::{Phase, light_phase};
use crate::town::Town;
use crate::tumble::{KNOCK, SOFT_MASS};
use crate::{Collider, Movable, Shape};
use std::{collections::HashSet, f64::consts::PI, sync::{Arc, LazyLock}};

const COLORS: [u32; 24] = [
    0xd3d7d9, 0x343947, 0xdec2a0, 0x27272e, 0xb9bdc4, 0xf6f5ee, 0x3c4345, 0x121722, 0x153c64, 0x949ca4, 0x707978, 0xebedeb,
    0x9f2826, 0xe4ded0, 0xa0a89b, 0x8b1b28, 0x0a456f, 0xf6f4ed, 0x4a5868, 0x2c3443, 0xdfb959, 0xdbdeda, 0x647782, 0xf1f1f1,
];
const KINDS: [usize; 34] = [
    11, 1, 12, 0, 8, 3, 5, 11, 13, 9, 2, 1, 14, 0, 3, 11, 12, 6, 0, 10, 5, 6, 14, 0, 2, 12, 1, 5, 7, 13, 14, 11, 1, 2,
];
const VINTAGE: [u32; 8] = [0xeee6cd, 0xbb382c, 0x325963, 0xafcabe, 0xbbd4e0, 0xe7b747, 0x702930, 0xeeeeec];
const BICYCLES: [u32; 5] = [0x1f2d35, 0x344756, 0xdaa337, 0x944039, 0x819396];
const NIVAS: [u32; 6] = [0xe5dfc9, 0x63694f, 0x4a505a, 0xf6f4ef, 0x7d8861, 0x205157];
const PICKS: [usize; 18] = [0, 1, 2, 5, 7, 11, 12, 8, 0, 6, 9, 5, 10, 11, 12, 13, 14, 14];
static BAY_CARS: LazyLock<Vec<usize>> = LazyLock::new(|| PICKS.into_iter().filter(|k| length(*k) < 4.96).collect());
/// Belgrade parks on every kerb it can. Moving cars keep their own budget.
const MOST_CARS: usize = 232;
/// See `course`: nobody but the taxi turns into Majora Ilića.
const SHUNNED: i64 = 80581173;

fn width(kind: usize) -> f64 { DIMENSIONS[kind].width }
fn length(kind: usize) -> f64 { DIMENSIONS[kind].length }
fn floor(v: f64) -> usize { v as usize }

/// All that `FleetCar` does not say about a car. The web game's `Agent` is both.
#[derive(Default)]
pub struct Mind {
    /// None for a parked car and a wreck.
    pub route: Option<Box<Course>>,
    pub resume: Option<Resume>,
    pub crashed: bool,
    /// 1 keeps to the limit.
    pub pace: f64,
    /// The speed it is after.
    pub target: f64,
    /// Buses keep to a timetable and couriers to their legs. Neither has one.
    pub driver: Option<Driver>,
    /// Has to brake as hard as it can.
    pub(super) urgent: bool,
    pub(super) balance: Option<Balance>,
    pub(super) temper: Option<Temper>,
    // A vehicle easing out of a queue must keep checking the actual sweep
    // after its first half metre per second. Otherwise a tangent-only stop
    // immediately resets the launch and the driver inches ahead forever.
    pub(super) easing: f64,
}
impl Mind {
    pub(super) fn manner(&self) -> Manner {
        self.driver.map_or(Manner::calm(self.pace), |d| Manner { pace: self.pace, rush_until: d.rush_until, bold: d.bold })
    }
}
/// The way a bumped car had, and the seconds until it takes it again.
pub struct Resume { pub route: Box<Course>, pub wait: f64 }

/// What all of traffic looks at during one frame.
pub struct Scene<'a> {
    pub roads: &'a Roads, pub town: &'a dyn Town, pub taxi: &'a VehicleState, pub cab: &'a Cab, pub people: &'a [Pedestrian], pub clock: f64,
}

/// `Collider::id` of a car. Walls count up from 0 and never get this high.
pub fn collider_id(car: i64) -> u64 { 1 << 63 | car as u64 }
/// `FleetCar::id` for the id of an `Impact`, or None for a wall.
pub fn car_id(collider: u64) -> Option<i64> { (collider >> 63 == 1).then_some((collider << 1) as i64 >> 1) }

// At the eastern Terazije signal a late amber arrival can still be
// crossing when the short link turns green. Both turns into northbound
// Terazije also get green together. The right turn goes before a U-turn
// unless the latter is already inside the junction.
fn clear_terazije(g: &Roads, cars: &[FleetCar], minds: &mut [Mind]) {
    let way = |r: &Course, i: usize| r.line.get(i).map(|q| g.road(q.path.seg).id);
    let (mut northbound, mut from_square, mut returning) = (false, false, false);
    for (car, m) in cars.iter().zip(minds.iter_mut()) {
        let Some(r) = &mut m.route else { continue };
        r.blocked = None;
        let i = if way(r, r.current + 1) == Some(676885138) { r.current } else { r.current + 1 };
        let bar = &r.line[i];
        if bar.stop == 0 || way(r, i + 1) != Some(676885138) { continue }
        let (d, limit) = (bar.d - r.s, bar.clearance + length(car.kind) * 0.5 + 0.34);
        let inside = d.abs() <= limit - 1.1;
        match way(r, i) {
            Some(23786175) => northbound |= inside,
            Some(23078542) => returning |= inside,
            Some(768501209) => from_square |= d > -limit && d < limit + (car.speed * 2.6).max(4.),
            _ => {}
        }
    }
    if !northbound && !from_square && !returning { return }
    for r in minds.iter_mut().filter_map(|m| m.route.as_mut()) {
        let i = if way(r, r.current + 1) == Some(1426682761) { r.current + 2 } else { r.current + 1 };
        let Some(bar) = r.line.get(i) else { continue };
        let blocked = match g.road(bar.path.seg).id {
            23078542 => northbound || from_square && way(r, i + 1) == Some(676885138),
            768501209 => bar.path.rev && g.segs[bar.path.seg].i == 0. && (northbound || returning),
            _ => false,
        };
        if blocked { r.blocked = Some(bar.id) }
    }
}

fn initialize(id: i64, kind: usize, mut rng: impl FnMut() -> f64) -> (FleetCar, Mind) {
    let finishes: &[u32] = match kind { BICYCLE => &BICYCLES, 8 => &NIVAS, 9 | 13 => &VINTAGE, _ => &COLORS };
    let color = if kind == SCOOTER { 0x00b4d8 } else if kind == BUS { if rng() < 0.62 { 0xb62225 } else { 0x206090 } }
        else if kind == 6 && rng() < 0.8 { 0xefefed } else { finishes[floor(rng() * finishes.len() as f64)] };
    // Buses keep to a timetable and couriers to their legs. Everyone else
    // drives at or a little over the limit.
    let pace = if kind == BUS || courier(kind) { 0.72 + rng() * 0.28 } else { 0.82 + rng() * 0.3 };
    (FleetCar { id, kind, color, ..Default::default() }, Mind { pace, easing: -1., ..Default::default() })
}
// A refill beyond a stop bar has no opportunity to yield on red.
// Reject it if its initial velocity puts it in crossing traffic before
// it can brake. The normal occupancy checks only see the current pose.
fn cuts_across(a: &FleetCar, b: &FleetCar) -> bool {
    if (a.y - b.y).abs() > 2.4 || cos(a.heading - b.heading).abs() > 0.8 { return false }
    let (x, z, vx, vz) = (b.x - a.x, b.z - a.z, a.vx - b.vx, a.vz - b.vz);
    let t = (x * vx + z * vz) / (vx * vx + vz * vz);
    t > 0. && t < 0.14 + a.speed / 4.85 && hypot(x - t * vx, z - t * vz) < (length(a.kind) + length(b.kind)) * 0.5
}
fn refill_conflict(g: &Roads, a: &FleetCar, route: &Course, cars: &[FleetCar], minds: &[Mind], clock: f64) -> bool {
    let q: &Waypoint = &route.line[1];
    if !g.inside_junction(q.path.seg) && (q.stop & 1 == 0 || q.d - route.s >= q.clearance + length(a.kind) * 0.5 + 0.34) { return false }
    light_phase(clock, q.axis(g)) == Phase::Red && cars.iter().zip(minds).any(|(b, m)| m.route.is_some() && cuts_across(a, b))
}
/// Whether a car stands in another, or with `extra` metres too close before or behind it.
fn overlaps(p: &FleetCar, b: &Body, extra: f64) -> bool {
    if (p.y - b.y).abs() > 2.65 { return false }
    let (dx, dz) = (b.x - p.x, b.z - p.z);
    // Further than any two buses reach.
    if dx.abs() > 60. || dz.abs() > 60. { return false }
    let (c, s) = (cos(p.heading), sin(p.heading));
    let (a, q) = (cos(b.heading - p.heading).abs(), sin(b.heading - p.heading).abs());
    (dx * c + dz * s).abs() < (width(p.kind) + a * b.width + q * b.length) * 0.5 + 0.26
        && (dx * s - dz * c).abs() < (length(p.kind) + a * b.length + q * b.width) * 0.5 + extra
}
/// The speed that is safe behind or beside `b`, at most `speed`. `c` and `s` are of the heading of `a`.
fn following(a: &FleetCar, (c, s): (f64, f64), m: &Mind, b: &Body, speed: f64) -> f64 {
    if (a.y - b.y).abs() > 2.3 { return speed }
    let (dx, dz) = (b.x - a.x, b.z - a.z);
    if dx * dx + dz * dz > 56. * 56. { return speed }
    let (along, lat) = (s * dx - c * dz, c * dx + s * dz);
    if along < 0.05 { return speed }
    let (l, w) = (b.length / 2., b.width / 2.);
    let (parallel, cross) = (cos(a.heading - b.heading), sin(a.heading - b.heading).abs());
    if parallel < -0.7 && lat.abs() > 1.02 { return speed }
    let gap = along - l * parallel.abs() - w * cross - length(a.kind) * 0.5;
    let limit = width(a.kind) * 0.5 + w * parallel.abs() + l * cross + 0.27;
    if lat.abs() > limit {
        if b.routed && parallel.abs() < 0.75 && b.id < a.id && lat.abs() < 12. && along < 13. && b.speed > 1. {
            let arrival = along / a.speed.max(1.);
            if (lat + arrival * (c * b.vx + s * b.vz)).abs() < 3. { return speed.min((gap - 2.7).max(0.) * 0.7) }
        }
        return speed;
    }
    // Mid-turn, the tangent points into the parking row on the exit.
    // Let Junctions check the curved path against stationary parked cars.
    if b.parked && m.route.as_ref().is_some_and(|r| r.turning()) { return speed }
    let theirs = (s * b.vx - c * b.vz).max(0.);
    // Buses, bicycles and scooters have no Driver and keep their old gap.
    let safe = 1.25 + (a.speed * m.driver.map_or(0.69, |d| if d.bold { 0.4 } else { 0.61 })).max(0.);
    if gap <= 0.9 { return 0. }
    if gap < safe { return speed.min(theirs + 1.45 * (gap - safe)).max(0.) }
    speed.min((theirs * theirs + (gap - safe).max(0.) * 6.8).sqrt())
}

/// Cars that move, while more are being added.
struct Tally { first: bool, opening: bool, count: usize }

pub struct Traffic {
    /// The same car has the same place in both.
    cars: Vec<FleetCar>,
    minds: Vec<Mind>,
    /// Horns sounded during the last update. They ask nothing of the taxi.
    pub honks: Vec<Honk>,
    /// Seconds since the reset. The traffic lights run on it.
    pub clock: f64,
    /// 1 is a normal day, 0 empties the streets.
    pub density: f64,
    /// How much bigger the taxi is than the Yugo. Set it when the car changes.
    pub cab: Cab,
    spawn_time: f64,
    control_time: f64,
    uid: i64,
    rng: Rng,
    /// Kerb spaces that are taken, by the id of the car.
    slots: HashSet<i64>,
    junctions: Junctions,
    drivers: Drivers,
    lanes: Option<Arc<Lanes>>,
    buses: Option<Arc<Buses>>,
    walls: Vec<Collider>,
}
impl Default for Traffic { fn default() -> Self { Traffic::new() } }
impl Traffic {
    /// Empty streets until the first `reset`.
    pub fn new() -> Self {
        Traffic { cars: vec![], minds: vec![], honks: vec![], clock: 0., density: 1., cab: Cab::default(), spawn_time: -1., control_time: -1., uid: 0,
            rng: Rng::new(978746), slots: HashSet::new(), junctions: Junctions::default(), drivers: Drivers::new(), lanes: None, buses: None, walls: vec![] }
    }
    /// Every vehicle, parked ones too.
    pub fn cars(&self) -> &[FleetCar] { &self.cars }
    /// What goes on in them, in the same order.
    pub fn minds(&self) -> &[Mind] { &self.minds }
    /// How far a courier who has just been bumped looks round, -0.9 to 0.9. By place in `cars`.
    pub fn glance(&self, i: usize) -> f64 { self.minds[i].balance.map_or(0., |b| b.glance()) }

    /// A new day around the taxi. Always the same one at the same place.
    pub fn reset(&mut self, roads: &Roads, town: &dyn Town, taxi: &VehicleState) {
        self.lanes.get_or_insert_with(|| Arc::new(Lanes::new(roads)));
        self.buses.get_or_insert_with(|| Arc::new(Buses::new(roads)));
        self.cars.clear();
        self.minds.clear();
        self.slots.clear();
        (self.clock, self.uid, self.spawn_time, self.control_time) = (0., 0, 0., -1.);
        self.drivers = Drivers::new();
        self.rng = Rng::new(417769);
        self.spawn(roads, town, taxi, true);
        self.compute(roads, town, taxi, &[]);
        for (a, m) in self.cars.iter_mut().zip(&self.minds) { if m.route.is_some() { a.speed = m.target.min(a.speed) } }
        self.update(0., roads, town, taxi, &[], Signals::default());
    }

    #[allow(clippy::too_many_arguments)]
    fn try_car(&mut self, g: &Roads, s: &VehicleState, n: &mut Tally, seg: SegId, t: f64, rev: bool, kind: usize, lane: i64, nearby: bool, paint: Option<u32>, trip: Option<BusTrip>) {
        let (q, street) = (&g.segs[seg], g.road(seg));
        // Reject nearby refills before allocating and routing a vehicle.
        if !n.first && d2_seg(q, s.x, s.z, t) < 116. * 116. { return }
        if n.opening && lane == 0 && street.id == 676603330 { return }
        if courier(kind) && !courier_street(g, seg, kind) || street.id == SHUNNED { return }
        let Some(lanes) = &self.lanes else { return };
        let crowd = Crowd { minds: &self.minds, me: None };
        if single_file(g, q.road) && crowd.oncoming(g, &lanes.passages, q.road, rev, None) { return }
        let mut route = Course::among(g, Some(crowd), lanes, seg, t, rev, lane, self.rng.clone(), kind == BUS, kind, trip);
        if route.remaining() < 24. || route.trip.as_ref().is_some_and(|t| route.remaining() < 115. || t.gap(&route.line, route.s) < 18.) { return }
        self.uid += 1;
        let (mut a, mut m) = initialize(self.uid, kind, || self.rng.next());
        a.bus_board = route.trip.as_ref().map(|t| t.board);
        a.speed = if kind == BICYCLE { 3.6 + self.rng.next() * 1.3 } else { (5. + self.rng.next() * 4.5) * if street.idx >= 10 { 1.6 } else { 1. } };
        route.place_among(g, Some(crowd), &mut a, 0.);
        let d = hypot(a.x - s.x, a.z - s.z);
        if d < (if nearby { 3.6 } else if n.first { 11. } else { 132. }) || d > 315. || a.pitch.abs() > 0.17
            || overlaps(&a, &Body::taxi(s, &self.cab, 3.5), 8.) { return }
        if let Some(c) = paint { a.color = c }
        if self.cars.iter().zip(&self.minds).any(|(v, w)| overlaps(&a, &Body::car(v, w), 5.) || hypot(a.x - v.x, a.z - v.z) < 3.3) { return }
        if !n.first && refill_conflict(g, &a, &route, &self.cars, &self.minds, self.clock) { return }
        if kind != BUS && !courier(kind) { m.driver = Some(driver_for(a.id, self.clock)) }
        m.route = Some(Box::new(route));
        self.cars.push(a);
        self.minds.push(m);
        n.count += 1;
    }
    fn random_car(&self) -> usize { KINDS[floor(self.rng.next() * KINDS.len() as f64)] }

    fn spawn(&mut self, g: &Roads, town: &dyn Town, s: &VehicleState, first: bool) {
        let rng = self.rng.clone();
        let away = |seg: SegId| { let q = &g.segs[seg]; d2_seg(q, s.x, s.z, closest_t(q, s.x, s.z)) };
        let mut segments: Vec<(f64, SegId)> = g.grid.within(s.x, s.z, 290.).into_iter()
            .filter(|&q| g.road(q).idx >= 2 && g.segs[q].length > 4.).map(|q| (away(q), q)).filter(|q| q.0 < 295. * 295.).collect();
        segments.sort_by(|a, b| a.0.total_cmp(&b.0));
        let slavija = hypot(s.x - 498.74, s.z - 835.63) < 192.;
        let opening = first && hypot(s.x - 792.042, s.z - 204.236) < 9.;
        let busy = s.x > -2050. && s.x < 1870. && s.z > -2070. && s.z < 1550.;
        let targets = round((if slavija { 72. } else if busy { 64. } else { 51. }) * self.density).min(108.) as usize;
        let mut n = Tally { first, opening, count: self.cars.iter().filter(|a| !a.parked).count() };
        if first && self.density > 0. { self.open(g, s, &mut n, slavija) }
        // Reserve part of the local vehicle budget for delivery traffic.
        // Alternate services instead of letting random refills pick only one.
        if n.count < targets {
            let mut bikes = self.cars.iter().filter(|a| a.kind == BICYCLE).count();
            let mut mopeds = self.cars.iter().filter(|a| a.kind == SCOOTER).count();
            let quota = round(targets as f64 * if busy { 0.105 } else { 0.079 }).min(11.) as usize;
            if bikes + mopeds < quota {
                let start = if first { 0 } else { floor(rng.next() * segments.len() as f64) };
                let limit = segments.len().min(if first { 165 } else { 68 });
                for i in 0..limit {
                    if n.count >= targets || bikes + mopeds >= quota { break }
                    let seg = segments[(start + i) % segments.len()].1;
                    let (q, r, kind) = (&g.segs[seg], g.road(seg), if bikes < mopeds { BICYCLE } else { SCOOTER });
                    if q.length < 13. || r.bits & 8 != 0 || !courier_street(g, seg, kind) { continue }
                    let t = 0.24 + rng.next() * 0.52;
                    let p = on_seg(q, t, 0.);
                    if hypot(p.x - s.x, p.z - s.z) < (if first { 30. + (bikes + mopeds) as f64 * 13. } else { 132. }) { continue }
                    let previous = n.count;
                    let rev = !r.one && (s.x - p.x) * q.dx + (s.z - p.z) * q.dz < 0.;
                    self.try_car(g, s, &mut n, seg, t, rev, kind, 0, false, None, None);
                    if n.count != previous { if kind == BICYCLE { bikes += 1 } else { mopeds += 1 } }
                }
            }
        }
        // Nearest-first spawning alone drains the roundabout after the
        // opening wave. Keep a share of the same traffic budget headed toward
        // it on real approach roads. All refills start out of the near field.
        if slavija && !first && n.count < targets {
            let bound = self.minds.iter().filter_map(|m| m.route.as_deref())
                .filter(|c| c.line[c.current + 1..].iter().any(|q| g.road(q.path.seg).bits & 8 != 0)).count();
            let end = targets.min(n.count + clamp(round(self.density * 12.) - bound as f64, 0., 2.) as usize);
            let offset = floor(rng.next() * segments.len() as f64);
            for i in 0..segments.len() {
                if n.count >= end { break }
                let seg = segments[(offset + i) % segments.len()].1;
                let (q, r) = (&g.segs[seg], g.road(seg));
                if r.idx < 5 || q.length < 8. || r.bits & 8 != 0 { continue }
                let t = 0.24 + 0.52 * rng.next();
                let p = on_seg(q, t, 0.);
                let (dx, dz) = (498.74 - p.x, 835.63 - p.z);
                let (d, lead) = (dx * dx + dz * dz, dx * q.dx + dz * q.dz);
                if d < 56. * 56. || d > 172. * 172. || lead * lead < d * 0.55 || lead < 0. && r.one || hypot(s.x - p.x, s.z - p.z) < 130. { continue }
                let lanes = if lead < 0. { r.lanes - r.forward } else { r.forward };
                let kind = self.random_car();
                let lane = (rng.next() * lanes as f64) as i64;
                self.try_car(g, s, &mut n, seg, t, lead < 0., kind, lane, false, None, None);
            }
        }
        // Keep a few arrivals on long main streets. Sampling a single
        // fractional position per way used to leave whole boulevards empty.
        // All later arrivals start beyond the near-traffic exclusion zone.
        if !slavija && self.density > 0.35 && n.count < targets {
            let (sn, cs) = (sin(s.heading), cos(s.heading));
            let goal = targets.min(n.count + ((if first { 7. } else { 2. }) * self.density).ceil() as usize);
            for &(_, seg) in &segments {
                let (q, r) = (&g.segs[seg], g.road(seg));
                if r.idx < 5 || r.bits & 14 != 0 || q.length < 30. { continue }
                let (x, z) = (s.x - q.ax, s.z - q.az);
                if !((x * q.dz - z * q.dx).abs() < 18. && (q.dx * sn - q.dz * cs).abs() > 0.76) { continue }
                if n.count >= goal { break }
                if r.width / (r.lanes as f64) < 2.55 { continue }
                let towards = x * q.dx + z * q.dz;
                let rev = !r.one && towards < q.length * 0.5;
                let lanes = if rev { r.lanes - r.forward } else { r.forward };
                if lanes == 0 { continue }
                let start = (lanes - 1).min(1);
                let mut p = 11. + 10. * rng.next();
                while p < q.length - 6. && n.count < goal {
                    let forward = if rev { q.length - p } else { p };
                    let distance = if rev { forward - towards } else { towards - forward };
                    if !(!first && distance < 130. || first && distance.abs() < 17.) {
                        let lane = start + ((lanes - start) as f64 * rng.next()) as i64;
                        let kind = self.random_car();
                        self.try_car(g, s, &mut n, seg, forward / q.length, rev, kind, lane, false, None, None);
                    }
                    p += 22. + 19. * rng.next();
                }
            }
        }
        // Reserve a few slots for distinct scheduled services, only on streets
        // they serve. Both the traffic budget and the normal spawn checks apply.
        let quota = (self.density * 2.4).ceil() as usize;
        let mut active: HashSet<usize> = self.cars.iter().filter_map(|a| a.bus_board).collect();
        if n.count < targets && active.len() < quota && let Some(buses) = self.buses.clone() {
            let start = if first { 0 } else { self.uid as usize % segments.len().max(1) };
            for i in 0..segments.len() {
                if n.count >= targets || active.len() >= quota { break }
                let (away, seg) = segments[(start + i) % segments.len()];
                let options = buses.starts(seg);
                if options.is_empty() || away < (if first { 34. * 34. } else { 115. * 115. }) { continue }
                let pick = options[(self.uid as usize + i) % options.len()];
                if active.contains(&pick.0) { continue }
                let previous = n.count;
                self.try_car(g, s, &mut n, seg, 0.5, buses.way(pick).rev, BUS, 0, false, None, Some(BusTrip::new(&buses, pick)));
                if n.count > previous { active.insert(pick.0); }
            }
        }
        for _ in 0..3 {
            for &(_, seg) in &segments {
                if n.count >= targets { break }
                let (q, r) = (&g.segs[seg], g.road(seg));
                if r.idx < 4 && rng.next() < 0.47 { continue }
                if r.bits & 8 != 0 || rng.next() > clamp(q.length / 38., 0.11, 0.96) { continue }
                let rev = !r.one && rng.next() < 0.5;
                let lanes = if rev { r.lanes - r.forward } else { r.forward };
                let kind = self.random_car();
                if q.length < length(kind) * 1.12 { continue }
                let t = 0.16 + 0.68 * rng.next();
                let lane = (rng.next() * lanes as f64) as i64;
                self.try_car(g, s, &mut n, seg, t, rev, kind, lane, false, None, None);
            }
        }
        if self.density != 0. { self.fill_kerbs(g, town, s, &segments, slavija) }
    }

    /// Cars that are there from the outset.
    fn open(&mut self, g: &Roads, s: &VehicleState, n: &mut Tally, slavija: bool) {
        let way = |id: i64| g.by_id.get(&id).map(|r| &g.roads[*r]);
        // Keep the kerb lane clear for Mila. A small queue in the two
        // adjacent lanes and passing traffic on the opposite carriageway
        // make the first set of lights part of the city from the outset.
        if n.opening && let Some(&near) = way(676603330).and_then(|r| r.segments.first()) && let Some(&far) = way(195576443).and_then(|r| r.segments.first()) {
            let quota = (self.density * 8.).ceil().min(8.) as usize;
            let spots = [
                (near, 0.675, 1, 10, 0x363f47),
                (near, 0.359, 1, BICYCLE, 0x344556),
                (far, 0.176, 2, SCOOTER, 0x00b4d8),
                (near, 0.28, 2, 9, 0x92c6c1),
                (far, 0.242, 1, 12, 0xd4d7da),
                (far, 0.09, 0, 11, 0xaf2527),
                (far, 0.367, 2, 8, 0xacb291),
                (near, 0.584, 2, 14, 0x596477),
            ];
            for (seg, t, lane, kind, tint) in spots.into_iter().take(quota) { self.try_car(g, s, n, seg, t, false, kind, lane, true, Some(tint), None) }
        }
        // Seed the short roundabout arcs explicitly. They otherwise fail the
        // minimum straight segment length used on the surrounding streets.
        if slavija {
            let mut circle: Vec<(f64, SegId)> = g.grid.within(499., 836., 40.).into_iter().filter(|&q| {
                g.road(q).bits & 8 != 0 && hypot(g.segs[q].ax - 499., g.segs[q].az - 836.) < 39.
            }).map(|q| (atan2(g.segs[q].az - 836., g.segs[q].ax - 499.), q)).collect();
            circle.sort_by(|a, b| a.0.total_cmp(&b.0));
            let quota = round(14. * self.density).min(24.);
            let lanes = [1, 0, 2, 0, 1, 2, 0, 3, 1, 2, 0, 1, 2, 3, 0, 3, 0, 1, 2, 0, 3, 1, 0, 2];
            for (i, lane) in lanes.into_iter().enumerate().take(if circle.is_empty() { 0 } else { quota as usize }) {
                let seg = circle[floor((i as f64 + 0.17) * circle.len() as f64 / quota) % circle.len()].1;
                let kind = self.random_car();
                self.try_car(g, s, n, seg, 0.5, false, kind, lane, false, None, None);
            }
        }
        // Start a few vehicles on the visible approaches; the same lane planner drives all traffic.
        for (id, f, t, l) in [(676671123, 0.51, 1, 1), (472134926, 0.66, 0, 1), (676671123, 0.89, 2, 3)] {
            let Some(r) = way(id) else { continue };
            let p: XZ = g.pos(r.points[0]);
            if hypot(s.x - p.x, s.z - p.z) > 110. { continue }
            let Some(seg) = r.segments.iter().copied().reduce(|a, b| if g.segs[a].length > g.segs[b].length { a } else { b }) else { continue };
            self.try_car(g, s, n, seg, f, false, t, l, false, None, None);
        }
    }

    fn fill_kerbs(&mut self, g: &Roads, town: &dyn Town, s: &VehicleState, segments: &[(f64, SegId)], slavija: bool) {
        let within = |x: f64, z: f64, a: f64, b: f64| (s.x - x).abs() < a && (s.z - z).abs() < b;
        // Hand-placed parking bays get stable IDs outside the range derived
        // from street segment IDs, so a car survives nearby tile changes.
        let bays: Option<(i64, &[[f64; 3]])> = if within(-3293., 741., 435., 216.) { Some((14, &JGS)) } else if within(-5325., 730., 365., 235.) { Some((13, &JGW)) }
            else if within(-450., -2160., 360., 270.) { Some((12, &DORCOL)) } else if slavija { Some((11, &SLAVIJA_EAST)) } else { None };
        if let Some((district, bays)) = bays {
            for (i, &[x, z, heading]) in bays.iter().enumerate() {
                let slot = -district * 1_000_000_000_000 - i as i64;
                if self.cars.len() >= MOST_CARS { break }
                if self.slots.contains(&slot) || hypot(x - s.x, z - s.z) > 185. { continue }
                let mut rand = Random::new(42891 + 7919 * i as i64);
                if rand.next() > (0.77 * self.density).min(0.91) { continue }
                self.park(g, town, s, slot, XZ { x, z }, heading, &mut rand, None);
            }
        }
        for &(away, seg) in segments {
            let (q, r) = (&g.segs[seg], g.road(seg));
            if self.cars.len() >= MOST_CARS || away > 185. * 185. { break }
            if q.length < MIN_PARKING_LENGTH || r.idx > 6 || r.bits & 14 != 0 || r.width > 10.7 { continue }
            // Novi Beograd and Zemun lie west of here.
            let east = q.ax > -1450.;
            if r.idx > (if east { 4 } else { 3 }) && r.bits & 96 == 0 { continue }
            let mut rand = Random::new((r.id as f64 + q.i * 509.) as i64);
            let empty = if r.idx > 3 { 0.55 } else if east { 0.2 } else { 0.5 };
            for side in [-1., 1.] {
                if r.bits & (if side == 1. { 32 } else { 64 }) == 0 && (r.bits & 128 != 0 || rand.next() < empty) { continue }
                let mut d = 6.;
                while d < q.length - 6. {
                    let at = d;
                    d += 5.8;
                    let slot = -(((r.id % 1000000000) * 10000) as f64 + q.i * 200. + at.floor() + 70. * (side + 1.)) as i64;
                    if rand.next() < 0.13 || self.slots.contains(&slot) { continue }
                    let pos = on_seg(q, at / q.length, side * (r.width / 2. + 1.22));
                    // Leave the widening clear for the front and rear overhang of a bus.
                    if widened(g, seg, pos.x, pos.z) > 0. { continue }
                    let heading = q.angle + if side < 0. && !r.one { PI } else { 0. };
                    self.park(g, town, s, slot, pos, heading, &mut rand, Some(seg));
                }
            }
        }
    }
    #[allow(clippy::too_many_arguments)]
    fn park(&mut self, g: &Roads, town: &dyn Town, s: &VehicleState, slot: i64, XZ { x, z }: XZ, heading: f64, rand: &mut Random, kerb: Option<SegId>) {
        if self.cars.len() >= MOST_CARS || hypot(x - s.x, z - s.z) < 8. || taxi_parking_reserved(x, z) { return }
        // No tile yet, or water.
        if matches!(town.sample(x, z), None | Some(3)) { return }
        if g.snap(x, z, 3.99, None, false, None).is_some_and(|n| Some(n.seg) != kerb && n.distance < g.road(n.seg).width * 0.5 + 1.17) { return }
        let models: &[usize] = if kerb.is_some() { &PICKS } else { &BAY_CARS };
        let kind = models[floor(rand.next() * models.len() as f64)];
        let (mut a, m) = initialize(slot, kind, || rand.next());
        let land = |x: f64, z: f64| g.land.at(x, z);
        (a.x, a.z, a.heading, a.parked) = (x, z, heading, true);
        a.y = land(x, z) + if kerb.is_some() { 0.15 } else { 0.18 };
        let (ax, az) = (sin(heading), -cos(heading));
        a.pitch = atan2(land(x + ax, z + az) - land(x - ax, z - az), 2.);
        a.roll = atan2(land(x - az, z + ax) - land(x + az, z - ax), 2.);
        // Nobody parks on the bank beside an underpass.
        if a.pitch.abs().max(a.roll.abs()) > 0.2 { return }
        if self.cars.iter().zip(&self.minds).any(|(v, w)| overlaps(&a, &Body::car(v, w), 0.7)) { return }
        self.walls.clear();
        town.obstacles(x, z, 3.5, &mut self.walls);
        let shape = MovingShape::of(&a);
        if self.walls.iter().any(|w| obstacle_gap(&shape, w) < 0.17) { return }
        self.cars.push(a);
        self.minds.push(m);
        self.slots.insert(slot);
    }

    fn compute(&mut self, roads: &Roads, town: &dyn Town, taxi: &VehicleState, people: &[Pedestrian]) {
        let g = &Scene { roads, town, taxi, cab: &self.cab, people, clock: self.clock };
        let (cars, minds) = (&self.cars, &mut self.minds);
        // Forecasting and queue restarts must agree on which signal is blocked.
        clear_terazije(roads, cars, minds);
        let player = Body::taxi(taxi, g.cab, 3.5);
        for i in 0..cars.len() {
            let Some(mut route) = minds[i].route.take() else { continue };
            route.retry_turn(roads, Some(Crowd { minds, me: Some(i) }));
            route.keep_time(self.clock, cars[i].speed);
            minds[i].route = Some(route);
            if minds[i].driver.is_some_and(|d| d.bold) { impatient(g, cars, minds, i) }
            let (a, m) = (&cars[i], &minds[i]);
            let Some(route) = m.route.as_deref() else { continue };
            let turn = (cos(a.heading), sin(a.heading));
            let follow = |b: &Body, v: f64| following(a, turn, m, b, v);
            let mut v = follow(&player, route.speed(roads, g.clock, a, m.manner()));
            for (j, b) in cars.iter().enumerate() {
                if v <= 0. { break }
                if j == i { continue }
                // Too far for the rule, and so is whoever came off it.
                if (b.x - a.x).abs() <= 56. && (b.z - a.z).abs() <= 56. { v = follow(&Body::car(b, &minds[j]), v) }
                // Whoever came off is as much in the way as the bike.
                if let Some(f) = &b.fall { v = follow(&Body::lying(&f.rider), v) }
            }
            for fall in people.iter().filter_map(|p| p.fall.as_ref()) { if v > 0. { v = follow(&Body::lying(fall), v) } }
            minds[i].target = v;
        }
        self.junctions.scan(g, cars, minds);
    }

    /// What the taxi hit during the last frame. Call it before `update`.
    pub fn impacts(&mut self, events: &[Impact]) {
        for e in events {
            let Some(id) = e.id.and_then(car_id) else { continue };
            let Some(i) = self.cars.iter().position(|a| a.id == id) else { continue };
            let (a, m) = (&mut self.cars[i], &mut self.minds[i]);
            if !m.crashed && e.impulse < 28. && e.speed < 0.3 { continue }
            if e.energy > 0.012 { self.drivers.struck(a, m, self.clock) }
            if a.fall.is_some() { continue }
            // A tap leaves a courier wobbling. Anything harder, or being pushed
            // along faster than they can balance, puts them on the ground.
            let mild = if courier(a.kind) { e.speed < KNOCK && !(m.crashed && hypot(e.vx, e.vz) > 4.5) }
                else { e.speed < 3.6 && e.energy < 0.1 && e.spin.abs() < 0.64 && hypot(e.vx - a.vx, e.vz - a.vz) < 2.6 };
            shove(a, m, e.vx, e.vz, e.spin, mild);
        }
    }
    /// What the taxi can hit of the traffic near a place.
    pub fn colliders(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) {
        for a in &self.cars {
            if (a.x - x).abs() > r + 7. || (a.z - z).abs() > r + 7. { continue }
            // The car runs through whatever is lying down and shoves it aside.
            if a.fall.is_some() { continue }
            let (d, light) = (&DIMENSIONS[a.kind], courier(a.kind));
            let at = Movable { x: a.x, z: a.z, mass: Some(if light { SOFT_MASS } else { d.mass }), snap: None, bounce: light.then_some(0.), vx: a.vx, vz: a.vz, spin: a.omega };
            out.push(Collider { id: collider_id(a.id), y: a.y + 0.11, height: d.height - 0.17,
                shape: Shape::Box { at, width: d.width * 0.985, length: d.length * 0.99, heading: a.heading } });
        }
    }

    /// Move everyone on by `dt` seconds. The answer is what a car ahead makes of
    /// the taxi's horn or lights.
    pub fn update(&mut self, dt: f64, roads: &Roads, town: &dyn Town, taxi: &VehicleState, people: &[Pedestrian], signals: Signals) -> Option<Reply> {
        self.clock += dt;
        self.honks.clear();
        let (cab, clock) = (self.cab, self.clock);
        let g = Scene { roads, town, taxi, cab: &cab, people, clock };
        let reply = self.drivers.respond(&g, &self.cars, &mut self.minds, signals);
        if reply.is_some() { self.control_time = 0. }
        self.control_time -= dt;
        self.spawn_time -= dt;
        let think = self.control_time <= 0.;
        if think { self.compute(roads, town, taxi, people); self.control_time = 0.09 }
        // Nobody leans on the horn at a blue light.
        if !signals.beacon { self.drivers.vent(&g, &self.cars, &mut self.minds, think, signals.waiting, &mut self.honks) }
        let player = MovingShape::taxi(taxi, &cab);
        for i in 0..self.cars.len() {
            let (a, m) = (&mut self.cars[i], &mut self.minds[i]);
            if let Some(mut route) = m.route.take() {
                let diff = m.target - a.speed;
                a.braking = diff < -0.8 || m.target < 0.3;
                let accel = match a.kind {
                    BICYCLE => 1.18, SCOOTER => 2.68, BUS => 1.33,
                    _ => m.driver.map_or(2.45, |d| if d.rush_until > clock { 4.8 } else if d.bold { 3.9 } else { 2.45 }),
                };
                a.speed += clamp(diff, -dt * if m.urgent { 10. } else if diff < -5. { 7.75 } else { 4.85 }, dt * accel);
                let (old, d, spin) = (MovingShape::of(a), route.s, a.spin);
                route.place_among(roads, Some(Crowd { minds: &self.minds, me: Some(i) }), a, dt);
                if dt > 0. && a.speed > 0.001 && closing(i, &old, &self.cars, &player) {
                    let a = &mut self.cars[i];
                    route.s = d;
                    if route.current > 0 && route.line[route.current].d > d { route.current -= 1 }
                    a.spin = spin;
                    (a.speed, self.minds[i].target, a.braking) = (0., 0., true);
                    route.place_among(roads, Some(Crowd { minds: &self.minds, me: Some(i) }), a, 0.);
                }
                let a = &mut self.cars[i];
                a.stuck = if a.speed < 0.5 && !route.trip.as_ref().is_some_and(|t| t.stopping()) { a.stuck + dt } else { 0. };
                self.minds[i].route = Some(route);
            } else if m.crashed { slide(&g, i, dt, &mut self.cars, &mut self.minds, &mut self.walls) }
            let (a, m) = (&mut self.cars[i], &self.minds[i]);
            if let Some(d) = &m.driver {
                let elapsed = clock - d.blink_at;
                a.indicator = m.route.as_ref().and_then(|r| r.merge.as_ref()).filter(|_| elapsed < 4.).map_or(0, |l| l.side);
                a.blinking = a.indicator != 0 && elapsed % 0.69 < 0.35;
                let warning = clock - d.warn_at;
                a.warning = warning < 0.18 || warning > 0.32 && warning < 0.54;
            }
        }
        if self.spawn_time <= 0. {
            self.spawn_time = 0.88;
            let gone: Vec<bool> = self.cars.iter().zip(&self.minds).map(|(a, m)| {
                let d = hypot(a.x - taxi.x, a.z - taxi.z);
                d > (if a.parked { 239. } else { 340. }) || a.stuck > 27. && d > 53. || m.route.as_ref().is_some_and(|r| r.remaining() < 1.)
            }).collect();
            for (a, _) in self.cars.iter().zip(&gone).filter(|q| *q.1) { self.slots.remove(&a.id); }
            let (mut k, mut l) = (gone.iter(), gone.iter());
            self.cars.retain(|_| !k.next().unwrap());
            self.minds.retain(|_| !l.next().unwrap());
            if self.density > 0. { self.spawn(roads, town, taxi, false) }
        }
        reply
    }
    /// The way a segment belongs to, for tests and tools that ask where a car is.
    pub fn street(&self, g: &Roads, i: usize) -> Option<RoadId> {
        self.minds[i].route.as_ref().map(|r| g.segs[r.line[r.current + 1].path.seg].road)
    }
}

const _: () = { const fn shared<T: Send + Sync>() {} shared::<Traffic>() };
