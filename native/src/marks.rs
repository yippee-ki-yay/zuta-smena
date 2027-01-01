//! What the baked meshes do not say about house walls: where a piece ends, what
//! it is made of, whether rain gets to it and how it bends. Found once while
//! loading, for masonry.wesl.
//!
//! Nine faces in ten are rectangles with four corners of their own. Each corner
//! gets a place from 0 to 1 across its rectangle and the shader turns that into
//! metres to the nearest edge. Where the wall goes on in the next rectangle the
//! side starts at 0.5 instead, so a seam never looks like an edge.
use bevy::{platform::collections::HashMap, prelude::*};

// What a piece is made of, the two lowest bits. 0 is plaster or whatever its finish says.
pub const PAINTED: u8 = 1;
pub const WOOD: u8 = 2;
// The same for pieces that shine: a flat rectangle, a flat disc, a round bulb.
pub const LAMP: u8 = 1;
pub const DISC: u8 = 2;
pub const BULB: u8 = 3;
/// Under a canopy or a balcony: no rain, no runs of soot. Of a lamp, its case.
pub const DRY: u8 = 4;
/// The room behind a shop window, or the wall a row of them is set in.
pub const INSIDE: u8 = 8;
/// It bends round. `at[0]` is the radius in metres or, below zero, -1 less the way along it.
pub const ROUND: u8 = 16;
/// Not to be drawn: tags and joints that the shader makes itself.
pub const GONE: u8 = 32;

#[derive(Clone, Copy)]
pub struct Mark {
    /// Place across the rectangle and up it. 0.5, 0.5: no edge near.
    pub at: [f32; 2],
    pub made: u8,
}
pub const NONE: Mark = Mark { at: [0.5; 2], made: 0 };

/// One mesh of a house, 28 bytes a corner as baked.
pub struct Piece<'a> {
    pub raw: &'a [u8],
    pub index: Vec<u32>,
    /// Finish of a landmark, below zero for a tile of houses.
    pub finish: f32,
}
impl Piece<'_> {
    fn f(&self, v: u32, o: usize) -> f32 {
        let at = v as usize * 28 + o;
        f32::from_le_bytes(self.raw[at..at + 4].try_into().unwrap())
    }
    fn point(&self, v: u32) -> Vec3 {
        Vec3::new(self.f(v, 0), self.f(v, 4), self.f(v, 8))
    }
    fn way(&self, v: u32) -> [i8; 3] {
        [12, 13, 14].map(|o| self.raw[v as usize * 28 + o] as i8)
    }
    fn color(&self, v: u32) -> [u8; 3] {
        [16, 17, 18].map(|o| self.raw[v as usize * 28 + o])
    }
    fn corners(&self) -> usize {
        self.raw.len() / 28
    }
}

#[derive(Clone, Copy)]
struct Face {
    a: [Vec3; 3],
    n: Vec3,
}
impl Face {
    fn of(a: [Vec3; 3]) -> Self {
        Face { a, n: (a[1] - a[0]).cross(a[2] - a[0]).normalize_or_zero() }
    }
    fn area(&self) -> f32 {
        (self.a[1] - self.a[0]).cross(self.a[2] - self.a[0]).length() / 2.
    }
    /// `p` lies in the plane already.
    fn holds(&self, p: Vec3) -> bool {
        (0..3).all(|k| (self.a[(k + 1) % 3] - self.a[k]).cross(p - self.a[k]).dot(self.n) >= 0.)
    }
}

