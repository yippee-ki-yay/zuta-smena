use super::area;
use super::js::mix;
use super::{brankova::brankova, motorway::{motorway_cut, ramp_bed}, railway::railway, savamala::savamala, underpass::underpass};
use serde::Deserialize;
use std::collections::HashMap;

pub const GRID: f64 = 16.;
/// Heights solved by scripts/spans/levels.mjs: every deck, and a fine
/// correction to the ground around it. The height map alone averages the
/// levels of an interchange.
#[derive(Deserialize, Default)]
pub struct LevelData {
    /// Road id to rows of [segment, start, end], in millimetres.
    pub decks: HashMap<String, Vec<(f64, f64, f64)>>,
    /// Way id to the height of each point of a tram track, in centimetres.
    #[serde(default)]
    pub trams: HashMap<String, Vec<f64>>,
    pub cells: Vec<(i64, i64)>,
    pub data: Vec<Vec<i32>>,
    /// Tiles on a grid of one metre: number of the cell, then pairs of a vertex and its height.
    #[serde(default)]
    pub fine: Vec<(usize, Vec<i32>)>,
}
const RELIEF_STEP: f64 = 2.; const RELIEF_CELL: f64 = 32.; const RELIEF_UNIT: f64 = 0.005;
const N: usize = 17;
/// Vertices along a cell on the finer grid.
const FINE: usize = 33;

/// The fine correction to the ground, in cells of 32 m.
#[derive(Default)]
pub struct Relief { index: Vec<u16>, data: Vec<i16>, fine: HashMap<usize, Vec<i16>>, i0: i64, j0: i64, w: i64, h: i64 }
impl Relief {
    pub fn new(LevelData { cells, data, fine, .. }: &LevelData) -> Self {
        let mut r = Relief::default();
        let Some(first) = cells.first() else { return r };
        let (mut i1, mut j1) = *first;
        (r.i0, r.j0) = *first;
        for &(i, j) in cells { r.i0 = r.i0.min(i); r.j0 = r.j0.min(j); i1 = i1.max(i); j1 = j1.max(j) }
        r.w = i1 - r.i0 + 1; r.h = j1 - r.j0 + 1;
        r.index = vec![0; (r.w * r.h) as usize];
        r.data = vec![0; cells.len() * N * N];
        for (k, &(i, j)) in cells.iter().enumerate() {
            r.index[((j - r.j0) * r.w + i - r.i0) as usize] = k as u16 + 1;
            let mut last = 0;
            for (n, d) in data[k].iter().enumerate() { last += d; r.data[k * N * N + n] = last as i16 }
        }
        for (k, pairs) in fine.iter().filter(|f| !f.1.is_empty()) {
            let samples = r.fine.entry(k + 1).or_insert_with(|| vec![0; FINE * FINE]);
            for p in pairs.chunks_exact(2) { samples[p[0] as usize] = p[1] as i16 }
        }
        r
    }
    pub fn at(&self, x: f64, z: f64) -> f64 {
        let (cx, cz) = ((x / RELIEF_CELL).floor(), (z / RELIEF_CELL).floor());
        let (i, j) = (cx as i64 - self.i0, cz as i64 - self.j0);
        if i < 0 || j < 0 || i >= self.w || j >= self.h { return 0. }
        let k = self.index[(j * self.w + i) as usize] as usize;
        if k == 0 { return 0. }
        let (u, v) = ((x - cx * RELIEF_CELL) / RELIEF_STEP, (z - cz * RELIEF_CELL) / RELIEF_STEP);
        let (a, b) = ((N - 2).min(u as usize), (N - 2).min(v as usize));
        let (s, t, o) = (u - a as f64, v - b as f64, (k - 1) * N * N + b * N + a);
        let d = |n: usize| self.data[o + n] as f64;
        let base = RELIEF_UNIT * ((d(0) * (1. - s) + d(1) * s) * (1. - t) + (d(N) * (1. - s) + d(N + 1) * s) * t);
        let Some(fine) = self.fine.get(&k) else { return base };
        let (x, z) = (u * RELIEF_STEP, v * RELIEF_STEP);
        let (i, j) = ((FINE - 2).min(x as usize), (FINE - 2).min(z as usize));
        let (f, g) = (x - i as f64, z - j as f64);
        let d = |n: usize| fine[j * FINE + i + n] as f64;
        base + RELIEF_UNIT * ((d(0) * (1. - f) + d(1) * f) * (1. - g) + (d(FINE) * (1. - f) + d(FINE + 1) * f) * g)
    }
}

