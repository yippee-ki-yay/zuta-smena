//! Where the tram rails lie, from src/trams/network.ts: a car on them keeps its
//! grip on level ground beside the lanes, and potholes stay clear of them. The
//! lines, stops and vehicles of the network are not in here.
use super::js::{clamp, clamp01, mix, sq};
use super::{Buckets, Roads, invalid, read_json};
use std::{f64::consts::PI, io, path::Path};

#[derive(Clone, Copy, Debug)]
pub struct RailPoint { pub x: f64, pub y: f64, pub z: f64, pub d: f64 }
/// Grade of a viaduct at both ends, 0 for the ground, and the rise of its crest.
/// Ramps join the outside ends of the 920 m Ada Bridge and merge at the southern
/// grade-separated junction. The solved heights take precedence.
fn viaduct(id: i64) -> Option<[f64; 3]> {
    Some(match id {
        404212270 => [0., 90.25, 4.2], 404212576 => [90.25, 0., 4.2],
        503600550 => [89., 89.85, 1.4], 616117827 => [89.85, 89., 1.4],
        593948555 => [0., 89., 0.68], 593948554 => [89., 0., 0.68],
        390494770 => [0., 80.15, 0.11], 41377498 => [80.15, 0., 0.11],
        390494769 => [80.15, 79.8, 0.07], 41377499 => [79.8, 80.15, 0.07],
        390494768 => [79.8, 78.68, 0.], 701715097 => [78.68, 79.8, 0.],
        701715098 => [78.68, 0., 0.], 806512366 => [0., 78.68, 0.],
        503609129 => [78.68, 0., 0.], 806512367 => [0., 78.68, 0.],
        41377500 | 41377501 => [0., 0., 1.82],
        392188116 | 41411849 => [0., 0., 1.75],
        41311042 | 390494780 => [0., 0., 1.41],
        _ => return None,
    })
}
type Way = (i64, i64, Vec<f64>);

pub fn build_path(roads: &Roads, id: i64, raw: &[f64]) -> io::Result<Vec<RailPoint>> {
    let v: Vec<[f64; 2]> = raw.chunks_exact(2).map(|p| [p[0] * 0.01, p[1] * 0.01]).collect();
    if v.is_empty() { return Err(invalid(format!("tram way {id} has no points"))) }
    let dist = |a: [f64; 2], b: [f64; 2]| (a[0] - b[0]).hypot(a[1] - b[1]);
    let mut points: Vec<RailPoint> = vec![];
    let mut emit = |x: f64, z: f64| {
        let last = points.last().copied();
        let d = last.map_or(0., |p| dist([p.x, p.z], [x, z]));
        if d < 0.04 && last.is_some() { return }
        points.push(RailPoint { x, z, y: roads.land.at(x, z) + 0.028, d: last.map_or(0., |p| p.d + d) });
    };
    emit(v[0][0], v[0][1]);
    // Tangents are capped on long straights to keep the tracks centred in
    // their surveyed reservation, including short S bends on triangular wyes.
    for i in 1..v.len() {
        let (a, b) = (v[i - 1], v[i]);
        let (p, q) = (if i > 1 { v[i - 2] } else { a }, *v.get(i + 1).unwrap_or(&b));
        let l = dist(a, b);
        let steps = (l / 3.2).ceil().max(1.) as usize;
        let or1 = |v: f64| if v == 0. { 1. } else { v };
        let r = (8. / or1(l)).min(1.);
        for k in 1..=steps {
            let t = k as f64 / steps as f64;
            let curve = |k: usize| {
                let delta = b[k] - a[k];
                let m0 = (b[k] - p[k]) * l / or1(dist(p, a) + l) - delta;
                let m1 = (q[k] - a[k]) * l / or1(dist(b, q) + l) - delta;
                a[k] + t * delta + clamp(r * t * (1. - t) * ((1. - t) * m0 - t * m1), -0.39, 0.39)
            };
            emit(curve(0), curve(1));
        }
    }
    if let Some(solved) = roads.land.trams.get(&id) {
        if solved.len() < points.len() { return Err(invalid(format!("tram way {id} has {} points but {} heights", points.len(), solved.len()))) }
        for (p, y) in points.iter_mut().zip(solved) { p.y = p.y.max(y / 100.) }
    } else if let Some([start, end, crest]) = viaduct(id) {
        let (a, b) = (points[0], points[points.len() - 1]);
        let or = |v: f64, y: f64| if v == 0. { y } else { v };
        for p in &mut points {
            let t = p.d / b.d;
            p.y = p.y.max(mix(or(start, a.y), or(end, b.y), t) + crest * (PI * t).sin());
        }
    }
    Ok(points)
}

pub struct TramRails { pub edges: Vec<[RailPoint; 2]>, grid: Buckets<u32> }
impl TramRails {
    /// `base` holds trams/network.bg.
    pub fn load(base: &Path, roads: &Roads) -> io::Result<Self> {
        let (ways, _, _): (Vec<Way>, serde::de::IgnoredAny, serde::de::IgnoredAny) = read_json(&base.join("trams/network.bg"))?;
        let (mut edges, mut grid) = (vec![], Buckets::new(32.));
        for (id, _, raw) in &ways {
            // The Ada bridge has tracks of its own.
            if matches!(id, 144000331 | 503600613) { continue }
            for e in build_path(roads, *id, raw)?.windows(2) {
                grid.insert(edges.len() as u32, e[0].x, e[0].z, e[1].x, e[1].z, 6.4);
                edges.push([e[0], e[1]]);
            }
        }
        Ok(TramRails { edges, grid })
    }
    pub fn near(&self, x: f64, z: f64, r: f64, y: Option<f64>) -> bool {
        self.grid.at(x, z).iter().any(|k| {
            let [a, b] = &self.edges[*k as usize];
            if y.is_some_and(|y| (0.5 * (a.y + b.y) - y).abs() > 2.9) { return false }
            let (dx, dz) = (b.x - a.x, b.z - a.z);
            let l = dx * dx + dz * dz;
            let t = clamp01(((x - a.x) * dx + (z - a.z) * dz) / if l == 0. { 1. } else { l });
            sq(x - mix(a.x, b.x, t)) + sq(z - mix(a.z, b.z, t)) < r * r
        })
    }
}
