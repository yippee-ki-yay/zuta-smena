//! Decks at their solved heights, and the ends where they come down to a street.
use super::{closest_t, d2_seg, keyed, js, on_seg, NodeId, Road, RoadId, RoadNode, Roads, SegId, Segment, Shore, XZ, heights::LevelData};

/// New stations along a straight segment, at `n` even steps. None where one of
/// them would fall on a node that is there already.
pub(super) fn stations(roads: &mut Roads, s: SegId, n: usize) -> Option<Vec<NodeId>> {
    let (from, to, zoned) = { let q = &roads.segs[s]; (q.a, q.b, roads.nodes[q.a].zoned) };
    let mut fresh = vec![];
    for i in 1..n {
        let XZ { x, z } = on_seg(&roads.segs[s], i as f64 / n as f64, 0.);
        let key = keyed(x, z);
        if roads.by_key.contains_key(&key) { return None }
        fresh.push(RoadNode { x, z, key, zoned, signal: 0, direction: 0, links: vec![], rules: vec![] });
    }
    let mut nodes = vec![from];
    for node in fresh { nodes.push(roads.nodes.len()); roads.nodes.push(node) }
    nodes.push(to);
    Some(nodes)
}
/// Put q in the place of s at both its ends, and into the grid.
pub(super) fn replace(roads: &mut Roads, s: SegId, q: Segment, margin: f64) -> SegId {
    let id = roads.segs.len();
    for node in [q.a, q.b] {
        let links = &mut roads.nodes[node].links;
        match links.iter().position(|e| *e == s) { Some(k) => links[k] = id, None => links.push(id) }
    }
    roads.grid.insert(id, q.ax, q.az, q.bx, q.bz, margin);
    roads.segs.push(q);
    id
}
fn split(roads: &mut Roads, r: RoadId, s: SegId, n: usize) -> Vec<SegId> {
    let margin = roads.roads[r].width * 0.5 + 4.1;
    let Some(nodes) = stations(roads, s, n) else { return vec![s] };
    let old = roads.segs[s].clone();
    roads.grid.remove(s, old.ax, old.az, old.bx, old.bz, margin);
    let count = n as f64;
    let parts: Vec<SegId> = (0..n).map(|k| {
        let (a, b, i) = (nodes[k], nodes[k + 1], k as f64);
        let q = roads.between(&old, a, b, old.i + i / count, old.along + old.length * i / count, old.length / count);
        if a != old.a { let key = roads.nodes[a].key; roads.by_key.insert(key, a); }
        replace(roads, s, q, margin)
    }).collect();
    let road = &mut roads.roads[r];
    let k = road.segments.iter().position(|q| *q == s).unwrap();
    road.segments.splice(k..=k, parts.iter().copied());
    road.points = std::iter::once(roads.segs[road.segments[0]].a).chain(road.segments.iter().map(|q| roads.segs[*q].b)).collect();
    parts
}
/// Streets drawn on the ground in the map although another passes beneath them:
/// there the mapped bridge starts a few metres late. (lower street, upper ones)
pub const LATE: [(i64, &[i64]); 11] = [
    (198424200, &[10505762, 135178636, 195144026, 714147749]),
    (198723963, &[444460184]),
    (698078060, &[1349078862, 50071772, 41311954, 697889723, 606131085, 23893387, 41234378, 38922658]),
    (974683016, &[41311229]),
    (257942565, &[914681003, 255071888]),
    (23815180, &[196715509, 200356446]),
    (23815084, &[701310166, 701310195]),
    (23714556, &[627370446, 701335610]),
    (440013479, &[685068782, 685068779]),
    (382198097, &[23152072]),
    (41171641, &[1101578888]),
];
/// Streets over an underpass that the map shows with no bridge at all.
const WHOLE: [i64; 4] = [606131085, 23893387, 41234378, 38922658];
const ROOM: f64 = 5.2;
/// Whether a segment passes over any part of the street below.
fn over(roads: &Roads, lower: RoadId, s: SegId, pad: f64) -> bool {
    let (s, width) = (&roads.segs[s], roads.road(s).width);
    let lower = &roads.roads[lower];
    for i in 0..=8 {
        for k in [-1., 0., 1.] {
            let p = on_seg(s, i as f64 / 8., k * width / 2.);
            for q in &lower.segments {
                let q = &roads.segs[*q];
                if d2_seg(q, p.x, p.z, closest_t(q, p.x, p.z)) < js::sq(lower.width / 2. + pad) { return true }
            }
        }
    }
    false
}
/// Only on from the end of a deck: the same two streets may meet again on the
/// ground further along.
fn joined(roads: &Roads, id: i64, q: SegId) -> bool {
    WHOLE.contains(&id) || [roads.segs[q].a, roads.segs[q].b].iter().any(|n|
        roads.nodes[*n].links.iter().any(|e| roads.segs[*e].elevated && !roads.road(*e).tunnel))
}
/// Carry the deck on across the whole width of the street below, with room
/// for the bank beside it.
pub(super) fn extend_decks(roads: &mut Roads) {
    // Twice, since one listed street can carry on from another.
    for (below, ids) in LATE.iter().chain(LATE.iter()) {
        let Some(&lower) = roads.by_id.get(below) else { continue };
        for id in *ids {
            let Some(&r) = roads.by_id.get(id) else { continue };
            let first: Vec<SegId> = roads.roads[r].segments.iter().copied()
                .filter(|s| !roads.segs[*s].elevated && joined(roads, *id, *s) && over(roads, lower, *s, ROOM)).collect();
            let mut parts = vec![];
            for s in first {
                let length = roads.segs[s].length;
                if length > 7. { parts.extend(split(roads, r, s, (length / 6.).ceil() as usize)) } else { parts.push(s) }
            }
            parts.extend(roads.roads[r].segments.iter().copied()
                .filter(|s| !roads.segs[*s].elevated && !joined(roads, *id, *s) && roads.segs[*s].length <= 7.));
            let mut more = true;
            while more {
                more = false;
                for &q in &parts {
                    if roads.segs[q].elevated || !joined(roads, *id, q) || !over(roads, lower, q, ROOM) { continue }
                    more = true;
                    let s = &mut roads.segs[q];
                    s.elevated = true;
                    s.ya = roads.land.at(s.ax, s.az);
                    s.yb = roads.land.at(s.bx, s.bz);
                }
            }
        }
    }
}

