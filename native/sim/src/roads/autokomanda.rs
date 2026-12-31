use super::js::{clamp01, mix};
use super::Roads;

// The link under the south end of the flyover is signed for 4.2 m, and its
// lowest ground is at 93.3. The slab takes another 1.1 m.
const CREST: f64 = 98.65; const LEVEL: f64 = 2255.; const ABUTMENT: f64 = 2280.;
fn smooth(t: f64) -> f64 { let v = clamp01(t); v * v * (3. - 2. * v) }

/// Hold the flyover level until it has cleared the link, then come down along
/// the boulevard. OSM ends the bridge at the abutment, which put the deck on
/// the ground a few metres beyond the link.
pub(super) fn raise_autokomanda(roads: &mut Roads) {
    let id = |id: i64| roads.by_id.get(&id).copied();
    let (Some(out), Some(back), Some(slip)) = (id(41411820), id(41411818), id(41411815)) else { return };
    let ground = |n: usize| { let p = roads.pos(n); roads.land.at(p.x, p.z) };
    let a = roads.roads[out].points[0];
    let Some(b) = id(195144120).and_then(|r| roads.roads[r].points.iter().copied().find(|p| (roads.nodes[*p].z - 2402.8).abs() < 1.)) else { return };
    // Both carriageways reach the ground at the next mapped node, 100 m on.
    let foot = id(721867518).map_or(a, |r| roads.roads[r].points[0]);
    let south = |road: usize, rise: f64, end: f64| {
        let start = roads.roads[road].points.iter().copied().find(|p| (roads.nodes[*p].z - rise).abs() < 1.)
            .and_then(|first| roads.nodes[first].links.iter().map(|q| &roads.segs[*q]).find(|q| q.road == road)
                .map(|s| if s.a == first { s.ya } else { s.yb }))
            .unwrap_or(CREST);
        move |z: f64| mix(start, CREST, smooth((z - rise) / (LEVEL - rise))) - (CREST - end) * smooth((z - ABUTMENT) / (2405. - ABUTMENT))
    };
    let north = south(out, 2201., ground(foot));
    let (town, ramp) = (south(back, 2166., ground(b)), south(slip, 2213., ground(b)));
    let mut lift = |id: i64, y: &dyn Fn(f64) -> f64, from: f64| {
        let Some(&r) = roads.by_id.get(&id) else { return };
        let road = &mut roads.roads[r];
        road.bridge = true;
        for &s in &road.segments {
            let s = &mut roads.segs[s];
            let (low, high) = (s.az.min(s.bz), s.az.max(s.bz));
            if low < from - 1. || high > 2409. { continue }
            s.elevated = true;
            s.ya = y(s.az);
            s.yb = y(s.bz);
            if low > ABUTMENT - 1. { s.bank = true }
        }
    };
    lift(41411820, &north, 2201.); lift(721867518, &north, 2201.);
    lift(41411818, &town, 2166.); lift(41411814, &town, 2166.); lift(195144120, &town, 2166.);
    // The exit ramp runs onto the boulevard beside it, so it follows the same fall.
    lift(41411815, &ramp, 2213.); lift(41695707, &ramp, 2213.);
}

/// The two short decks over the motorway's junction side ran down to ground
/// that is now a retaining wall. Carry them on to the junction.
pub(super) fn join_autokomanda(roads: &mut Roads) {
    let id = |id: i64| roads.by_id.get(&id).map(|r| &roads.roads[*r]);
    let at = |n: usize| { let p = roads.pos(n); roads.land.at(p.x, p.z) };
    // Southbound from the junction, then northbound onto it.
    let a = id(41456177).and_then(|r| r.points.get(1).copied());
    let b = id(804690433).and_then(|r| r.points.last().copied());
    let (Some(a), Some(b)) = (a, b) else { return };
    let (ya, yb) = (at(a), at(b));
    join(roads, [41456177, 804690434], |id, i, _| id != 41456177 || i == 1., |d| mix(ya, 96.38, clamp01(d / 24.8)));
    join(roads, [23786341, 804690433], |_, _, z| z < 2095., |d| mix(96.46, yb, clamp01(d / 53.8)));
}
fn join(roads: &mut Roads, ids: [i64; 2], from: impl Fn(i64, f64, f64) -> bool, y: impl Fn(f64) -> f64) {
    let mut d = 0.;
    for id in ids {
        let Some(&r) = roads.by_id.get(&id) else { return };
        let road = &mut roads.roads[r];
        road.bridge = true;
        for &s in &road.segments {
            let s = &mut roads.segs[s];
            if !from(id, s.i, s.az) { continue }
            s.elevated = true;
            s.ya = y(d);
            d += s.length;
            s.yb = y(d);
        }
    }
}
