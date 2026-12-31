//! The way a car takes through the streets: the lanes it follows, the turns it
//! picks, and how fast the street allows. From src/traffic.ts, down to the end
//! of its class Course.
use super::buses::BusTrip;
use super::lanes::{Lanes, stop_line, transit_lanes};
use super::single_file::{Crowd, FlowId, single_file, stop_gap};
use crate::car::math::{atan, atan2, cos, exp, hypot, sin};
use crate::fleet::{BICYCLE, DIMENSIONS, FleetCar, SCOOTER, courier};
use crate::roads::js::{Random, clamp, clamp01, mix};
use crate::roads::{NodeId, Roads, SegId, Travel, XZ, lane_offset, on_seg};
use crate::signals::{Phase, light_phase};
use crate::tumble::delta;
use std::sync::{Arc, Mutex, PoisonError};

pub fn width(kind: usize) -> f64 { DIMENSIONS[kind].width }
pub fn length(kind: usize) -> f64 { DIMENSIONS[kind].length }

/// One sequence of random numbers with several owners. Traffic and all of its
/// courses draw from the same one in turn, so a clone goes on where the other is.
#[derive(Clone)]
pub struct Rng(Arc<Mutex<Random>>);
impl Rng {
    pub fn new(seed: i64) -> Self { Rng(Arc::new(Mutex::new(Random::new(seed)))) }
    pub fn next(&self) -> f64 { self.0.lock().unwrap_or_else(PoisonError::into_inner).next() }
}

fn dist(a: (f64, f64), b: (f64, f64)) -> f64 { hypot(a.0 - b.0, a.1 - b.1) }

// Stay on surface streets. No motorways, ramps, fast trunk roads or
// tunnels. The five-lane Slavija tram ring is unsuitable for pedals.
pub fn courier_street(g: &Roads, seg: SegId, kind: usize) -> bool {
    let road = g.road(seg);
    road.idx >= 2 && road.idx < 10 && !road.tunnel && !g.segs[seg].elevated && road.limit <= (if kind == BICYCLE { 55. } else { 70. })
        && !(kind == BICYCLE && road.bits & 8 != 0 && road.lanes >= 4)
}
// The left turn into Majora Ilića crosses both lanes of a queue without a
// signal. A driver nosing into it and the queue would each wait for the other
// for good, so simulated traffic goes straight on. The taxi may still turn.
const SHUNNED: i64 = 80581173;
enum Next { Go(Travel), /** Until this passage is free. */ Wait(FlowId) }
fn choose_next(g: &Roads, lanes_of: &Lanes, prev: Travel, rng: &Rng, bus: bool, lane: i64, vehicle: usize, oncoming: impl Fn(Travel) -> bool) -> Option<Next> {
    let (n, base, incoming) = (g.to(prev), g.angle(prev), g.road(prev.seg));
    let level = incoming.idx;
    // turn:lanes is listed from left to right. Our lane index starts
    // at the right kerb. Only apply the arrows on the final approach
    // segment so a long way with intermediate crossings stays drivable.
    let arrows = if !prev.rev && !incoming.turns.is_empty() && incoming.segments.last() == Some(&prev.seg) {
        let tags: Vec<&str> = incoming.turns.split('|').collect();
        (tags.len() as i64 == incoming.forward).then(|| tags[(tags.len() as i64 - 1 - lane).max(0) as usize])
    } else { None };
    let from_round = incoming.bits & 8 != 0;
    let lanes = if prev.rev { incoming.lanes - incoming.forward } else { incoming.forward };
    let (mut best, mut cost, mut blocked) = (None, f64::INFINITY, None);
    let flow = |t: Travel| lanes_of.passages.flow(g.segs[t.seg].road, t.rev);
    for e in g.outgoing(n, false) {
        let r = g.road(e.seg);
        if e.seg == prev.seg || !g.permitted(prev, e.seg) || r.idx == 0 || (bus && r.idx < 4) || r.id == SHUNNED { continue }
        if courier(vehicle) && !courier_street(g, e.seg, vehicle) { continue }
        let change = delta(base, g.angle(e));
        let turn = change.abs();
        if turn > 2.56 { continue }
        // Drivers already in a narrow passage must be able to finish it,
        // even if a queue has since formed at the opposite end.
        if g.segs[e.seg].road != g.segs[prev.seg].road && let Some(entry) = flow(e) && flow(prev) != Some(entry) && oncoming(e) {
            blocked.get_or_insert(entry);
            continue;
        }
        let penalty = turn * 0.82 + (if r.id == incoming.id { -0.35 } else { 0. }) + (level.min(6) - r.idx).max(0) as f64 * 0.21;
        let exiting = from_round && r.bits & 8 == 0;
        // Through traffic uses the inner lanes. An outside-lane car is more
        // likely to turn off, preventing cars from circling indefinitely.
        // At the Terazije island a through arrow exits the ring. The south
        // exit bends farther than the next arc, so angle alone sends every
        // driver back around the island and overfills the single-lane arc.
        let dir = if from_round && incoming.turns == "left;through|through" { if exiting { "through" } else { "left" } }
            else if turn < 0.64 { "through" } else if change > 0. { "right" } else { "left" };
        // Use a finite penalty for missing exits and inconsistent source tags,
        // retaining a legal continuation when a crossing is only partly mapped.
        let wrong_lane = !from_round && lanes > 1 && turn > 0.97 && r.bits & 8 == 0
            && (if change > 0. { lane > 0 } else { lane < lanes - 1 });
        let contrary = match arrows { Some(a) if !a.is_empty() && a != "none" => !a.contains(dir), _ => wrong_lane };
        let score = penalty + (if contrary { 12. } else { 0. }) + rng.next() * 2.68
            - (if exiting { match lane { 0 => 1.3, 1 => 0.83, _ => 0.46 } } else { 0. });
        if score < cost { cost = score; best = Some(e) }
    }
    best.map(Next::Go).or(blocked.map(Next::Wait))
}
// Some divided approaches are mapped down the centre of the combined
// carriageway until their splitter island. Carry the adjoining lane through
// the narrow throat so opposing flows never cross on the taper.
const HAND_MADE: [i64; 10] = [23078542, 1149953247, 150899570, 473409310, 1268420080, 1268420081, 1290437974, 834023363, 1268420086, 1268420083];
fn taper(way: i64, p: XZ, lane: i64) -> f64 {
    match way {
        // Trg Nikole Pašića. At x=280.7 the one-way branches start at the
        // *centre* of a 3-lane two-way road. Keep the two eastbound lanes on
        // their side of the divide, and carry the single westbound lane's
        // 3.27 m offset through the transition to the splitter.
        // The first one continues on the eastbound half of the combined street
        // at Terazije instead of aiming at the oncoming lane's centre.
        23078542 => clamp(3.25 * (p.x - 99.3) / 9.2, 0., 3.25),
        1149953247 => clamp(3.27 - 0.296 * (p.x - 280.7), 0., 3.27),
        150899570 => clamp(1.64 - 0.18 * (p.x - 280.7), 0., 1.64),
        // Beogradska's northbound left lane shares the outbound rail. At
        // the mouth its OSM centre is 0.8 m left of the outbound track and
        // only 2.15 m from the oncoming one. Follow the track toward the
        // signal, staying within the painted lane, then ease back to centre.
        473409310 if lane > 0 => 0.48 * clamp01(((778.3 - p.z) / 10.).min((p.z - 728.6) / 30.)),
        1268420080 | 1268420081 if lane > 0 => clamp(3.35 - 0.183 * (570. - p.x), 0., 3.35),
        1290437974 => clamp(4.81 - 0.273 * (897.1 - p.z), 0., 4.81),
        834023363 => clamp(3.23 - 0.116 * (897.1 - p.z), 0., 3.23),
        1268420086 | 1268420083 => clamp(3.23 - 0.365 * (p.z - 763.4), 0., 3.23),
        _ => 0.,
    }
}
/// How far to the right of the centre line a lane runs, in the direction of
/// travel. Lane 0 is the one at the right kerb.
pub fn track_lane(g: &Roads, travel: Travel, lane: i64, vehicle: usize) -> f64 {
    let (road, seg) = (g.road(travel.seg), &g.segs[travel.seg]);
    // A shared street may still be tagged as two lanes. Traffic already
    // takes turns here, so leave the same kerb clearance as on a single lane.
    if road.lanes == 2 && single_file(g, seg.road) { return (road.width * 0.5 - 1.24).max(0.) }
    // The outside lane of Slavija carries the tramway. Ordinary traffic
    // merges into one of the four lanes inside the rails.
    let shared = road.bits & 8 != 0 && road.lanes == 5 && (seg.ax - 499.).abs() < 39. && (seg.az - 836.).abs() < 39.;
    let edge = lane == 0 && !shared && road.bits & 8 == 0 && road.width / road.lanes as f64 >= 2.9;
    let offset = if edge { match vehicle { BICYCLE => 0.58, SCOOTER => 0.25, _ => 0. } } else { 0. };
    lane_offset(road, travel.rev, (if shared { lane + 1 } else { lane }) as f64) + offset
}

