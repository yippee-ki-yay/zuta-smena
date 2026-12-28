use super::{RoadId, Roads, levels::{replace, stations}};
const TOE: f64 = -1487.9; const BASE: f64 = 76.1785; const GRADE: f64 = 0.058;
const EASING: f64 = (GRADE - 0.005) * 15.;
const SHOULDER: f64 = BASE + GRADE * (-1346. - TOE) - EASING;

/// Pupina's western approach must already clear Sajmište at the first bridge
/// node. Ease from the boulevard's ground slope into a common vertical curve.
pub fn west_height(x: f64) -> f64 {
    let d = x - TOE;
    if d < 0. { return BASE + d * 0.002308 }
    if d < 30. { return BASE + 0.005 * d + ((GRADE - 0.005) * d * d) / 60. }
    if x < -1346. { return BASE + GRADE * d - EASING }
    if x >= -984. { return 92.1 }
    let t = (x + 1346.) / 362.;
    SHOULDER + (92.1 - SHOULDER) * t * t * (3. - 2. * t) + GRADE * 362. * t * (1. - t) * (1. - t)
}

/// The two long OSM lines here each have only their endpoints. Give the
/// crest short stations so barriers follow the grade. Retain the original
/// endpoints, signals and turn rules. The flare must be clear of lamp poles.
fn refine(roads: &mut Roads, r: RoadId) {
    let road = &roads.roads[r];
    if road.segments.len() != 1 || road.length < 20. { return }
    let (s, n, margin) = (road.segments[0], (road.length / 6.5).ceil() as usize, road.width * 0.5 + 4.1);
    let length = road.length / n as f64;
    let Some(points) = stations(roads, s, n) else { return };
    let old = roads.segs[s].clone();
    roads.grid.remove(s, old.ax, old.az, old.bx, old.bz, margin);
    let mut segments = vec![];
    for i in 0..n {
        let (a, b) = (points[i], points[i + 1]);
        let q = roads.between(&old, a, b, i as f64, i as f64 * length, length);
        if i > 0 { let key = roads.nodes[a].key; roads.by_key.insert(key, a); }
        segments.push(replace(roads, s, q, margin));
    }
    roads.roads[r].points = points;
    roads.roads[r].segments = segments;
}

pub(super) fn prepare_west(roads: &mut Roads) {
    for id in [705363889, 973137675, 973137676] {
        let Some(&r) = roads.by_id.get(&id) else { continue };
        refine(roads, r);
        let road = &mut roads.roads[r];
        road.bridge = true;
        road.bits |= 2;
        let flare = if id == 973137676 { road.length - 13. } else { f64::INFINITY };
        for &s in &road.segments {
            let s = &mut roads.segs[s];
            // End the western parapet a bus length before the 3 to 4 lane flare.
            if s.along >= flare { continue }
            s.elevated = true;
            s.ya = if id == 705363889 { roads.land.at(s.ax, s.az) } else { west_height(s.ax) };
            s.yb = if s.along + s.length >= flare { roads.land.at(s.bx, s.bz) } else { west_height(s.bx) };
        }
    }
}