/// Faces by the way they look and the cubes they pass through.
struct Grid {
    faces: Vec<Face>,
    /// The second half of a cube's number and a face in it, bucket after bucket.
    places: Vec<(u32, u32)>,
    /// Where each bucket starts.
    first: Vec<u32>,
    shift: u32,
}
/// Side of the cubes, metres.
const SIDE: f32 = 3.;
fn cube(way: [i8; 3], c: IVec3) -> u64 {
    let way = way.iter().fold(0, |a, b| a << 8 | *b as u8 as u64);
    let all = way << 40 | ((c.x & 0x3fff) as u64) << 26 | ((c.y & 0xfff) as u64) << 14 | (c.z & 0x3fff) as u64;
    // Shaken up, so that both halves of the number can stand for the whole.
    let all = (all ^ all >> 32).wrapping_mul(0x9e37_79b9_7f4a_7c15);
    (all ^ all >> 29).wrapping_mul(0xbf58_476d_1ce4_e5b9)
}
fn cell(p: Vec3) -> IVec3 {
    (p / SIDE).floor().as_ivec3()
}
impl Grid {
    fn new(piece: &Piece) -> Self {
        let mut faces: Vec<Face> = Vec::with_capacity(piece.index.len() / 3);
        let mut places: Vec<(u64, u32)> = Vec::with_capacity(piece.index.len() / 2);
        for t in piece.index.chunks_exact(3) {
            let face = Face::of([piece.point(t[0]), piece.point(t[1]), piece.point(t[2])]);
            let a = face.a;
            let (i, j) = (cell(a[0].min(a[1]).min(a[2])), cell(a[0].max(a[1]).max(a[2])));
            let way = piece.way(t[0]);
            for x in i.x..=j.x {
                for y in i.y..=j.y {
                    for z in i.z..=j.z {
                        let c = IVec3::new(x, y, z);
                        if i == j || ((c.as_vec3() + 0.5) * SIDE - a[0]).dot(face.n).abs() < SIDE * 0.9 {
                            places.push((cube(way, c), faces.len() as u32));
                        }
                    }
                }
            }
            faces.push(face);
        }
        let shift = 64 - (places.len() as u32 | 2).ilog2();
        let mut first = vec![0u32; (1 << (64 - shift)) + 2];
        for (c, _) in &places {
            first[(c >> shift) as usize + 2] += 1;
        }
        for i in 1..first.len() {
            first[i] += first[i - 1];
        }
        let mut sorted = vec![(0, 0); places.len()];
        for (c, i) in places {
            let next = &mut first[(c >> shift) as usize + 1];
            sorted[*next as usize] = (c as u32, i);
            *next += 1;
        }
        Grid { faces, places: sorted, first, shift }
    }
    /// Does a face that looks the same way pass within `off` metres of `p`?
    fn covers(&self, p: Vec3, way: [i8; 3], off: f32) -> bool {
        let c = cube(way, cell(p));
        let bucket = (c >> self.shift) as usize;
        self.places[self.first[bucket] as usize..self.first[bucket + 1] as usize].iter().any(|&(rest, i)| {
            let face = &self.faces[i as usize];
            rest == c as u32 && (p - face.a[0]).dot(face.n).abs() < off && face.holds(p)
        })
    }
}

/// Faces by their place on the map, for short rays.
#[derive(Default)]
struct Around(HashMap<(i32, i32), Vec<Face>>);
const FIELD: f32 = 2.;
impl Around {
    fn add(&mut self, face: Face) {
        let [a, b, c] = face.a;
        let (i, j) = ((a.min(b).min(c) / FIELD).floor(), (a.max(b).max(c) / FIELD).floor());
        for x in i.x as i32..=j.x as i32 {
            for z in i.z as i32..=j.z as i32 {
                self.0.entry((x, z)).or_default().push(face);
            }
        }
    }
    /// Does a ray of this length meet a face that `fits`?
    fn meets(&self, from: Vec3, ray: Vec3, fits: impl Fn(Vec3) -> bool) -> bool {
        let to = from + ray;
        let (i, j) = ((from.min(to) / FIELD).floor(), (from.max(to) / FIELD).floor());
        (i.x as i32..=j.x as i32).any(|x| {
            (i.z as i32..=j.z as i32).any(|z| {
                self.0.get(&(x, z)).is_some_and(|all| {
                    all.iter().any(|f| {
                        let fall = f.n.dot(ray);
                        if fall.abs() < 1e-4 {
                            return false;
                        }
                        let t = f.n.dot(f.a[0] - from) / fall;
                        (0. ..1.).contains(&t) && fits(f.n) && f.holds(from + ray * t)
                    })
                })
            })
        })
    }
}

/// What stands round a wall: panes, and whatever keeps the rain off.
#[derive(Default)]
struct Scene {
    glass: Around,
    covers: Around,
    /// Walls with a picture of joints, and panes.
    stone: Vec<Grid>,
    panes: Vec<Grid>,
    /// Strips of light near the pavement, and the lowest corner of all.
    shops: Vec<Face>,
    foot: f32,
}
impl Scene {
    /// Most of these five points of a wall lie behind glass, or under cover. Walls
    /// of several storeys are both wet and dry, and count as wet.
    fn place(&self, points: &[Vec3], n: Vec3) -> u8 {
        let most = |hit: &dyn Fn(Vec3) -> bool| {
            let (mut yes, mut no) = (0, 0);
            for p in points {
                if hit(*p) { yes += 1 } else { no += 1 }
                if yes.max(no) * 2 > points.len() {
                    break;
                }
            }
            yes > no
        };
        // A pane looks the same way as the wall behind it. Panes that lie right
        // on a wall are windows painted onto it.
        if most(&|p| self.glass.meets(p + n * 0.25, n * 3.5, |g| g.dot(n) > 0.8)) {
            return INSIDE;
        }
        let up = (n * 0.5 + Vec3::Y) * 5.;
        if most(&|p| self.covers.meets(p + n * 0.03, up, |_| true)) { DRY } else { 0 }
    }
}

