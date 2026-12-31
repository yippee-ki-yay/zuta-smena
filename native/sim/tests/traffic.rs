//! Traffic against the web game's: golden/traffic.mts ran it around a scripted
//! taxi and wrote down every car twice a second. The same script must bring the
//! same cars to the same places, for as long as rounding allows.
use base64::decode;
use serde::Deserialize;
use std::{alloc::{GlobalAlloc, Layout, System}, cell::Cell, collections::{HashMap, HashSet}, io::Read, path::PathBuf, sync::{Arc, LazyLock}, time::{Duration, Instant}};
use zuta_sim::car::types::{Impact, VehicleState};
use zuta_sim::fleet::{DIMENSIONS, FleetCar};
use zuta_sim::gap::{MovingShape, Pedestrian, separation};
use zuta_sim::roads::{Buckets, Roads, js::Random};
use zuta_sim::signals::{Phase, light_phase};
use zuta_sim::town::{Town, Walk};
use zuta_sim::traffic::{Answer, Course, HonkKind, Lanes, Manner, Rng, Signals, Traffic, car_id, collider_id, parking};
use zuta_sim::tumble::Thrown;
use zuta_sim::{Collider, Movable, Shape, Surface};

/// Metres, radians and m/s. The recording is rounded to 0.1 mm.
const CLOSE: f64 = 1e-3;