/// The ground without roads: the height map, corrected where it averages two levels.
pub struct Heights {
    pub data: Vec<u16>,
    pub relief: Option<Relief>,
    /// Solved heights of tram tracks, in centimetres.
    pub trams: HashMap<i64, Vec<f64>>,
    west: f64, north: f64, columns: usize, last_a: f64, last_b: f64,
}
impl Heights {
    /// Columns and rows of the height map.
    pub fn size() -> (usize, usize) {
        let g = area::grid();
        (((g.east - g.west) / GRID) as usize + 1, ((g.south - g.north) / GRID) as usize + 1)
    }
    pub fn new(data: Vec<u16>, levels: Option<&LevelData>) -> Self {
        let g = area::grid();
        let columns = Self::size().0;
        Heights {
            data, columns, west: g.west, north: g.north,
            last_a: columns as f64 - 1.0001, last_b: (g.south - g.north) / GRID - 0.0001,
            relief: levels.map(|l| Relief::new(l)),
            trams: levels.map(|l| l.trams.iter().filter_map(|(id, y)| Some((id.parse().ok()?, y.clone()))).collect()).unwrap_or_default(),
        }
    }
    pub fn at(&self, x: f64, z: f64) -> f64 { self.at_side(x, z, 0) }
    /// `side` picks one of the two levels at a wall of the railway.
    pub fn at_side(&self, x: f64, z: f64, side: u8) -> f64 {
        let relief = self.relief.as_ref().map_or(0., |r| r.at(x, z));
        let a = ((x - self.west) / GRID).min(self.last_a).max(0.);
        let b = ((z - self.north) / GRID).min(self.last_b).max(0.);
        let (i, j) = (a as usize, b as usize);
        let (t, k, n) = (a - i as f64, b - j as f64, j * self.columns + i);
        let d = |n: usize| self.data[n] as f64;
        let y = 60. + 0.01 * mix(mix(d(n), d(n + 1), t), mix(d(n + self.columns), d(n + self.columns + 1), t), k);
        if x > -5700. && x < -2260. && z > -1980. && z < 340. {
            let cut = motorway_cut(x, z, y);
            let ground = if x > -5270. && x < -3630. && z > -1000. && z < 200. { railway(x, z, cut, side) } else { cut };
            return ramp_bed(x, z, ground + relief);
        }
        if x > -811. && x < -505. && z > -668. && z < -443. {
            return brankova(x, z, if x < -608. { savamala(x, z, y) } else { y }) + relief;
        }
        (if x > 400. && x < 710. && z > 1890. && z < 2205. { underpass(x, z, y) } else { y }) + relief
    }
}

/// Reversible row-major deltas keep every centimetre of relief. The two byte
/// planes put runs of 0 and 255 next to one another for gzip.
pub fn decode_heightfield(data: &[u8], n: usize) -> Option<Vec<u16>> {
    // The source terrain file remains a plain little-endian height grid.
    if data.len() == n * 2 { return Some(data.chunks_exact(2).map(|b| u16::from_le_bytes([b[0], b[1]])).collect()) }
    if data.len() != n * 2 + 4 || !data.starts_with(b"BGD1") { return None }
    let (low, high) = data[4..].split_at(n);
    let mut last = 0u16;
    Some(low.iter().zip(high).map(|(l, h)| { last = last.wrapping_add(u16::from_le_bytes([*l, *h])); last }).collect())
}
