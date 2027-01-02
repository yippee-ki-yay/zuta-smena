//! People on the pavements and crossings, and the couriers' riders. From
//! src/people.ts and the files beside it.
//!
//! Not ported: visits to shops with automatic doors, the order that spills out
//! of a courier's pack, New Year clothes, trams and anything drawn. Poses are
//! up to the renderer, which finds all it needs in `Figure`.
pub mod dodge;
pub mod gardens;
pub mod gestures;
mod riders;
pub mod routes;
mod rows;

use crate::car::{math::{atan2, cos, exp, hypot, sin}, shape::Cab, types::{Impact, VehicleState}};
use crate::figure::{Dodge, Figure, Habit, Look};
use crate::fleet::{DIMENSIONS, FleetCar};
use crate::gap::{MovingShape, Pedestrian};
use crate::look::look;
use crate::roads::{CURB, Roads, XZ, buckets::FastMap, js::{Random, clamp, round, sq}};
use crate::signals::{Phase, light_phase};
use crate::town::Town;
use crate::tumble::{KNOCK, SOFT_MASS, Taxi, delta, fling, sprawl};
use crate::{Collider, Movable, Shape};
use dodge::{dodge_reach, dodge_time, reach_at};
use gestures::{Friend, Situation, act, activity};
use riders::{Riders, follow};
use routes::{Path, PathKind, Room, Routes};
use std::{f64::consts::PI, sync::Arc};

/// Colliders of people are numbered from here on, by `PEOPLE + Figure::id`.
/// Walls count up from 0 and stay far below.
pub const PEOPLE: u64 = 1 << 48;
/// Figures on foot count up from 0, those on two wheels from here.
pub const RIDERS: u64 = 1 << 40;

/// Someone the taxi has just knocked down, for the shouting.
#[derive(Clone, Copy, Debug)]
pub struct Fallen { pub id: u64, pub x: f64, pub z: f64, pub female: bool, pub seed: f64 }
/// Where the passenger stands and the door of the taxi opens. Everyone keeps clear of it.
#[derive(Clone, Copy, Debug)]
pub struct Pickup { pub x: f64, pub z: f64, pub heading: f64 }

#[derive(Clone, Debug, Default)]
struct Walker {
    fig: Figure,
    /// Seconds left to act on the taxi's horn or lights.
    warned: f64,
    /// Seconds before the taxi can startle them again.
    nerve: f64,
    /// Making their own way back to the pavement after a fall.
    astray: bool,
    p: Path, dir: f64, lane: f64, cruise: f64,
    idle: f64, turn: f64, pause: f64, scan: f64,
    run: f64, escape_x: f64, escape_z: f64, recover: f64,
    gaze: f64, watch: f64, hurry: f64, entry: bool, crossing: bool, stop: bool,
    avoid: f64, blocked: f64,
    /// By the id of their figure.
    friend: Option<u64>,
}
impl Walker {
    fn at(&self) -> XZ { XZ { x: self.fig.x, z: self.fig.z } }
    fn alarm(&mut self, least: f64) { self.fig.alarm = self.fig.alarm.max(least) }
}
#[derive(Clone, Copy, Debug, Default)]
struct Car {
    x: f64, y: f64, z: f64, dx: f64, dz: f64, vx: f64, vz: f64,
    /// Half of each.
    width: f64, length: f64,
    /// Nobody expects the taxi. They step aside when it honks or flashes. Without that, some leap clear at the last moment.
    taxi: bool,
}
// Allow space for a short walk around a stopped car's bumper, while keeping
// the walker on the same crossing. The car's limits are half-dimensions.
const CROSSING_LIMIT: f64 = 2.55;
fn d2(a: XZ, b: XZ) -> f64 { sq(a.x - b.x) + sq(a.z - b.z) }
fn heading(a: XZ, b: XZ) -> f64 { atan2(b.x - a.x, a.z - b.z) }
fn drive_vec(p: &Path, dir: f64) -> f64 { p.heading + if dir < 0. { PI } else { 0. } }

fn car_at(c: &Car, x: f64, z: f64, pad: f64) -> bool {
    let (dx, dz) = (x - c.x, z - c.z);
    (dx * c.dz - dz * c.dx).abs() < c.width + pad && (dx * c.dx + dz * c.dz).abs() < c.length + pad
}
/// Sweep the relative motion through both axes of a car's footprint.
fn time_to_car(c: &Car, a: XZ, vx: f64, vz: f64, margin: f64) -> f64 {
    let (ox, oz, rx, rz) = (a.x - c.x, a.z - c.z, c.vx - vx, c.vz - vz);
    let (side, front) = (ox * c.dz - oz * c.dx, ox * c.dx + oz * c.dz);
    let (sv, fv) = (rx * c.dz - rz * c.dx, rx * c.dx + rz * c.dz);
    let (w, l) = (c.width + margin, c.length + margin);
    let (mut start, mut end) = (0f64, 20f64);
    for (at, v, half) in [(side, sv, w), (front, fv, l)] {
        if v.abs() < 0.001 {
            if at.abs() > half { return f64::INFINITY }
        } else {
            let (a, b) = ((at - half) / v, (at + half) / v);
            start = start.max(a.min(b)); end = end.min(a.max(b));
        }
    }
    if start > end { f64::INFINITY } else { start }
}

/// `Buckets` that keeps its memory from frame to frame.
struct Cells { size: f64, map: FastMap<u32>, lists: Vec<Vec<u32>>, used: usize }
impl Cells {
    fn new(size: f64) -> Self { Cells { size, map: FastMap::default(), lists: vec![], used: 0 } }
    fn clear(&mut self) {
        self.map.clear();
        self.lists[..self.used].iter_mut().for_each(Vec::clear);
        self.used = 0;
    }
    fn insert(&mut self, item: u32, x: f64, z: f64, u: f64, v: f64, margin: f64) {
        let cell = |v: f64| (v / self.size).floor() as i64;
        let (a, b, c, d) = (cell(x.min(u) - margin), cell(x.max(u) + margin), cell(z.min(v) - margin), cell(z.max(v) + margin));
        for i in a..=b { for j in c..=d {
            let used = &mut self.used;
            let k = *self.map.entry(i * 131072 + j).or_insert_with(|| { *used += 1; *used as u32 - 1 }) as usize;
            if k == self.lists.len() { self.lists.push(vec![]) }
            self.lists[k].push(item);
        } }
    }
    fn at(&self, x: f64, z: f64) -> &[u32] {
        let k = (x / self.size).floor() as i64 * 131072 + (z / self.size).floor() as i64;
        self.map.get(&k).map_or(&[], |k| &self.lists[*k as usize])
    }
}
/// A neighbour as others see them: by id, or where they were when they left.
#[derive(Clone, Copy)]
struct Near { id: u64, x: f64, y: f64, z: f64 }