#[derive(Deserialize)]
struct Script {
    name: String,
    /// Paving everywhere and nothing built.
    bare: bool,
    start: [f64; 7], frames: Vec<f64>, density: f64,
    /// x, y, z, heading, vx, vz and speed of every frame, or once for all.
    taxi: Vec<[f64; 7]>,
    count: usize,
    /// Where someone walks from (with the height) and to, heading, pace, share of the way a second and at the start.
    crowd: Vec<[f64; 9]>,
    /// First and last frame, x, y, z and heading of someone on the ground.
    lying: Vec<[f64; 6]>,
    /// Frame, then horn 1, flash 2, waiting 4, beacon 8 from there on.
    asks: Vec<(usize, u8)>,
    /// Frame, car, vx, vz, spin, energy, speed and impulse.
    hits: Vec<(usize, i64, f64, f64, f64, f64, f64, f64)>,
    rows: Vec<Row>,
    said: Vec<(usize, usize, i64)>, horns: Vec<(usize, usize, i64)>,
}
/// Frame, cars, colliders near the taxi, new cars, cars gone, and those that move.
#[derive(Deserialize)]
struct Row(usize, usize, usize, Vec<(i64, usize, u32, f64, f64, f64, f64, f64, f64, f64)>, Vec<i64>, Vec<Vec<f64>>);
#[derive(Deserialize)]
struct Tables { parking: [Vec<[f64; 3]>; 4], stops: Vec<[f64; 3]> }
#[derive(Deserialize)]
struct Golden { ground: HashMap<String, String>, walls: HashMap<String, Vec<Vec<Option<f64>>>>, tables: Tables, scenes: Vec<Script> }
fn here() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
static GOLDEN: LazyLock<Golden> = LazyLock::new(|| {
    let file = std::env::var("TRAFFIC_GOLDEN").map_or(here().join("golden/traffic.json.gz"), PathBuf::from);
    let raw = std::fs::read(file).expect("run golden/traffic.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
});

mod base64 {
    pub fn decode(text: &str) -> Vec<u8> {
        let digit = |c: u8| match c { b'A'..=b'Z' => c - b'A', b'a'..=b'z' => c - b'a' + 26, b'0'..=b'9' => c - b'0' + 52, b'+' => 62, _ => 63 } as u32;
        text.trim_end_matches('=').as_bytes().chunks(4).flat_map(|c| {
            let n = c.iter().fold(0, |n, d| n << 6 | digit(*d)) << (6 * (4 - c.len()));
            (0..c.len() - 1).map(move |k| (n >> (16 - 8 * k)) as u8)
        }).collect()
    }
}

struct Tile { x: f64, z: f64, samples: Vec<u8>, walls: Vec<Collider>, near: Buckets<usize> }
struct Place { tiles: Vec<Tile> }
impl Place {
    fn new() -> Self {
        let mut keys: Vec<&String> = GOLDEN.ground.keys().collect();
        keys.sort();
        let mut id = 0;
        let tiles = keys.into_iter().map(|key| {
            let (x, z) = key.split_once('_').unwrap();
            let mut near = Buckets::new(28.);
            let walls = GOLDEN.walls[key].iter().enumerate().map(|(i, w)| {
                let n = |k: usize| w[k].unwrap();
                let at = |x, z| Movable { x, z, mass: None, snap: None, bounce: None, vx: 0., vz: 0., spin: 0. };
                let shape = match n(0) as u8 {
                    0 => { near.insert(i, n(3), n(4), n(5), n(6), 1.); Shape::Wall { x1: n(3), z1: n(4), x2: n(5), z2: n(6), thickness: w[7] } }
                    1 => { near.insert(i, n(3), n(4), n(3), n(4), n(5).max(1.)); Shape::Pole { at: at(n(3), n(4)), radius: n(5), bed: None } }
                    _ => { near.insert(i, n(3), n(4), n(3), n(4), n(5).max(n(6))); Shape::Box { at: at(n(3), n(4)), width: n(5), length: n(6), heading: n(7) } }
                };
                id += 1;
                Collider { id, y: n(1), height: n(2), shape }
            }).collect();
            Tile { x: x.parse::<f64>().unwrap() * 512., z: z.parse::<f64>().unwrap() * 512., samples: decode(&GOLDEN.ground[key]), walls, near }
        }).collect();
        Place { tiles }
    }
}
impl Town for Place {
    fn sample(&self, x: f64, z: f64) -> Option<u8> {
        let t = self.tiles.iter().find(|t| x >= t.x && x < t.x + 512. && z >= t.z && z < t.z + 512.)?;
        Some(t.samples[(z - t.z) as usize * 512 + (x - t.x) as usize])
    }
    fn obstacles(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) {
        for t in &self.tiles {
            if (x - t.x - 256.).abs() > r + 425. || (z - t.z - 256.).abs() > r + 425. { continue }
            out.extend(t.near.within(x, z, r).into_iter().map(|i| t.walls[i].clone()));
        }
    }
    fn walks(&self) -> &[Walk] { &[] }
}
static TOWN: LazyLock<Place> = LazyLock::new(Place::new);
/// Where nothing is baked.
struct Bare;
impl Town for Bare {
    fn sample(&self, _: f64, _: f64) -> Option<u8> { Some(1) }
    fn obstacles(&self, _: f64, _: f64, _: f64, _: &mut Vec<Collider>) {}
    fn walks(&self) -> &[Walk] { &[] }
}
static ROADS: LazyLock<Roads> = LazyLock::new(|| {
    let mut roads = Roads::load_for_driving(&here().join("../../public")).unwrap();
    roads.cover = Some(Box::new(|x, z| Some(match TOWN.sample(x, z)? { 3 => Surface::Water, 2 | 5 => Surface::Grass, _ => Surface::Paving })));
    roads
});

fn taxi(p: &[f64; 7]) -> VehicleState { VehicleState { x: p[0], y: p[1], z: p[2], heading: p[3], vx: p[4], vz: p[5], speed: p[6], ..Default::default() } }
fn people(d: &Script, clock: f64, frame: usize) -> Vec<Pedestrian> {
    let mut all: Vec<Pedestrian> = d.crowd.iter().map(|&[ax, y, az, bx, bz, heading, pace, rate, phase]| {
        let u = (clock * rate + phase) % 1.;
        Pedestrian { x: ax + (bx - ax) * u, y, z: az + (bz - az) * u, heading, pace, crossing: true, fall: None }
    }).collect();
    all.extend(d.lying.iter().filter(|l| (l[0] as usize..l[1] as usize).contains(&frame)).map(|&[_, _, x, y, z, heading]| Pedestrian {
        x, y, z, heading, pace: 0., crossing: false, fall: Some(Thrown { x, y, z, heading, pitch: 1.5, flat: 1., age: 1., ..Default::default() }),
    }));
    all
}
/// Run a scene and look at the traffic after every frame, with the reply.
fn play(d: &Script, mut look: impl FnMut(usize, &Traffic, &VehicleState, Option<(usize, i64)>)) -> Duration {
    let (roads, town): (&Roads, &dyn Town) = (&ROADS, if d.bare { &Bare } else { &*TOWN });
    let mut t = Traffic::new();
    t.density = d.density;
    t.reset(roads, town, &taxi(&d.start));
    look(0, &t, &taxi(&d.start), None);
    let mut spent = Duration::ZERO;
    let mut bits = 0;
    for frame in 1..=d.count {
        let s = taxi(d.taxi.get(frame - 1).unwrap_or(&d.taxi[0]));
        let events: Vec<Impact> = d.hits.iter().filter(|h| h.0 == frame).map(|&(_, id, vx, vz, spin, energy, speed, impulse)| Impact {
            id: Some(collider_id(id)), x: 0., y: 0., z: 0., local_x: 0., local_z: 0., energy, speed, impulse, vx, vz, spin, wheel: false,
        }).collect();
        if let Some(a) = d.asks.iter().find(|a| a.0 == frame) { bits = a.1 }
        let crowd = people(d, t.clock, frame);
        let at = Instant::now();
        t.impacts(&events);
        let signals = Signals { horn: bits & 1 != 0, flash: bits & 2 != 0, waiting: bits & 4 != 0, beacon: bits & 8 != 0 };
        let reply = t.update(d.frames[(frame - 1) % d.frames.len()], roads, town, &s, &crowd, signals);
        spent += at.elapsed();
        look(frame, &t, &s, reply.map(|r| ([Answer::Left, Answer::Right, Answer::Go, Answer::Retort].iter().position(|k| *k == r.kind).unwrap(), r.id)));
    }
    spent
}

/// Where the port and the recording part: seconds, and what differs.
struct Parting { at: f64, what: String }
fn compare(d: &Script) -> (Option<Parting>, Vec<(f64, f64)>) {
    let (mut parted, mut worst, mut row) = (None, vec![], 0);
    let mut known: Vec<i64> = vec![];
    let (mut said, mut horns) = (d.said.iter().peekable(), d.horns.iter().peekable());
    play(d, |frame, t, taxi, reply| {
        if parted.is_some() { return }
        let mut off = |what: String| if parted.is_none() { parted = Some(Parting { at: t.clock, what }) };
        if let Some((kind, id)) = reply && said.next() != Some(&(frame, kind, id)) { off(format!("reply {kind} of {id}")) }
        for h in &t.honks {
            let kind = [HonkKind::Tap, HonkKind::Double, HonkKind::Long].iter().position(|k| *k == h.kind).unwrap();
            if horns.next() != Some(&(frame, kind, h.id)) { off(format!("horn {kind} of {}", h.id)) }
        }
        // Or one that the port never made.
        for (name, next) in [("reply", said.peek()), ("horn", horns.peek())] {
            if let Some(n) = next && n.0 <= frame { off(format!("no {name} {} of {}", n.1, n.2)) }
        }
        if row >= d.rows.len() || d.rows[row].0 != frame { return }
        let Row(_, count, boxes, born, gone, moving) = &d.rows[row];
        row += 1;
        let (cars, minds) = (t.cars(), t.minds());
        let mut out = vec![];
        t.colliders(taxi.x, taxi.z, 30., &mut out);
        let new: Vec<usize> = (0..cars.len()).filter(|i| !known.contains(&cars[*i].id)).collect();
        let mut left = vec![];
        known.retain(|id| { let stays = cars.iter().any(|a| a.id == *id); if !stays { left.push(*id) } stays });
        known.extend(new.iter().map(|i| cars[*i].id));
        if left.len() != gone.len() || left.iter().any(|id| !gone.contains(id)) { off(format!("gone {left:?} for {gone:?}")) }
        let ids: Vec<i64> = new.iter().map(|i| cars[*i].id).collect();
        let want: Vec<i64> = born.iter().map(|b| b.0).collect();
        if ids != want { off(format!("new {ids:?} for {want:?}")); return }
        let mut most = (0f64, String::new());
        let mut near = |id: i64, name: &str, a: f64, b: f64| if !most.0.is_nan() && !((a - b).abs() <= most.0) { most = ((a - b).abs(), format!("{name} of {id}: {a} for {b}")) };
        for (&i, b) in new.iter().zip(born) {
            let a = &cars[i];
            if (a.kind, a.color) != (b.1, b.2) { off(format!("car {} is a {} in {:x}", a.id, a.kind, a.color)) }
            for (name, a, b) in [("pace", minds[i].pace, b.3), ("x", a.x, b.4), ("y", a.y, b.5), ("z", a.z, b.6), ("heading", a.heading, b.7), ("pitch", a.pitch, b.8), ("roll", a.roll, b.9)] {
                near(cars[i].id, name, a, b);
            }
        }
        let live: Vec<usize> = (0..cars.len()).filter(|i| !cars[*i].parked || minds[*i].crashed).collect();
        if (cars.len(), out.len(), live.len()) != (*count, *boxes, moving.len()) { off(format!("{} cars, {} boxes, {} moving for {count}, {boxes}, {}", cars.len(), out.len(), live.len(), moving.len())); return }
        for (&i, b) in live.iter().zip(moving) {
            let (a, m) = (&cars[i], &minds[i]);
            let flags = a.braking as i64 | (a.parked as i64) << 1 | (a.fall.is_some() as i64) << 2 | (a.blinking as i64) << 3 | (a.warning as i64) << 4
                | (a.indicator as i64 + 1) << 5 | (m.crashed as i64) << 7 | (m.route.is_some() as i64) << 8;
            if (a.id, flags) != (b[0] as i64, b[1] as i64) { off(format!("car {} with flags {flags:b} for {} with {:b}", a.id, b[0], b[1] as i64)) }
            let mut mine = vec![a.x, a.y, a.z, a.heading, a.pitch, a.roll, a.speed];
            if let Some(f) = &a.fall { mine.extend([f.rider.x, f.rider.y, f.rider.z]) }
            if mine.len() + 2 != b.len() { return }
            for (k, name) in ["x", "y", "z", "heading", "pitch", "roll", "speed", "rider x", "rider y", "rider z"].iter().enumerate().take(mine.len()) { near(a.id, name, mine[k], b[k + 2]) }
        }
        worst.push((t.clock, most.0));
        // Also when it is no number.
        if !(most.0 <= CLOSE) { off(most.1) }
    });
    (parted, worst)
}

/// Prints how the difference grows. TRAFFIC_GOLDEN names a recording made with --exact.
#[test]
#[ignore]
fn growth() {
    for d in &GOLDEN.scenes {
        let (parted, worst) = compare(d);
        println!("{}: {}", d.name, parted.map_or("never parts".into(), |p| format!("parts after {:.2} s, {}", p.at, p.what)));
        for w in worst.chunks(10) { println!("  {:5.1} s {:.1e}", w[0].0, w.iter().fold(0f64, |a, b| a.max(b.1))) }
    }
}

#[test]
fn cars_keep_to_the_recording() {
    for d in &GOLDEN.scenes {
        let (parted, worst) = compare(d);
        let end = worst.last().map_or(0., |w| w.0);
        println!("{}: together for {:.1} s{}", d.name, parted.as_ref().map_or(end, |p| p.at), parted.as_ref().map_or(String::new(), |p| format!(", then {}", p.what)));
        // To the last row, at 40 s. A sine that differs in its last bit grows where two cars
        // yield to each other, and after a while one goes first who did not before: at
        // Slavija after 41.5 s, at
        // Trg republike after 34 s, where the recording stops earlier, elsewhere later or never.
        if let Some(p) = parted { panic!("{}: parts after {:.2} s, {}", d.name, p.at, p.what) }
    }
}

/// After rounding has had its way the cars are elsewhere, but still well behaved.
#[test]
fn nobody_misbehaves() {
    let roads = &*ROADS;
    for d in &GOLDEN.scenes {
        // How far each car was from its next stop line, and which that is.
        let mut lines: HashMap<i64, (u32, f64)> = HashMap::new();
        // The line in front of a car when it was put on the road, and whether it could still stop for it.
        let mut late: HashMap<i64, Option<u32>> = HashMap::new();
        let (mut touching, mut off, mut red, mut crossed, mut seen) = (0f64, 0f64, 0, 0, 0);
        play(d, |frame, t, _, _| {
            let (cars, minds) = (t.cars(), t.minds());
            for (a, m) in cars.iter().zip(minds) {
                assert!([a.x, a.y, a.z, a.heading, a.pitch, a.roll, a.speed, a.spin, m.target].iter().all(|v| v.is_finite()), "{}: car {} is nowhere", d.name, a.id);
                let Some(r) = &m.route else { continue };
                let half = DIMENSIONS[a.kind].length * 0.5;
                let next = r.line[r.current.saturating_sub(1)..].iter().filter(|q| q.stop & 1 != 0)
                    .map(|q| (q, q.d - r.s - half - q.clearance - 0.34)).find(|q| q.1 > -1.1);
                let late = *late.entry(a.id).or_insert_with(|| next.filter(|n| n.1 < a.speed * a.speed / 9.7 + a.speed * 0.2).map(|n| n.0.id));
                if let Some((q, left)) = lines.get(&a.id).and_then(|l| Some((r.line.iter().find(|q| q.id == l.0)?, l.1)))
                    && r.merge.is_none() && next.is_none_or(|n| n.0.id != q.id) && left < 1. {
                    crossed += 1;
                    // Red for two seconds already, so nobody was too late to stop, and
                    // for longer than the bold ones start ahead of the green. Someone who
                    // rolls to a stop with the nose past the line does no harm. And a car can
                    // be put on the road at 9 m/s right before a red light, as in the original.
                    red += (a.speed > 1. && late != Some(q.id) && [-2., 0., 1.6].iter().all(|k| light_phase(t.clock + k, q.axis(roads)) == Phase::Red)) as usize;
                }
                match next { Some((q, left)) => { lines.insert(a.id, (q.id, left)); } None => { lines.remove(&a.id); } }
            }
            if frame % 7 != 0 { return }
            for (i, a) in cars.iter().enumerate() {
                let Some(r) = &minds[i].route else { continue };
                // At the end of its way, and gone within a second.
                if r.remaining() < 1. { continue }
                seen += 1;
                // Beside the middle of the streets it is on, less half their width.
                let away = r.line[r.current.saturating_sub(1)..].iter().take(4).map(|q| {
                    let s = &roads.segs[q.path.seg];
                    zuta_sim::roads::d2_seg(s, a.x, a.z, zuta_sim::roads::closest_t(s, a.x, a.z)).sqrt() - roads.road(q.path.seg).width * 0.5
                }).fold(f64::INFINITY, f64::min);
                off = off.max(away);
                for (j, b) in cars.iter().enumerate().skip(i + 1) {
                    if minds[j].route.is_none() || (a.x - b.x).abs() > 13. || (a.z - b.z).abs() > 13. || (a.y - b.y).abs() > 2.4 { continue }
                    touching = touching.max(-separation(&MovingShape::of(a), &MovingShape::of(b)));
                }
            }
        });
        println!("{}: {seen} looks at a car, {touching:.3} m into another at most, {off:.2} m beyond the edge at most, {red} of {crossed} over a stop line at red", d.name);
        assert!(touching < 0.02 && off < 2. && red == 0, "{}", d.name);
    }
}

/// parking.rs copies tables of the web game.
#[test]
fn tables_are_up_to_date() {
    let copies: [&[[f64; 3]]; 5] = [&parking::SLAVIJA_EAST, &parking::JGS, &parking::JGW, &parking::DORCOL, &parking::STOPS];
    for (copy, original) in copies.iter().zip(GOLDEN.tables.parking.iter().chain([&GOLDEN.tables.stops])) { assert_eq!(copy, original) }
}
#[test]
fn a_car_is_no_wall() {
    for id in [1, 500, -3, -9_999_999_999_999, -14_000_000_000_051] {
        assert_eq!(car_id(collider_id(id)), Some(id));
        assert!(collider_id(id) > u32::MAX as u64);
    }
    assert_eq!(car_id(12_345_678), None);
}

/// Counts how often a thread asks for memory.
struct Counting;
thread_local! { static ASKED: Cell<usize> = const { Cell::new(0) } }
unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 { let _ = ASKED.try_with(|n| n.set(n.get() + 1)); unsafe { System.alloc(l) } }
    unsafe fn dealloc(&self, p: *mut u8, l: Layout) { unsafe { System.dealloc(p, l) } }
}
#[global_allocator]
static HEAP: Counting = Counting;

