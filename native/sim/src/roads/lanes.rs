//! The part of src/lanes.ts that the kerbs ask for: which way carries another
//! one on, and where a street parts into two halves. The painted lines and the
//! lanes of traffic, which build on the same two questions, are not in here.
use super::js::{mix, sign};
use super::{NodeId, Road, RoadId, Roads, SegId, Segment, XZ};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Join { pub road: RoadId, /** Drawn in the opposite direction. */ pub flip: bool }
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Part { pub length: f64, /** Half the width of the street that parts. */ pub half: f64, pub right: bool }

/// A slip road gives way to the streets it joins.
fn rank(r: &Road) -> f64 {
    let idx = r.idx as f64;
    (if matches!(r.idx, 5 | 7 | 9 | 11 | 13) { idx - 2.5 } else { idx }) + r.lanes as f64 * 0.01
}
fn base(r: &Road, k: f64) -> f64 { r.width * (k / r.lanes as f64 - 0.5) }
fn middle(r: &Road) -> f64 { if r.one || r.lanes == 1 { 0. } else { base(r, (r.lanes - r.forward) as f64) } }
fn first(r: &Road) -> SegId { r.segments[0] }
fn last(r: &Road) -> SegId { r.segments[r.segments.len() - 1] }
pub(super) fn node_at(g: &Roads, r: RoadId, at_start: bool) -> NodeId {
    let r = &g.roads[r];
    if at_start { g.segs[first(r)].a } else { g.segs[last(r)].b }
}
fn seg_at(g: &Roads, r: RoadId, at_start: bool) -> SegId { let r = &g.roads[r]; if at_start { first(r) } else { last(r) } }
/// Unit vector out of the node along one of its segments.
fn out(n: NodeId, s: &Segment) -> f64 { if s.a == n { 1. } else { -1. } }
fn opposite(n: NodeId, s: &Segment, q: &Segment) -> f64 { -(s.dx * q.dx + s.dz * q.dz) * out(n, s) * out(n, q) }
/// Whether q runs into, or out of, the node at one end of its way.
fn is_end(g: &Roads, n: NodeId, q: SegId) -> bool {
    let s = &g.segs[q];
    let r = &g.roads[s.road];
    q == first(r) && s.a == n || q == last(r) && s.b == n
}
fn best(g: &Roads, r: RoadId, at_start: bool) -> Option<SegId> {
    let (n, s, road) = (node_at(g, r, at_start), &g.segs[seg_at(g, r, at_start)], &g.roads[r]);
    let (mut least, mut found) = (0.2, None);
    for &q in &g.nodes[n].links {
        let (seg, c) = (&g.segs[q], g.road(q));
        if seg.road == r || c.idx < 2 || !is_end(g, n, q) || c.segments.is_empty() || (c.bits & 8) != (road.bits & 8)
            || c.tunnel != road.tunnel { continue }
        let flip = out(n, seg) == out(n, s);
        if road.one != c.one || road.one && flip { continue }
        let straight = opposite(n, s, seg);
        if straight < 0.86 { continue }
        let score = 1. - straight + (if c.name == road.name { 0. } else { 0.05 }) + (rank(c) - rank(road)).abs() * 0.012;
        if score < least { least = score; found = Some(q) }
    }
    found
}
/// The way that carries this one on, when each is the other's best choice.
pub fn join(g: &Roads, r: RoadId, at_start: bool) -> Option<Join> {
    let road = &g.roads[r];
    if road.idx < 2 || road.segments.is_empty() { return None }
    let q = g.segs[best(g, r, at_start)?].road;
    let there = g.segs[first(&g.roads[q])].a == node_at(g, r, at_start);
    let back = best(g, q, there)?;
    (g.segs[back].road == r).then_some(Join { road: q, flip: there == at_start })
}
/// A point on the centre line of a way.
pub fn at(g: &Roads, r: RoadId, d: f64) -> XZ {
    let r = &g.roads[r];
    let s = r.segments.iter().copied().find(|s| g.segs[*s].along + g.segs[*s].length >= d).unwrap_or_else(|| last(r));
    let s = &g.segs[s];
    let t = (d - s.along) / s.length;
    XZ { x: mix(s.ax, s.bx, t), z: mix(s.az, s.bz, t) }
}
/// One of two ways into which a wider street parts: keep to its own half.
pub fn part(g: &Roads, r: RoadId, at_start: bool) -> Option<Part> {
    let road = &g.roads[r];
    if !road.one || road.bits & 8 != 0 { return None }
    let n = node_at(g, r, at_start);
    let sid = seg_at(g, r, at_start);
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
        let edge = if !wide.one { if flip { -middle(wide) } else { middle(wide) } } else {
            let theirs = g.road(other).lanes;
            if flip || road.lanes + theirs != wide.lanes || road.lanes.min(theirs) < 2 { continue }
            let other = &g.segs[other];
            let on_right = (-other.dx * s.dz + other.dz * s.dx) * out(n, other) > 0.;
            if on_right { -wide.width / 2. } else { wide.width / 2. - road.width }
        };
        let need = edge - base(road, 0.);
        let k = if flip { -1. } else { 1. };
        let (rx, rz) = (-w.dz * k, w.dx * k);
        let o = g.pos(n);
        let (mut length, mut d) = (0., 2.);
        while d <= 60. && d < road.length {
            let p = at(g, r, if at_start { d } else { road.length - d });
            let e = (p.x - o.x) * rx + (p.z - o.z) * rz;
            if sign(need) * e >= need.abs() { length = d; break }
            d += 2.;
        }
        return Some(Part {
            half: wide.width / 2., right: need > 0.,
            length: (if length != 0. { length } else { (need.abs() * 10.).min(40.) }).max(6.),
        });
    }
    None
}
