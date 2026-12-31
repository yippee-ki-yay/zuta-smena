use super::js::{Random, clamp, sq};
use super::{Buckets, GroundHit, RoadId, Roads, Surface, kerbs::widened, lane_offset, on_seg, portals::is_mouth};

/// From this size on a hole is a crater, which can damage the car.
pub const CRATER: f64 = 0.6;
/// A hole worn through the asphalt, an oval lying along the lane.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Hole {
    pub x: f64, pub y: f64, pub z: f64,
    /// Half length and half width in metres.
    pub long: f64, pub wide: f64,
    pub depth: f64,
    /// Compass bearing of the long axis.
    pub angle: f64,
    /// 0 for a chipped patch up to 1 for a crater.
    pub size: f64,
}
/// Half length by size. Nothing lies between the two kinds, so the driver can
/// tell a harmless hole from one worth steering around.
pub fn half_length(size: f64) -> f64 { if size < CRATER { 0.17 + 0.36 * size } else { 0.72 + 0.8 * (size - CRATER) } }

fn along(r: RoadId, roads: &Roads, all: &mut Vec<Hole>) {
    let road = &roads.roads[r];
    if road.idx < 2 || road.idx >= 10 || road.tunnel || road.bridge || road.bits & 16 != 0 || road.lanes < 1 || road.width < 3.2 || road.length < 12. { return }
    let mut rng = Random::new(road.id % 2147483647);
    // Metres of lane to one hole. Side streets wait longest for new asphalt.
    let spacing = if road.idx >= 6 { 115. } else { 80. };
    // Some streets were resurfaced lately and some never were.
    let gap = spacing / road.lanes as f64 * (0.62 + 1.1 * rng.next());
    let zebras: Vec<_> = road.points.iter().map(|p| &roads.nodes[*p]).filter(|p| p.signal != 0).collect();
    let mut i = 0;
    let mut d = gap * rng.next();
    while d < road.length - 1.5 {
        let rev = !road.one && road.lanes > 1 && rng.next() < 1. - road.forward as f64 / road.lanes as f64;
        let lanes = if rev { road.lanes - road.forward } else if road.forward != 0 { road.forward } else { road.lanes };
        let (big, pair) = (rng.next() < 0.24, rng.next() < 0.27);
        let side = if rng.next() < 0.5 { -1. } else { 1. };
        let lane = lane_offset(road, rev, (rng.next() * lanes as f64).floor()) * if rev { -1. } else { 1. };
        for k in 0..if pair { 2 } else { 1 } {
            let size = if big && k == 0 { CRATER + 0.4 * rng.next() } else { 0.08 + 0.36 * rng.next() };
            let long = half_length(size);
            let wide = long * (0.66 + 0.3 * rng.next());
            let s = d + k as f64 * (1.3 + rng.next());
            // Wheels wear the asphalt, so most holes open in the two tracks.
            let off = lane + (if k > 0 { -side } else { side }) * 0.66 + (rng.next() - 0.5) * 0.5;
            while i < road.segments.len() - 1 && { let q = &roads.segs[road.segments[i]]; q.along + q.length < s } { i += 1 }
            let id = road.segments[i];
            let seg = &roads.segs[id];
            let t = (s - seg.along) / seg.length;
            if seg.elevated || !(0. ..=1.).contains(&t) || off.abs() > road.width * 0.5 - wide - 0.35 { continue }
            let p = on_seg(seg, t, off);
            if off.abs() > road.width * 0.5 + widened(roads, id, p.x, p.z).min(0.) - wide - 0.2 { continue }
            if zebras.iter().any(|z| (z.x - p.x).hypot(z.z - p.z) < 4.6) || !clear(roads, r, p.x, p.z, long) { continue }
            all.push(Hole { x: p.x, z: p.z, y: roads.land.at(p.x, p.z), size, long, wide, depth: 0.026 + 0.058 * size,
                angle: seg.angle + (rng.next() - 0.5) * 0.7 });
        }
        d += gap * (0.35 + 1.3 * rng.next());
    }
}
/// Leave out junctions, decks overhead, tram rails and the tunnel mouths.
fn clear(roads: &Roads, r: RoadId, x: f64, z: f64, reach: f64) -> bool {
    if is_mouth(x, z) || roads.rail_at.as_ref().is_some_and(|f| f(x, z, 1.25 + reach, roads.land.at(x, z))) { return false }
    roads.grid.at(x, z).iter().all(|id| {
        let (s, c) = (&roads.segs[*id], roads.road(*id));
        if s.road == r && !s.elevated || c.idx < 2 && !s.elevated { return true }
        let t = clamp((x - s.ax) * s.dx + (z - s.az) * s.dz, 0., s.length);
        (x - s.ax - t * s.dx).hypot(z - s.az - t * s.dz) >= c.width * 0.5 + reach
    })
}

/// The same holes in the same streets on every visit, for the wheels and for the eye.
pub struct Potholes { pub all: Vec<Hole>, grid: Buckets<u32> }
impl Potholes {
    /// Set `roads.rail_at` first: holes keep clear of the tram rails.
    pub fn new(roads: &Roads) -> Self {
        let (mut all, mut grid) = (vec![], Buckets::new(12.));
        for r in 0..roads.roads.len() { along(r, roads, &mut all) }
        for (k, h) in all.iter().enumerate() { grid.insert(k as u32, h.x, h.z, h.x, h.z, h.long) }
        Potholes { all, grid }
    }
    pub fn within(&self, x: f64, z: f64, r: f64) -> Vec<&Hole> {
        self.grid.within(x, z, r).into_iter().map(|k| &self.all[k as usize]).collect()
    }
    /// Road heights with the holes cut out of them. Only the taxi drives on these.
    pub fn ground(&self, roads: &Roads, x: f64, z: f64, ref_y: f64) -> GroundHit {
        let g = roads.ground(x, z, ref_y);
        if g.surface != Surface::Road { return g }
        for k in self.grid.at(x, z) {
            let hole = &self.all[*k as usize];
            let dip = dip_at(hole, x, z);
            // A bridge can carry another street over this one.
            if dip != 0. && (hole.y - g.y).abs() < 0.4 {
                let pothole = crate::Pothole { size: hole.size, depth: hole.depth, long: hole.long };
                return GroundHit { y: g.y - dip, pothole: Some(pothole), dip, ..g };
            }
        }
        g
    }
}
/// Metres below the road at a point, 0 outside the hole.
pub fn dip_at(hole: &Hole, x: f64, z: f64) -> f64 {
    let (dx, dz, (sin, cos)) = (x - hole.x, z - hole.z, hole.angle.sin_cos());
    let (u, v) = ((dx * sin - dz * cos) / hole.long, (dx * cos + dz * sin) / hole.wide);
    let t = ((1. - (sq(u) + sq(v)).sqrt()) / 0.42).min(1.);
    if t > 0. { hole.depth * t * t * (3. - 2. * t) } else { 0. }
}