/// Ten minutes in each of several places. The taxi drives about, stops, stands across the
/// lane, honks, flashes, runs into whoever is near and at times turns up somewhere else.
#[test]
fn ten_minutes_anywhere() {
    let (roads, lanes) = (&*ROADS, Arc::new(Lanes::new(&ROADS)));
    // Slavija, Terazije, Trg republike, Brankov most, the motorway, Novi Beograd, Blok 44 and the edge of the map.
    let spots = [(528.7, 835.6), (60., -250.), (90., -640.), (-330., -480.), (-785., 994.), (-3300., 700.), (-5325., 700.), (roads.nodes[0].x, roads.nodes[0].z)];
    // Also a pause and a hitch.
    let frames = [0.0167, 0.033, 0.05, 0.0167, 0., 0.1, 0.0083, 0.4];
    let mut asked = vec![];
    for k in 0..spots.len() {
        let mut luck = Random::new(k as i64 * 77 + 5);
        let mut own = FleetCar { kind: 3, ..Default::default() };
        let enter = |spot: usize, own: &mut FleetCar, seed: i64| {
            let p = roads.snap(spots[spot].0, spots[spot].1, 300., None, true, None).expect("a street");
            let mut way = Course::new(roads, &lanes, p.seg, p.t, false, 0, Rng::new(seed), false, 0);
            way.place(roads, own, 0.);
            way
        };
        let mut way = enter(k, &mut own, k as i64);
        let taxi = |own: &FleetCar, turn: f64| VehicleState { x: own.x, y: own.y, z: own.z, heading: own.heading + turn, vx: own.vx, vz: own.vz, speed: own.speed, ..Default::default() };
        let town: &dyn Town = if TOWN.sample(own.x, own.z).is_some() { &*TOWN } else { &Bare };
        let mut t = Traffic::new();
        t.density = [1., 1.6, 0.5, 2.][k % 4];
        t.reset(roads, town, &taxi(&own, 0.));
        let (mut clock, mut frame, mut hit, mut jump, mut most) = (0., 0, 2., 97., 0);
        while clock < 600. {
            let dt = frames[frame % frames.len()];
            frame += 1;
            clock += dt;
            if clock > jump || way.remaining() < 30. {
                // Every other time back to where it began, or nobody would be left there.
                jump = clock + 97.;
                way = enter(if luck.next() < 0.5 { k } else { (luck.next() * 8.) as usize }, &mut own, frame as i64);
            }
            let stands = clock % 31. > 22.;
            let wanted = if stands { 0. } else { way.speed(roads, t.clock, &own, Manner::calm(1.1)) };
            own.speed = (own.speed + (wanted - own.speed).clamp(-7. * dt, 3. * dt)).max(0.);
            way.place(roads, &mut own, dt);
            let s = taxi(&own, if clock % 62. > 53. { 1.2 } else { 0. });
            let mut events = vec![];
            if clock > hit {
                hit = clock + 1.5 * luck.next();
                let near: Vec<&FleetCar> = t.cars().iter().filter(|a| (a.x - s.x).hypot(a.z - s.z) < 60.).collect();
                if !near.is_empty() {
                    let (a, h, push) = (near[(luck.next() * near.len() as f64) as usize], luck.next() * 6.28, luck.next() * luck.next() * 14.);
                    events.push(Impact { id: Some(collider_id(a.id)), x: a.x, y: a.y, z: a.z, local_x: 0., local_z: 0., energy: (push * push / 60.).min(1.), speed: push,
                        impulse: push * 300., vx: a.vx + push * h.sin(), vz: a.vz - push * h.cos(), spin: (luck.next() - 0.5) * push, wheel: false });
                }
            }
            // Some walk across all around, someone lies in front.
            let mut crowd: Vec<Pedestrian> = (0..8).map(|i| {
                let (h, way) = (i as f64 * 0.8 + clock * 0.01, (clock * 1.3 + i as f64 * 5.) % 24. - 12.);
                let r = 9. + 4. * i as f64;
                Pedestrian { x: s.x + r * h.sin() + way * h.cos(), y: s.y, z: s.z - r * h.cos() + way * h.sin(), heading: h + 1.57, pace: 1.3, crossing: true, fall: None }
            }).collect();
            let (x, z) = (s.x + 14. * s.heading.sin(), s.z - 14. * s.heading.cos());
            crowd.push(Pedestrian { x, y: s.y, z, fall: Some(Thrown { x, y: s.y, z, pitch: 1.5, flat: 1., age: 1., ..Default::default() }), ..Default::default() });
            let signals = Signals { horn: clock % 7. < 0.4, flash: clock % 11. < 0.3, waiting: clock % 90. > 75., beacon: clock % 200. > 160. };
            let before = ASKED.get();
            t.impacts(&events);
            t.update(dt, roads, town, &s, &crowd, signals);
            asked.push(ASKED.get() - before);
            most = most.max(t.cars().len());
            assert_eq!(t.cars().len(), t.minds().len());
            for (a, m) in t.cars().iter().zip(t.minds()) {
                assert!([a.x, a.y, a.z, a.heading, a.pitch, a.roll, a.speed, a.spin, a.vx, a.vz, a.omega, m.target].iter().all(|v| v.is_finite()), "car {} at {clock:.1} s from place {k}", a.id);
                assert!(m.route.as_ref().is_none_or(|r| r.current + 1 < r.line.len() && r.line.len() < 400), "car {} has lost its way", a.id);
                if let Some(f) = &a.fall { assert!(f.rider.x.is_finite() && f.rider.y.is_finite() && f.rider.z.is_finite()) }
            }
            if frame % 50 == 0 { assert_eq!(t.cars().iter().map(|a| a.id).collect::<HashSet<_>>().len(), t.cars().len()) }
        }
        assert!(most > 40, "only {most} cars at place {k}");
    }
    // The town of this test asks for some itself.
    asked.sort();
    assert!(asked[asked.len() / 2] < 10 && asked[asked.len() * 9 / 10] < 100, "memory asked for {} times in an ordinary frame", asked[asked.len() / 2]);
}

/// Milliseconds a frame, printed.
#[test]
#[ignore]
fn speed() {
    for d in &GOLDEN.scenes {
        play(d, |_, _, _, _| {});
        let (mut frames, mut worst, mut last) = (vec![], Duration::ZERO, Instant::now());
        let spent = play(d, |_, _, _, _| { frames.push(last.elapsed()); last = Instant::now() });
        frames.remove(0);
        frames.sort();
        worst = worst.max(*frames.last().unwrap());
        let ms = |d: Duration| d.as_secs_f64() * 1e3;
        println!("{}: {:.3} ms a frame, one in a hundred over {:.2}, longest {:.2}", d.name, ms(spent) / d.count as f64, ms(frames[frames.len() * 99 / 100]), ms(worst));
    }
}