// Where the two one-way halves of a street run together, both are mapped to
// one point on the centre line. Follow the painted lanes, which keep to their
// own half, or cars from both sides meet nose to nose in the middle.
fn aside(g: &Roads, lanes: &Lanes, Travel { seg, rev }: Travel, lane: i64, along: f64) -> f64 {
    let r = g.road(seg);
    if rev || !r.one || r.bits & 8 != 0 || HAND_MADE.contains(&r.id) { return 0. }
    lanes.aside(g, g.segs[seg].road, (r.lanes - 1 - lane).max(0) as usize, along)
}
/// A shorter piece of kerb has no parked cars.
pub const MIN_PARKING_LENGTH: f64 = 17.;
/// Bends on the way to a waypoint: how far along each is, x and z.
type Knees = Option<Vec<[f64; 3]>>;
fn knees_of(g: &Roads, lanes: &Lanes, it: Travel, lane: i64, off: f64) -> Knees {
    let (r, seg) = (g.road(it.seg), &g.segs[it.seg]);
    if it.rev || !r.one || r.bits & 8 != 0 || HAND_MADE.contains(&r.id) { return None }
    let mut found: Vec<f64> = lanes.bends(g, seg.road, (r.lanes - 1 - lane).max(0) as usize).into_iter()
        .map(|d| (d - seg.along) / seg.length).filter(|u| *u > 0.04 && *u < 0.96).collect();
    // Stay in lane until the kerb widens. Interpolating to the wider
    // join over the entire block steers traffic into the parking strip.
    if seg.length >= MIN_PARKING_LENGTH && let Some(kerbs) = &r.kerbs {
        for e in kerbs[1].iter().filter(|e| !e.plain && e.by > 0.) {
            let d = (if e.at_start { e.length } else { r.length - e.length }) - seg.along;
            if d > 1. && d < seg.length - 1. { found.push(d / seg.length) }
        }
    }
    if found.is_empty() { return None }
    found.sort_by(f64::total_cmp);
    Some(found.into_iter().map(|u| {
        let p = on_seg(seg, u, off + aside(g, lanes, it, lane, seg.along + u * seg.length));
        [u, p.x, p.z]
    }).collect())
}
/// A point between two waypoints, by way of the bends between them.
fn on_piece(a: &Waypoint, b: &Waypoint, f: f64) -> XZ {
    let (mut u, mut x, mut z) = (0., a.x, a.z);
    for &[v, kx, kz] in b.knees.iter().flatten() {
        if f < v { return XZ { x: mix(x, kx, (f - u) / (v - u)), z: mix(z, kz, (f - u) / (v - u)) } }
        (u, x, z) = (v, kx, kz);
    }
    XZ { x: mix(x, b.x, (f - u) / (1. - u)), z: mix(z, b.z, (f - u) / (1. - u)) }
}

