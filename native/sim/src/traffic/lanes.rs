//! What moving traffic asks of src/lanes.ts, src/markings.ts and
//! src/crossings.ts: how far a lane moves over where the two halves of a street
//! run together, which lanes are for buses, and where to stop. What only the
//! paint needs is not in here. Roads and segments must be those of `Roads`.
use crate::roads::buckets::FastMap;
use crate::roads::js::mix;
use crate::roads::lanes::{at, join};
use crate::roads::{NodeId, Road, RoadId, Roads, SegId, Segment, XZ};
use super::single_file::Passages;
use std::sync::{Arc, LazyLock};

/// From the middle of a street to the middle of the nearest car.
const BERTH: f64 = 1.4;
/// What two cars need to pass each other.
const ROOM: f64 = 2.7;
/// Between the middles of two cars side by side.
const SIDE: f64 = 2.3;
/// How far the halves are followed, and how closely.
const REACH: f64 = 80.;
const STEP: f64 = 4.;

/// Lanes of a one-way half kept off those that come the other way: how far each
/// lane is moved over, every few metres from the node where the halves meet.
#[derive(Clone, Debug)]
struct Aside { at_start: bool, by: Arc<Vec<Vec<f64>>>, done: f64 }
/// One half of a two-way street that parts: the other half, the middle of the
/// street, and how far each of our lanes is from halfway to its own.
struct Parted { opposed: RoadId, edge: f64, aims: Vec<f64> }

fn base(r: &Road, k: f64) -> f64 { r.width * (k / r.lanes as f64 - 0.5) }
fn first(r: &Road) -> SegId { r.segments[0] }
fn last(r: &Road) -> SegId { r.segments[r.segments.len() - 1] }
fn seg_at(r: &Road, at_start: bool) -> SegId { if at_start { first(r) } else { last(r) } }
fn node_at(g: &Roads, r: RoadId, at_start: bool) -> NodeId {
    let s = &g.segs[seg_at(&g.roads[r], at_start)];
    if at_start { s.a } else { s.b }
}
fn opposite(n: NodeId, s: &Segment, q: &Segment) -> f64 {
    let out = |s: &Segment| if s.a == n { 1. } else { -1. };
    -(s.dx * q.dx + s.dz * q.dz) * out(s) * out(q)
}
/// Whether q runs into, or out of, the node at one end of its way.
fn is_end(g: &Roads, n: NodeId, q: SegId) -> bool {
    let (s, r) = (&g.segs[q], g.road(q));
    q == first(r) && s.a == n || q == last(r) && s.b == n
}
/// The same search as `part` in roads/lanes.rs, for what that one leaves out.
/// None as well where a one-way street parts, since nobody comes the other way.
fn parted(g: &Roads, r: RoadId, at_start: bool) -> Option<Parted> {
    let road = &g.roads[r];
    if !road.one || road.bits & 8 != 0 { return None }
    let (n, sid) = (node_at(g, r, at_start), seg_at(road, at_start));
    let s = &g.segs[sid];
    let links = &g.nodes[n].links;
    for &wid in links {
        let (w, wide) = (&g.segs[wid], g.road(wid));
        if w.road == r || wide.idx < 2 || wide.lanes < 2 || wide.bits & 8 != 0 || !is_end(g, n, wid) || opposite(n, s, w) < 0.7 { continue }
        let Some(other) = links.iter().copied().find(|&qid| {
            let (q, c) = (&g.segs[qid], g.road(qid));
            qid != sid && qid != wid && c.one && q.road != w.road && q.road != r && c.idx >= 2 && is_end(g, n, qid)
                && opposite(n, q, w) > 0.7 && (if wide.one { (q.a == n) == at_start } else { (q.a == n) != at_start })
        }) else { continue };
        let flip = (w.a == n) == at_start;
        if wide.one {
            let theirs = g.road(other).lanes;
            if flip || road.lanes + theirs != wide.lanes || road.lanes.min(theirs) < 2 { continue }
            return None;
        }
        let middle = base(wide, (wide.lanes - wide.forward) as f64);
        // Halfway to the lane that carries it on.
        let there = if flip { wide.lanes - wide.forward } else { wide.forward };
        let each = wide.width / wide.lanes as f64;
        let aims = (0..road.lanes).map(|i|
            (wide.width / 2. - ((road.lanes - 1 - i).min(there - 1) as f64 + 0.5) * each - base(road, i as f64 + 0.5)) / 2.).collect();
        return Some(Parted { opposed: g.segs[other].road, edge: if flip { -middle } else { middle }, aims });
    }
    None
}
/// A way and those that carry it on, with the distance to the start of each.
fn onward(g: &Roads, r: RoadId, at_start: bool, same: bool) -> Vec<(RoadId, f64)> {
    let (mut run, mut road, mut done) = (vec![], r, 0.);
    loop {
        run.push((road, done));
        done += g.roads[road].length;
        let Some(far) = join(g, road, !at_start) else { break };
        if done >= REACH || far.flip || run.iter().any(|q| q.0 == far.road) { break }
        let (q, r) = (&g.roads[far.road], &g.roads[r]);
        if same && (q.lanes != r.lanes || (q.width - r.width).abs() > 0.05) { break }
        road = far.road;
    }
    run
}