impl Scene {
    /// Many shops are open boxes: nothing but a frame, shelves and a strip of
    /// light before the wall of the house. Strips along a good part of a wall
    /// make it a shop's.
    fn shop(&self, a: Vec3, u: Vec3, n: Vec3) -> bool {
        const BIN: f32 = 0.25;
        let long = u.length();
        let x = u / long;
        let mut seen = vec![false; (long / BIN) as usize];
        for f in &self.shops {
            let d = f.a.map(|p| p - a);
            let span = |k: Vec3| d.iter().map(|d| d.dot(k)).fold((f32::MAX, f32::MIN), |s, v| (s.0.min(v), s.1.max(v)));
            let (deep, tall) = (span(n), span(Vec3::Y));
            if f.n.dot(n) > 0.8 && deep.0 > 0.02 && deep.1 < 1.3 && tall.0 < 3.3 && tall.1 > 0.35 {
                let (from, to) = span(x);
                for i in (from / BIN).max(0.) as usize..((to / BIN).max(0.).ceil() as usize).min(seen.len()) {
                    seen[i] = true;
                }
            }
        }
        seen.iter().filter(|s| **s).count() * 7 > seen.len()
    }
}

/// The marks of every piece of one file, none for what the wall shaders do not draw.
pub fn of(id: &str, pieces: &[Piece]) -> Vec<Vec<Mark>> {
    let mut scene = Scene::default();
    scene.foot = pieces.iter().flat_map(|p| (0..p.corners() as u32).map(|v| p.f(v, 4))).fold(f32::MAX, f32::min);
    for p in pieces {
        let glass = p.finish == 1.;
        for t in p.index.chunks_exact(3) {
            let up = p.way(t[0])[1];
            if p.finish == 8. && up.abs() < 25 && p.f(t[0], 4) < scene.foot + 9. {
                scene.shops.push(Face::of([p.point(t[0]), p.point(t[1]), p.point(t[2])]));
            }
            if if glass { up.abs() < 40 } else { up < -76 && p.finish != 8. } {
                let face = Face::of([p.point(t[0]), p.point(t[1]), p.point(t[2])]);
                if face.area() > 0.1 {
                    if glass { scene.glass.add(face) } else { scene.covers.add(face) }
                }
            }
        }
    }
    let grids = |all: &[f32]| pieces.iter().filter(|p| all.contains(&p.finish)).map(Grid::new).collect::<Vec<_>>();
    scene.stone = grids(&[2., 3., 4., 9.]);
    if !scene.stone.is_empty() {
        scene.panes = grids(&[1.]);
    }
    pieces
        .iter()
        .map(|p| {
            if p.finish == 1. {
                return vec![];
            }
            if p.finish == 8. {
                return lamps(p);
            }
            let mut all = walls(p, &scene);
            if id == "madera" && p.finish == 0. {
                // Three times the same tag on the side wall. The shader sprays its own.
                for t in p.index.chunks_exact(3) {
                    let [r, g, b] = p.color(t[0]);
                    if (30..=35).contains(&r) && (28..=35).contains(&g) && (33..=45).contains(&b) {
                        t.iter().for_each(|v| all[*v as usize].made = GONE);
                    }
                }
            }
            all
        })
        .collect()
}

/// Groups of corners that triangles hold together.
fn groups(count: usize, index: &[u32], same: &[u32]) -> Vec<u32> {
    let mut up: Vec<u32> = (0..count as u32).collect();
    fn top(up: &mut [u32], mut v: u32) -> u32 {
        while up[v as usize] != v {
            up[v as usize] = up[up[v as usize] as usize];
            v = up[v as usize];
        }
        v
    }
    let mut join = |a: u32, b: u32| {
        let (a, b) = (top(&mut up, a), top(&mut up, b));
        up[a.max(b) as usize] = a.min(b);
    };
    for t in index.chunks_exact(3) {
        join(t[0], t[1]);
        join(t[0], t[2]);
    }
    for (v, s) in same.iter().enumerate() {
        join(v as u32, *s);
    }
    (0..count as u32).map(|v| top(&mut up, v)).collect()
}