/// What does not change while everybody takes a step.
#[derive(Clone, Copy)]
struct World<'a> {
    roads: &'a Roads, town: &'a dyn Town, taxi: &'a VehicleState, bodies: &'a [MovingShape],
    dt: f64, clock: f64, horn: bool, flash: bool, lively: bool, rain: f64,
}
impl World<'_> { fn eye(&self) -> XZ { XZ { x: self.taxi.x, z: self.taxi.z } } }

pub struct People {
    /// Share of the usual crowd, 0 for nobody on foot.
    pub density: f64,
    /// Not in the web game: friends stay together from street to street, some
    /// come in threes, the old take their time and nobody dawdles in the rain.
    pub lively: bool,
    /// 0 dry, 1 pouring. Only the lively mind.
    pub rain: f64,
    /// Share of people who get themselves out of the taxi's way without a warning.
    pub reflexes: f64,
    pub pickup: Option<Pickup>,
    /// How much bigger the taxi is than the Yugo.
    pub cab: Cab,
    /// How far couriers look round who have just been bumped, by the id of their
    /// machine: `courierGlance` of src/traffic/impact.ts, set by whoever runs the traffic.
    pub glances: Vec<(i64, f64)>,
    /// People the taxi has knocked down since the last call to `impacts`.
    pub struck: u32,
    /// They and the couriers, for the shouting.
    pub fallen: Vec<Fallen>,
    riders: Riders,
    routes: Routes,
    /// In the order of their ids.
    walkers: Vec<Walker>,
    vehicles: Cells, pool: Vec<Car>,
    neighbors: Cells, near: Vec<Near>,
    bodies: Vec<MovingShape>,
    rng: Random,
    refresh: f64, scan: f64, population: f64, serial: u64, warm: bool,
}
impl Default for People { fn default() -> Self { People::new() } }

