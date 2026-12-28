//! How far from the kerb people walk: behind the mown strip or the beds of the
//! trees, where a street has them. `footway` of src/city-trees/rows.ts with what
//! it asks about the rows of street trees. streets.json is the table of
//! src/city-trees/streets.ts without the trees, written by golden/people.mts.
use super::gardens::{NOVI_EAST, in_blok};
use crate::car::math::hypot;
use crate::roads::{Road, Roads, SegId, Segment, js::{Random, clamp}, on_seg};
use serde::Deserialize;
use std::{collections::HashMap, sync::{Arc, LazyLock}};

/// A row of trees along a street, as far as the footway depends on it.
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default)]
struct Row { side: Option<String>, facing: Option<[f64; 2]>, at: Option<[f64; 4]>, grass: bool, off: Option<f64>, median: bool, behind: bool }
static STREETS: LazyLock<HashMap<String, Arc<[Row]>>> =
    LazyLock::new(|| serde_json::from_str::<HashMap<String, Vec<Row>>>(include_str!("streets.json")).expect("streets.json")
        .into_iter().map(|(name, rows)| (name, rows.into())).collect());
const PIT: f64 = 0.85; const VERGE: f64 = 1.35;
/// Width of the grass at the kerb in Novi Beograd.
const KERB_GRASS: f64 = 3.6;

const RIVER: [[f64; 2]; 14] = [[-1200., -1400.], [-1010., -1000.], [-1010., 300.], [-1250., 650.], [-2000., 1000.], [-3200., 1400.], [-5700., 1800.],
    [-6100., 2200.], [-6800., 2600.], [-7100., 3000.], [-7400., 3400.], [-7900., 3800.], [-8200., 4200.], [-8500., 4600.]];
/// On which side of the Sava a tile lies. No tile has streets on both.
fn east_of_sava(ox: f64, oz: f64) -> bool {
    let (x, z) = (ox + 256., clamp(oz + 256., RIVER[0][1], 4600.));
    let i = RIVER.iter().position(|p| p[1] >= z).unwrap_or(0).max(1);
    let ([a, b], [c, d]) = (RIVER[i - 1], RIVER[i]);
    x > a + (c - a) * (z - b) / (d - b)
}
fn compass(side: &str) -> [f64; 2] {
    match side { "n" => [0., -1.], "ne" => [1., -1.], "e" => [1., 0.], "se" => [1., 1.], "s" => [0., 1.], "sw" => [-1., 1.], "w" => [-1., 0.], _ => [-1., -1.] }
}
fn hash(text: &str) -> u32 { text.encode_utf16().fold(7u32, |n, c| (n ^ c as u32).wrapping_mul(16777619)) }

/// Streets that can have rows at all: no lanes, motorways, slip roads, tunnels or circles.
fn lined(s: &Segment, r: &Road) -> bool {
    !s.elevated && !r.tunnel && r.bits & 8 == 0 && r.idx >= 2 && r.idx < 10 && r.idx != 7 && r.idx != 9 && !r.name.is_empty()
}
/// The wide streets of Novi Beograd have a strip of grass at the kerb. Zemun and the old villages do not.
fn kerb_grass(s: &Segment, r: &Road) -> bool {
    let (x, z) = ((s.ax + s.bx) / 2., (s.az + s.bz) / 2.);
    if x > NOVI_EAST || r.idx < 4 { return false }
    &*r.name == "Nehruova" || [0., 45., -45.].iter().any(|d| in_blok(x - s.dz * d, z + s.dx * d))
}
/// Width of the strip between the two carriageways of a boulevard, or 0.
fn across(roads: &Roads, id: SegId, side: f64) -> f64 {
    let (s, r) = (&roads.segs[id], roads.road(id));
    let mut d = 1.;
    while d < 27. {
        let p = on_seg(s, 0.5, side * (r.width * 0.5 + d));
        for &other in roads.grid.at(p.x, p.z) {
            let (q, o) = (&roads.segs[other], roads.road(other));
            if q.road != s.road && o.one && !q.elevated && o.name == r.name && q.dx * s.dx + q.dz * s.dz < -0.6
                && hypot(p.x - q.ax, p.z - q.az) < q.length + 30. {
                let off = ((p.x - q.ax) * -q.dz + (p.z - q.az) * q.dx).abs() - o.width * 0.5;
                if off < 2. { return d + off.max(0.) }
            }
        }
        d += 2.;
    }
    0.
}

#[derive(Default)]
pub struct Rows {
    /// Streets nobody has looked at. The first segment that asks decides for
    /// the whole street, as in the original.
    drawn: HashMap<Arc<str>, Arc<[Row]>>,
    twins: HashMap<(SegId, bool), f64>,
}
impl Rows {
    /// The report's rule for such a street: one species, 7 to 9 m apart, some lost.
    fn assumed(&mut self, road: &Road) -> Arc<[Row]> {
        self.drawn.entry(road.name.clone()).or_insert_with(|| {
            let mut rng = Random::new(hash(&road.name) as i64);
            let (big, share) = (road.idx >= 4, rng.next());
            // The species, the distance between two and the holes. Only trees need them.
            for _ in 0..3 { rng.next(); }
            // Side streets are often too narrow, or have room on one side only.
            if big || share < 0.3 { [Row::default()].into() }
            else if share < 0.62 { [Row { side: Some(if rng.next() < 0.5 { "se" } else { "nw" }.into()), ..Default::default() }].into() }
            else { [].into() }
        }).clone()
    }
    fn twin(&mut self, roads: &Roads, s: SegId, side: f64) -> f64 {
        if !roads.road(s).one { return 0. }
        *self.twins.entry((s, side > 0.)).or_insert_with(|| across(roads, s, side))
    }
    /// The second choice is for cramped footways.
    pub fn footway(&mut self, roads: &Roads, id: SegId, side: f64) -> [Option<f64>; 2] {
        const PLAIN: [Option<f64>; 2] = [Some(1.35), None];
        let (s, road) = (&roads.segs[id], roads.road(id));
        let lined = lined(s, road);
        if lined && kerb_grass(s, road) { return [Some(KERB_GRASS + 1.25), None] }
        if !lined || !east_of_sava((s.ax / 512.).floor() * 512., (s.az / 512.).floor() * 512.) { return PLAIN }
        let between = self.twin(roads, id, side);
        let list = STREETS.get(&*road.name).cloned().unwrap_or_else(|| self.assumed(road));
        let p = on_seg(s, 0.5, 0.);
        let (nx, nz) = (-s.dz * side, s.dx * side);
        // The first row that fits is the one at the kerb.
        let row = list.iter().filter(|r| !r.behind).find(|r| {
            r.median == (between > 0.)
                && r.at.is_none_or(|a| p.x >= a[0] && p.x <= a[2] && p.z >= a[1] && p.z <= a[3])
                && r.side.as_deref().is_none_or(|side| { let [u, v] = compass(side); nx * u + nz * v > 0. })
                && r.facing.is_none_or(|f| nx * (f[0] - p.x) + nz * (f[1] - p.z) > 0.)
        });
        let Some(r) = row.filter(|_| between == 0.) else { return PLAIN };
        let off = r.off.unwrap_or(if r.grass { VERGE } else { PIT });
        if r.grass { [Some(off + ((off - 0.35) * 2.).min(1.9) * 0.5 + 1.), None] }
        else if off < 1.5 { [Some(off + 1.3), Some(1.35)] } else { PLAIN }
    }
}