// A painted stop bar is measured along the road centreline. At an
// oblique crossing one lane meets the cross street earlier. Project its
// lateral offset along the approach so even a stopped bus stays clear.
fn lane_stop(g: &Roads, node: NodeId, id: SegId, offset: f64) -> f64 {
    let mut limit = stop_line(g, node, id);
    let (seg, links) = (&g.segs[id], &g.nodes[node].links);
    if offset == 0. || links.len() < 3 { return limit }
    for &qid in links {
        let (q, r) = (&g.segs[qid], g.road(qid));
        if qid == id || r.idx < 2 || r.bridge != g.road(id).bridge { continue }
        let cross = seg.dz * q.dx - seg.dx * q.dz;
        if cross.abs() < 0.54 { continue }
        let shift = offset * (seg.dx * q.dx + seg.dz * q.dz) / cross;
        limit = (r.width * 0.5 / cross.abs().max(0.77) + 0.16 + shift).min(9.5).max(limit);
    }
    limit
}

#[derive(Clone, Debug)]
pub struct Waypoint {
    /// Counts up along a course. Where the original compares objects, compare this.
    pub id: u32,
    pub x: f64, pub z: f64,
    /// Metres from the start of the course.
    pub d: f64,
    pub y: f64,
    /// The segment that ends here.
    pub path: Travel,
    pub lane: i64,
    /// The signal of the node here, as far as it holds for this direction.
    pub stop: i64,
    pub clearance: f64, pub bearing: f64, pub sharpness: f64,
    /// Bends between the last point and this one, by how far along they are.
    pub knees: Knees,
}
impl Waypoint {
    fn at(&self) -> (f64, f64) { (self.x, self.z) }
    /// The bearing that the signal here goes by.
    pub fn axis(&self, g: &Roads) -> f64 { g.signal_axis(g.to(self.path), self.path.seg, g.segs[self.path.seg].angle) }
}
/// The old lane, while a car changes to the new one.
#[derive(Clone)]
pub struct Merge { pub source: Box<Course>, pub origin: f64, pub start: f64, pub end: f64, /** -1 left, 1 right. */ pub side: i8 }
#[derive(Clone, Copy)]
struct Tuck { start: f64, end: f64, blend: f64, offset: f64, bearing: f64 }
#[derive(Clone, Copy)]
struct Correction { until: f64, x: f64, z: f64, dx: f64, dz: f64, c: f64, s: f64 }
/// A point on a course.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Spot { pub x: f64, pub y: f64, pub z: f64, pub elevated: bool }
/// How someone drives, for `Course::speed`.
#[derive(Clone, Copy, Debug)]
pub struct Manner {
    /// Of the agent: 1 keeps to the limit.
    pub pace: f64,
    /// Of its driver, 0 and false without one. In a hurry until this time.
    pub rush_until: f64,
    pub bold: bool,
}
impl Manner { pub fn calm(pace: f64) -> Self { Manner { pace, rush_until: 0., bold: false } } }

