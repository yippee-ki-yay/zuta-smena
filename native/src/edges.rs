//! What the baked meshes do not say about house walls: where a piece ends, and
//! whether it is plaster or paint. Found once while loading, for masonry.wesl.
//!
//! Nine faces in ten are rectangles with four corners of their own. Each corner
//! gets a place from 0 to 1 across its rectangle and the shader turns that into
//! metres to the nearest edge. Where the wall goes on in the next rectangle the
//! side starts at 0.5 instead, so a seam never looks like an edge.
use bevy::{platform::collections::HashMap, prelude::*, render::storage::ShaderBuffer};

/// What a piece of a landmark is made of, by its size and colour.
pub const PAINTED: u8 = 1;
pub const WOOD: u8 = 2;
pub const LAMP: u8 = 3;
/// Three times the same tag on Madera's side wall. The shader sprays its own.
pub const SCRAWL: u8 = 9;

#[derive(Clone, Copy)]
pub struct Mark {
    /// Place across the rectangle and up it. 0.5, 0.5: no edge near.
    pub at: [f32; 2],
    pub made: u8,
}
const NONE: Mark = Mark { at: [0.5; 2], made: 0 };

/// Houses by looks, 0 kept up to 7 crumbling. The rest get 3 to 5 by chance.
pub fn age(id: &str) -> u32 {
    const KEPT: [&str; 17] = [
        "beogradjanka", "kolar-centar", "kolar-trg", "nusic-centre", "press-euro", "press-grmec", "slavija-ne-hilton",
        "slavija-nw-plaza", "slavija-nw-kings", "slavija-ne-lab", "metropol", "terazije-east-square", "royal-new",
        "parliament", "moskva", "nemanjina-vlada", "old-biblioteka",
    ];
    const WORN: [&str; 16] = [
        "press-skadarska", "press-petar", "press-kiki", "press-radio", "nusic-aroma", "nusic-sun", "madera-vulkan",
        "madera-maxi", "nemanjina-labour", "nemanjina-railway", "kolar-odd", "slavija-ne-corner", "bulevar-17",
        "kolar-batinjol", "slavija-east-maikhana", "terazije-east-27",
    ];
    if KEPT.contains(&id) {
        1
    } else if WORN.contains(&id) {
        7
    } else {
        3 + id.bytes().map(u32::from).sum::<u32>() % 3
    }
}

/// The landmarks for the shader: foot and code of each, then the pavement below
/// it as a plane, since streets fall by metres along one front.
#[derive(Resource)]
pub struct Plots {
    pub sites: Vec<Vec4>,
    pub plots: Vec<Option<Rect>>,
    pub buffer: Handle<ShaderBuffer>,
}

/// Fit the planes once the lie of the land is known.
pub fn level(mut commands: Commands, land: Res<Plots>, town: Res<crate::drive::Town>, mut buffers: ResMut<Assets<ShaderBuffer>>) {
    let mut all = land.sites.clone();
    for (foot, plot) in land.sites.iter().zip(&land.plots) {
        let Some(plot) = plot else {
            all.push(Vec4::ZERO);
            continue;
        };
        const N: i32 = 12;
        let points: Vec<Vec3> = (0..N * N)
            .map(|i| {
                let k = Vec2::new((i % N) as f32, (i / N) as f32) / (N - 1) as f32;
                let p = plot.min + plot.size() * k;
                let y = town.roads.land.at(p.x as f64, p.y as f64) as f32 + 0.115;
                Vec3::new(p.x, y, p.y) - foot.truncate()
            })
            .collect();
        // Least squares on an even grid: both slopes stand on their own.
        let mean = points.iter().sum::<Vec3>() / points.len() as f32;
        let (mut up, mut across) = (Vec2::ZERO, Vec2::splat(1e-3));
        for p in &points {
            let d = *p - mean;
            up += Vec2::new(d.x, d.z) * d.y;
            across += Vec2::new(d.x * d.x, d.z * d.z);
        }
        let slope = up / across;
        all.push(Vec4::new(slope.x, slope.y, mean.y - slope.dot(Vec2::new(mean.x, mean.z)), 0.));
    }
    buffers.insert(&land.buffer, ShaderBuffer::from(all)).unwrap();
    commands.remove_resource::<Plots>();
}

struct Face {
    a: [Vec3; 3],
    n: Vec3,
}
/// Side of the cubes that faces are sorted into, metres.
const SIDE: f32 = 3.;
fn cube(way: [i8; 3], x: i32, y: i32, z: i32) -> u64 {
    let way = way.iter().fold(0, |a, b| a << 8 | *b as u8 as u64);
    way << 40 | ((x & 0x3fff) as u64) << 26 | ((y & 0xfff) as u64) << 14 | (z & 0x3fff) as u64
}

