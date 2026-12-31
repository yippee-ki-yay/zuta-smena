//! Buses and trolleybuses on their mapped lines, from src/traffic/buses.ts,
//! and the wires over them, from the end of src/city-things/layout.ts.
use super::course::Waypoint;
use super::lanes::transit_lanes;
use super::single_file::single_file;
use crate::car::math::hypot;
use crate::roads::{RoadId, Roads, SegId, Travel, closest_t, d2_seg};
use crate::roads::buckets::FastMap;
use crate::roads::js::{clamp01, mix};
use serde::Deserialize;
use std::{collections::HashSet, sync::{Arc, LazyLock}};

type P = [f64; 3];
#[derive(Deserialize)]
pub struct Route {
    /// The number of the line and where it goes.
    #[serde(rename = "ref")] pub number: String,
    pub to: String,
    /// Ways of the map, negative against their direction.
    ways: Vec<i64>,
    /// Index into the ways, metres from the entrance to that way.
    stops: Vec<(usize, f64)>,
    #[serde(default)] pub trolley: bool,
}
/// By `FleetCar::bus_board`.
pub static ROUTES: LazyLock<Vec<Route>> = LazyLock::new(|| serde_json::from_str(include_str!("../../data/bus-routes.json")).expect("data/bus-routes.json"));

struct Step { way: Travel, /** Share of the segment. */ platform: Option<f64> }
pub struct Buses {
    /// Every piece of road of each line. Empty where the map lacks one.
    steps: Vec<Vec<Step>>,
    /// Lines a new bus can be on at a segment, and how many steps in.
    starts: FastMap<Vec<(usize, usize)>>,
    wires: FastMap<Vec<[P; 2]>>,
}
impl Buses {
    // Expand each direction once. A stop is measured from the entrance to its
    // way, so a remeshed street need not have the same number of vertices.
    pub fn new(g: &Roads) -> Self {
        let mut starts: FastMap<Vec<(usize, usize)>> = FastMap::default();
        let steps: Vec<_> = ROUTES.iter().map(|r| expand(g, r).unwrap_or_default()).collect();
        for (board, steps) in steps.iter().enumerate() {
            for (index, step) in steps.iter().enumerate() {
                let seg = &g.segs[step.way.seg];
                // A new vehicle starts at the segment midpoint. Keep its 12 m
                // body out of the box, including the space between paired stop bars.
                if seg.length < 14. || g.road(step.way.seg).bits & 8 != 0 { continue }
                if seg.length < 36. && [seg.a, seg.b].iter().any(|n| g.nodes[*n].signal != 0 || g.nodes[*n].links.len() > 2) { continue }
                starts.entry(step.way.seg as i64).or_default().push((board, index));
            }
        }
        Buses { steps, starts, wires: wires(g) }
    }
    pub fn starts(&self, seg: SegId) -> &[(usize, usize)] { self.starts.get(&(seg as i64)).map_or(&[], |s| s) }
    pub fn way(&self, (board, index): (usize, usize)) -> Travel { self.steps[board][index].way }
    /// All the pieces of road of a line in turn.
    pub fn line(&self, board: usize) -> impl Iterator<Item = Travel> { self.steps[board].iter().map(|s| s.way) }

    // The shoes trail the roof pivots, so they often occupy the preceding
    // span. Sample the actual rendered wires, including their change of grade.
    /// Where the two poles of a trolleybus touch the wires.
    pub fn contacts(&self, g: &Roads, line: &[Waypoint], mut current: usize, d: f64) -> Option<[P; 2]> {
        let at = d - 5.45;
        while current > 0 && line[current].d > at { current -= 1 }
        let (a, b) = (&line[current], &line[current + 1]);
        let Travel { seg, rev } = b.path;
        let lines = self.wires.get(&(seg as i64)).filter(|l| l.len() >= 2)?;
        let t = clamp01((at - a.d) / (b.d - a.d).max(0.001));
        let u = if rev { 1. - t } else { t };
        let (i, j) = if rev { (lines.len() - 1, lines.len() - 2) } else { (0, 1) };
        Some([wire_at(g, &lines[i], u, g.segs[seg].elevated), wire_at(g, &lines[j], u, g.segs[seg].elevated)])
    }
}
fn ways(g: &Roads, road: RoadId, rev: bool) -> Vec<SegId> {
    let mut s = g.roads[road].segments.clone();
    if rev { s.reverse() }
    s
}
// Fail closed on an incomplete map instead of jumping a gap or sending
// the bus onto an arbitrary side street with the wrong destination.
fn expand(g: &Roads, route: &Route) -> Option<Vec<Step>> {
    let (mut steps, mut call): (Vec<Step>, _) = (vec![], 0);
    for (i, &id) in route.ways.iter().enumerate() {
        let (&r, rev) = (g.by_id.get(&id.abs())?, id < 0);
        let road = &g.roads[r];
        if road.idx == 0 || single_file(g, r) { return None }
        // Only a painted, dedicated reverse lane can override a one-way sign.
        if rev && road.one && (road.forward == road.lanes || transit_lanes(road.id) & 1 == 0) { return None }
        let mut along = 0.;
        for seg in ways(g, r, rev) {
            let length = g.segs[seg].length;
            let platform = route.stops.get(call).filter(|s| s.0 == i && s.1 <= along + length + 0.01).map(|s| ((s.1 - along) / length).min(1.));
            call += platform.is_some() as usize;
            let way = Travel { seg, rev };
            if steps.last().is_some_and(|p| g.to(p.way) != g.from(way)) { return None }
            steps.push(Step { way, platform });
            along += length;
        }
    }
    (call == route.stops.len()).then_some(steps)
}