/// Pass the same `Roads` to every call that the course was made with. A clone
/// shares its random numbers with the original.
#[derive(Clone)]
pub struct Course {
    pub line: Vec<Waypoint>,
    /// Waypoints by id: a signal to wait at in any case, and one to start at early.
    pub blocked: Option<u32>,
    pub early: Option<u32>,
    // Both the visual pose and the collision forecasts sample the same
    // continuous curve between the old lane and the new route.
    pub merge: Option<Merge>,
    tuck: Option<Tuck>,
    pub dead: bool,
    /// Which narrow passage it waits for, how far before the end of the course,
    /// and for how many plans now.
    pub waiting: Option<FlowId>,
    wait_gap: f64,
    pub(super) wait_ticks: u32,
    /// A bus on its line.
    pub trip: Option<BusTrip>,
    /// The last waypoint passed.
    pub current: usize,
    /// Metres driven, as `Waypoint::d`.
    pub s: f64,
    correction: Option<Correction>,
    pub lane: i64,
    pub bus: bool,
    pub(super) vehicle: usize,
    count: u32,
    rng: Rng,
    lanes: Arc<Lanes>,
}
impl Course {
    fn smoothing_half_span(&self) -> f64 { if self.bus { 7.6 } else { 5.6 } }
    /// `t` runs from 0 to 1 along the segment as mapped, also with `rev`.
    #[allow(clippy::too_many_arguments)]
    pub fn new(g: &Roads, lanes: &Arc<Lanes>, seg: SegId, t: f64, rev: bool, lane: i64, rng: Rng, bus: bool, vehicle: usize) -> Course {
        Course::among(g, None, lanes, seg, t, rev, lane, rng, bus, vehicle, None)
    }
    /// The same between others, for whom it waits before narrow streets. `trip` keeps a bus to its line.
    #[allow(clippy::too_many_arguments)]
    pub fn among(g: &Roads, crowd: Option<Crowd>, lanes: &Arc<Lanes>, seg: SegId, t: f64, rev: bool, lane: i64, rng: Rng, bus: bool, vehicle: usize, trip: Option<BusTrip>) -> Course {
        let dir = Travel { seg, rev };
        let (a, s) = (g.pos(g.from(dir)), &g.segs[seg]);
        let off = (track_lane(g, dir, lane, vehicle) + taper(g.road(seg).id, a, lane) + aside(g, lanes, dir, lane, s.along)) * if rev { -1. } else { 1. };
        let start = Waypoint { id: 0, x: a.x - off * s.dz, z: a.z + off * s.dx, y: g.height(seg, if rev { 1. } else { 0. }), d: 0., path: dir, lane,
            stop: 0, clearance: 0., bearing: g.angle(dir), sharpness: 0., knees: None };
        let mut c = Course { line: vec![start], blocked: None, early: None, merge: None, tuck: None, dead: false, waiting: None, wait_gap: 6., wait_ticks: 0, trip, current: 0, s: 0., correction: None,
            lane, bus, vehicle, count: 1, rng, lanes: lanes.clone() };
        let t = if rev { 1. - t } else { t };
        c.add(g, dir, t);
        c.s = s.length * t;
        c.extend(g, crowd);
        c.s = c.line[1].d * t;
        c
    }
    fn add(&mut self, g: &Roads, it: Travel, start: f64) {
        let last = self.line.len() - 1;
        let (node, bearing, road, seg) = (g.to(it), g.angle(it), g.road(it.seg), &g.segs[it.seg]);
        let before = last.saturating_sub(1);
        let Waypoint { path: prev, bearing: old_bearing, lane: old_lane, .. } = self.line[last];
        let was = g.road(prev.seg);
        let twin_left = was.id == 676055081 && road.id == 1157414120 && it.rev;
        if last > 0 {
            let turn = delta(old_bearing, bearing);
            // The two ends of the Terazije island widen from one lane into
            // two. A circulating bus keeps to the inside so its front and
            // trailing corners clear the outside queue in both directions.
            if matches!((was.id, road.id), (23168082, 1426682763) | (1426682762, 1426682765)) { self.lane = 1 }
            if was.bits & 8 == 0 && road.bits & 8 == 0 && turn.abs() > 0.84 {
                // A single shared strip on a two-way street is traversable in
                // both directions, even though its only mapped lane is forward.
                let n = (if it.rev { road.lanes - road.forward } else { road.forward }).max(1);
                let arrows: Vec<&str> = if !it.rev && !road.turns.is_empty() { road.turns.split('|').rev().collect() } else { vec![] };
                // Braće Jugovića has two left arrows. Lanes 1 and 2 join lanes
                // 0 and 1 of Francuska, with the right-only lane splitting away.
                // At Terazije the two left arrows are lanes 2 and 3. Continue
                // them into lanes 0 and 1 respectively. Putting both into lane 1
                // also routes outer-lane traffic into the U-turn pocket.
                let first_left = if was.id == 1426682761 && road.id == 23078542 { 2 } else { twin_left as i64 };
                let exit = (self.lane - first_left).max(0).min(n - 1);
                // A left turn into a divided junction can land us in another
                // left-only pocket within one car length. Follow a through lane
                // to exit the box, instead of driving a loop inside it.
                self.lane = if arrows.len() as i64 == n && !arrows[exit as usize].contains("through") && seg.length < 23. {
                    (0..n).filter(|i| arrows[*i as usize].contains("through")).min_by_key(|i| (i - exit).abs()).unwrap_or(exit)
                } else { exit };
            }
        }
        if self.trip.is_some() && road.bits & 8 == 0 && was.bits & 8 == 0 { self.lane = 0 }
        let offset = track_lane(g, it, self.lane, self.vehicle);
        let to = g.pos(node);
        let off = offset + taper(road.id, to, self.lane) + aside(g, &self.lanes, it, self.lane, seg.along + seg.length);
        let mut knees = knees_of(g, &self.lanes, it, self.lane, offset);
        let (x, z) = (to.x + off * cos(bearing), to.z + off * sin(bearing));
        if last > 0 {
            let th = delta(old_bearing, bearing);
            let nx = g.pos(g.from(it));
            let prev_seg = &g.segs[prev.seg];
            let prev_off = track_lane(g, prev, old_lane, self.vehicle) + taper(was.id, nx, old_lane);
            let held = aside(g, &self.lanes, prev, old_lane, prev_seg.along + prev_seg.length);
            let mid = bearing - th * 0.5;
            // Stay in the inside lane until the Terazije north exit widens to
            // three lanes. Moving to the centre at the join sweeps the rear
            // corner of a bus across a car still in the adjacent queue.
            let stay_inside = was.id == 1426682763 && road.id == 721794451 && old_lane == 1;
            let next_off = if stay_inside { prev_off } else { offset + taper(road.id, nx, self.lane) };
            let kept = aside(g, &self.lanes, it, self.lane, seg.along);
            // Keep the join inside a single-file street. The wider road has
            // room for the lateral shift, the shared lane does not.
            let mut halfway = (next_off + prev_off) * 0.5;
            if single_file(g, prev_seg.road) { halfway = halfway.min(prev_off) }
            if single_file(g, seg.road) { halfway = halfway.min(next_off) }
            let between = if held != 0. && kept != 0. { halfway + (held + kept) * 0.5 } else {
                halfway.max(if held != 0. { prev_off + held } else { f64::NEG_INFINITY }).max(if kept != 0. { next_off + kept } else { f64::NEG_INFINITY })
            };
            let join = between / cos(th * 0.5).max(0.75);
            self.line[last].x = nx.x + cos(mid) * join;
            self.line[last].z = nx.z + sin(mid) * join;
            // The slip lane enters the only southbound lane of Dečanska.
            // Averaging its zero offset with the kerb lane sends both front
            // corners into the opposite (third northbound) lane.
            if was.id == 98993994 && road.id == 23098071 {
                self.line[last].x = nx.x + cos(bearing) * offset;
                self.line[last].z = nx.z + sin(bearing) * offset;
            }
            let twin_right = was.id == 768501209 && road.id == 676885138;
            // The two left arrows on Baba-Višnjina feed one lane of Krunska.
            // Averaging the inner lane's negative offset with the exit offset
            // sends it along the centre line into the opposing red-light queue.
            let krunska = was.id == 1105798504 && road.id == 56693672;
            if twin_left || twin_right || krunska || th.abs() > 0.38 && th.abs() < 2.46 && was.width > road.width + 2. && was.bits & 8 == 0 && road.idx < 5 {
                // Intersect the incoming lane with the narrow cross street.
                // Averaging their offsets made right turns veer into the next lane.
                // Leave room for the inside front corner on a swept left turn.
                // The smoothed path cuts past the opposing queue at its stop bar.
                // With the point itself moved, the path runs straight to and from it.
                knees = None;
                let old = &mut self.line[last];
                old.knees = None;
                let enter = prev_off + if twin_left { 0.8 } else { 0. };
                let leave = offset + if twin_left { 0.5 } else { 0. };
                let t = (cos(th) * enter - leave) / sin(th);
                let reach = clamp(t, -prev_seg.length * 0.67, (seg.length * 0.76).min(13.));
                old.x = nx.x + cos(old_bearing) * enter + sin(old_bearing) * reach;
                old.z = nx.z + sin(old_bearing) * enter - cos(old_bearing) * reach;
                // The two right turns from the square share one physical stop
                // line. Moving the inside lane's vertex farther into the junction
                // must not also move its red-light queue over Terazije.
                if twin_right && old.stop != 0 { old.clearance += reach.max(0.) }
            }
            // The split on Krunska puts the through vertex four metres past
            // the intersection. Keep the queue at the physical stop bar.
            if was.id == 56693672 && road.id == 391815713 {
                let old = &mut self.line[last];
                old.clearance += (old.x - nx.x) * sin(old.bearing) - (old.z - nx.z) * cos(old.bearing);
            }
            // The bend at point k, between its neighbours.
            let sharp = |line: &[Waypoint], k: usize| {
                let (a, b, c) = (&line[k - 1], &line[k], &line[k + 1]);
                delta(atan2(b.x - a.x, a.z - b.z), atan2(c.x - b.x, b.z - c.z)).abs()
            };
            if was.bits & 8 != 0 && was.lanes == 2 && road.bits & 8 == 0 && it.rev && road.lanes == 4 && road.forward == 2 {
                // Both directions of a four-lane street meet the two-lane ring
                // at one node, as at both ends of the Trg republike roundabout.
                // Averaging the signed inner-lane offsets puts both cars on the
                // centre line. Start the exit one arc earlier and carry the lane
                // through the turn. Leave clearance for the opposing van's front
                // corner and keep a full bus width inside the outside kerb.
                let side = offset + if self.lane == 0 { 0.2 } else { 0.8 };
                let (rx, rz) = (cos(bearing), sin(bearing));
                knees = None;
                for p in &mut self.line[before..] {
                    p.knees = None;
                    let shift = side - (p.x - nx.x) * rx - (p.z - nx.z) * rz;
                    p.x += shift * rx;
                    p.z += shift * rz;
                }
                if last > 1 {
                    self.line[before].d = self.line[before - 1].d + dist(self.line[before - 1].at(), self.line[before].at()).max(0.1);
                    if last > 2 { self.line[before - 1].sharpness = sharp(&self.line, before - 1) }
                }
            }
            self.line[last].d = self.line[before].d + dist(self.line[before].at(), self.line[last].at()).max(0.1);
            if last > 1 { self.line[before].sharpness = sharp(&self.line, before) }
            let (a, b) = (&self.line[before], &self.line[last]);
            self.line[last].sharpness = delta(atan2(b.x - a.x, a.z - b.z), atan2(x - b.x, b.z - z)).abs();
        }
        let stop = g.vehicle_control(node, it.seg);
        let mut clearance = if stop != 0 { lane_stop(g, node, it.seg, off) } else { 0. };
        // The left turn from Terazije crosses the other carriageway on a
        // short link between two signals. While the second signal is red,
        // hold the nose before the rounded end of the link. The straight
        // stop-line projection alone leaves the van in the oncoming lane.
        if was.id == 1426682761 && road.id == 23078542 { clearance = clearance.max(self.smoothing_half_span()) }
        let d = self.line[last].d + dist(self.line[last].at(), (x, z)).max(0.15);
        self.line.push(Waypoint { id: self.count, x, z, d, y: g.height(it.seg, if it.rev { 0. } else { 1. }), path: it, lane: self.lane,
            bearing, stop, clearance, sharpness: 0., knees });
        self.count += 1;
        if let Some(trip) = &mut self.trip { trip.register(self.line[last].id, self.count - 1, start) }
    }
    /// Pick the streets ahead. `place` does it by itself.
    pub fn extend(&mut self, g: &Roads, crowd: Option<Crowd>) {
        let mut n = 0;
        while self.waiting.is_none() && !self.dead && self.remaining() < 118. && n < 100 {
            n += 1;
            let end = self.line[self.line.len() - 1].path;
            let next = match &mut self.trip {
                Some(trip) => trip.next().map(Next::Go),
                None => choose_next(g, &self.lanes, end, &self.rng, self.bus, self.lane, self.vehicle,
                    |e| crowd.is_some_and(|c| c.oncoming(g, &self.lanes.passages, g.segs[e.seg].road, e.rev, Some(self)))),
            };
            match next {
                Some(Next::Wait(flow)) => { self.waiting = Some(flow); self.wait_gap = stop_gap(g, end) }
                Some(Next::Go(next)) => { self.wait_ticks = 0; self.add(g, next, 0.) }
                None => self.dead = true,
            }
        }
        if self.current > 24 { self.line.drain(..self.current - 10); self.current = 10 }
    }
    // A courier or a driver without another legal lane can still make room
    // inside the outside lane. Bound the path by actual kerb clearance, end
    // it before a junction and leave space for mirrors and steering.
    /// `clear` is asked of points ahead: the spot, the bearing and how far it is.
    pub fn keep_right(&mut self, g: &Roads, kind: usize, speed: f64, mut clear: impl FnMut(&Spot, f64, f64) -> bool) -> bool {
        if self.bus || self.merge.is_some() || self.correction.is_some() || self.tuck.is_some() || speed < 1.7 { return false }
        let (bearing, blend) = (self.line[self.current + 1].bearing, clamp(speed * 0.95, 5.2, 14.));
        let mut length = (self.remaining() - 4.).min(blend * 2. + (speed * 2.5).max(10.));
        let mut offset: f64 = if courier(kind) { 0.55 } else { 0.71 };
        for i in self.current + 1..self.line.len() {
            let (p, r) = (&self.line[i], g.road(self.line[i].path.seg));
            if p.lane != 0 || r.bits & 8 != 0 || delta(bearing, p.bearing).abs() > 0.1 {
                length = length.min(self.line[i - 1].d - self.s - 4.);
                break;
            }
            let outside = track_lane(g, p.path, 0, self.vehicle);
            offset = offset.min(r.width * 0.5 - outside - width(kind) * 0.5 - if courier(kind) { 0.26 } else { 0.29 });
            if p.stop != 0 || p.sharpness > 0.12 || g.nodes[g.to(p.path)].links.len() > 2 {
                length = length.min(p.d - self.s - 6. - p.clearance);
                break;
            }
            if p.d - self.s >= length + 4. { break }
        }
        if offset < 0.17 || length < 2. * blend + 2. { return false }
        self.tuck = Some(Tuck { start: self.s + 1., end: self.s + length, blend, offset, bearing });
        let mut d = 1.;
        while d < length + 1. {
            if !clear(&self.target(g, d), bearing, d) {
                self.tuck = None;
                return false;
            }
            d += 1.8;
        }
        true
    }
    /// The course to go on with in the lane to the left (-1) or right (1), if it is
    /// open. Put it in the place of this one, which it keeps a copy of.
    pub fn change_lane(&self, g: &Roads, crowd: Option<Crowd>, side: i8, speed: f64, seed: i64, fast: bool) -> Option<Course> {
        if self.bus || courier(self.vehicle) || self.merge.is_some() || self.correction.is_some() { return None }
        let q = &self.line[self.current + 1];
        let (Travel { seg, rev }, road) = (q.path, g.road(q.path.seg));
        let count = if rev { road.lanes - road.forward } else { road.forward };
        if count < 2 || road.bits & 8 != 0 || road.idx < 4 { return None }
        let lane = q.lane.min(count - 1) - side as i64;
        if lane < 0 || lane >= count { return None }
        let lead = clamp(speed * if fast { 0.17 } else { 0.27 }, 2.3, 5.4);
        let span = clamp((speed + 1.9) * if fast { 1.41 } else { 1.78 }, if fast { 14. } else { 16. }, 53.);
        let clear = lead + span + 7.;
        if self.remaining() < clear { return None }
        for p in &self.line[self.current + 1..] {
            let r = g.road(p.path.seg);
            let n = if p.path.rev { r.lanes - r.forward } else { r.forward };
            let destination = if p.path.rev { lane } else { r.lanes - 1 - lane };
            if r.bits & 8 != 0 || n <= lane || r.width / (r.lanes as f64) < 2.5 || transit_lanes(r.id) & (1 << destination) != 0
                || delta(q.bearing, p.bearing).abs() > 0.16 { return None }
            if p.d - self.s > clear { break }
            if p.stop != 0 || p.sharpness > 0.13 || g.nodes[g.to(p.path)].links.iter().any(|l| {
                let l = g.road(*l);
                l.id != r.id && l.idx >= 4
            }) { return None }
        }
        // Preserve the fraction along the current way. The new course can
        // follow its own lane arrows after the two approaches diverge.
        let prev = &self.line[self.current];
        let u = clamp01((self.s - prev.d) / (q.d - prev.d));
        let mut next = Course::among(g, crowd, &self.lanes, seg, if rev { 1. - u } else { u }, rev, lane, Rng::new(seed), false, self.vehicle, None);
        if next.remaining() < clear { return None }
        let (sin, cos) = (sin(q.bearing), cos(q.bearing));
        for i in 0..=4 {
            let d = i as f64 * clear / 4.;
            let (old, p) = (self.target(g, d), next.target(g, d));
            let (dx, dz) = (p.x - old.x, p.z - old.z);
            let lateral = (dx * cos + dz * sin) * side as f64;
            if lateral < 2.42 || lateral > (if self.tuck.is_some() { 4.8 } else { 4.25 }) || (dx * sin - dz * cos).abs() > 1.42 || (p.y - old.y).abs() > 0.93 { return None }
        }
        let start = next.s + lead;
        next.merge = Some(Merge { source: Box::new(self.clone()), origin: next.s, start, end: start + span, side });
        Some(next)
    }
    /// Where the middle of the car will be so many metres further on.
    pub fn target(&self, g: &Roads, dist_ahead: f64) -> Spot {
        let line = &self.line;
        let t = self.s + dist_ahead;
        let mut i = self.current;
        while i > 0 && line[i].d > t { i -= 1 }
        while i < line.len() - 2 && line[i + 1].d < t { i += 1 }
        let (a, b) = (&line[i], &line[i + 1]);
        let u = clamp01((t - a.d) / (b.d - a.d));
        let half = self.smoothing_half_span();
        let (mut x, mut z, mut bent) = (mix(a.x, b.x, u), mix(a.z, b.z, u), false);
        if let Some(knees) = &b.knees {
            XZ { x, z } = on_piece(a, b, u);
            let reach = half / (b.d - a.d);
            bent = knees.iter().any(|k| (k[0] - u).abs() < reach);
        }
        // Integrate each linear piece over a window measured in metres. The
        // tangent then changes continuously even where a splitter or a turn
        // has several map vertices less than a car length apart.
        if bent || t - half < a.d || t + half > b.d {
            let mut start = t - half;
            while i > 0 && line[i].d > start { i -= 1 }
            (x, z) = (0., 0.);
            while start < t + half {
                let (p, q, last) = (&line[i], &line[i + 1], i == line.len() - 2);
                let mut end = if last { t + half } else { q.d.min(t + half) };
                for [u, ..] in q.knees.iter().flatten() {
                    let d = p.d + u * (q.d - p.d);
                    if d > start + 1e-6 && d < end { end = d }
                }
                let (f, k) = (((start + end) * 0.5 - p.d) / (q.d - p.d), (end - start) / (2. * half));
                let c = if q.knees.is_some() { on_piece(p, q, f) } else { XZ { x: mix(p.x, q.x, f), z: mix(p.z, q.z, f) } };
                x += c.x * k;
                z += c.z * k;
                start = end;
                if !last && end >= q.d { i += 1 }
            }
        }
        let mut y = mix(a.y, b.y, u);
        if let Some(tuck) = &self.tuck && t > tuck.start && t < tuck.end {
            let f = clamp01((t - tuck.start).min(tuck.end - t) / tuck.blend);
            let by = tuck.offset * f * f * (3. - 2. * f);
            x += by * cos(tuck.bearing);
            z += by * sin(tuck.bearing);
        }
        if let Some(lane) = &self.merge && t < lane.end {
            let p = lane.source.target(g, t - lane.origin);
            let v = clamp01((t - lane.start) / (lane.end - lane.start));
            let weight = v * v * (3. - 2. * v);
            (x, y, z) = (mix(p.x, x, weight), mix(p.y, y, weight), mix(p.z, z, weight));
        }
        if let Some(r) = &self.correction && t < r.until + 8. {
            let w = clamp01((r.until + 8. - t) / 8.);
            let k = w * w * (3. - 2. * w);
            let (dx, dz) = (x - r.x, z - r.z);
            x += k * (r.dx + dx * r.c - dz * r.s);
            z += k * (r.dz + dz * r.c + dx * r.s);
        }
        Spot { x, y, z, elevated: g.segs[b.path.seg].elevated }
    }
    /// Go on from where a bump has left the car. False if that is too far off.
    pub fn rejoin(&mut self, g: &Roads, car: &FleetCar) -> bool {
        // Find the closest point after a low-energy bump. Preserve the exact
        // displaced pose and steer back over the next eight metres. A spun-out
        // or badly displaced car stays disabled.
        self.correction = None;
        let span = self.axle(car.kind);
        for _ in 0..4 {
            let (rear, front, p) = (self.target(g, -span), self.target(g, span), self.target(g, 0.));
            let h = atan2(front.x - rear.x, rear.z - front.z);
            let (x, z) = (p.x * 0.52 + (rear.x + front.x) * 0.24, p.z * 0.52 + (rear.z + front.z) * 0.24);
            let (dx, dz, turn) = (car.x - x, car.z - z, delta(h, car.heading));
            let along = dx * sin(h) - dz * cos(h);
            if along.abs() < 0.1 {
                if hypot(dx, dz) > 1.32 || turn.abs() > 0.31 || self.remaining() < 10. { return false }
                self.correction = Some(Correction { x, z, dx, dz, c: cos(turn) - 1., s: sin(turn), until: self.s + span });
                return true;
            }
            self.s += along;
            while self.current > 0 && self.line[self.current].d > self.s { self.current -= 1 }
        }
        false
    }
    /// From the middle of a vehicle to its axles.
    fn axle(&self, kind: usize) -> f64 { if self.bus { 3.7 } else if courier(kind) { 0.64 } else { 1.9 } }
    /// Drive on at the car's speed and put the car there.
    pub fn place(&mut self, g: &Roads, car: &mut FleetCar, dt: f64) { self.place_among(g, None, car, dt) }
    pub fn place_among(&mut self, g: &Roads, crowd: Option<Crowd>, car: &mut FleetCar, dt: f64) {
        self.s += car.speed * dt;
        let s = self.s;
        if self.merge.as_ref().is_some_and(|m| s > m.end + 4.) { self.merge = None }
        if self.tuck.is_some_and(|t| s > t.end + 4.) { self.tuck = None }
        if self.correction.is_some_and(|c| s > c.until + 12.) { self.correction = None }
        self.extend(g, crowd);
        while self.current < self.line.len() - 2 && self.line[self.current + 1].d < self.s { self.current += 1 }
        let (axle, last_heading) = (self.axle(car.kind), car.heading);
        let (back, front, mid) = (self.target(g, -axle), self.target(g, axle), self.target(g, 0.));
        let (x, z) = (mid.x * 0.52 + (back.x + front.x) * 0.24, mid.z * 0.52 + (back.z + front.z) * 0.24);
        let land = |x: f64, z: f64| g.land.at(x, z);
        let base = dist((back.x, back.z), (front.x, front.z));
        car.x = x;
        car.z = z;
        car.heading = atan2(front.x - back.x, back.z - front.z);
        car.y = if mid.elevated { mid.y + 0.018 } else { land(x, z) + 0.025 };
        let rise = if mid.elevated { front.y - back.y } else { land(front.x, front.z) - land(back.x, back.z) };
        car.pitch = clamp(atan2(rise, base), -0.18, 0.18);
        if let Some(trip) = &self.trip && trip.trolley { car.contacts = trip.buses.contacts(g, &self.line, self.current, self.s) }
        let (rz, rx) = (sin(car.heading), cos(car.heading));
        let camber = if mid.elevated { 0. } else { atan2(land(x + rx, z + rz) - land(x - rx, z - rz), 2.) };
        if courier(car.kind) {
            // Bank into the turn, using actual heading rate. At a stop the
            // rider stands the machine up and takes the weight on the left.
            if dt > 0. {
                let lateral = car.speed * delta(last_heading, car.heading) / dt;
                let tilt = clamp(-atan(lateral / 9.81), -0.43, 0.43) + 0.042 * clamp01(1. - car.speed);
                car.roll += (tilt + camber * 0.18 - car.roll) * (1. - exp(-dt * 8.));
            }
        } else { car.roll = camber }
        car.spin += car.speed * dt / DIMENSIONS[car.kind].radius;
        car.vx = car.speed * rz;
        car.vz = -car.speed * rx;
    }
    /// Metres of street picked so far that are still ahead.
    pub fn remaining(&self) -> f64 { self.line[self.line.len() - 1].d - self.s }
    /// Whether the car is in a bend.
    pub fn turning(&self) -> bool {
        let (before, after, span) = (&self.line[self.current], &self.line[self.current + 1], self.smoothing_half_span());
        before.sharpness > 0.16 && self.s - before.d < span || after.sharpness > 0.16 && after.d - self.s < span
    }
    /// Lets a bus open and close its doors.
    pub fn keep_time(&mut self, clock: f64, speed: f64) { if let Some(trip) = &mut self.trip { trip.update(clock, &self.line, self.s, speed) } }
    /// If there was no other legal turn, look again on the next planning
    /// tick. Treat the approach as a stop until the street clears.
    pub fn retry_turn(&mut self, g: &Roads, crowd: Option<Crowd>) {
        if self.waiting.is_none() { return }
        if self.remaining() < (self.wait_gap + length(self.vehicle)).max(24.) { self.wait_ticks += 1 }
        self.waiting = None;
        self.extend(g, crowd);
    }
    // A red just beyond an unsignalled crossing can leave the queue
    // across the through lanes (Nikolaja Kravcova). Hold on the near
    // side if the whole vehicle won't fit beyond the crossing.
    fn queue_gap(&self, g: &Roads, j: usize, half: f64, stop_at: f64) -> f64 {
        let mut gap = stop_at - 0.55;
        if j <= self.current + 1 { return gap }
        let (q, entry) = (&self.line[j], &self.line[j - 1]);
        if entry.stop & 1 != 0 || g.road(q.path.seg).bits & 8 != 0 || q.d - entry.d >= q.clearance + 2. * half + 10. { return gap }
        let links = &g.nodes[g.to(entry.path)].links;
        if links.len() < 3 || self.line[1..j - 1].iter().rev().take_while(|p| entry.d - p.d < 30.).any(|p| p.stop & 1 != 0) { return gap }
        let (approach, d) = (&g.segs[entry.path.seg], entry.d - self.s);
        for &id in links {
            let (link, r) = (&g.segs[id], g.road(id));
            if r.idx < 4 || r.bits & 8 != 0 || id == q.path.seg || id == entry.path.seg || (link.dx * approach.dz - link.dz * approach.dx).abs() < 0.55 { continue }
            let edge = r.width * 0.5;
            let before = d - half - edge - 0.7;
            if before > -1. && stop_at - half < d + edge + 0.6 { gap = gap.min(before) }
        }
        gap
    }
    /// The speed that the streets and signals ahead allow at a time of day.
    pub fn speed(&self, g: &Roads, clock: f64, car: &FleetCar, manner: Manner) -> f64 {
        let street = g.road(self.line[self.current + 1].path.seg);
        let hurry = manner.rush_until > clock;
        let bold = manner.bold && street.idx >= 4 && street.bits & 8 == 0;
        // Three lanes or more tempt an impatient driver further past the
        // limit. On the fast roads a hurrying driver was already as quick as
        // a signal 55 m ahead allows, so only calm cruising gains there.
        let fast = street.idx >= 10;
        let boost = if self.bus { 0. } else {
            (if !bold { 0. } else if fast { 0.31 } else if street.lanes > 2 { 0.4 } else { 0.34 }) + if hurry { 0.29 } else { 0. }
        };
        let pace = (manner.pace + boost).min(1.52);
        let top = if self.bus { 12.8 } else if !fast { 16.6 * (1. + boost * 0.72) } else if boost != 0. { 24. * (1. + boost * 0.72) } else { 26. };
        let mut wanted = (street.limit / 3.6 * pace).min(top);
        // The quickest drivers still circulate at the pace the give-way and
        // merge forecasts were measured for.
        let ring = 9.55 * manner.pace.min(1.);
        if street.bits & 8 != 0 { wanted = wanted.min(ring) }
        if courier(car.kind) { wanted = wanted.min((if car.kind == BICYCLE { 6.14 } else { 12.65 }) * manner.pace) }
        let half = length(car.kind) * 0.5;
        if let Some(trip) = &self.trip { wanted = wanted.min(trip.limit(&self.line, self.s)) }
        if self.waiting.is_some() { wanted = wanted.min((6.6 * (self.remaining() - half - self.wait_gap).max(0.)).sqrt()) }
        for (j, q) in self.line.iter().enumerate().skip(self.current) {
            let d = q.d - self.s;
            if d > 55. { break }
            if g.road(q.path.seg).bits & 8 != 0 { wanted = wanted.min((ring * ring + 5.45 * (d - 6.).max(0.)).sqrt()) }
            if q.sharpness > 0.16 && d > -4.5 {
                // v² = a*r. The moving average softens a bend over roughly one
                // wheelbase on either side of its vertex.
                let target = clamp(12. / libm::tan(q.sharpness * 0.5), 9., 144.);
                wanted = wanted.min((target + 4.7 * (d - 5.6).max(0.)).sqrt());
            }
            if q.stop & 1 != 0 {
                let axis = q.axis(g);
                let phase = light_phase(clock, axis);
                let stop_at = d - half - q.clearance - 0.34;
                // An impatient driver also runs a late amber, as long as it will
                // still be showing when the nose reaches the line.
                let late = phase == Phase::Amber && stop_at > car.speed * 1.45 && !(manner.bold && car.speed > 6.
                    && stop_at < car.speed * 2.05 && light_phase(clock + stop_at / car.speed + 0.2, axis) == Phase::Amber);
                if (self.blocked == Some(q.id) || self.early != Some(q.id) && (phase == Phase::Red || late)) && stop_at > -1.1 {
                    wanted = wanted.min((6.8 * self.queue_gap(g, j, half, stop_at).max(0.)).sqrt());
                }
            } else if q.stop & 4 != 0 { wanted = wanted.min(((d - half - 1.8).max(0.) * 6. + 1.15).sqrt()) }
        }
        wanted
    }
}
