use super::js::mix;
use super::{Heights, NodeId, RoadId, Roads, SegId, XZ, closest_t, d2_seg};
use super::{autokomanda::{join_autokomanda, raise_autokomanda}, branko_west::{prepare_west, west_height}};
use super::{brankova::{brankova_height, is_overpass}, levels::extend_decks, savamala::east_height};

fn smooth(t: f64) -> f64 { t * t * (3. - 2. * t) }
fn grade(d: f64, length: f64) -> f64 { smooth((d / length).max(0.).min(1.)) }
fn profile(roads: &mut Roads, r: RoadId, f: impl Fn(&Heights, f64, XZ) -> f64) {
    for &s in &roads.roads[r].segments {
        let s = &mut roads.segs[s];
        s.elevated = true;
        s.ya = f(&roads.land, s.along, XZ { x: s.ax, z: s.az });
        s.yb = f(&roads.land, s.along + s.length, XZ { x: s.bx, z: s.bz });
    }
}
fn river(roads: &mut Roads, id: i64, crest: f64, north: f64, south: f64) {
    let Some(&r) = roads.by_id.get(&id) else { return };
    let road = &roads.roads[r];
    let (lo, hi, length) = (roads.segs[road.segments[0]].ya, roads.segs[road.segments[road.segments.len() - 1]].yb, road.length);
    profile(roads, r, |_, d, _| crest - (crest - lo) * (1. - grade(d, north)) - (crest - hi) * (1. - grade(length - d, south)));
}
fn ground(roads: &Roads, n: NodeId) -> f64 { let p = roads.pos(n); roads.land.at(p.x, p.z) }
// Straight cuts next to an underpass keep its crossing road at the terrain height.
// The same segments determine the asphalt geometry, wheel contacts and portal mask.
fn ramp(roads: &mut Roads, r: RoadId, n: NodeId, depth: f64) -> f64 {
    let base = ground(roads, n);
    if roads.nodes[n].links.len() != 2 { return base }
    let next = roads.nodes[n].links.iter().copied().find(|q| roads.segs[*q].road != r);
    let Some(next) = next.filter(|q| !roads.road(*q).tunnel) else { return base - depth };
    let (big, way) = (roads.roads[r].idx >= 10, roads.segs[next].road);
    if roads.segs[next].elevated || roads.roads[way].width > roads.roads[r].width + 1.4 { return base }
    let (mut segs, mut end, mut current, mut l): (Vec<SegId>, _, _, _) = (vec![], n, Some(next), 0.);
    while let Some(id) = current {
        let s = &roads.segs[id];
        if s.elevated || l >= (if big { 99. } else { 75. }) { break }
        segs.push(id);
        l += s.length;
        end = if s.a == end { s.b } else { s.a };
        if roads.nodes[end].links.len() != 2 { break }
        current = roads.nodes[end].links.iter().copied().find(|q| *q != id && roads.segs[*q].road == way);
    }
    let drop = depth.min(l * if big { 0.058 } else { 0.085 });
    let (mut v, mut d) = (n, 0.);
    for id in segs {
        let h = |n: NodeId, d: f64| ground(roads, n) - drop * (1. - d / l);
        let s = &roads.segs[id];
        let a = h(v, d);
        v = if v == s.a { s.b } else { s.a };
        d += s.length;
        let b = h(v, d);
        let s = &mut roads.segs[id];
        s.elevated = true;
        s.cut = true;
        (s.ya, s.yb) = if v == s.b { (a, b) } else { (b, a) };
    }
    base - drop
}
fn bore(roads: &mut Roads, r: RoadId) {
    let road = &roads.roads[r];
    let (ter, big, n) = (road.id == 23672605, road.idx >= 10, road.length);
    let depth = if ter { 0. } else if big { 5.85 } else { 4.9 };
    let (from, to) = (road.points[0], road.points[road.points.len() - 1]);
    let lo = if ter { ground(roads, from) } else { ramp(roads, r, from, depth) };
    let hi = if ter { ground(roads, to) } else { ramp(roads, r, to, depth) };
    let ceiling: f64 = if ter { 7.25 } else if big { 6.45 } else { 5.35 };
    let (start, end) = (ground(roads, from) - lo, ground(roads, to) - hi);
    // A DEM contains rooftops. Interpolate between portals rather than following
    // an apartment block's ridge through the middle of a tunnel.
    profile(roads, r, |land, d, p| {
        let u = d / n;
        let linear = mix(lo, hi, u);
        if ter { return linear - 7.55 * (std::f64::consts::PI * u).sin().powf(1.6) }
        let cover = ceiling.min(start + d * 0.098).min(end + (n - d) * 0.098);
        linear.min(land.at(p.x, p.z) - cover)
    });
}
/// Grade corrections run once after all graph edges are linked.
pub(super) fn adjust_profiles(roads: &mut Roads) {
    extend_decks(roads);
    // The dry connection between the Pančevo trusses and the Krnjača ramps
    // provides the length for the southern descent. Keep it in the same spline.
    for (id, other) in [(23428571, 919864848), (23428586, 919864847)] {
        let (Some(&deck), Some(&ramp)) = (roads.by_id.get(&id), roads.by_id.get(&other)) else { continue };
        let south = id == 23428571;
        let end = |r: RoadId, first: bool| { let p = &roads.roads[r].points; if first { p[0] } else { p[p.len() - 1] } };
        let (a, b) = (end(deck, south), end(ramp, !south));
        let (ya, yb, a, b) = (ground(roads, a), ground(roads, b), roads.pos(a), roads.pos(b));
        let y = |_: &Heights, _: f64, p: XZ| 90.6 - (90.6 - ya) * (1. - grade(p.z - a.z, 340.)) - (90.6 - yb) * (1. - grade(b.z - p.z, 303.));
        roads.roads[ramp].bridge = true;
        profile(roads, deck, y);
        profile(roads, ramp, y);
    }
    river(roads, 147150003, 91.4, 278., 750.);
    river(roads, 311139077, 91.4, 750., 278.);
    river(roads, 162252947, 91.1, 680., 600.);
    river(roads, 705814578, 91.1, 600., 680.);
    river(roads, 593948550, 95.5, 203., 208.);
    river(roads, 593948551, 95.5, 208., 165.);
    prepare_west(roads);
    raise_autokomanda(roads);
    join_autokomanda(roads);
    // Preserve exact heights at forks on the approaches. An OSM way can be
    // split in the middle of a carrying span, e.g. on the east bank at Branko.
    for r in 0..roads.roads.len() {
        let road = &roads.roads[r];
        let (branko, over, tunnel) = (&*road.name == "Brankov most" && road.bridge, is_overpass(road.id), road.tunnel);
        if branko { profile(roads, r, |_, _, p| branko_height(p.x)) }
        if over { profile(roads, r, |_, _, p| brankova_height(p.x)) }
        if tunnel { bore(roads, r) }
    }
}
fn branko_height(x: f64) -> f64 { if x < -960. { west_height(x) } else { east_height(x) } }
pub fn is_in_tunnel(roads: &Roads, x: f64, y: f64, z: f64) -> bool {
    roads.grid.at(x, z).iter().any(|id| {
        let s = &roads.segs[*id];
        if !roads.road(*id).tunnel { return false }
        let t = closest_t(s, x, z);
        (y - mix(s.ya, s.yb, t)).abs() < 1.65 && d2_seg(s, x, z, t) < super::js::sq(roads.road(*id).width * 0.5 + 1.)
    })
}
/// Brankov's slab extends past the outer lane edges. Blend the rain shadow
/// at the fascia and ease high chase angles down before entering. The lower
/// street stays wet, and cars crossing on top never trigger the mask.
pub fn branko_roof(x: f64, y: f64, z: f64, lead: f64) -> f64 {
    if x < -1356. || x > -692. || z < -590. || z > -472. { return 0. }
    let distance = (z + 513. + (x + 1346.) * 46. / 656.).abs();
    if distance > 13.65 + lead || y > branko_height(x) - 3.45 { return 0. }
    grade(13.65 + lead - distance, 2.45 + lead * 0.5)
}