impl People {
    pub fn new() -> Self {
        People {
            density: 1., lively: false, rain: 0., reflexes: 0.55, pickup: None, cab: Cab::default(), glances: vec![], struck: 0, fallen: vec![],
            riders: Riders::default(), routes: Routes::default(), walkers: vec![], vehicles: Cells::new(21.), pool: vec![],
            neighbors: Cells::new(4.), near: vec![], bodies: vec![], rng: Random::new(1948),
            refresh: 0., scan: 0., population: -1., serial: 0, warm: true,
        }
    }
    /// Everybody goes. The next update fills the streets around the taxi.
    pub fn reset<'a>(&mut self, roads: &Roads, town: &dyn Town, s: &VehicleState, cars: impl IntoIterator<Item = &'a FleetCar>) {
        self.rng = Random::new(1948 + round(s.x) as i64 * 4096 + round(s.z) as i64);
        self.riders.reset();
        self.walkers.clear();
        self.vehicles.clear();
        self.neighbors.clear();
        self.near.clear();
        self.warm = true; self.refresh = 0.; self.scan = 0.;
        self.routes.refresh(roads, town, XZ { x: s.x, z: s.z }, true);
        self.riders.update(cars.into_iter(), 0., s, false, false, &self.glances, &mut vec![]);
    }
    /// Everyone to be drawn: first those on foot, then the couriers.
    pub fn figures(&self) -> impl Iterator<Item = &Figure> {
        self.walkers.iter().take(if self.density > 0. { usize::MAX } else { 0 }).map(|w| &w.fig).chain(self.riders.all.iter().map(|r| &r.1))
    }
    /// Who belongs together: the number of their party, and whom they keep to.
    pub fn parties(&self) -> impl Iterator<Item = (u64, &Figure)> {
        self.walkers.iter().filter(|w| w.fig.party > 0 && w.friend.is_some()).map(|w| (w.fig.party, &w.fig))
    }
    /// The people that drivers look out for.
    pub fn crossing_users(&self, out: &mut Vec<Pedestrian>) {
        if self.density <= 0. { return }
        out.extend(self.walkers.iter().map(|w| {
            let f = &w.fig;
            Pedestrian { x: f.x, y: f.y, z: f.z, heading: f.heading, pace: f.pace, crossing: w.crossing, fall: f.fall }
        }));
    }
    /// What the taxi can hit. Someone already lying down is pushed aside instead.
    pub fn colliders(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) {
        if self.density <= 0. { return }
        for w in &self.walkers {
            let a = &w.fig;
            if a.fall.is_some() || (a.x - x).abs() > r + 1. || (a.z - z).abs() > r + 1. { continue }
            let (vx, vz) = a.dodge.map_or_else(|| (a.pace * sin(a.heading), -a.pace * cos(a.heading)), |d| (d.speed * d.dx, d.speed * d.dz));
            let at = Movable { x: a.x, z: a.z, mass: Some(SOFT_MASS), snap: None, bounce: Some(0.), vx, vz, spin: 0. };
            out.push(Collider { id: PEOPLE + a.id, y: a.y, height: 1.7 * a.look.scale, shape: Shape::Pole { at, radius: 0.24, bed: None } });
        }
    }
    /// Call once a frame with what the taxi has hit, before `update`.
    pub fn impacts(&mut self, events: &[Impact]) {
        self.struck = 0;
        self.fallen.clear();
        for e in events {
            let Some(id) = e.id.and_then(|id| id.checked_sub(PEOPLE)) else { continue };
            if e.speed < KNOCK { continue }
            if let Some(i) = self.find(id) && self.walkers[i].fig.fall.is_none() {
                let mut a = self.take(i);
                self.fell(&mut a, e.vx, e.vz, e.local_x);
                self.walkers[i] = a;
            }
        }
    }
    /// A bollard or a sign has been knocked over: nobody walks around it any more.
    pub fn gone(&mut self, collider: u64) { self.routes.gone(collider) }

    fn find(&self, id: u64) -> Option<usize> { self.walkers.binary_search_by_key(&id, |w| w.fig.id).ok() }
    /// Lift someone out of the crowd while the others are asked about. An empty place keeps their id.
    fn take(&mut self, i: usize) -> Walker {
        let id = self.walkers[i].fig.id;
        let mut a = Walker::default();
        a.fig.id = id;
        std::mem::replace(&mut self.walkers[i], a)
    }
    /// The friend of someone, wherever they are by now.
    fn friend(&self, a: &Walker) -> Option<&Walker> { a.friend.and_then(|id| self.find(id)).map(|i| &self.walkers[i]) }
    fn part(&mut self, a: &mut Walker) {
        if let Some(i) = a.friend.take().and_then(|id| self.find(id)) && self.walkers[i].friend == Some(a.fig.id) { self.walkers[i].friend = None }
        a.fig.party = 0;
    }
    fn neighbour(&self, k: u32) -> Near {
        let n = self.near[k as usize];
        self.find(n.id).map_or(n, |i| { let f = &self.walkers[i].fig; Near { id: n.id, x: f.x, y: f.y, z: f.z } })
    }

    fn reserved(&self, x: f64, z: f64) -> bool {
        let Some(t) = self.pickup else { return false };
        let (dx, dz) = (x - t.x, z - t.z);
        if dx * dx + dz * dz > 930. { return false }
        let (c, s) = (cos(t.heading), sin(t.heading));
        let (ahead, side) = (dx * s - dz * c, dx * c + dz * s);
        sq(ahead - 1.3) + sq(side - 2.4) < 1.08 * 1.08
            || (ahead > -5. && ahead < 2.6 && side > -0.05 && side < 2.44)
            || (ahead <= -5. && ahead > -29. && side > 0.25 && side < 2.19)
    }
    fn index_cars<'a>(&mut self, s: &VehicleState, cars: impl Iterator<Item = &'a FleetCar>) {
        self.vehicles.clear();
        self.pool.clear();
        let mut add = |c: Car| {
            self.vehicles.insert(self.pool.len() as u32, c.x, c.z, c.x + c.vx * 2.7, c.z + c.vz * 2.7, c.length + 4.5);
            self.pool.push(c);
        };
        let facing = |h: f64| (sin(h), -cos(h));
        let (dx, dz) = facing(s.heading);
        add(Car { x: s.x, y: s.y, z: s.z, dx, dz, vx: s.vx, vz: s.vz, width: 1.62 * 0.5, length: 3.56 * 0.5, taxi: true });
        for c in cars {
            if sq(s.x - c.x) + sq(s.z - c.z) > 260. * 260. { continue }
            let (d, (dx, dz)) = (&DIMENSIONS[c.kind], facing(c.heading));
            add(Car { x: c.x, y: c.y, z: c.z, dx, dz, vx: c.vx, vz: c.vz, width: d.width * 0.5, length: d.length * 0.5, taxi: false });
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn spawn(&mut self, roads: &Roads, town: &dyn Town, p: Path, d: f64, dir: f64, lane: f64, cruise: f64, friend: Option<usize>) -> Option<usize> {
        let pos = p.at(d, lane);
        let XZ { x, z } = pos;
        let zebra = p.kind == PathKind::Zebra;
        if self.reserved(x, z) || !self.routes.clear(roads, town, x, z, routes::PAVED) { return None }
        let y = roads.land.at(x, z) + CURB + 0.007;
        if self.vehicles.at(x, z).iter().any(|c| { let c = &self.pool[*c as usize]; (y - c.y).abs() < 2.6 && car_at(c, x, z, 0.68) }) { return None }
        for (i, other) in self.walkers.iter().enumerate() {
            let near = if friend == Some(i) || friend.is_some_and(|f| self.lively && self.walkers[f].friend == Some(other.fig.id)) { 0.66 } else if zebra { 1. } else { 2.65 };
            if d2(pos, other.at()) < near * near { return None }
        }
        let look = look((self.rng.next() * 1000000.).floor());
        let phone = look.phone || matches!(look.habit, Habit::Text | Habit::Photo);
        let idling = !zebra && self.rng.next() < if phone { 0.26 } else { 0.116 };
        let idle = friend.map_or_else(|| if idling { 3. + self.rng.next() * 19. } else { 0. }, |f| self.walkers[f].idle);
        let (seed, habit) = (look.seed, look.habit);
        let fig = Figure {
            id: self.serial, x, y, z,
            heading: drive_vec(&p, dir) + if idle != 0. { (self.rng.next() - 0.5) * 1.6 } else { 0. },
            phase: self.rng.next(), pace: if idle != 0. || zebra { 0. } else { cruise },
            look: Arc::new(look), activity: Some(activity(seed, habit)), ..Default::default()
        };
        self.serial += 1;
        // The old take their time, and friends wait for them.
        let cruise = if self.lively {
            let own = if fig.look.elder { cruise * 0.68 } else { cruise };
            friend.map_or(own, |f| { let b = &mut self.walkers[f]; b.cruise = b.cruise.min(own); b.cruise })
        } else { cruise };
        let mut a = Walker { fig, p, dir, lane, cruise, idle, pause: 6. + self.rng.next() * 30., scan: self.rng.next() * 0.15, ..Default::default() };
        if let Some(f) = friend {
            let b = &mut self.walkers[f];
            a.friend = Some(b.fig.id);
            // The third of a party keeps to the first, who keeps to the second.
            if b.friend.is_none() || !self.lively { b.friend = Some(a.fig.id) }
            if self.lively { b.fig.party = b.fig.id + 1; a.fig.party = b.fig.party }
            if idle != 0. { a.fig.heading = heading(a.at(), b.at()); if b.friend == Some(a.fig.id) { b.fig.heading = heading(b.at(), a.at()) } }
        }
        self.walkers.push(a);
        Some(self.walkers.len() - 1)
    }
    fn seed(&mut self, roads: &Roads, town: &dyn Town, s: &VehicleState, target: usize) {
        let mut places: Vec<(Path, f64, f64)> = vec![];
        let (fx, fz) = (sin(s.heading), -cos(s.heading));
        for p in &self.routes.paths {
            let zebra = p.kind == PathKind::Zebra;
            let count = if zebra { 2. } else { (p.length / 9.4).ceil().max(1.) };
            for i in 0..count as usize {
                let i = i as f64;
                let d = if zebra { p.length * i } else { p.length * (i + 0.16 + self.rng.next() * 0.68) / count };
                let (x, z) = (p.x + d * p.dx - s.x, p.z + d * p.dz - s.z);
                let distance = hypot(x, z);
                if distance > 167. || distance < if self.warm { 4.35 } else { 47. } { continue }
                let front = ((x * fx + z * fz) / distance).max(0.);
                let bias = (match p.kind { PathKind::Sidewalk => 0.72, PathKind::Zebra => 0.68, _ => 1. }) * (1. + 0.62 * front);
                places.push((*p, d, self.rng.next() * bias / (0.36 + sq(distance / 96.))));
            }
        }
        places.sort_by(|a, b| b.2.total_cmp(&a.2));
        for (p, d, _) in places {
            if self.walkers.len() >= target { break }
            let zebra = p.kind == PathKind::Zebra;
            let dir = if zebra { if d == 0. { 1. } else { -1. } } else if self.rng.next() < 0.5 { 1. } else { -1. };
            let paired = !zebra && self.walkers.len() + 1 < target && self.rng.next() < if p.kind == PathKind::Footway { 0.24 } else { 0.135 };
            let lane = if paired { -0.43 } else { (self.rng.next() - 0.5) * 0.86 };
            let cruise = (if paired { 1.03 } else { 1.15 }) + self.rng.next() * 0.46;
            if let Some(a) = self.spawn(roads, town, p, d, dir, lane, cruise, None) && paired {
                let d = clamp(d + (self.rng.next() - 0.5) * 0.6, 0., p.length);
                let b = self.spawn(roads, town, p, d, dir, 0.43, cruise, Some(a));
                // A third walks between the two, a step behind. No draw from the
                // random numbers: the rest of the street stays as it is.
                if self.lively && b.is_some() && self.walkers[a].fig.id % 5 < 2 && self.walkers.len() < target {
                    self.spawn(roads, town, p, clamp(d - dir * 0.95, 0., p.length), dir, 0., cruise, Some(a));
                }
            }
        }
    }

    fn switch_path(&mut self, a: &mut Walker, w: World, forced: bool) {
        if a.astray {
            // The way back is blocked. Any other pavement nearby will do.
            let near: Vec<&Path> = self.routes.paths.iter().filter(|p| p.id != a.p.id && p.kind != PathKind::Zebra
                && d2(a.at(), p.at(clamp(p.along(a.fig.x, a.fig.z), 0., p.length), 0.)) < 26. * 26.).collect();
            if !near.is_empty() { a.p = *near[(self.rng.next() * near.len() as f64).floor() as usize] }
            a.entry = true; a.turn = 0.3; a.blocked = 0.; a.avoid = 0.; a.lane = 0.;
            return;
        }
        let company: Vec<usize> = if !self.lively || a.fig.party == 0 { vec![] } else {
            (0..self.walkers.len()).filter(|&i| {
                let b = &self.walkers[i];
                b.fig.party == a.fig.party && b.fig.id != a.fig.id && !b.astray && b.run <= 0. && b.fig.fall.is_none() && d2(a.at(), b.at()) < 9.
            }).collect()
        };
        let was = a.p;
        let next = if forced { None } else { self.routes.next(w.roads, w.town, a.at(), &a.p, a.fig.heading, &mut self.rng) };
        if let Some((p, dir)) = next {
            a.p = p; a.dir = dir;
            a.lane = (self.rng.next() - 0.5) * 0.65;
            a.entry = true;
        } else {
            a.dir = -a.dir;
            a.idle = 0.62 + self.rng.next() * 2.65;
            a.entry = false;
        }
        if company.is_empty() { self.part(a) } else {
            // Whoever leads picks the way, the others come along on their own side.
            let side = |x: f64, z: f64| a.p.offset(x, z);
            let mut lanes: Vec<(f64, usize)> = company.iter().map(|&i| (side(self.walkers[i].fig.x, self.walkers[i].fig.z), i)).collect();
            let third = |id: Option<u64>, me: u64| id.and_then(|id| self.find(id)).is_some_and(|i| self.walkers[i].friend != Some(me));
            lanes.retain(|(_, i)| !third(self.walkers[*i].friend, self.walkers[*i].fig.id) || self.walkers[*i].friend == Some(a.fig.id) && a.friend == Some(self.walkers[*i].fig.id));
            let left = lanes.first().is_none_or(|l| l.0 > side(a.fig.x, a.fig.z));
            a.lane = if left { -0.43 } else { 0.43 };
            for i in company {
                let b = &mut self.walkers[i];
                if b.p.id != was.id && b.p.id != a.p.id { continue }
                b.lane = if lanes.first().is_some_and(|l| l.1 == i) { -a.lane } else { 0. };
                (b.p, b.dir, b.entry, b.idle) = (a.p, a.dir, a.entry, a.idle);
                b.crossing = false; b.hurry = 0.; b.turn = 0.33; b.blocked = 0.; b.avoid = 0.; b.scan = 0.;
            }
        }
        a.crossing = false; a.hurry = 0.; a.turn = 0.38; a.blocked = 0.; a.avoid = 0.;
    }

    fn consider(&mut self, a: &mut Walker, w: World) {
        let (p, s, me) = (a.p, w.taxi, a.at());
        let walk = if a.crossing && a.hurry > 0. { 2.62 } else { a.cruise };
        let (dx, dz) = (p.dx * a.dir, p.dz * a.dir);
        let at_zebra = p.kind == PathKind::Zebra && !a.entry && !a.crossing;
        let (mut wait, mut avoid, mut detour, mut nearest) = (at_zebra && a.hurry > 0., 0f64, f64::INFINITY, f64::INFINITY);
        let crossing_speed = walk.max(1.46);
        if at_zebra && !wait && let Some(axis) = p.signal {
            wait = light_phase(w.clock, axis) != Phase::Red || light_phase(w.clock + p.length / crossing_speed + 0.72, axis) != Phase::Red;
        }
        if w.horn && d2(me, w.eye()) < 22. * 22. && (a.fig.y - s.y).abs() < 3.5 {
            a.gaze = heading(me, w.eye()); a.watch = 1.45;
            a.warned = 2.4;
            if d2(me, w.eye()) < 7. * 7. { a.alarm(0.62) }
        }
        for k in 0..self.vehicles.at(me.x, me.z).len() {
            let c = self.pool[self.vehicles.at(me.x, me.z)[k] as usize];
            if (c.y - a.fig.y).abs() > 3.2 { continue }
            let moving = c.vx * c.vx + c.vz * c.vz > 0.7;
            if at_zebra {
                let hit = time_to_car(&c, me, dx * crossing_speed, dz * crossing_speed, 0.71);
                let time = p.length / crossing_speed + 0.35;
                if hit < if moving { time.min(3.15) } else { time } { wait = true }
            }
            // They get out of the taxi's way once it asks, and not before.
            if c.taxi && a.warned > 0. && a.run <= 0. {
                let (x, z) = (me.x - c.x, me.z - c.z);
                let (ahead, side) = (x * c.dx + z * c.dz, z * c.dx - x * c.dz);
                if if moving { time_to_car(&c, me, 0., 0., 0.6) < 2.6 } else { ahead > 0. && ahead < 11. && side.abs() < c.width + 0.6 } {
                    // Whoever is crossing carries on to the far side.
                    let across = dz * c.dx - dx * c.dz;
                    flee(a, &c, if a.crossing && across.abs() > 0.5 { across } else { side });
                    continue;
                }
            }
            if c.taxi && moving && a.run <= 0. && a.nerve <= 0. && hypot(c.vx, c.vz) > 3. {
                // Some notice sooner than others, and some not at all.
                let limit = 0.72 + 0.36 * (a.fig.look.seed * 0.618 % 1.);
                if time_to_car(&c, me, a.fig.pace * sin(a.fig.heading), -a.fig.pace * cos(a.fig.heading), 0.42) < limit {
                    a.nerve = 3.5;
                    a.gaze = heading(me, XZ { x: c.x, z: c.z }); a.watch = 1.3; a.alarm(0.75);
                    if self.rng.next() < self.reflexes && self.dodge(a, &c, w) { return }
                }
            }
            if !moving {
                if a.crossing && a.run <= 0. {
                    // The driver might stop over the stripes after the crossing
                    // starts. Project their box onto the crosswalk, then keep the
                    // selected side until our shoulders are past the far corner.
                    let (cos, sin) = ((p.dx * c.dx + p.dz * c.dz).abs(), (p.dx * c.dz - p.dz * c.dx).abs());
                    let half = c.length * cos + c.width * sin;
                    let front = (c.x - me.x) * dx + (c.z - me.z) * dz;
                    if front < -half - 0.46 || front > half + 2.85 || front > nearest { continue }
                    let reach = c.length * sin + c.width * cos + 0.53;
                    let middle = p.offset(c.x, c.z);
                    if (middle - a.lane).abs() > reach { continue }
                    let current = p.offset(me.x, me.z);
                    let side = if middle < current { 1. } else { -1. };
                    let (close, far) = (middle + reach * side, middle - reach * side);
                    // If even the shorter way round would take us several metres
                    // off the crossing (e.g. a bus), return to the starting curb.
                    // Keep signalling a crossing pedestrian to traffic until clear.
                    if close.abs() > CROSSING_LIMIT && far.abs() > CROSSING_LIMIT && front > half + 0.12 {
                        a.dir = -a.dir; a.turn = 0.34; a.avoid = 0.; a.stop = false; a.scan = 0.12;
                        return;
                    }
                    detour = if close.abs() <= CROSSING_LIMIT { close } else { far };
                    nearest = front;
                } else if time_to_car(&c, me, dx * walk, dz * walk, 0.45) < 1.3 && a.run <= 0. {
                    let side = (c.z - me.z) * dx - (c.x - me.x) * dz;
                    avoid = (if side < 0. { 1. } else { -1. }) * a.dir * 1.15;
                }
                continue;
            }
            if !c.taxi && time_to_car(&c, me, 0., 0., 0.46) < 1.5 {
                flee(a, &c, (me.z - c.z) * c.dx - (me.x - c.x) * c.dz);
            } else if !at_zebra && time_to_car(&c, me, dx * walk, dz * walk, 0.63) < 0.82 {
                wait = true;
            }
        }
        if at_zebra && !wait && a.run <= 0. { a.crossing = true }
        for &k in self.neighbors.at(me.x, me.z) {
            let b = self.neighbour(k);
            if b.id == a.fig.id || Some(b.id) == a.friend || (b.y - a.fig.y).abs() > 1.6 { continue }
            if a.fig.party != 0 && self.find(b.id).is_some_and(|i| self.walkers[i].fig.party == a.fig.party) { continue }
            let (x, z) = (b.x - me.x, b.z - me.z);
            let (front, side) = (x * dx + z * dz, z * dx - x * dz);
            if front < -0.21 || front > 2.12 || side.abs() > 0.84 { continue }
            let pass = if side > 0.12 { -1. } else { 1. };
            let gap = pass * a.dir * clamp(1.28 - side.abs() * 0.75 - front * 0.15, 0.46, 1.2);
            if gap.abs() > avoid.abs() { avoid = gap }
        }
        a.avoid = if detour.is_finite() { clamp(detour, -CROSSING_LIMIT, CROSSING_LIMIT) - a.lane } else { clamp(avoid, -0.94 - a.lane, 0.94 - a.lane) };
        a.stop = wait;
        a.scan = 0.088 + self.rng.next() * 0.066;
    }
    /// Leap or dive to the side of a car that is about to hit them. False if there is nowhere to go.
    fn dodge(&mut self, a: &mut Walker, c: &Car, w: World) -> bool {
        let (x, z) = (a.fig.x, a.fig.z);
        let side = (z - c.z) * c.dx - (x - c.x) * c.dz;
        let near = if side < 0. { -1. } else { 1. };
        let fast = hypot(c.vx, c.vz) > 7.;
        let mut roll = self.rng.next() < if fast { 0.6 } else { 0.3 };
        a.recover = 3.4;
        // Off the kerb will do as well, if that is where the space is.
        let strayed = a.astray;
        a.astray = !a.crossing;
        let open = |s: f64, roll: bool| {
            let reach = dodge_reach(roll);
            [0.5, 1.].iter().all(|k| self.room(a, w, x - c.dz * s * reach * k, z + c.dx * s * reach * k, true))
        };
        // The nearer side of the car, unless they stand about in the middle of it.
        let mut s = near;
        if !open(s, roll) {
            if open(s, false) { roll = false }
            else if side.abs() < 0.4 && open(-s, roll) { s = -s }
            else { a.astray = strayed; return false }
        }
        a.fig.dodge = Some(Dodge { roll, age: 0., dx: -c.dz * s, dz: c.dx * s, speed: 0. });
        a.fig.alarm = 1.;
        self.part(a);
        a.stop = false;
        a.run = 0.; a.fig.lean = 0.; a.fig.slope = 0.; a.hurry = 0.; a.warned = 0.; a.avoid = 0.; a.blocked = 0.; a.idle = 0.;
        true
    }
    /// Knock someone down, thrown clear to the side of the bumper they were hit by.
    fn fell(&mut self, a: &mut Walker, vx: f64, vz: f64, side: f64) {
        let full = hypot(vx, vz);
        let speed = if full != 0. { full } else { 1. };
        let k = (17. / speed).min(1.);
        let out = (0.35 + 0.1 * speed.min(17.)) * 1.7 * if side < 0. { -1. } else { 1. };
        let f = &mut a.fig;
        f.fall = Some(fling(f.x, f.y, f.z, f.heading, vx * k - vz / speed * out, vz * k + vx / speed * out));
        self.struck += 1;
        self.fallen.push(Fallen { id: f.id, x: f.x, z: f.z, female: f.look.female, seed: f.look.seed });
        self.part(a);
        a.crossing = false; a.stop = false;
        a.fig.dodge = None;
        a.run = 0.; a.fig.pace = 0.; a.fig.lean = 0.; a.fig.slope = 0.; a.hurry = 0.; a.warned = 0.; a.avoid = 0.; a.blocked = 0.;
        a.fig.alarm = 1.; a.idle = 1.3;
        for b in &mut self.walkers {
            if b.fig.id == a.fig.id || b.fig.fall.is_some() || d2(a.at(), b.at()) > 11. * 11. { continue }
            b.gaze = heading(b.at(), a.at()); b.watch = 3.; b.alarm(0.6);
        }
    }
    fn room(&self, a: &Walker, w: World, x: f64, z: f64, alarm: bool) -> bool {
        let me = a.at();
        if !alarm && self.reserved(x, z) && !self.reserved(me.x, me.z) { return false }
        let cross = a.astray || a.p.kind == PathKind::Zebra && a.crossing;
        // Someone who came to rest against a bollard or a wall may step out of it.
        if !self.routes.clear(w.roads, w.town, x, z, Room { cross, r: 0.26, grass: a.recover > 0. })
            && !(a.astray && !self.routes.clear(w.roads, w.town, me.x, me.z, Room { cross, r: 0.26, grass: true })) { return false }
        for &c in self.vehicles.at(x, z) {
            let c = &self.pool[c as usize];
            if (c.y - a.fig.y).abs() < 2.4 && car_at(c, x, z, 0.26) && !(alarm && car_at(c, me.x, me.z, 0.28)) { return false }
        }
        for &k in self.neighbors.at(x, z) {
            let b = self.neighbour(k);
            if b.id == a.fig.id || (b.y - a.fig.y).abs() > 1.7 { continue }
            let d = sq(x - b.x) + sq(z - b.z);
            if d < 0.51 * 0.51 && d < d2(me, XZ { x: b.x, z: b.z }) { return false }
        }
        true
    }
    /// Handle a vehicle suddenly changing direction or mounting the pavement.
    /// Push clear along the shortest unobstructed axis, then let steering take over.
    fn separate(&self, a: &mut Walker, c: &Car, w: World) {
        let (dx, dz) = (a.fig.x - c.x, a.fig.z - c.z);
        let (forward, side) = (dx * c.dx + dz * c.dz, dz * c.dx - dx * c.dz);
        let (u, v) = (c.length + 0.29, c.width + 0.29);
        let mut tries = [(v - side, -c.dz, c.dx), (v + side, c.dz, -c.dx), (u - forward, c.dx, c.dz), (u + forward, -c.dx, -c.dz)];
        tries.sort_by(|a, b| a.0.total_cmp(&b.0));
        a.recover = 3.4;
        for (d, dx, dz) in tries {
            let (x, z) = (a.fig.x + dx * d, a.fig.z + dz * d);
            if !self.room(a, w, x, z, false) { continue }
            a.fig.x = x; a.fig.z = z; a.run = 0.39; a.fig.alarm = 1.;
            a.escape_x = dx; a.escape_z = dz;
            return;
        }
    }

    fn step(&mut self, a: &mut Walker, w: World) {
        let World { roads, town, taxi: s, dt, clock, .. } = w;
        let still = Situation { standing: true, waiting: false, friend: None };
        if let Some(mut fall) = a.fig.fall {
            sprawl(&mut fall, dt, roads, town, w.bodies, Some(Taxi { state: s, cab: &self.cab }), None);
            follow(&mut a.fig, &fall, dt, s);
            a.fig.fall = Some(fall);
            // Up again, they stare at the driver for a moment and walk off.
            if fall.up == 1. {
                a.idle -= dt;
                if a.idle <= 0. {
                    a.fig.fall = None;
                    a.entry = true; a.astray = true;
                    a.fig.alarm = 0.; a.turn = 0.; a.scan = 0.; a.idle = 0.;
                }
            }
            return act(&mut a.fig, dt, clock, still);
        }
        let p = a.p;
        let zebra = p.kind == PathKind::Zebra;
        // The list of cars here is the one of the place where the step began.
        let (x0, z0) = (a.fig.x, a.fig.z);
        for k in 0..self.vehicles.at(x0, z0).len() {
            let c = self.pool[self.vehicles.at(x0, z0)[k] as usize];
            let (x, z) = (a.fig.x, a.fig.z);
            if (c.y - a.fig.y).abs() >= 2.4 || !car_at(&c, x, z, 0.16) { continue }
            if !c.taxi || hypot(c.vx, c.vz) < KNOCK { if a.fig.dodge.is_none() { self.separate(a, &c, w) } }
            else if car_at(&c, x, z, -0.06) {
                // A wing or a tail swept over them without a proper blow.
                return self.fell(a, c.vx, c.vz, (z - c.z) * c.dx - (x - c.x) * c.dz);
            }
        }
        a.nerve -= dt;
        if let Some(mut d) = a.fig.dodge {
            let from = reach_at(d.roll, d.age);
            d.age += dt;
            let step = reach_at(d.roll, d.age) - from;
            let (x, z) = (a.fig.x + d.dx * step, a.fig.z + d.dz * step);
            let free = self.room(a, w, x, z, true);
            if free { a.fig.x = x; a.fig.z = z }
            d.speed = if free && dt > 0. { step / dt } else { 0. };
            a.fig.dodge = Some(d);
            a.fig.pace = (a.fig.pace - dt * 8.).max(0.);
            a.fig.heading += clamp(delta(a.fig.heading, atan2(d.dx, -d.dz)), -dt * 16., dt * 16.);
            let y = roads.ground(a.fig.x, a.fig.z, a.fig.y).y + 0.007;
            a.fig.y += clamp(y - a.fig.y, -dt * 1.6, dt * 1.6);
            a.fig.head_turn *= exp(-dt * 9.);
            if d.age >= dodge_time(d.roll) {
                a.fig.dodge = None;
                a.watch = 1.8; a.gaze = heading(a.at(), w.eye()); a.fig.alarm = 0.6; a.scan = 0.; a.turn = 0.;
                // Whoever was on a crossing hurries over it. Anyone else gets their breath back and returns to the pavement.
                if !a.crossing { a.entry = true; a.astray = true; a.idle = 0.5 + self.rng.next() }
            }
            return act(&mut a.fig, dt, clock, still);
        }
        let (t, lat) = (p.along(a.fig.x, a.fig.z), p.offset(a.fig.x, a.fig.z));
        let remaining = if a.dir > 0. { p.length - t } else { t };
        let start = if a.dir > 0. { 0. } else { p.length };
        a.run -= dt; a.turn -= dt; a.scan -= dt; a.idle -= dt; a.watch -= dt; a.pause -= dt; a.recover -= dt; a.warned -= dt;
        if a.astray {
            a.recover = 1.;
            if !a.entry && self.routes.clear(roads, town, a.fig.x, a.fig.z, Room { cross: false, r: 0.26, grass: false }) { a.astray = false }
        }
        a.fig.alarm = (a.fig.alarm - dt * 0.81).max(0.);
        a.hurry = (a.hurry - dt).max(0.);
        // Walkers already on the stripes hurry to the far kerb. Those at the
        // edge wait a moment before stepping out, even with a green signal.
        if w.flash && (a.fig.y - s.y).abs() < 2.6 {
            let (x, z, c, f) = (a.fig.x - s.x, a.fig.z - s.z, cos(s.heading), sin(s.heading));
            let ahead = x * f - z * c;
            if ahead > 1. && ahead < 34. && (x * c + z * f).abs() < 2.4 + 0.215 * ahead {
                a.gaze = heading(a.at(), w.eye()); a.watch = 1.32; a.warned = 2.4;
                if zebra {
                    a.hurry = if a.crossing { 2.65 } else { 1.28 };
                    if a.crossing { a.idle = 0.; a.alarm(0.58) }
                }
            }
        }
        if a.scan <= 0. || w.horn || w.flash { self.consider(a, w) }
        if a.fig.dodge.is_some() { return }
        if a.pause <= 0. && !zebra && a.friend.is_none() {
            a.idle = 0.7 + self.rng.next() * 4.; a.pause = 22. + self.rng.next() * 43.;
        }
        // A couple walking together sometimes stops to finish the story.
        if let Some(f) = a.friend.and_then(|id| self.find(id)) && a.pause <= 0. && !zebra && !a.entry && a.run <= 0. {
            let friend = &mut self.walkers[f];
            if friend.p.id == p.id && !friend.entry && friend.run <= 0. && d2(a.at(), friend.at()) < 1.7 * 1.7 {
                a.idle = 6. + self.rng.next() * 13.; friend.idle = a.idle;
            }
            a.pause = 26. + self.rng.next() * 40.; friend.pause = a.pause;
        }
        // The third of a party walks a step behind, and stops when the others do.
        let third = w.lively && self.friend(a).is_some_and(|f| f.friend != Some(a.fig.id));
        if third { a.pause = a.pause.max(1.); if let Some(f) = self.friend(a) && f.idle > 0. && a.idle <= 0. && f.p.id == p.id { a.idle = f.idle } }
        if w.lively && w.rain > 0.3 { a.idle = a.idle.min(1.4); a.pause = a.pause.max(1.) }
        let friend = self.friend(a).map(|f| f.at());
        let alarm = a.run > 0.;
        // Under one umbrella friends walk shoulder to shoulder.
        let lane = a.lane * if w.lively && w.rain > 0.3 && a.fig.party != 0 { 0.78 } else { 1. } + a.avoid;
        let mut target = drive_vec(&p, a.dir);
        if alarm {
            target = atan2(a.escape_x, -a.escape_z);
        } else if a.entry {
            let point = p.at(if zebra { start } else { clamp(t, 0., p.length) }, lane);
            if d2(point, a.at()) < 0.31 * 0.31 { a.entry = false } else { target = heading(a.at(), point) }
        } else {
            target += a.dir * clamp((lane - lat) * 0.74, -0.91, 0.91);
        }
        if a.idle > 0. && !alarm && let Some(f) = friend { target = heading(a.at(), f) }
        let turning = delta(a.fig.heading, target);
        let rate = if alarm { 10. } else { 4.85 };
        a.fig.heading += clamp(turning, -dt * rate, dt * rate);
        let waiting = a.stop || a.idle > 0. || a.turn > 0. || turning.abs() > 1.12 || (zebra && !a.entry && !a.crossing);
        let mut speed = if alarm { 3.36 } else if waiting { 0. }
            else if zebra { a.cruise.max(if a.crossing && a.hurry > 0. { 2.62 } else { 1.46 }) } else { a.cruise };
        if w.lively && !alarm && a.hurry <= 0. { speed *= 1. + w.rain * if a.fig.look.elder { 0.06 } else { 0.1 + 0.14 * (a.fig.look.seed * 0.618 % 1.) } }
        if speed > 0. && !alarm && let Some(f) = friend {
            let gap = (f.x - a.fig.x) * p.dx * a.dir + (f.z - a.fig.z) * p.dz * a.dir - if !third { 0. } else if w.rain > 0.3 { 1.25 } else { 0.95 };
            speed *= clamp(1. + 0.42 * gap, 0.4, 1.16);
        }
        let mut pace = a.fig.pace + clamp(speed - a.fig.pace, -dt * 6., dt * if alarm { 14. } else { 3.1 });
        if !alarm && (a.stop || zebra && !a.entry && !a.crossing) { pace = 0. }
        if !a.entry && remaining < 0.29 && !alarm && !a.crossing && zebra { pace = 0. }
        let (fx, fz) = if alarm { (a.escape_x, a.escape_z) } else { (sin(a.fig.heading), -cos(a.fig.heading)) };
        let mut advance = pace * dt;
        let (mut x, mut z) = (a.fig.x + advance * fx, a.fig.z + advance * fz);
        let mut clear = true;
        if advance > 0.0001 {
            clear = self.room(a, w, x, z, alarm);
            if !clear {
                // At a pinch point take a short side step. Stay inside the usable strip.
                let side = if (if a.avoid != 0. { a.avoid } else { -lat }) * a.dir < 0. { -1. } else { 1. };
                for angle in [0.98, -0.98, 1.56, -1.56] {
                    let next = a.fig.heading + angle * side;
                    let (nx, nz) = (a.fig.x + sin(next) * advance, a.fig.z - cos(next) * advance);
                    if !alarm && p.offset(nx, nz).abs() > (if a.crossing { CROSSING_LIMIT } else { 1.38 }).max(lat.abs()) { continue }
                    if !self.room(a, w, nx, nz, alarm) { continue }
                    x = nx; z = nz; clear = true;
                    break;
                }
            }
        }
        if !clear {
            advance = 0.; pace = 0.;
            a.blocked += dt;
            if a.blocked > 0.57 && !a.crossing && !alarm { return self.switch_path(a, w, true) }
        } else if advance > 0. {
            let progress = ((x - a.fig.x) * p.dx + (z - a.fig.z) * p.dz) * a.dir;
            a.fig.x = x; a.fig.z = z;
            if progress < 0.08 * advance && !a.entry && !alarm { a.blocked += dt } else { a.blocked = 0. }
            a.fig.phase = (a.fig.phase + advance / a.fig.look.stride) % 1.;
            if a.blocked > 1.12 && !a.crossing { return self.switch_path(a, w, true) }
        }
        let _ = advance;
        if a.crossing && a.blocked > 2.6 && !alarm {
            // Other people or fixed street furniture can close both gaps.
            a.dir = -a.dir; a.turn = 0.34; a.avoid = 0.; a.blocked = 0.; a.scan = 0.;
        }
        a.fig.pace = pace;
        if !a.entry && remaining < 0.26 && !alarm && (!zebra || a.crossing) { self.switch_path(a, w, false) }
        let h = &roads.land;
        let y = h.at(a.fig.x, a.fig.z);
        a.fig.y = if zebra || a.astray { roads.ground(a.fig.x, a.fig.z, y).y } else { y + CURB } + 0.007;
        a.fig.slope = clamp(h.at(a.fig.x + fx * 0.5, a.fig.z + fz * 0.5) - h.at(a.fig.x - fx * 0.5, a.fig.z - fz * 0.5), -0.16, 0.16);
        a.fig.lean += dt * 5.5 * (clamp(-turning * 0.12, -0.105, 0.105) - a.fig.lean);
        let seed = a.fig.look.seed;
        // They may have parted on the way to the next path.
        let friend = self.friend(a).map(|f| (f.at(), f.fig.look.clone()));
        let attention = if a.watch > 0. { delta(a.fig.heading, a.gaze) }
            else if zebra && waiting { 0.9 * sin(clock * 2.46 + seed) }
            else if let Some((f, _)) = &friend && sin(0.9 * clock + seed) > 0.27 { delta(a.fig.heading, heading(a.at(), *f)) }
            else { 0.16 * sin(clock * 1.67 + seed) + 0.44 * sin(clock * 0.61 + seed).max(0.).powf(6.) };
        a.fig.head_turn += clamp(clamp(attention, -1.16, 1.16) - a.fig.head_turn, -dt * 2.65, dt * 2.65);
        let friend = friend.map(|(f, look): (XZ, Arc<Look>)| Friend { seed: look.seed, x: f.x });
        act(&mut a.fig, dt, clock, Situation { standing: pace < 0.1, waiting: waiting && !a.crossing, friend });
    }

    /// One frame. `cars` is everything of traffic, in the same order each time.
    #[allow(clippy::too_many_arguments)]
    pub fn update<'a, I>(&mut self, dt: f64, roads: &Roads, town: &dyn Town, s: &VehicleState, cars: I, clock: f64, horn: bool, flash: bool)
    where I: IntoIterator<Item = &'a FleetCar>, I::IntoIter: Clone {
        let cars = cars.into_iter();
        let dt = clamp(dt, 0., 0.095);
        self.riders.update(cars.clone(), dt, s, horn, flash, &self.glances, &mut self.fallen);
        if self.density <= 0. { self.warm = true; return }
        self.refresh -= dt; self.scan -= dt;
        let eye = XZ { x: s.x, z: s.z };
        let target = round(clamp(self.density * 88., 0., 152.));
        let refill = self.warm || self.refresh <= 0. || target != self.population;
        self.index_cars(s, cars.clone());
        if refill || self.scan <= 0. || horn || flash {
            self.neighbors.clear();
            self.near.clear();
            for a in &self.walkers {
                let (id, x, y, z) = (a.fig.id, a.fig.x, a.fig.y, a.fig.z);
                self.neighbors.insert(self.near.len() as u32, x, z, x, z, 2.4);
                self.near.push(Near { id, x, y, z });
            }
            self.scan = 0.07;
        }
        if refill {
            self.routes.refresh(roads, town, eye, false);
            for i in (0..self.walkers.len()).rev() {
                if d2(self.walkers[i].at(), eye) < 191. * 191. && (i as f64) < target { continue }
                let mut a = self.walkers.remove(i);
                self.part(&mut a);
            }
            self.seed(roads, town, s, target as usize);
            self.population = target; self.warm = false; self.refresh = 0.84;
        }
        let mut bodies = std::mem::take(&mut self.bodies);
        bodies.clear();
        if self.walkers.iter().any(|a| a.fig.fall.is_some()) { bodies.extend(cars.map(MovingShape::of)) }
        let w = World { roads, town, taxi: s, bodies: &bodies, dt, clock, horn, flash, lively: self.lively, rain: self.rain };
        for i in 0..self.walkers.len() {
            let mut a = self.take(i);
            self.step(&mut a, w);
            self.walkers[i] = a;
        }
        self.bodies = bodies;
    }
}
fn flee(a: &mut Walker, c: &Car, side: f64) {
    let s = if side < 0. { -1. } else { 1. };
    a.run = 0.54; a.fig.alarm = 1.; a.recover = 3.4;
    a.escape_x = -c.dz * s; a.escape_z = c.dx * s;
    a.watch = 1.1; a.gaze = atan2(c.x - a.fig.x, a.fig.z - c.z);
}