/// Put the decks at their solved heights. Runs after the graded profiles.
pub(super) fn apply_levels(roads: &mut Roads, data: &LevelData) {
    for (id, rows) in &data.decks {
        let Some(r) = id.parse().ok().and_then(|id: i64| roads.by_id.get(&id)) else { continue };
        for &(i, a, b) in rows {
            let segs = &mut roads.segs;
            if let Some(&s) = roads.roads[*r].segments.iter().find(|q| (segs[**q].i - i).abs() < 1e-4) && segs[s].elevated {
                segs[s].ya = a / 1000.;
                segs[s].yb = b / 1000.;
            }
        }
    }
}

/// Whether segment q carries on from s beyond one of its ends.
pub fn follows(s: &Segment, q: &Segment) -> bool {
    [s.a, s.b].into_iter().any(|n| (q.a == n || q.b == n) && {
        let k = if (s.a == n) == (q.a == n) { 1. } else { -1. };
        k * (s.dx * q.dx + s.dz * q.dz) < -0.8
    })
}
/// Where a lane ends on a bridge, its rail closes in over some metres instead
/// of standing across that lane.
pub(super) fn flares(roads: &mut Roads) {
    for r in 0..roads.roads.len() {
        if roads.roads[r].tunnel { continue }
        for k in 0..roads.roads[r].segments.len() {
            let id = roads.roads[r].segments[k];
            let s = &roads.segs[id];
            if !s.elevated || s.cut { continue }
            let width = roads.roads[r].width;
            let extra = |n: NodeId| roads.nodes[n].links.iter()
                .filter(|q| **q != id && follows(s, &roads.segs[**q]))
                .map(|q| (roads.road(*q).width - width) / 2.).fold(0., f64::max).min(2.7);
            let (a, b) = (extra(s.a), extra(s.b));
            if a.max(b) > 0.12 { roads.segs[id].flare = Some([a, b, s.length.min((a.max(b) * 9.).max(6.))]) }
        }
    }
}
/// Mark the ends of decks where a street on the ground carries on. The round
/// end of a piece reaches some way past the next one, so where the last piece
/// is short the ones behind it stop at the same line.
pub(super) fn landfalls(roads: &mut Roads) {
    for r in 0..roads.roads.len() {
        for i in 0..roads.roads[r].segments.len() {
            let Road { segments, width, .. } = &roads.roads[r];
            let (id, width) = (segments[i], *width);
            let s = roads.segs[id].clone();
            if !s.elevated { continue }
            for k in [-1., 1.] {
                let (n, y) = if k < 0. { (s.a, s.ya) } else { (s.b, s.yb) };
                let node = &roads.nodes[n];
                if !node.links.iter().any(|q| !roads.segs[*q].elevated) || (roads.land.at(node.x, node.z) - y).abs() >= 0.4 { continue }
                let shore: Shore = [node.x, node.z, s.dx * k, s.dz * k];
                let (mut q, mut from, mut left) = (id, n, width / 2. + 1.2);
                loop {
                    // The street a piece comes down to itself always counts first.
                    let seg = &mut roads.segs[q];
                    let end = if seg.a == from { &mut seg.shore_a } else { &mut seg.shore_b };
                    if q == id || end.is_none() { *end = Some(shore) }
                    left -= seg.length;
                    let at = if seg.a == from { seg.b } else { seg.a };
                    let next = roads.nodes[at].links.iter().copied().find(|e| {
                        let e1 = &roads.segs[*e];
                        *e != q && e1.elevated && (e1.dx * s.dx + e1.dz * s.dz).abs() > 0.9
                    });
                    let Some(next) = next else { break };
                    if left <= 0. { break }
                    from = at;
                    q = next;
                }
            }
        }
    }
}