/// A rectangle out of two triangles with corners of their own. x runs along the wall and y up it.
struct Plate {
    round: [u32; 4],
    a: Vec3,
    u: Vec3,
    v: Vec3,
}
fn plate(p: &Piece, t: &[u32], uses: &[u8]) -> Option<Plate> {
    if t.len() < 6 || t[..6].iter().map(|v| uses[*v as usize] as u32).sum::<u32>() != 10 {
        return None;
    }
    let mut extra = t[3..6].iter().filter(|v| !t[..3].contains(v));
    let (Some(&last), None) = (extra.next(), extra.next()) else { return None };
    // Walk round it: the new corner lies across from the one used once.
    let lone = t[..3].iter().position(|v| !t[3..6].contains(v))?;
    let mut round = [t[lone], t[(lone + 1) % 3], last, t[(lone + 2) % 3]];
    let [a, b, c, d] = round.map(|v| p.point(v));
    let (mut u, mut v) = (b - a, d - a);
    if (a + c - b - d).length() > 0.02 || u.length() < 0.004 || v.length() < 0.004 {
        return None;
    }
    if u.normalize().dot(v.normalize()).abs() > 0.1 || round.iter().any(|&v| p.way(v) != p.way(round[0])) {
        return None;
    }
    if u.y.abs() > v.y.abs() {
        (u, v) = (v, u);
        round.swap(1, 3);
    }
    Some(Plate { round, a, u, v })
}

/// How often a corner is used: twice or once in a rectangle of its own.
fn uses(p: &Piece) -> Vec<u8> {
    let mut uses = vec![0u8; p.corners()];
    for &v in &p.index {
        uses[v as usize] = uses[v as usize].saturating_add(1);
    }
    uses
}

fn walls(p: &Piece, scene: &Scene) -> Vec<Mark> {
    let count = p.corners();
    let uses = uses(p);
    let grid = Grid::new(p);
    let tint = Tints::new(p);
    // Tiles carry a kind, and wood or paint shows in their picture.
    let stuff = |v: u32, long: f32, tall: f32| {
        let made = tint.stuff(p.color(v), long, tall);
        if p.finish < 0. { made.min(PAINTED) } else { made }
    };
    let mut out = vec![NONE; count];
    let mut loose: Vec<u32> = vec![];
    let mut i = 0;
    while i < p.index.len() {
        let Some(Plate { round, a, u, v }) = plate(p, &p.index[i..], &uses) else {
            loose.extend(&p.index[i..i + 3]);
            i += 3;
            continue;
        };
        i += 6;
        let way = p.way(round[0]);
        let (long, tall) = (u.length(), v.length());
        let n = Vec3::from(way.map(f32::from)).normalize_or_zero();
        // Thin dark strips for the joints of a stone wall that has joints of its
        // own. The frames of windows look alike but have a pane beside them.
        if p.finish == 0. && !scene.stone.is_empty() && long.min(tall) < 0.07 && long.max(tall) > 0.25 {
            let [r, g, b] = p.color(round[0]);
            let middle = a + (u + v) / 2.;
            let beside = if long < tall { u / long * (long / 2. + 0.06) } else { v / tall * (tall / 2. + 0.06) };
            let on = |all: &[Grid], q: Vec3, deep: [f32; 2]| all.iter().any(|g| deep.iter().any(|d| g.covers(q - n * *d, way, 0.016)));
            if r.max(g).max(b) < 60
                && on(&scene.stone, middle, [0.015, 0.045])
                && ![beside, -beside].iter().any(|d| on(&scene.panes, middle + *d, [0., 0.03]) || on(&scene.panes, middle + *d, [0.06, -0.03]))
            {
                for v in round {
                    out[v as usize].made = GONE;
                }
                continue;
            }
        }
        // Two of three points a little past each side decide.
        let side = |from: Vec3, along: Vec3, out: Vec3| {
            let seen = |k: f32| grid.covers(from + along * k + out * 0.012, way, 0.015);
            let middle = seen(0.5);
            let low = seen(0.2);
            if middle == low { middle } else { seen(0.8) }
        };
        let (x, y) = (u / long, v / tall);
        let (left, right) = (side(a, v, -x), side(a + u, v, x));
        let (foot, head) = (side(a, u, -y), side(a + v, u, y));
        let ends = |low: bool, high: bool| [if low { 0.5 } else { 0. }, if high { 0.5 } else { 1. }];
        let (along, up) = (ends(left, right), ends(foot, head));
        let mut made = stuff(round[0], long, tall);
        // A pale or bright board that stands alone is a sign or a panel.
        let alone = !(left || right || foot || head);
        if made == 0 && alone && (0.25..9.).contains(&(long * tall)) && long < 6. && bright(p.color(round[0])) && !tint.walls.contains(&p.color(round[0])) {
            made = PAINTED;
        }
        if n.y.abs() < 0.3 && long.min(tall) > 0.25 && tall < 6.5 {
            let points = [(0.5, 0.5), (0.15, 0.2), (0.85, 0.8), (0.15, 0.8), (0.85, 0.2)].map(|(i, j)| a + u * i + v * j);
            made |= scene.place(&points, n);
            let low = if v.y < 0. { a + v } else { a };
            if p.finish == 0. && tall > 2. && long > 2. && low.y < scene.foot + 6. && scene.shop(low, u, n) {
                made |= INSIDE;
            }
        }
        for (k, v) in round.into_iter().enumerate() {
            let (i, j) = ((k == 1 || k == 2) as usize, (k >= 2) as usize);
            out[v as usize] = Mark { at: [along[i], up[j]], made };
        }
    }
    rest(p, &loose, scene, &stuff, &mut out);
    out
}