/// The lanes of traffic of a whole network. The original works them out street
/// by street as they are needed, here all of it is done at once.
pub struct Lanes { asides: Vec<Vec<Aside>>, /** Streets that one side has to itself at a time. */ pub passages: Passages }
impl Lanes {
    pub fn new(g: &Roads) -> Lanes {
        let mut lanes = Lanes { asides: vec![vec![]; g.roads.len()], passages: Passages::new(g) };
        for r in 0..g.roads.len() {
            if g.roads[r].segments.is_empty() { continue }
            for at_start in [true, false] { lanes.keep_off(g, r, at_start); }
        }
        lanes
    }
    fn keep_off(&mut self, g: &Roads, r: RoadId, at_start: bool) -> Option<()> {
        let p = parted(g, r, at_start)?;
        let road = &g.roads[r];
        let there = g.segs[first(&g.roads[p.opposed])].a == node_at(g, r, at_start);
        let (ours, theirs) = (onward(g, r, at_start, true), onward(g, p.opposed, there, false));
        let spot = |run: &[(RoadId, f64)], at_start: bool, d: f64| -> Option<(RoadId, f64, XZ)> {
            let &(q, done) = run.iter().rfind(|q| q.1 <= d)?;
            let length = g.roads[q].length;
            if d - done > length { return None }
            let along = if at_start { d - done } else { length - d + done };
            Some((q, along, at(g, q, along)))
        };
        let w = road.width / road.lanes as f64;
        let easing = (p.edge.abs() * 12.).max(8.);
        let opening = g.segs[seg_at(road, at_start)].length;
        let mut by: Vec<Vec<f64>> = vec![vec![]; road.lanes as usize];
        let (mut widest, mut d) = (0., 0.);
        while d <= REACH {
            let (Some((q, along, a)), Some((_, _, b))) = (spot(&ours, at_start, d), spot(&theirs, there, d)) else { break };
            let q = &g.roads[q];
            let s = q.segments.iter().copied().find(|s| g.segs[*s].along + g.segs[*s].length >= along).unwrap_or_else(|| last(q));
            let s = &g.segs[s];
            // Halfway between the halves, the line that neither side may cross. It
            // starts from the middle of the street, which need not be on its axis.
            let between = ((b.x - a.x) * s.dz - (b.z - a.z) * s.dx) / 2.;
            // Some halves cross over on the map. Others soon run together again,
            // which is for the node at that end to settle.
            if d != 0. && d <= 8. && between < 0. { return None }
            if between < widest - 0.15 {
                for f in [0.6, 0.25] { for o in &mut by { let v = o.last().map_or(0., |v| v * f); o.push(v) } }
                break;
            }
            widest = between.max(widest);
            let line = p.edge * (1. - d / easing).max(0.) - between;
            let room = mix(BERTH, ROOM / 2., (d / 12.).min(1.));
            let inner = line + room - base(road, 0.5);
            if inner <= 0. && d > opening { break }
            for (i, o) in by.iter_mut().enumerate() {
                o.push((inner - i as f64 * (w - SIDE)).max(p.aims[i] * (1. - d / opening)).max(0.));
            }
            d += STEP;
        }
        if by[0].iter().enumerate().all(|(k, o)| (o - (p.aims[0] * (1. - k as f64 * STEP / opening)).max(0.)).abs() < 0.05) { return None }
        let far = by[0].len() as f64 * STEP;
        let by = Arc::new(by);
        for (q, done) in ours {
            if done < far { self.asides[q].push(Aside { at_start, by: by.clone(), done }) }
        }
        Some(())
    }
    /// How far a lane, counted from the left, is moved over at a distance along the
    /// way to stay clear of the lanes that come the other way, where the two halves
    /// of a street run together.
    pub fn aside(&self, g: &Roads, r: RoadId, i: usize, d: f64) -> f64 {
        let mut o = 0.;
        for s in &self.asides[r] {
            let t = ((if s.at_start { d } else { g.roads[r].length - d }) + s.done) / STEP;
            let (k, by) = (t.floor(), &s.by[i]);
            // Rounding can put the very end of a way a hair before its start.
            let n = k.max(0.) as usize;
            if n < by.len() { o += mix(by[n], by.get(n + 1).copied().unwrap_or(0.), t - k.max(0.)) }
        }
        o
    }
    /// Where along the way those moves change.
    pub fn bends(&self, g: &Roads, r: RoadId, i: usize) -> Vec<f64> {
        let (mut out, length) = (vec![], g.roads[r].length);
        for s in &self.asides[r] {
            let by = |k: usize| s.by[i].get(k).copied().unwrap_or(0.);
            for k in 1..=s.by[i].len() {
                if (by(k - 1) - 2. * by(k) + by(k + 1)).abs() < 0.02 { continue }
                let d = k as f64 * STEP - s.done;
                if d > 0. && d < length { out.push(if s.at_start { d } else { length - d }) }
            }
        }
        out
    }
}

