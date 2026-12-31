//! The driving perimeter is independent of the rectangular height field.
//! Positive distance means metres remaining inside the taxi's service area.
use serde::Deserialize;
use std::sync::LazyLock;

#[derive(Deserialize, Clone, Copy, Debug)]
pub struct Rect { pub west: f64, pub east: f64, pub north: f64, pub south: f64 }
#[derive(Deserialize)]
struct Area { grid: Rect, whole: Rect, ring: Vec<[f64; 2]>, next: Vec<[f64; 2]> }
struct Edge { x: f64, z: f64, dx: f64, dz: f64, end: f64, inv: f64 }

static AREA: LazyLock<Area> = LazyLock::new(||
    serde_json::from_str(include_str!("../../data/area.json")).expect("data/area.json"));
static EDGES: LazyLock<Vec<Edge>> = LazyLock::new(|| {
    let ring = &AREA.ring;
    ring.iter().enumerate().map(|(i, &[x, z])| {
        let [bx, bz] = ring[(i + 1) % ring.len()];
        let (dx, dz) = (bx - x, bz - z);
        Edge { x, z, dx, dz, end: bz, inv: 1. / (dx * dx + dz * dz) }
    }).collect()
});
/// Corners of the taxi zone.
pub fn boundary() -> &'static [[f64; 2]] { &AREA.ring }
/// Everything the game can load: the city and the old, wider map around it.
/// The old map is less accurate and has no fares, but the taxi can drive there.
pub fn grid() -> Rect { AREA.whole }
/// The rectangle compiled for the city itself, with its sharper distant ground.
pub fn city_grid() -> Rect { AREA.grid }

/// Distance to the edge of the zone, negative outside, and the nearest point of that edge.
pub fn clearance_at(x: f64, z: f64) -> (f64, [f64; 2]) {
    let (mut in_zone, mut d2, mut nearest) = (false, f64::INFINITY, [x, z]);
    for e in EDGES.iter() {
        let (u, v) = (x - e.x, z - e.z);
        if (e.z > z) != (e.end > z) && u < v * e.dx / e.dz { in_zone = !in_zone }
        let t = ((u * e.dx + v * e.dz) * e.inv).min(1.).max(0.);
        let (a, b) = (u - e.dx * t, v - e.dz * t);
        let distance = a * a + b * b;
        if distance < d2 { d2 = distance; nearest = [x - a, z - b] }
    }
    ((if in_zone { 1. } else { -1. }) * d2.sqrt(), nearest)
}
pub fn clearance(x: f64, z: f64) -> f64 { clearance_at(x, z).0 }
/// Inside the taxi zone, where the fares are.
pub fn inside(x: f64, z: f64, pad: f64) -> bool { clearance(x, z) >= pad }
/// In the taxi zone or in the improved part of the old map beside it. Around
/// Medaković the old map has been brought up to the detail of the city. It
/// stays gray and without fares, stops or pumps.
pub fn improved(x: f64, z: f64) -> bool {
    let next = &AREA.next;
    inside(x, z, 0.) || next.iter().enumerate().fold(false, |c, (i, a)| {
        let b = next[(i + 1) % next.len()];
        if (a[1] > z) != (b[1] > z) && x < a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) { !c } else { c }
    })
}
/// On the map at all, the old one included.
pub fn on_map(x: f64, z: f64, pad: f64) -> bool {
    let g = grid();
    x >= g.west + pad && x < g.east - pad && z >= g.north + pad && z < g.south - pad
}
/// How far the taxi keeps from the very edge of the old map.
pub const RIM: f64 = 12.;