/// Everything that is no rectangle: gables, walls with holes, columns, balusters.
fn rest(p: &Piece, loose: &[u32], scene: &Scene, stuff: &dyn Fn(u32, f32, f32) -> u8, out: &mut [Mark]) {
    let group = groups(p.corners(), loose, &[]);
    // Triangles in the order of their groups.
    let mut all: Vec<(u32, u32)> = loose.chunks_exact(3).enumerate().map(|(i, t)| (group[t[0] as usize], i as u32)).collect();
    all.sort_unstable();
    let angle = |v: u32| {
        let [x, _, z] = p.way(v).map(f32::from);
        (x.hypot(z) > 40.).then(|| x.atan2(z))
    };
    let turn = |a: f32, b: f32| (b - a + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU) - std::f32::consts::PI;
    let mut reach = vec![f32::NAN; p.corners()];
    let mut sums: HashMap<u32, (f32, f32)> = default();
    for run in all.chunk_by(|a, b| a.0 == b.0) {
        let tri = |k: &(u32, u32)| -> [u32; 3] { loose[k.1 as usize * 3..][..3].try_into().unwrap() };
        let (mut round, mut still) = (0., 0.);
        let mut faces: Vec<(f32, Vec3)> = Vec::with_capacity(run.len());
        for k in run {
            let t = tri(k);
            let face = Face::of(t.map(|v| p.point(v)));
            let area = face.area();
            faces.push((area, (face.a[0] + face.a[1] + face.a[2]) / 3.));
            let a = t.map(angle);
            let bends = (0..3).any(|k| matches!((a[k], a[(k + 1) % 3]), (Some(a), Some(b)) if turn(a, b).abs() > 0.004));
            if bends { round += area } else { still += area }
        }
        let mut made = stuff(tri(&run[0])[0], 1., 1.);
        if round > 0. {
            made |= ROUND;
            if still < 0.02 * round {
                // Columns and the like: the radius from how fast each side turns.
                sums.clear();
                for k in run {
                    let t = tri(k);
                    for (a, b) in [(t[0], t[1]), (t[1], t[2]), (t[2], t[0])] {
                        let (Some(i), Some(j)) = (angle(a), angle(b)) else { continue };
                        let by = turn(i, j).abs();
                        if by > 0.02 {
                            let d = p.point(b) - p.point(a);
                            let r = Vec2::new(d.x, d.z).length() / (2. * (by / 2.).sin());
                            for v in [a, b] {
                                let s = sums.entry(v).or_default();
                                *s = (s.0 + r, s.1 + 1.);
                            }
                        }
                    }
                }
            }
            if still < 0.02 * round && !sums.is_empty() && sums.values().all(|s| s.0 < s.1 * 6.) {
                let mean = sums.values().map(|s| s.0 / s.1).sum::<f32>() / sums.len() as f32;
                for v in run.iter().flat_map(tri) {
                    out[v as usize].at[0] = sums.get(&v).map_or(mean, |s| s.0 / s.1);
                }
            } else {
                // Walls that turn a corner: walk along them from triangle to triangle.
                walk(p, &run.iter().map(tri).collect::<Vec<_>>(), &mut reach);
                for v in run.iter().flat_map(tri) {
                    out[v as usize].at[0] = -1. - reach[v as usize].max(0.);
                }
            }
        } else {
            let n = Vec3::from(p.way(tri(&run[0])[0]).map(f32::from)).normalize_or_zero();
            let heights = run.iter().flat_map(tri).map(|v| p.point(v).y);
            let (low, high) = heights.fold((f32::MAX, f32::MIN), |s, y| (s.0.min(y), s.1.max(y)));
            if n.y.abs() < 0.3 && high - low < 6. && still > 0.3 {
                // Its largest triangles speak for all.
                faces.sort_unstable_by(|a, b| b.0.total_cmp(&a.0));
                faces.truncate(5);
                made |= scene.place(&faces.iter().map(|f| f.1).collect::<Vec<_>>(), n);
            }
        }
        for v in run.iter().flat_map(tri) {
            out[v as usize].made = made;
        }
    }
}