/// The timetable of one bus.
#[derive(Clone)]
pub struct BusTrip {
    pub board: usize,
    pub trolley: bool,
    index: usize,
    pub(super) buses: Arc<Buses>,
    // Two waypoints by id and how far between them. The lane planner adjusts
    // their distances when it rounds the next corner and trims old route history.
    stops: Vec<(u32, u32, f64)>,
    until: f64,
}
impl BusTrip {
    pub fn new(buses: &Arc<Buses>, (board, index): (usize, usize)) -> Self {
        BusTrip { board, trolley: ROUTES[board].trolley, index, buses: buses.clone(), stops: vec![], until: 0. }
    }
    pub(super) fn next(&mut self) -> Option<Travel> {
        self.index += 1;
        self.buses.steps[self.board].get(self.index).map(|s| s.way)
    }
    /// After the piece of road between two waypoints has been added to a course.
    pub(super) fn register(&mut self, a: u32, b: u32, start: f64) {
        if let Some(t) = self.buses.steps[self.board][self.index].platform && t >= start { self.stops.push((a, b, t)) }
    }
    pub fn stopping(&self) -> bool { self.until > 0. }
    /// Metres to the next stop.
    pub fn gap(&self, line: &[Waypoint], s: f64) -> f64 {
        let Some(&(a, b, t)) = self.stops.first() else { return f64::INFINITY };
        // Trimmed ones are far behind.
        let d = |id: u32| id.checked_sub(line[0].id).map(|k| line[k as usize].d);
        let (Some(a), Some(b)) = (d(a), d(b)) else { return f64::NEG_INFINITY };
        a + (b - a) * t - s
    }
    pub(super) fn update(&mut self, clock: f64, line: &[Waypoint], s: f64, speed: f64) {
        if self.until != 0. {
            if clock >= self.until { self.stops.remove(0); self.until = 0. }
        } else if self.gap(line, s) <= 0.45 && speed < 0.1 { self.until = clock + 7. }
    }
    pub(super) fn limit(&self, line: &[Waypoint], s: f64) -> f64 {
        if self.stopping() { 0. } else { (4.4 * (self.gap(line, s) - 0.25).max(0.)).sqrt() }
    }
}

// ---- The wires ----
#[derive(Deserialize)]
struct Streets { trolley: HashSet<i64> }
/// Streets with trolleybus wires, from the lines running in late 2026.
static TROLLEY: LazyLock<HashSet<i64>> =
    LazyLock::new(|| serde_json::from_str::<Streets>(include_str!("../../data/streets.json")).expect("data/streets.json").trolley);
