//! The road graph and the ground under the wheels, from src/geo.ts and the
//! files it calls. Roads, segments and nodes refer to each other by index.
pub mod area;
pub mod apron;
mod autokomanda;
pub mod branko_west;
pub mod brankova;
pub mod buckets;
pub mod heights;
pub mod js;
pub mod kerbs;
pub mod lanes;
pub mod levels;
pub mod motorway;
pub mod portals;
pub mod potholes;
pub mod profiles;
pub mod railway;
pub mod savamala;
pub mod trams;
pub mod underpass;
pub mod walkways;

pub use area::{inside, on_map};
pub use buckets::Buckets;
pub use heights::{Heights, LevelData};
pub use potholes::{Hole, Potholes};
pub use trams::TramRails;

use crate::car::math;
use crate::signals::{Lights, coordinate};
use crate::{Ground, GroundHit, Surface};
use buckets::FastMap;
use js::{clamp, clamp01, mix, sq};
use kerbs::{Ease, kerb_at};
use serde::{Deserialize, de::DeserializeOwned};
use std::{collections::HashSet, io, path::Path, sync::{Arc, LazyLock}};
use walkways::{VERGE, on_walkway};

pub const TILE: f64 = 512.; pub const SEA: f64 = 71.3; pub const CURB: f64 = 0.135;
/// Indices into Roads::roads, Roads::segs and Roads::nodes.
pub type RoadId = usize; pub type SegId = usize; pub type NodeId = usize;
pub type Result<T> = io::Result<T>;

#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct XZ { pub x: f64, pub z: f64 }
/// Way in, node (x and z in tenths of a metre), way out, and whether only that way out is allowed.
pub type TurnRule = (i64, i64, i64, i64, i64);
#[derive(Clone, Debug)]
pub struct RoadNode {
    pub x: f64, pub z: f64, pub key: i64,
    /// Inside the taxi zone.
    pub zoned: bool,
    pub links: Vec<SegId>, pub signal: i64, pub direction: i64, pub rules: Vec<TurnRule>,
}
#[derive(Clone, Debug)]
pub struct Road {
    /// The OpenStreetMap way.
    pub id: i64,
    /// Class of street, from 0 for footpaths up to 13.
    pub idx: i64, pub bits: i64, pub width: f64, pub lanes: i64, pub forward: i64, pub limit: f64,
    pub name: Arc<str>, pub turns: String, pub one: bool, pub tunnel: bool, pub bridge: bool,
    pub points: Vec<NodeId>, pub segments: Vec<SegId>, pub length: f64,
    /// Tapers of the left and the right kerb, where the street changes width.
    pub kerbs: Option<Box<[Vec<Ease>; 2]>>,
}
/// A point where a deck comes down to a street and the direction away from the bridge.
pub type Shore = [f64; 4];
#[derive(Clone, Debug)]
pub struct Segment {
    pub road: RoadId,
    /// Number along the mapped way, with a fraction where a piece was split.
    pub i: f64, pub a: NodeId, pub b: NodeId,
    /// Positions of a and b.
    pub ax: f64, pub az: f64, pub bx: f64, pub bz: f64,
    pub length: f64, pub along: f64, pub dx: f64, pub dz: f64, pub angle: f64,
    pub ya: f64, pub yb: f64, pub elevated: bool,
    /// Open cut in front of a tunnel, and an approach on an earth bank instead of piers.
    pub cut: bool, pub bank: bool,
    /// Extra half width of a deck at a and b, where a wider road narrows to it,
    /// and the length over which each one tapers away.
    pub flare: Option<[f64; 3]>,
    /// Where the deck comes down to a street past a and past b.
    pub shore_a: Option<Shore>, pub shore_b: Option<Shore>,
    /// Width of the walkway on the right of a river bridge.
    pub walk: Option<f64>,
}
#[derive(Clone, Copy, Debug)]
pub struct Snapped { pub x: f64, pub y: f64, pub z: f64, pub seg: SegId, pub t: f64, pub distance: f64, pub angle: f64 }
#[derive(Clone, Copy, Debug)]
pub struct Placed { pub x: f64, pub y: f64, pub z: f64, pub heading: f64, pub road: RoadId, pub seg: SegId }
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Travel { pub seg: SegId, pub rev: bool }