/// Metres along a wall that bends, from 0 at its start, for every corner of these triangles.
fn walk(p: &Piece, all: &[[u32; 3]], reach: &mut [f32]) {
    let step = |a: u32, b: u32| {
        let [n, m] = [a, b].map(|v| p.way(v).map(f32::from));
        let along = Vec3::new(n[2] + m[2], 0., -n[0] - m[0]).normalize_or_zero();
        along.dot(p.point(b) - p.point(a))
    };
    reach[all[0][0] as usize] = 0.;
    let mut left: Vec<[u32; 3]> = all.to_vec();
    while !left.is_empty() {
        let before = left.len();
        left.retain(|t| {
            let Some(&from) = t.iter().find(|v| !reach[**v as usize].is_nan()) else { return true };
            for &v in t {
                if reach[v as usize].is_nan() {
                    reach[v as usize] = reach[from as usize] + step(from, v);
                }
            }
            false
        });
        if left.len() == before {
            break;
        }
    }
    let least = all.iter().flatten().map(|v| reach[*v as usize]).fold(f32::MAX, f32::min);
    let mut seen: Vec<u32> = all.iter().flatten().copied().collect();
    seen.sort_unstable();
    seen.dedup();
    for v in seen {
        reach[v as usize] -= least;
    }
}

/// Lamps among the things that shine. The strokes of glowing letters run into
/// each other, a lamp stands alone.
fn lamps(p: &Piece) -> Vec<Mark> {
    let mut out = vec![NONE; p.corners()];
    // Corners at one place belong together, whatever way they look.
    let mut first: HashMap<[i32; 3], u32> = HashMap::with_capacity(p.corners());
    let same: Vec<u32> = (0..p.corners() as u32)
        .map(|v| *first.entry((p.point(v) * 500.).round().as_ivec3().to_array()).or_insert(v))
        .collect();
    let group = groups(p.corners(), &p.index, &same);
    let mut all: Vec<(u32, u32)> = group.iter().enumerate().map(|(v, g)| (*g, v as u32)).collect();
    all.sort_unstable();
    let grid = Grid::new(p);
    for run in all.chunk_by(|a, b| a.0 == b.0) {
        let points: Vec<Vec3> = run.iter().map(|k| p.point(k.1)).collect();
        let low = points.iter().fold(Vec3::MAX, |a, b| a.min(*b));
        let high = points.iter().fold(Vec3::MIN, |a, b| a.max(*b));
        if (high - low).length() > 1.1 {
            continue;
        }
        let middle = (low + high) / 2.;
        // Faces of one piece by the way they look.
        let mut ways: Vec<([i8; 3], u32)> = run.iter().map(|k| (p.way(k.1), k.1)).collect();
        ways.sort_unstable();
        let sides: Vec<&[([i8; 3], u32)]> = ways.chunk_by(|a, b| a.0 == b.0).collect();
        let ball = sides.len() > 14;
        if ball {
            let size = high - low;
            if size.min_element() > 0.05 && size.max_element() < size.min_element() * 2.5 {
                for (_, v) in run {
                    out[*v as usize].made = BULB;
                }
            }
            continue;
        }
        // Corners of the faces that are no lamp, the largest of them, and the largest that is.
        let (mut rest, mut plain, mut lit) = (vec![], 0f32, 0f32);
        for side in sides {
            let n = Vec3::from(side[0].0.map(f32::from)).normalize_or_zero();
            let x = if n.y.abs() > 0.7 { widest(side.iter().map(|s| p.point(s.1) - middle), n) } else { Vec3::new(n.z, 0., -n.x).normalize_or_zero() };
            let y = n.cross(x);
            let flat = |v: u32| Vec2::new((p.point(v) - middle).dot(x), (p.point(v) - middle).dot(y));
            let lo = side.iter().map(|s| flat(s.1)).fold(Vec2::MAX, Vec2::min);
            let hi = side.iter().map(|s| flat(s.1)).fold(Vec2::MIN, Vec2::max);
            let size = hi - lo;
            let (small, large) = (size.min_element(), size.max_element());
            let skip = rest.len();
            let most = plain;
            rest.extend(side.iter().map(|s| s.1));
            plain = plain.max(small * large);
            if small < 0.05 || large > 0.65 || large > small * 2.6 {
                continue;
            }
            // Letters are built of pieces that overlap.
            let c = middle + n * (p.point(side[0].1) - middle).dot(n) + x * (lo.x + hi.x) / 2. + y * (lo.y + hi.y) / 2.;
            let past = |d: Vec3| grid.covers(c + d, side[0].0, 0.015);
            if past(x * (size.x / 2. + 0.012)) || past(-x * (size.x / 2. + 0.012)) || past(y * (size.y / 2. + 0.012)) || past(-y * (size.y / 2. + 0.012)) {
                continue;
            }
            // Every corner has to fit: pieces of round letters are neither.
            let mut spots: Vec<Vec2> = vec![];
            for v in side {
                let q = (flat(v.1) - lo) / size - 0.5;
                if spots.iter().all(|o| o.distance(q) > 0.02) {
                    spots.push(q);
                }
            }
            let square = spots.iter().all(|q| q.abs().min_element() > 0.47);
            let round = spots.iter().filter(|q| q.length() > 0.1).count() >= 6
                && spots.iter().all(|q| q.length() < 0.1 || (0.44..0.6).contains(&q.length()));
            if !round && !(square && small >= 0.09) {
                continue;
            }
            let made = if square { LAMP } else { DISC };
            rest.truncate(skip);
            plain = most;
            lit = lit.max(small * large);
            for s in side {
                out[s.1 as usize] = Mark { at: ((flat(s.1) - lo) / size).to_array(), made };
            }
        }
        if lit > plain {
            rest.into_iter().for_each(|v| out[v as usize].made = LAMP | DRY);
        }
    }
    out
}

