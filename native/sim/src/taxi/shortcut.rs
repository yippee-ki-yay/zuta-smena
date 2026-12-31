//! The least time the stock Yugo needs between two stops when the driver
//! ignores limits, lights, one-way signs and banned turns. From src/taxi/shortcut.ts.
use crate::{car::math::{cos, hypot}, navigation::Position, roads::{NodeId, Roads, SegId, XZ, delta, inside}};
use std::{collections::HashMap, f64::consts::PI};

// Fitted to 206 routes driven flat out in the physics on an empty level road.
const PACE: f64 = 23.7; const SHARP: f64 = 3.1; const LAUNCH: f64 = 7.;
#[derive(Clone, Copy)]
struct Reach { node: NodeId, seg: SegId, heading: f64, seconds: f64, guess: f64 }
pub fn flat_out(roads: &Roads, from: Position, to: Position) -> Option<f64> {
    let dist = |a: XZ, b: XZ| hypot(a.x - b.x, a.z - b.z);
    let start = roads.snap(from.x, from.z, 24., None, true, Some(from.heading))?;
    let end = roads.snap(to.x, to.z, 24., None, true, Some(to.heading))?;
    let goal = XZ { x: to.x, z: to.z };
    if start.seg == end.seg { return Some(LAUNCH + dist(XZ { x: from.x, z: from.z }, goal) / PACE) }
    let (mut best, mut open): (HashMap<NodeId, f64>, Vec<Reach>) = Default::default();
    let offer = |open: &mut Vec<Reach>, best: &mut HashMap<NodeId, f64>, seg: SegId, node: NodeId, length: f64, before: Option<Reach>| {
        let s = &roads.segs[seg];
        let heading = s.angle + if node == s.a { PI } else { 0. };
        let bend = if before.is_some_and(|b| cos(delta(b.heading, heading)) < 0.88) { SHARP } else { 0. };
        // Alleys and yards are slow going.
        let seconds = before.map_or(LAUNCH, |b| b.seconds) + bend + length / if roads.road(seg).idx < 2 { PACE / 2. } else { PACE };
        let p = roads.pos(node);
        if best.get(&node).is_some_and(|b| seconds >= *b) || !inside(p.x, p.z, 1.) { return }
        best.insert(node, seconds);
        let r = Reach { node, seg, heading, seconds, guess: seconds + dist(p, goal) / PACE };
        let at = open.partition_point(|o| o.guess > r.guess);
        open.insert(at, r);
    };
    let here = XZ { x: start.x, z: start.z };
    for node in [roads.segs[start.seg].a, roads.segs[start.seg].b] { offer(&mut open, &mut best, start.seg, node, dist(here, roads.pos(node)), None) }
    while let Some(r) = open.pop() {
        if r.seconds > best[&r.node] { continue }
        if r.node == roads.segs[end.seg].a || r.node == roads.segs[end.seg].b { return Some(r.seconds + dist(roads.pos(r.node), XZ { x: end.x, z: end.z }) / PACE) }
        for &seg in &roads.nodes[r.node].links {
            let s = &roads.segs[seg];
            if seg != r.seg { offer(&mut open, &mut best, seg, if s.a == r.node { s.b } else { s.a }, s.length, Some(r)) }
        }
    }
    None
}
