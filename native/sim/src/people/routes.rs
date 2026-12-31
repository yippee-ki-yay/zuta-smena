//! Where people can walk. From src/people/routes.ts.
use super::gardens::{custom_garden, plaza_beds, under_deck};
use super::rows::Rows;
use crate::car::math::{atan2, hypot};
use crate::roads::{Buckets, Roads, SegId, XZ, apron::apron, closest_t, d2_seg, js::{Random, clamp, clamp01, sq}, kerbs::widened, on_seg};
use crate::town::Town;
use crate::tumble::delta;
use crate::{Collider, Shape};
use std::f64::consts::PI;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum PathKind { #[default] Footway, Sidewalk, Zebra }
#[derive(Clone, Copy, Debug, Default)]
pub struct Path {
    /// Never used twice: two paths are the same one if these are equal.
    pub id: u64,
    pub x: f64, pub z: f64, pub dx: f64, pub dz: f64, pub length: f64, pub heading: f64,
    pub kind: PathKind,
    /// The axis of the street, where a light guards the crossing.
    pub signal: Option<f64>,
}
impl Path {
    pub fn along(&self, x: f64, z: f64) -> f64 { (x - self.x) * self.dx + (z - self.z) * self.dz }
    pub fn offset(&self, x: f64, z: f64) -> f64 { (z - self.z) * self.dx - (x - self.x) * self.dz }
    pub fn at(&self, d: f64, off: f64) -> XZ { XZ { x: self.x + self.dx * d - self.dz * off, z: self.z + self.dz * d + self.dx * off } }
    pub fn distance2(&self, x: f64, z: f64) -> f64 {
        let over = self.along(x, z);
        sq(self.offset(x, z)) + sq(if over < 0. { over } else if over > self.length { over - self.length } else { 0. })
    }
}

fn hit(w: &Collider, x: f64, z: f64, y: f64, r: f64) -> bool {
    if y + 1.84 < w.y || y > w.y + w.height + 0.24 { return false }
    match &w.shape {
        &Shape::Wall { x1, z1, x2, z2, thickness } => {
            let (ax, az, dx, dz) = (x - x1, z - z1, x2 - x1, z2 - z1);
            let l = dx * dx + dz * dz;
            let t = clamp01((dx * ax + dz * az) / if l != 0. { l } else { 1. });
            sq(ax - dx * t) + sq(az - dz * t) < sq(r + thickness.unwrap_or(0.) * 0.5)
        }
        // People walk round the bed of a tree, not only round its stem.
        Shape::Pole { at, radius, bed } => { let (ox, oz) = (x - at.x, z - at.z); ox * ox + oz * oz < sq(bed.unwrap_or(*radius) + r) }
        Shape::Box { at, width, length, heading } => {
            let (ox, oz) = (x - at.x, z - at.z);
            let (a, b) = (crate::car::math::sin(*heading), crate::car::math::cos(*heading));
            (ox * b + oz * a).abs() < width * 0.5 + r && (ox * a - oz * b).abs() < length * 0.5 + r
        }
    }
}
fn tile(x: f64, z: f64) -> (i64, i64) { ((x / 512.).floor() as i64, (z / 512.).floor() as i64) }
/// Everyone lives within this distance of the place where the routes were laid.
const WALLS: f64 = 262.;

/// Walks are real footways. Fill unmapped sidewalks only on the paved strip
/// alongside surface streets. A zebra is the only route allowed onto asphalt.
pub struct Routes {
    pub paths: Vec<Path>,
    /// Indices into `paths`.
    pub grid: Buckets<u32>,
    /// What stands around, in the cells of the original's tiles.
    walls: Vec<Collider>, cells: Buckets<u32>,
    /// How many footways there were, to notice another tile.
    mapped: usize,
    x: f64, z: f64,
    serial: u64,
    rows: Rows,
}
impl Default for Routes {
    fn default() -> Self {
        Routes { paths: vec![], grid: Buckets::new(15.), walls: vec![], cells: Buckets::new(28.), mapped: 0, x: f64::INFINITY, z: f64::INFINITY, serial: 0, rows: Rows::default() }
    }
}
/// What `Routes::clear` lets pass.
#[derive(Clone, Copy)]
pub struct Room { pub cross: bool, pub r: f64, pub grass: bool }
pub const PAVED: Room = Room { cross: false, r: 0.29, grass: false };

impl Routes {
    pub fn clear(&self, roads: &Roads, town: &dyn Town, x: f64, z: f64, Room { cross, r, grass }: Room) -> bool {
        let Some(cover) = town.sample(x, z) else { return false };
        if cover == 3 || cover == 4 || (!cross && !grass && cover != 1) { return false }
        if hypot(x - 498.74, z - 835.63) < 22.4 || under_deck(x, z) || apron(x, z, 0.28) || plaza_beds(x, z) || custom_garden(x, z) { return false }
        if !cross {
            for &id in roads.grid.at(x, z) {
                let s = &roads.segs[id];
                if s.elevated { continue }
                let d = d2_seg(s, x, z, closest_t(s, x, z));
                if d < sq(roads.roads[s.road].width * 0.5 + r + 0.065 + widened(roads, id, x, z)) { return false }
            }
        }
        let near = self.cells.at(x, z);
        if near.is_empty() { return true }
        let y = roads.land.at(x, z);
        !near.iter().any(|&w| hit(&self.walls[w as usize], x, z, y, r))
    }
    /// Metres from the kerb to where people walk on one side of a street, 1 or -1.
    pub fn footway(&mut self, roads: &Roads, id: SegId, side: f64) -> [Option<f64>; 2] { self.rows.footway(roads, id, side) }
    /// Something that stood in the way has been knocked over.
    pub fn gone(&mut self, id: u64) {
        for w in self.walls.iter_mut().filter(|w| w.id == id) { w.y = f64::INFINITY }
    }
    fn add(&mut self, x: f64, z: f64, dx: f64, dz: f64, length: f64, kind: PathKind, signal: Option<f64>) {
        self.serial += 1;
        let p = Path { id: self.serial, x, z, dx, dz, length, heading: atan2(dx, -dz), kind, signal };
        self.grid.insert(self.paths.len() as u32, x, z, x + dx * length, z + dz * length, 4.);
        self.paths.push(p);
    }
    fn beside(&self, x: f64, z: f64) -> impl Iterator<Item = &Path> { self.grid.at(x, z).iter().map(|p| &self.paths[*p as usize]) }
    /// Restrict long spans to the active district. Discard blocked parts at
    /// intersections and around poles or street furniture. Runtime motion checks
    /// again with each person's actual lateral offset. A `spare` line only fills
    /// the gaps of an earlier one beside it. Returns whether a tree was in the way.
    fn include(&mut self, roads: &Roads, town: &dyn Town, a: XZ, b: XZ, kind: PathKind, spare: bool) -> bool {
        let length = hypot(b.x - a.x, b.z - a.z);
        if length < 5.5 { return false }
        let (dx, dz) = ((b.x - a.x) / length, (b.z - a.z) / length);
        let center = (self.x - a.x) * dx + (self.z - a.z) * dz;
        let reach2 = 204. * 204. - sq((self.x - a.x) * dz - (self.z - a.z) * dx);
        if reach2 < 0. { return false }
        let reach = reach2.sqrt();
        let (lo, hi) = ((center - reach).max(0.), length.min(center + reach));
        if hi - lo < 5.5 { return false }
        let n = ((hi - lo) / 1.65).ceil();
        let step = (hi - lo) / n;
        let (mut start, mut tree) = (-1., false);
        for j in 0..=n as usize + 1 {
            let last = j > n as usize;
            let d = lo + j as f64 * step;
            let (x, z) = (a.x + dx * d, a.z + dz * d);
            let clear = |x, z| self.clear(roads, town, x, z, PAVED);
            let mut valid = !last && clear(x, z);
            if !last && !valid && !tree {
                tree = self.cells.at(x, z).iter().any(|&w| {
                    let w = &self.walls[w as usize];
                    matches!(&w.shape, Shape::Pole { at, bed: Some(bed), .. } if *bed != 0. && tile(at.x, at.z) == tile(x, z)) && hit(w, x, z, w.y, 0.29)
                });
            }
            if valid && spare { valid = !self.beside(x, z).any(|p| p.kind == kind && (p.dx * dx + p.dz * dz).abs() > 0.89 && p.distance2(x, z) < 1.15 * 1.15) }
            if valid && kind == PathKind::Sidewalk {
                // A narrow traffic median has two kerbs but no longitudinal sidewalk.
                valid = (clear(x - dz * 1.05, z + dx * 1.05) || clear(x + dz * 1.05, z - dx * 1.05))
                    && !self.beside(x, z).any(|p| p.kind == PathKind::Footway && (p.dx * dx + p.dz * dz).abs() > 0.89 && p.distance2(x, z) < 9.);
            }
            if valid {
                if start < 0. { start = d }
            } else if start >= 0. {
                if d - step - start >= 5.45 { self.add(a.x + dx * start, a.z + dz * start, dx, dz, d - step - start, kind, None) }
                start = -1.;
            }
        }
        tree
    }
    fn crossings(&mut self, roads: &Roads, town: &dyn Town, id: SegId) {
        let (s, road) = (&roads.segs[id], roads.road(id));
        for node in [s.a, s.b] {
            let n = &roads.nodes[node];
            if n.signal & 2 == 0 || n.links.first() != Some(&id) || road.idx < 1 { continue }
            if sq(n.x - self.x) + sq(n.z - self.z) > 198. * 198. { continue }
            let (dx, dz, ln) = (-s.dz, s.dx, road.width * 0.5 + 1.27);
            for side in [0., 0.78, -0.78] {
                let (x, z) = (n.x - dx * ln - dz * side, n.z - dz * ln + dx * side);
                let clear = |x, z, cross| self.clear(roads, town, x, z, Room { cross, ..PAVED });
                if !clear(x, z, false) || !clear(x + dx * ln * 2., z + dz * ln * 2., false) { continue }
                let (mut ok, mut j) = (true, 0.5);
                while ok && j < ln * 2. { ok = clear(x + j * dx, z + j * dz, true); j += 0.81 }
                if !ok { continue }
                self.add(x, z, dx, dz, ln * 2., PathKind::Zebra, (n.signal & 1 != 0).then(|| roads.signal_axis(node, id, s.angle)));
                break;
            }
        }
    }
    pub fn refresh(&mut self, roads: &Roads, town: &dyn Town, pos: XZ, force: bool) -> bool {
        let walks = town.walks();
        if !force && sq(self.x - pos.x) + sq(self.z - pos.z) < 46. * 46. && self.mapped == walks.len() { return false }
        self.x = pos.x; self.z = pos.z;
        self.mapped = walks.len();
        self.walls.clear();
        town.obstacles(pos.x, pos.z, WALLS, &mut self.walls);
        self.cells = Buckets::new(28.);
        for (i, w) in self.walls.iter().enumerate() {
            let (i, mut put) = (i as u32, |i, x, z, u, v, margin| self.cells.insert(i, x, z, u, v, margin));
            match &w.shape {
                &Shape::Wall { x1, z1, x2, z2, .. } => put(i, x1, z1, x2, z2, 1.),
                Shape::Pole { at, radius, .. } => put(i, at.x, at.z, at.x, at.z, radius.max(1.)),
                Shape::Box { at, width, length, .. } => put(i, at.x, at.z, at.x, at.z, width.max(*length)),
            }
        }
        self.grid = Buckets::new(15.);
        self.paths.clear();
        use PathKind::*;
        for w in walks {
            let (a, b) = (XZ { x: w.ax, z: w.az }, XZ { x: w.bx, z: w.bz });
            if !self.include(roads, town, a, b, Footway, false) { continue }
            // Past the trees that stand in the mapped line, on one side of them.
            let l = hypot(w.bx - w.ax, w.bz - w.az);
            let l = if l != 0. { l } else { 1. };
            let (u, v) = ((w.bx - w.ax) / l * 1.2, (w.bz - w.az) / l * 1.2);
            for k in [1., -1.] {
                let n = self.paths.len();
                self.include(roads, town, XZ { x: w.ax - v * k, z: w.az + u * k }, XZ { x: w.bx - v * k, z: w.bz + u * k }, Footway, false);
                if self.paths.len() > n { break }
            }
        }
        for id in roads.grid.within(pos.x, pos.z, 212.) {
            let (s, road) = (&roads.segs[id], roads.road(id));
            if s.elevated || road.tunnel || road.bridge || road.idx > 9 { continue }
            self.crossings(roads, town, id);
            if road.idx < 1 || s.length < 6. { continue }
            for side in [1., -1.] {
                // Behind the mown strip or the beds of the trees, where there are any.
                let lines = self.footway(roads, id, side);
                for (i, d) in lines.into_iter().flatten().enumerate() {
                    let off = side * (road.width * 0.5 + d);
                    self.include(roads, town, on_seg(s, 0., off), on_seg(s, 1., off), Sidewalk, i > 0);
                }
            }
        }
        true
    }
    /// Continue through a connected path rather than reversing at every OSM node.
    /// Test the short connector too, to avoid cutting corners through buildings.
    pub fn next(&self, roads: &Roads, town: &dyn Town, origin: XZ, current: &Path, heading: f64, rng: &mut Random) -> Option<(Path, f64)> {
        let (mut best, mut score) = (None, f64::NEG_INFINITY);
        for p in self.beside(origin.x, origin.z) {
            if p.id == current.id { continue }
            let raw = p.along(origin.x, origin.z);
            let zebra = p.kind == PathKind::Zebra;
            let d = if zebra { if raw < p.length * 0.5 { 0. } else { p.length } } else { clamp(raw, 0., p.length) };
            let t = p.at(d, 0.);
            let gap = hypot(origin.x - t.x, origin.z - t.z);
            if gap > 3.8 { continue }
            if p.kind == current.kind && gap < 0.09 && (p.dx * current.dx + p.dz * current.dz).abs() > 0.999 && raw > 1. && raw < p.length - 1. { continue }
            let (mut good, mut j) = (true, 0.35);
            while good && j <= gap {
                good = self.clear(roads, town, origin.x + (t.x - origin.x) * j / gap, origin.z + (t.z - origin.z) * j / gap, PAVED);
                j += 0.42;
            }
            if !good { continue }
            for dir in [1., -1.] {
                if (if dir == 1. { p.length - d } else { d }) < 3.5 { continue }
                let angle = delta(heading, p.heading + if dir < 0. { PI } else { 0. }).abs();
                if angle > 2.77 && !zebra { continue }
                let rank = 2.2 - angle * 0.76 - gap * 0.69 + rng.next() * 1.9 + if zebra { 0.65 } else { 0. };
                if rank > score { best = Some((*p, dir)); score = rank }
            }
        }
        best
    }
}