/// The direction in a plane in which these points reach furthest, as a side of a square would.
fn widest(points: impl Iterator<Item = Vec3>, n: Vec3) -> Vec3 {
    let all: Vec<Vec3> = points.collect();
    // Longest step between corners that follow each other: a side, not a diagonal, of a rectangle.
    let far = all.iter().map(|p| (*p - all[0]).reject_from(n)).filter(|d| d.length() > 0.02);
    far.min_by(|a, b| a.length().total_cmp(&b.length())).map_or(Vec3::X, |d| d.normalize())
}

fn shades([r, g, b]: [u8; 3]) -> ([f32; 3], f32, f32, f32) {
    let c = [r, g, b].map(|c| c as f32 / 255.);
    let most = c[0].max(c[1]).max(c[2]);
    (c, 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2], most, c[0].min(c[1]).min(c[2]))
}
fn bright(c: [u8; 3]) -> bool {
    let (_, _, most, least) = shades(c);
    least > 0.6 || most > 0.06 && least < most * 0.4
}
/// The brown of varnish. Red paint has far less green in it.
fn brown(c: [u8; 3]) -> bool {
    let ([r, g, b], light, ..) = shades(c);
    r > g && g > r * 0.3 && g > b * 1.15 && r > b * 2.4 && light > 0.012 && light < 0.16
}