fn dist(a: P, b: P) -> f64 { hypot(a[0] - b[0], a[2] - b[2]) }
fn lerp(a: P, b: P, u: f64) -> P { [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)] }
/// A point of a wire, which follows the slope of the street from span to span.
fn wire_at(g: &Roads, &[p, q]: &[P; 2], u: f64, elevated: bool) -> P {
    if elevated { return lerp(p, q, u) }
    let n = (dist(p, q) / 24.).ceil().max(1.);
    let i = (u * n).floor().min(n - 1.);
    let y = |k: f64| if k == 0. { p[1] } else if k == n { q[1] } else { g.land.at(mix(p[0], q[0], k / n), mix(p[2], q[2], k / n)) + 5.75 };
    [mix(p[0], q[0], u), mix(y(i), y(i + 1.), u * n - i), mix(p[2], q[2], u)]
}
/// Direction and width of the trolleybus line through a node of a segment, and
/// how much further apart its wires are there.
fn through(g: &Roads, id: SegId, at_start: bool) -> [f64; 4] {
    let (s, road) = (&g.segs[id], g.road(id));
    let n = if at_start { s.a } else { s.b };
    let mut best = None;
    let mut fit = 0.35;
    for &qid in &g.nodes[n].links {
        let (q, r) = (&g.segs[qid], g.road(qid));
        if qid == id || !TROLLEY.contains(&r.id) || r.one != road.one { continue }
        let turn = if (if at_start { q.b } else { q.a }) == n { 1. } else { -1. };
        let k = (q.dx * s.dx + q.dz * s.dz) * turn;
        if k > fit { fit = k; best = Some((q, r, turn)) }
    }
    let Some((q, r, turn)) = best else { return [s.dx, s.dz, road.width, 1.] };
    let (x, z) = (s.dx + q.dx * turn, s.dz + q.dz * turn);
    let l = hypot(x, z);
    [x / l, z / l, (road.width + r.width) / 2., 1. / ((x * s.dx + z * s.dz) / l).max(0.6)]
}
fn over(g: &Roads, id: SegId) -> Vec<[P; 2]> {
    // The approaches to the Ruzveltova underpass descend below the terrain.
    // Lower both pairs to the tunnel ceiling height before the portals.
    let (s, road) = (&g.segs[id], g.road(id));
    let cut = s.elevated;
    if !cut && road.tunnel || s.length < 0.1 { return vec![] }
    // Wires stop short of a bridge that is too low for them.
    let (mx, mz) = ((s.ax + s.bx) / 2., (s.az + s.bz) / 2.);
    if !cut {
        let low = g.land.at(mx, mz);
        let bridged = |qid: SegId| {
            let (q, r) = (&g.segs[qid], g.road(qid));
            let reach = r.width / 2. + 3.;
            q.elevated && !r.tunnel && d2_seg(q, mx, mz, closest_t(q, mx, mz)) < reach * reach && q.ya.min(q.yb) < low + 7.2
        };
        if g.grid.at(mx, mz).iter().any(|q| bridged(*q)) { return vec![] }
    }
    let end = |i: usize| -> Vec<P> {
        let [dx, dz, width, stretch] = through(g, id, i == 0);
        let n = &g.nodes[if i == 0 { s.a } else { s.b }];
        let lanes = if road.one && road.forward == road.lanes { vec![(width / 2. - 2.1).max(0.)] } else { vec![width / 4., -width / 4.] };
        let y = g.height(id, i as f64) + if cut && n.links.iter().any(|q| g.road(*q).tunnel) { 4.12 } else { 5.75 };
        lanes.into_iter().flat_map(|o| [o - 0.3, o + 0.3]).map(|o| [n.x - dz * o * stretch, y, n.z + dx * o * stretch]).collect()
    };
    end(0).into_iter().zip(end(1)).map(|(a, b)| [a, b]).collect()
}
/// Use the actual route to join the correct pair through turns and lane
/// changes. The moving shoes and the tile on either side share the joint.
fn wires(g: &Roads) -> FastMap<Vec<[P; 2]>> {
    let mut map: FastMap<Vec<[P; 2]>> = FastMap::default();
    for route in ROUTES.iter().filter(|r| r.trolley) {
        // The two wires that end where the next piece begins: segment, wires and end of them.
        let mut previous: Option<(i64, [usize; 2], usize)> = None;
        for &id in &route.ways {
            let rev = id < 0;
            let Some(&road) = g.by_id.get(&id.abs()) else { previous = None; continue };
            for seg in ways(g, road, rev) {
                let key = seg as i64;
                let n = map.entry(key).or_insert_with(|| over(g, seg)).len();
                if n < 2 { previous = None; continue }
                let (pair, near) = (if rev { [n - 1, n - 2] } else { [0, 1] }, rev as usize);
                if let Some((q, [l, r], e)) = previous {
                    let (left, right, a, b) = (map[&q][l][e], map[&q][r][e], map[&key][pair[0]][near], map[&key][pair[1]][near]);
                    if dist(left, a) < 6. {
                        // Averaging the ends separately pinches the two wires together
                        // on a sharp corner. Keep their 60 cm spacing on the bisector.
                        let (dx, dz) = (right[0] - left[0] + b[0] - a[0], right[2] - left[2] + b[2] - a[2]);
                        let scale = 0.3 / hypot(dx, dz).max(0.001);
                        let offset = [dx * scale, 0., dz * scale];
                        let mid: P = std::array::from_fn(|k| (left[k] + right[k] + a[k] + b[k]) * 0.25);
                        let (first, second) = (std::array::from_fn(|k| mid[k] - offset[k]), std::array::from_fn(|k| mid[k] + offset[k]));
                        for (seg, [l, r], e) in [(q, [l, r], e), (key, pair, near)] {
                            let lines = map.get_mut(&seg).unwrap();
                            (lines[l][e], lines[r][e]) = (first, second);
                        }
                    }
                }
                previous = Some((key, pair, 1 - near));
            }
        }
    }
    map
}