pub fn keyed(x: f64, z: f64) -> i64 { js::round(x * 10.) as i64 * 1048576 + js::round(z * 10.) as i64 }
pub fn delta(a: f64, b: f64) -> f64 { math::atan2(math::sin(b - a), math::cos(b - a)) }
pub fn heading(a: XZ, b: XZ) -> f64 { math::atan2(b.x - a.x, a.z - b.z) }
pub fn lane_offset(road: &Road, rev: bool, lane: f64) -> f64 {
    if road.lanes == 1 { return if road.one { 0. } else { (road.width * 0.5 - 1.24).max(0.) } }
    let w = road.width / road.lanes as f64;
    let n = (if rev { road.lanes - road.forward } else { road.forward }) as f64;
    road.width * 0.5 - (lane.min((n - 1.).max(0.)) + 0.5) * w
}
pub fn on_seg(s: &Segment, t: f64, off: f64) -> XZ {
    XZ { x: mix(s.ax, s.bx, t) - s.dz * off, z: mix(s.az, s.bz, t) + s.dx * off }
}
pub fn closest_t(s: &Segment, x: f64, z: f64) -> f64 { clamp01(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.length) }
pub fn d2_seg(s: &Segment, x: f64, z: f64, t: f64) -> f64 { sq(x - mix(s.ax, s.bx, t)) + sq(z - mix(s.az, s.bz, t)) }
pub fn flare_at(s: &Segment, d: f64) -> f64 {
    s.flare.map_or(0., |f| (f[0] * (1. - d / f[2])).max(f[1] * (1. - (s.length - d) / f[2])).max(0.))
}
pub fn in_ring(x: f64, z: f64, ring: &[f64]) -> bool {
    let mut c = false;
    if ring.len() < 2 { return c }
    let mut j = ring.len() - 2;
    for i in (0..ring.len()).step_by(2) {
        let (ax, az, bx, bz) = (ring[i], ring[i + 1], ring[j], ring[j + 1]);
        j = i;
        if (az > z) != (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax { c = !c }
    }
    c
}

/// Polygons of rings, outer one first, as x and z in turn.
#[derive(Deserialize, Default)]
pub struct Outline { pub water: Vec<Vec<Vec<f64>>>, pub green: Vec<Vec<Vec<f64>>> }
/// The drive in front of the Skupština, as mapped, runs through its steps and
/// both flagpoles. This takes it round them. Decimetres, like the map.
const DETOURS: [(i64, &[i32]); 3] = [
    (590881012, &[4139, -1700, 4214, -1604, 4261, -1552, 4393, -1430, 4448, -1386, 4540, -1322]),
    (1010492017, &[4540, -1322, 4577, -1306, 4614, -1300, 4618, -1263, 4613, -1226, 4593, -1160, 4562, -1024, 4554, -990, 4544, -931, 4531, -880]),
    (1010492018, &[4139, -1700, 4121, -1729, 4107, -1754, 3894, -1903, 3717, -1999, 3602, -2073, 3528, -2110]),
];
/// Way id, class, flags, lanes, width, forward lanes, speed, name, points, heights and turn lanes.
type RawRoad = (i64, i64, i64, i64, f64, i64, f64, usize, Vec<i64>, Option<Vec<f64>>, String);
pub type RoadData = (Vec<String>, Vec<RawRoad>, Vec<(i64, i64, i64, i64)>);

/// Streets of Kosančićev venac and its lanes laid with round river stones.
static COBBLES: LazyLock<HashSet<i64>> = LazyLock::new(|| {
    #[derive(Deserialize)]
    struct Streets { cobbles: HashSet<i64> }
    serde_json::from_str::<Streets>(include_str!("../data/streets.json")).expect("data/streets.json").cobbles
});

pub type Cover = Box<dyn Fn(f64, f64) -> Option<Surface> + Send + Sync>;
pub type RailAt = Box<dyn Fn(f64, f64, f64, f64) -> bool + Send + Sync>;

pub struct Roads {
    pub land: Heights,
    pub roads: Vec<Road>,
    /// Every segment ever made, by SegId. Where one was split or replaced the old
    /// one is still in here, so go through the `segments` of `roads` or through
    /// `grid` to list the streets, and not through this.
    pub segs: Vec<Segment>,
    pub nodes: Vec<RoadNode>,
    /// Segments in cells of 42 m, each entered in every cell within 4 m of its kerbs.
    pub grid: Buckets<SegId>,
    pub by_key: FastMap<NodeId>,
    /// Road by OpenStreetMap way.
    pub by_id: FastMap<RoadId>,
    /// Which lights belong together.
    pub lights: Lights,
    /// Nodes with signals or crossings.
    pub controls: Vec<NodeId>,
    pub water: Vec<Vec<Vec<f64>>>, pub green: Vec<Vec<Vec<f64>>>,
    hydro: Buckets<usize>,
    /// What the ground beside the streets is made of at x and z, where it is known.
    pub cover: Option<Cover>,
    /// Whether a tram rail lies within a radius of x and z, near a height.
    pub rail_at: Option<RailAt>,
    /// Holes in the asphalt. `ground` leaves them out, `wheel_ground` has them.
    pub potholes: Option<Potholes>,
    /// 0 for dry streets, 1 for soaked ones.
    pub wet: f64,
}

pub(crate) fn invalid(what: String) -> io::Error { io::Error::new(io::ErrorKind::InvalidData, what) }
fn packed(file: &Path) -> Result<Vec<u8>> {
    let name = |e: io::Error| io::Error::new(e.kind(), format!("{}: {e}", file.display()));
    let raw = std::fs::read(file).map_err(name)?;
    let mut out = Vec::with_capacity(raw.len() * 5);
    io::Read::read_to_end(&mut flate2::read::MultiGzDecoder::new(&raw[..]), &mut out).map_err(name)?;
    Ok(out)
}
pub(crate) fn read_json<T: DeserializeOwned>(file: &Path) -> Result<T> {
    serde_json::from_slice(&packed(file)?).map_err(|e| invalid(format!("{}: {e}", file.display())))
}

impl Roads {
    /// Read the shipped map. `base` is the folder that holds map/, which is
    /// public/ in the repository. As in the original this leaves out potholes
    /// and tram rails; see `load_for_driving`.
    pub fn load(base: &Path) -> Result<Roads> {
        let map = base.join("map");
        std::thread::scope(|scope| {
            let roads = scope.spawn(|| read_json::<RoadData>(&map.join("roads.bg")));
            let outline = scope.spawn(|| read_json::<Outline>(&map.join("outline.bg")));
            let levels = scope.spawn(|| read_json::<LevelData>(&map.join("levels.bg")));
            let turns = read_json(&map.join("turns.bg"))?;
            let (w, h) = Heights::size();
            let terrain = heights::decode_heightfield(&packed(&map.join("terrain.bin"))?, w * h)
                .ok_or_else(|| invalid(format!("{}: corrupt terrain", map.join("terrain.bin").display())))?;
            let levels = levels.join().expect("levels reader")?;
            let land = Heights::new(terrain, Some(&levels));
            Roads::new(land, roads.join().expect("roads reader")?, outline.join().expect("outline reader")?, turns, Some(&levels))
        })
    }
    /// The same with the tram rails and the potholes, as the game sets them up.
    /// `base` holds map/ and trams/.
    pub fn load_for_driving(base: &Path) -> Result<Roads> {
        let mut roads = Roads::load(base)?;
        let rails = TramRails::load(base, &roads)?;
        roads.rail_at = Some(Box::new(move |x, z, r, y| rails.near(x, z, r, Some(y))));
        roads.potholes = Some(Potholes::new(&roads));
        Ok(roads)
    }
    pub fn new(land: Heights, data: RoadData, outline: Outline, turns: Vec<TurnRule>, levels: Option<&LevelData>) -> Result<Roads> {
        let (names, raw, flags) = data;
        let names: Vec<Arc<str>> = names.into_iter().map(Arc::from).collect();
        let Outline { mut water, mut green } = outline;
        for r in water.iter_mut().chain(&mut green).flatten().flatten() { *r *= 0.1 }
        let mut hydro = Buckets::new(320.);
        for (k, poly) in water.iter().enumerate() {
            let (mut min, mut max) = ([f64::INFINITY; 2], [f64::NEG_INFINITY; 2]);
            for p in poly.first().into_iter().flat_map(|r| r.chunks_exact(2)) {
                for a in 0..2 { min[a] = min[a].min(p[a]); max[a] = max[a].max(p[a]) }
            }
            if min[0] <= max[0] { hydro.insert(k, min[0], min[1], max[0], max[1], 0.) }
        }
        let mut g = Roads {
            land, water, green, hydro, roads: Vec::with_capacity(raw.len()), segs: vec![], nodes: vec![], grid: Buckets::new(42.),
            by_key: FastMap::default(), by_id: FastMap::default(), lights: Lights::default(), controls: vec![], cover: None, rail_at: None, potholes: None, wet: 0.,
        };
        for (id, idx, bits, lanes, width, forward, limit, n, mapped, profile, turns) in raw {
            let coords = DETOURS.iter().find(|d| d.0 == id).map_or(mapped, |d| d.1.iter().map(|&v| v.into()).collect());
            let r = g.roads.len();
            let name = names.get(n).cloned().ok_or_else(|| invalid(format!("way {id} has no name {n}")))?;
            if profile.as_ref().is_some_and(|p| p.len() < coords.len() / 2) { return Err(invalid(format!("way {id} has a short profile"))) }
            let mut road = Road {
                id, idx, bits: if COBBLES.contains(&id) { bits | 16 } else { bits }, lanes, width: width * 0.1, forward, limit, name, turns,
                one: bits & 1 != 0, bridge: bits & 2 != 0, tunnel: bits & 4 != 0, points: vec![], segments: vec![], length: 0., kerbs: None,
            };
            g.by_id.insert(id, r);
            let mut prev: Option<NodeId> = None;
            // West of its fourth node the yard lane behind Cetinjska 15 is a path to
            // a foot tunnel, narrower than a car. Segment numbers stay as mapped.
            let start = if id == 415643948 && coords.starts_with(&[4240, -8963]) { 3 } else { 0 };
            for (j, c) in coords.chunks_exact(2).enumerate().skip(start) {
                let (x, z) = (c[0] as f64 * 0.1, c[1] as f64 * 0.1);
                let k = keyed(x, z);
                let node = *g.by_key.entry(k).or_insert_with(|| {
                    g.nodes.push(RoadNode { x, z, key: k, zoned: inside(x, z, 20.), links: vec![], signal: 0, direction: 0, rules: vec![] });
                    g.nodes.len() - 1
                });
                road.points.push(node);
                if let Some(prev) = prev {
                    let p = g.pos(prev);
                    let (dx, dz) = (x - p.x, z - p.z);
                    let length = (dx * dx + dz * dz).sqrt();
                    if length < 0.03 { continue }
                    let s = g.segs.len();
                    let y = |j: usize| profile.as_ref().map_or(0., |p| p[j] * 0.01);
                    g.segs.push(Segment {
                        road: r, i: j as f64 - 1., a: prev, b: node, ax: p.x, az: p.z, bx: g.nodes[node].x, bz: g.nodes[node].z,
                        along: road.length, dx: dx / length, dz: dz / length, length, angle: math::atan2(dx, -dz), ya: y(j - 1), yb: y(j),
                        elevated: profile.is_some(), cut: false, bank: false, flare: None, shore_a: None, shore_b: None, walk: None,
                    });
                    g.nodes[prev].links.push(s);
                    g.nodes[node].links.push(s);
                    g.grid.insert(s, p.x, p.z, x, z, road.width * 0.5 + 4.1);
                    road.length += length;
                    road.segments.push(s);
                }
                prev = Some(node);
            }
            g.roads.push(road);
        }
        for (x, z, flag, direction) in flags {
            if let Some(&n) = g.by_key.get(&(x * 1048576 + z)) {
                g.nodes[n].direction = direction;
                g.nodes[n].signal = flag;
                g.controls.push(n);
            }
        }
        // At Saborna crkva the light belongs at Kralja Petra. The zebra 35 m up
        // Kneza Sime Markovića has none of its own.
        if let Some(&n) = g.by_key.get(&keyed(-645., -871.3)) && g.nodes[n].signal == 3 { g.nodes[n].signal = 2 }
        g.lights = coordinate(&g);
        for rule in turns {
            if let Some(&n) = g.by_key.get(&(rule.1 * 1048576 + rule.2)) { g.nodes[n].rules.push(rule) }
        }
        profiles::adjust_profiles(&mut g);
        if let Some(levels) = levels { levels::apply_levels(&mut g, levels) }
        levels::flares(&mut g);
        walkways::walkways(&mut g);
        levels::landfalls(&mut g);
        kerbs::tapers(&mut g);
        Ok(g)
    }
    /// A copy of a segment between two other nodes on the same line.
    fn between(&self, s: &Segment, a: NodeId, b: NodeId, i: f64, along: f64, length: f64) -> Segment {
        let (p, q) = (self.pos(a), self.pos(b));
        Segment { a, b, ax: p.x, az: p.z, bx: q.x, bz: q.z, i, along, length, cut: false, bank: false, ..s.clone() }
    }
    /// The road that a segment belongs to.
    pub fn road(&self, s: SegId) -> &Road { &self.roads[self.segs[s].road] }
    pub fn pos(&self, n: NodeId) -> XZ { let n = &self.nodes[n]; XZ { x: n.x, z: n.z } }

    pub fn is_water(&self, x: f64, z: f64) -> bool {
        self.hydro.at(x, z).iter().any(|p| {
            let p = &self.water[*p];
            in_ring(x, z, &p[0]) && !p[1..].iter().any(|h| in_ring(x, z, h))
        })
    }
    /// Height of the middle of a segment, from 0 at its start to 1 at its end.
    pub fn height(&self, s: SegId, t: f64) -> f64 {
        let s = &self.segs[s];
        if s.elevated { mix(s.ya, s.yb, t) } else { self.land.at(mix(s.ax, s.bx, t), mix(s.az, s.bz, t)) }
    }
    /// The nearest street. The original looks within 100 m by default. `y` prefers a
    /// level, `normal_roads` leaves out footpaths and alleys, `aim` prefers a bearing.
    pub fn snap(&self, x: f64, z: f64, radius: f64, y: Option<f64>, normal_roads: bool, aim: Option<f64>) -> Option<Snapped> {
        let (mut best, mut res) = (f64::INFINITY, None);
        // A segment met again in the next cell scores the same and changes nothing.
        let mut visit = |id: SegId| {
            let (s, road) = (&self.segs[id], self.road(id));
            if normal_roads && road.idx < 2 { return }
            let t = closest_t(s, x, z);
            let d2 = d2_seg(s, x, z, t);
            if d2 > radius * radius { return }
            let p = on_seg(s, t, 0.);
            let h = if s.elevated { mix(s.ya, s.yb, t) } else { self.land.at(p.x, p.z) };
            let score = (d2.sqrt() - road.width * 0.42).max(0.) + 0.08 * d2.sqrt() + y.map_or(0., |y| (h - y).abs() * 2.)
                + aim.map_or(0., |aim| 2. * (1. - if road.one { math::cos(aim - s.angle) } else { math::cos(aim - s.angle).abs() }))
                + if road.idx == 0 { 0.6 } else { 0. };
            if score >= best { return }
            best = score;
            res = Some(Snapped { x: p.x, z: p.z, y: h, seg: id, t, distance: d2.sqrt(), angle: s.angle });
        };
        if radius < 4. { self.grid.at(x, z).iter().for_each(|s| visit(*s)) } else { self.grid.around(x, z, radius).for_each(visit) }
        res
    }
    /// A spot in the right lane of the nearest street, facing along it.
    pub fn place(&self, x: f64, z: f64, dir: Option<f64>, allow_small: bool, y: Option<f64>) -> Option<Placed> {
        let hit = self.snap(x, z, 130., y, !allow_small, dir).or_else(|| self.snap(x, z, 300., y, false, dir))?;
        let (s, road) = (&self.segs[hit.seg], self.road(hit.seg));
        let rev = !road.one && dir.is_some_and(|dir| math::cos(s.angle - dir) < 0.);
        let t = clamp(hit.t, 0.025, 0.975);
        let p = on_seg(s, t, (if rev { -1. } else { 1. }) * lane_offset(road, rev, 0.));
        Some(Placed {
            x: p.x, z: p.z, y: if s.elevated { self.height(hit.seg, t) } else { self.land.at(p.x, p.z) },
            heading: s.angle + if rev { std::f64::consts::PI } else { 0. }, road: s.road, seg: hit.seg,
        })
    }
    /// What lies under a wheel, without potholes. ref_y keeps a wheel on its
    /// chosen deck at a crossing. No allocations in here.
    pub fn ground(&self, x: f64, z: f64, ref_y: f64) -> GroundHit {
        let base = self.land.at(x, z);
        let (mut edge, mut deck, mut matched, mut best, mut pad): (f64, f64, f64, f64, f64) = (1e6, 0., 1e6, 1e6, 0.);
        let (mut road_grip, mut covered) = (1., false);
        for id in self.grid.at(x, z) {
            let s = &self.segs[*id];
            let road = &self.roads[s.road];
            let t = closest_t(s, x, z);
            let mut d = d2_seg(s, x, z, t).sqrt() - road.width * 0.5 - flare_at(s, t * s.length);
            if road.kerbs.is_some() {
                d -= kerb_at(road, ((z - s.az) * s.dx - (x - s.ax) * s.dz > 0.) as usize, s.along + t * s.length);
            }
            if s.elevated {
                if d > (if road.bridge { VERGE } else { 1.15 }) && !on_walkway(s, x, z, d) { continue }
                // Beyond its end the deck has no say: the street there may climb or fall.
                let shore = if t == 0. { s.shore_a } else if t == 1. { s.shore_b } else { None };
                if shore.is_some_and(|p| (x - p[0]) * p[2] + (z - p[1]) * p[3] > 0.) { continue }
                let h = mix(s.ya, s.yb, t);
                let err = (h - ref_y).abs() + d.max(0.) * 0.5;
                if (base - ref_y).abs() < 0.3 && (h - ref_y).abs() > 1.6 { continue }
                // Past an endpoint, another segment may continue the carriageway at
                // a different elevation. Prefer the piece the tyre projects onto.
                let extension = if t == 0. { -(x - s.ax) * s.dx - (z - s.az) * s.dz }
                    else if t == 1. { (x - s.bx) * s.dx + (z - s.bz) * s.dz } else { 0. };
                let weight = err + extension.max(0.) * 1.45;
                if weight < best && err < ((base - ref_y).abs() + 0.25).max(2.35) {
                    deck = h; matched = err; best = weight; pad = d; covered = road.tunnel;
                }
            } else if d < edge {
                edge = d;
                road_grip = if road.bits & 16 != 0 { 0.88 } else { 1. };
            }
        }
        let hit = |y: f64, surface: Surface, grip: f64| GroundHit { y, surface, grip, pothole: None, dip: 0. };
        if deck != 0. && !(pad > 0.01 && edge < -0.2 && (base - ref_y).abs() < matched) {
            // The selected deck can be under a surface road at the same x,z.
            // Only the sheltered carriageway keeps its dry grip in a shower.
            return hit(deck + CURB * clamp01(pad * 5.), if pad < 0.04 { Surface::Road } else { Surface::Paving },
                if covered { 1. } else { 1. - self.wet * 0.28 });
        }
        if edge > -0.035 && apron::apron(x, z, 0.) { return hit(base, Surface::Road, 1. - self.wet * 0.28) }
        if edge > -0.035 && self.rail_at.as_ref().is_some_and(|f| f(x, z, 1.48, base)) {
            return hit(base, Surface::Road, 0.95 - self.wet * 0.28);
        }
        let kerb = base + CURB * clamp01((edge + 0.035) * 5.);
        if edge < 0.04 { return hit(kerb, Surface::Road, road_grip - self.wet * 0.28) }
        let cover = self.cover.as_ref().and_then(|f| f(x, z))
            .unwrap_or_else(|| if edge > 3. && self.is_water(x, z) { Surface::Water } else { Surface::Paving });
        hit(if cover == Surface::Water { base.min(SEA - 1.) } else { kerb }, cover, 1. - self.wet * 0.22)
    }
    /// The ground of the taxi: `ground` with the potholes cut out of it, where there are any.
    pub fn wheel_ground(&self, x: f64, z: f64, ref_y: f64) -> GroundHit {
        match &self.potholes { Some(p) => p.ground(self, x, z, ref_y), None => self.ground(x, z, ref_y) }
    }

    pub fn from(&self, s: Travel) -> NodeId { let q = &self.segs[s.seg]; if s.rev { q.b } else { q.a } }
    pub fn to(&self, s: Travel) -> NodeId { let q = &self.segs[s.seg]; if s.rev { q.a } else { q.b } }
    pub fn angle(&self, s: Travel) -> f64 { self.segs[s.seg].angle + if s.rev { std::f64::consts::PI } else { 0. } }
    /// Whether the turn rules let a car go on from one segment into another.
    pub fn permitted(&self, prev: Travel, seg: SegId) -> bool {
        let (inbound, outbound) = (self.road(prev.seg).id, self.road(seg).id);
        !self.nodes[self.to(prev)].rules.iter().any(|&(from, _, _, to, only)|
            inbound == from && if only != 0 { to != outbound } else { to == outbound })
    }
    pub fn outgoing(&self, node: NodeId, allow_reverse: bool) -> Vec<Travel> {
        self.nodes[node].links.iter().filter_map(|&seg| {
            if self.segs[seg].a == node { Some(Travel { seg, rev: false }) }
            else { (allow_reverse || !self.road(seg).one).then_some(Travel { seg, rev: true }) }
        }).collect()
    }
    pub fn on_lane(&self, s: Travel, d: f64, lane: f64) -> XZ {
        let seg = &self.segs[s.seg];
        let t = clamp01(d / seg.length);
        on_seg(seg, if s.rev { 1. - t } else { t }, lane_offset(&self.roads[seg.road], s.rev, lane) * if s.rev { -1. } else { 1. })
    }
}
impl Ground for Roads { fn ground(&self, x: f64, z: f64, ref_y: f64) -> GroundHit { Roads::ground(self, x, z, ref_y) } }
/// What the taxi drives on: the streets with their potholes.
pub struct TaxiGround<'a>(pub &'a Roads);
impl Ground for TaxiGround<'_> { fn ground(&self, x: f64, z: f64, ref_y: f64) -> GroundHit { self.0.wheel_ground(x, z, ref_y) } }