/// The marks of one baked piece of a tile or the landmark `id`, none for what the wall shaders do not draw.
#[allow(clippy::too_many_arguments)]
pub fn of(id: &str, at: usize, vertices: usize, indices: usize, data: &[u8], role: &str, finish: f32, lod: Option<u32>) -> Vec<Mark> {
    let walls = role == "building" || role == "finish" && finish != 1.;
    if !walls || lod == Some(1) {
        // Far models have no edges to speak of, and glass has its own use of these.
        return if walls { vec![NONE; vertices] } else { vec![] };
    }
    let from = at + vertices * 28;
    let index: Vec<u32> = data[from..from + indices * 4]
        .chunks_exact(4)
        .map(|b| u32::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let mut all = marks(&data[at..from], &index, finish == 8.);
    if id == "madera" && finish == 0. {
        for (v, m) in data[at..from].chunks_exact(28).zip(&mut all) {
            if (30..=35).contains(&v[16]) && (28..=35).contains(&v[17]) && (33..=45).contains(&v[18]) {
                m.made = SCRAWL;
            }
        }
    }
    if role == "building" {
        // These carry a kind, and wood or paint shows in their picture.
        for m in &mut all {
            m.made = m.made.min(PAINTED);
        }
    }
    all
}

/// One mark for every vertex. `raw` holds them as baked, 28 bytes each.
pub fn marks(raw: &[u8], index: &[u32], lamps: bool) -> Vec<Mark> {
    let count = raw.len() / 28;
    let mut out = vec![NONE; count];
    let f = |v: u32, o: usize| {
        let at = v as usize * 28 + o;
        f32::from_le_bytes(raw[at..at + 4].try_into().unwrap())
    };
    let point = |v: u32| Vec3::new(f(v, 0), f(v, 4), f(v, 8));
    let facing = |v: u32| [12, 13, 14].map(|o| raw[v as usize * 28 + o] as i8);
    // How often a corner is used: twice or once in a rectangle of its own.
    let mut uses = vec![0u8; count];
    for &v in index {
        uses[v as usize] = uses[v as usize].saturating_add(1);
    }

    // Every triangle by the way it faces and the cubes it passes through.
    let mut faces: Vec<Face> = Vec::with_capacity(index.len() / 3);
    let mut places: Vec<(u64, u32)> = Vec::with_capacity(index.len() / 2);
    for t in index.chunks_exact(3) {
        let a = [point(t[0]), point(t[1]), point(t[2])];
        let n = (a[1] - a[0]).cross(a[2] - a[0]).normalize_or_zero();
        let (lo, hi) = (a[0].min(a[1]).min(a[2]), a[0].max(a[1]).max(a[2]));
        let (i, j) = ((lo / SIDE).floor().as_ivec3(), (hi / SIDE).floor().as_ivec3());
        for x in i.x..=j.x {
            for y in i.y..=j.y {
                for z in i.z..=j.z {
                    let middle = (Vec3::new(x as f32, y as f32, z as f32) + 0.5) * SIDE;
                    if (middle - a[0]).dot(n).abs() < SIDE * 0.9 {
                        places.push((cube(facing(t[0]), x, y, z), faces.len() as u32));
                    }
                }
            }
        }
        faces.push(Face { a, n });
    }
    places.sort_unstable();
    let mut grid: HashMap<u64, (u32, u32)> = HashMap::with_capacity(places.len() / 4);
    for run in places.chunk_by(|a, b| a.0 == b.0) {
        let first = (run.as_ptr() as usize - places.as_ptr() as usize) / size_of::<(u64, u32)>();
        grid.insert(run[0].0, (first as u32, run.len() as u32));
    }
    let covered = |p: Vec3, way: [i8; 3]| {
        let c = (p / SIDE).floor().as_ivec3();
        grid.get(&cube(way, c.x, c.y, c.z)).is_some_and(|&(first, many)| {
            places[first as usize..(first + many) as usize].iter().any(|&(_, i)| {
                let Face { a, n } = &faces[i as usize];
                (p - a[0]).dot(*n).abs() < 0.015
                    && (0..3).all(|k| (a[(k + 1) % 3] - a[k]).cross(p - a[k]).dot(*n) >= 0.)
            })
        })
    };

    if !lamps {
        // Dark pieces of any shape are never plaster.
        for (v, mark) in out.iter_mut().enumerate() {
            mark.made = stuff(raw, v as u32, 1., 1.);
        }
    }
    let mut i = 0;
    while i + 6 <= index.len() {
        let t = &index[i..i + 6];
        let mut corner = [t[0], t[1], t[2], u32::MAX];
        let mut extra = t[3..].iter().filter(|v| !t[..3].contains(v));
        let (Some(&last), None) = (extra.next(), extra.next()) else {
            i += 3;
            continue;
        };
        if t.iter().map(|v| uses[*v as usize] as u32).sum::<u32>() != 10 {
            i += 3;
            continue;
        }
        corner[3] = last;
        i += 6;
        // Walk round it: the new corner lies across from the one used once.
        let Some(lone) = t[..3].iter().position(|v| !t[3..].contains(v)) else { continue };
        let (o, p, q, r) = (corner[lone], corner[(lone + 1) % 3], corner[3], corner[(lone + 2) % 3]);
        let (a, b, c, d) = (point(o), point(p), point(q), point(r));
        let (mut u, mut v) = (b - a, d - a);
        if (a + c - b - d).length() > 0.02 || u.length() < 0.004 || v.length() < 0.004 {
            continue;
        }
        if u.normalize().dot(v.normalize()).abs() > 0.1 {
            continue;
        }
        // x runs along the wall and y up it.
        let mut round = [o, p, q, r];
        if u.y.abs() > v.y.abs() {
            (u, v) = (v, u);
            round = [o, r, q, p];
        }
        let way = facing(o);
        let (long, tall) = (u.length(), v.length());
        // Two of three points a little past each side decide.
        let side = |from: Vec3, along: Vec3, out: Vec3| {
            let seen = |k: f32| covered(from + along * k + out * 0.012, way);
            let middle = seen(0.5);
            let low = seen(0.2);
            if middle == low { middle } else { seen(0.8) }
        };
        let (x, y) = (u / long, v / tall);
        let (left, right) = (side(a, v, -x), side(a + u, v, x));
        let (foot, head) = (side(a, u, -y), side(a + v, u, y));
        let ends = |low: bool, high: bool| [if low { 0.5 } else { 0. }, if high { 0.5 } else { 1. }];
        let (along, up) = (ends(left, right), ends(foot, head));
        // Up means up, whichever corner came first.
        let made = if lamps {
            let (small, large) = (long.min(tall), long.max(tall));
            // The strokes of glowing letters run into each other, a lamp stands alone.
            let alone = !(left || right || foot || head);
            if alone && small > 0.09 && large < 0.65 && large < small * 2.6 { LAMP } else { 0 }
        } else {
            let made = stuff(raw, o, long, tall);
            // A pale or bright board that stands alone is a sign or a panel.
            let alone = !(left || right || foot || head);
            if made == 0 && alone && (0.25..9.).contains(&(long * tall)) && long < 6. && bright(raw, o) { PAINTED } else { made }
        };
        for (k, v) in round.into_iter().enumerate() {
            let (i, j) = ((k == 1 || k == 2) as usize, (k >= 2) as usize);
            out[v as usize] = Mark { at: [along[i], up[j]], made };
        }
    }
    out
}

fn bright(raw: &[u8], v: u32) -> bool {
    let [r, g, b] = [0, 1, 2].map(|k| raw[v as usize * 28 + 16 + k] as f32 / 255.);
    let (most, least) = (r.max(g).max(b), r.min(g).min(b));
    least > 0.6 || most > 0.06 && least < most * 0.4
}

/// Shop frames, doors, rails and pipes share one mesh with the plaster. They are
/// darker than any plaster, or too narrow for their colour to be a wall's.
fn stuff(raw: &[u8], v: u32, long: f32, tall: f32) -> u8 {
    let at = v as usize * 28 + 16;
    let [r, g, b] = [raw[at], raw[at + 1], raw[at + 2]].map(|c| c as f32 / 255.);
    let light = 0.21 * r + 0.72 * g + 0.07 * b;
    let (most, least) = (r.max(g).max(b), r.min(g).min(b));
    let strong = (most - least) / most.max(0.004);
    let (narrow, area) = (long.min(tall), long * tall);
    if r > g && g > b * 1.15 && r > b * 2.4 && light > 0.012 && light < 0.16 && area < 7. {
        WOOD
    } else if light < 0.045 || narrow < 0.14 && (light > 0.62 || strong > 0.62 || light < 0.11) || strong > 0.8 {
        PAINTED
    } else {
        0
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn plate(all: &mut (Vec<u8>, Vec<u32>), x: f32, wide: f32) {
        let first = all.0.len() as u32 / 28;
        for (i, j) in [(0., 0.), (1., 0.), (1., 1.), (0., 1.)] {
            for v in [x + i * wide, j * 2., 0f32] {
                all.0.extend(v.to_le_bytes());
            }
            all.0.extend([0, 0, 127, 0, 120, 115, 100, 255]);
            all.0.extend([0; 8]);
        }
        all.1.extend([0, 1, 2, 0, 2, 3].map(|i| first + i));
    }
    #[test]
    fn a_seam_is_no_edge() {
        let mut all = (vec![], vec![]);
        plate(&mut all, 0., 3.);
        plate(&mut all, 3., 1.);
        let m = marks(&all.0, &all.1, false);
        let across: Vec<_> = m.iter().map(|m| (m.at[0] - 0.5).abs()).collect();
        assert_eq!(across, [0.5, 0., 0., 0.5, 0., 0.5, 0.5, 0.]);
        assert!(m.iter().all(|m| (m.at[1] - 0.5).abs() == 0.5));
        assert!(m.iter().all(|m| m.made == 0));
    }
}