/// Lanes for buses and taxis by way, from src/busways.json: bit 0 is the left lane.
static TRANSIT: LazyLock<FastMap<i64>> = LazyLock::new(|| {
    let ways: std::collections::HashMap<String, i64> =
        serde_json::from_str(include_str!("../../../../src/busways.json")).expect("src/busways.json");
    ways.into_iter().map(|(id, mask)| (id.parse().expect("way id"), mask)).collect()
});
pub fn transit_lanes(way: i64) -> i64 { TRANSIT.get(&way).copied().unwrap_or(0) }

/// How far before a node to stop. A signal may be mapped at the actual stop bar,
/// or at the centre of a four-way junction. Queue on the approach side of the
/// crossing road.
pub fn stop_line(g: &Roads, n: NodeId, s: SegId) -> f64 {
    let node = &g.nodes[n];
    let mut offset = if node.signal & 2 != 0 { 3.3 } else { 0.9 };
    if node.links.len() < 3 { return offset }
    let (seg, bridge) = (&g.segs[s], g.road(s).bridge);
    for &qid in &node.links {
        let (q, r) = (&g.segs[qid], g.road(qid));
        if qid == s || r.idx < 2 || r.bridge != bridge { continue }
        let cross = (seg.dx * q.dz - seg.dz * q.dx).abs();
        if cross < 0.54 { continue }
        offset = (r.width * 0.5 / cross.max(0.77) + 0.16).min(9.5).max(offset);
    }
    offset
}