/// Shop frames, doors, rails and pipes share one mesh with the plaster. They are
/// darker than any plaster, or too narrow for their colour to be a wall's.
struct Tints {
    /// Browns that a house wears on whole walls too. Those are never wood.
    walls: Vec<[u8; 3]>,
}
impl Tints {
    fn new(p: &Piece) -> Self {
        // Square metres in all, and in pieces too large for a door.
        let mut area: HashMap<[u8; 3], (f32, f32)> = default();
        let mut whole = |v: u32, by: f32| {
            let c = p.color(v);
            if brown(c) {
                let a = area.entry(c).or_default();
                a.0 += by;
                a.1 += if by > 7. { by } else { 0. };
            }
        };
        for t in p.index.chunks(6) {
            let size = |t: &[u32]| Face::of([p.point(t[0]), p.point(t[1]), p.point(t[2])]).area();
            if t.len() == 6 && t[3..].iter().filter(|v| t[..3].contains(v)).count() == 2 {
                whole(t[0], size(t) + size(&t[3..]));
            } else {
                t.chunks_exact(3).for_each(|t| whole(t[0], size(t)));
            }
        }
        let near = |a: &[u8; 3], b: &[u8; 3]| (0..3).all(|k| a[k].abs_diff(b[k]) <= 3);
        let walls = area
            .keys()
            .filter(|c| {
                let (all, large) = area.iter().filter(|(d, _)| near(c, d)).fold((0., 0.), |s, (_, a)| (s.0 + a.0, s.1 + a.1));
                large > all * 0.3
            })
            .copied()
            .collect();
        Tints { walls }
    }
    fn stuff(&self, c: [u8; 3], long: f32, tall: f32) -> u8 {
        let (_, light, most, least) = shades(c);
        let strong = (most - least) / most.max(0.004);
        if brown(c) {
            return if self.walls.contains(&c) { 0 } else { WOOD };
        }
        if light < 0.045 || long.min(tall) < 0.14 && (light > 0.62 || strong > 0.62 || light < 0.11) || strong > 0.8 {
            PAINTED
        } else {
            0
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    type Raw = (Vec<u8>, Vec<u32>);
    fn corner(all: &mut Raw, at: Vec3, n: Vec3, color: [u8; 3]) {
        all.0.extend(at.to_array().iter().flat_map(|v| v.to_le_bytes()));
        all.0.extend((n * 127.).round().to_array().map(|v| v as i8 as u8));
        all.0.extend([0, color[0], color[1], color[2], 255]);
        all.0.extend([0; 8]);
    }
    fn plate(all: &mut Raw, a: Vec3, u: Vec3, v: Vec3, color: [u8; 3]) {
        let first = all.0.len() as u32 / 28;
        for p in [a, a + u, a + u + v, a + v] {
            corner(all, p, u.cross(v).normalize(), color);
        }
        all.1.extend([0, 1, 2, 0, 2, 3].map(|i| first + i));
    }
    fn piece(all: &Raw, finish: f32) -> Piece<'_> {
        Piece { raw: &all.0, index: all.1.clone(), finish }
    }
    const WALL: [u8; 3] = [120, 115, 100];

    #[test]
    fn a_seam_is_no_edge() {
        let mut all = default();
        plate(&mut all, Vec3::ZERO, Vec3::X * 3., Vec3::Y * 2., WALL);
        plate(&mut all, Vec3::X * 3., Vec3::X, Vec3::Y * 2., WALL);
        let m = of("", &[piece(&all, 0.)]).pop().unwrap();
        let across: Vec<_> = m.iter().map(|m| (m.at[0] - 0.5).abs()).collect();
        assert_eq!(across, [0.5, 0., 0., 0.5, 0., 0.5, 0.5, 0.]);
        assert!(m.iter().all(|m| (m.at[1] - 0.5).abs() == 0.5));
        assert!(m.iter().all(|m| m.made == 0));
    }
    #[test]
    fn a_canopy_keeps_rain_off_and_a_strip_of_light_makes_a_shop() {
        let (mut wall, mut strip): (Raw, Raw) = default();
        plate(&mut wall, Vec3::ZERO, Vec3::X * 4., Vec3::Y * 3., WALL);
        plate(&mut wall, Vec3::X * 20., Vec3::X * 4., Vec3::Y * 3., WALL);
        plate(&mut wall, Vec3::X * 40., Vec3::X * 4., Vec3::Y * 3., WALL);
        // Seen from below.
        plate(&mut wall, Vec3::new(0., 3.2, 0.), Vec3::X * 4., Vec3::Z * 3., WALL);
        plate(&mut strip, Vec3::new(40.5, 2.4, 0.5), Vec3::X * 2., Vec3::Y * 0.05, WALL);
        let m = of("", &[piece(&wall, 0.), piece(&strip, 8.)]);
        assert_eq!([0, 4, 8].map(|v| m[0][v].made), [DRY, 0, INSIDE]);
    }
    #[test]
    fn red_paint_is_not_wood_and_wood_is_no_wall() {
        let (door, sign) = ([30, 14, 8], [69, 5, 3]);
        let mut all = default();
        plate(&mut all, Vec3::ZERO, Vec3::X, Vec3::Y * 2., door);
        plate(&mut all, Vec3::X * 9., Vec3::X * 4., Vec3::Y, sign);
        let made = |all: &Raw| of("", &[piece(all, 0.)])[0].iter().step_by(4).map(|m| m.made & 3).collect::<Vec<_>>();
        assert_eq!(made(&all), [WOOD, PAINTED]);
        plate(&mut all, Vec3::X * 30., Vec3::X * 9., Vec3::Y * 9., door);
        assert_eq!(made(&all), [0, PAINTED, 0]);
    }
    #[test]
    fn a_column_knows_its_radius() {
        let mut all: Raw = default();
        for i in 0..17 {
            let (x, z) = (i as f32 / 16. * std::f32::consts::TAU).sin_cos();
            let n = Vec3::new(x, 0., z);
            corner(&mut all, n * 0.4, n, WALL);
            corner(&mut all, n * 0.4 + Vec3::Y * 3., n, WALL);
        }
        all.1 = (0..16).flat_map(|i| [0, 2, 3, 0, 3, 1].map(|k| i * 2 + k)).collect();
        let m = of("", &[piece(&all, 0.)]).pop().unwrap();
        assert!(m.iter().all(|m| m.made == ROUND && (m.at[0] - 0.4).abs() < 0.01), "{:?}", m.iter().map(|m| (m.made, m.at[0])).collect::<Vec<_>>());
    }
}
