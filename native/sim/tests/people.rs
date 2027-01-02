//! People against the original: golden/people.mts let the web game's People walk
//! about the baked part of the city. The same taxi and cars must find the same
//! people at the same places here.
use serde::Deserialize;
use serde_json::Value;
use std::{collections::BTreeMap, io::Read, path::PathBuf, sync::LazyLock, time::Instant};
use zuta_sim::car::{math::{cos, sin}, shape::Cab, types::{Impact, VehicleState}};
use zuta_sim::figure::Figure;
use zuta_sim::fleet::{BICYCLE, DIMENSIONS, FleetCar, SCOOTER};
use zuta_sim::gap::{MovingShape, Pedestrian};
use zuta_sim::people::{PEOPLE, People, Pickup, RIDERS, gardens, routes::Routes};
use zuta_sim::roads::{Buckets, Roads, XZ, js::{Random, clamp}};
use zuta_sim::town::{Town, Walk};
use zuta_sim::tumble::{Taxi, topple, tumble};
use zuta_sim::{Collider, Movable, Shape, Surface};

/// The recording is rounded to 0.1 micrometre.
const CLOSE: f64 = 1e-6;

#[derive(Deserialize)]
struct Scene {
    name: String, frames: Vec<f64>, kinds: Vec<usize>, opening: Vec<Vec<f64>>, paths: Vec<Vec<Option<f64>>>,
    inputs: Vec<Vec<Value>>, events: Vec<Vec<Value>>,
    /// Frame, walkers, couriers, and machines on the ground.
    shots: Vec<(usize, Vec<Vec<f64>>, Vec<Vec<f64>>, Vec<Vec<f64>>)>,
    fallen: Vec<[f64; 3]>,
    density: f64,
    /// A larger taxi than the Yugo: wider, longer, ahead, behind, taller.
    cab: Option<[f64; 5]>,
}
#[derive(Deserialize)]
struct Golden { spots: Vec<[f64; 3]>, sides: Vec<Vec<f64>>, scenes: Vec<Scene> }
fn here() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
static GOLDEN: LazyLock<Golden> = LazyLock::new(|| {
    let raw = std::fs::read(here().join("golden/people.json.gz")).expect("run golden/people.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
});

#[derive(Deserialize, Default)]
#[serde(default)]
struct Stored {
    kind: String, x: f64, z: f64, x1: f64, z1: f64, x2: f64, z2: f64, y: f64, height: f64,
    thickness: Option<f64>, radius: f64, bed: Option<f64>, width: f64, length: f64, heading: f64,
}
struct Tile { at: (i64, i64), samples: Vec<u8>, walls: Vec<Collider>, cells: Buckets<u32> }
#[derive(Default)]
struct Baked { tiles: Vec<Tile>, walks: Vec<Walk> }
fn cover(tiles: &[((i64, i64), Vec<u8>)], x: f64, z: f64) -> Option<u8> {
    let at = ((x / 512.).floor() as i64, (z / 512.).floor() as i64);
    let samples = &tiles.iter().find(|t| t.0 == at)?.1;
    Some(samples[(z.floor() as i64 - at.1 * 512) as usize * 512 + (x.floor() as i64 - at.0 * 512) as usize])
}
impl Baked {
    fn load() -> Self {
        let folder = here().join("../baked/tiles");
        let read = |name: String| std::fs::read(folder.join(name)).unwrap();
        let mut names: Vec<_> = std::fs::read_dir(&folder).expect("run bake.mts first").flatten().map(|e| e.file_name().into_string().unwrap())
            .filter(|n| n.ends_with(".walks.json")).collect();
        names.sort();
        let mut town = Baked::default();
        let mut id = 0;
        for name in names {
            let key = name.strip_suffix(".walks.json").unwrap();
            let (x, z) = key.split_once('_').unwrap();
            let (mut walls, mut cells) = (vec![], Buckets::new(28.));
            for w in serde_json::from_slice::<Vec<Stored>>(&read(format!("{key}.walls.json"))).unwrap() {
                let at = Movable { x: w.x, z: w.z, mass: None, snap: None, bounce: None, vx: 0., vz: 0., spin: 0. };
                let i = walls.len() as u32;
                let shape = match &*w.kind {
                    "wall" => { cells.insert(i, w.x1, w.z1, w.x2, w.z2, 1.); Shape::Wall { x1: w.x1, z1: w.z1, x2: w.x2, z2: w.z2, thickness: w.thickness } }
                    "box" => { cells.insert(i, w.x, w.z, w.x, w.z, w.width.max(w.length)); Shape::Box { at, width: w.width, length: w.length, heading: w.heading } }
                    "pole" => { cells.insert(i, w.x, w.z, w.x, w.z, w.radius.max(1.)); Shape::Pole { at, radius: w.radius, bed: w.bed } }
                    other => panic!("{other}"),
                };
                walls.push(Collider { id, y: w.y, height: w.height, shape });
                id += 1;
            }
            town.walks.extend(serde_json::from_slice::<Vec<Walk>>(&read(name.clone())).unwrap());
            town.tiles.push(Tile { at: (x.parse().unwrap(), z.parse().unwrap()), samples: read(format!("{key}.surface.bin")), walls, cells });
        }
        town
    }
}
impl Town for Baked {
    fn sample(&self, x: f64, z: f64) -> Option<u8> {
        let at = ((x / 512.).floor() as i64, (z / 512.).floor() as i64);
        let t = self.tiles.iter().find(|t| t.at == at)?;
        Some(t.samples[(z.floor() as i64 - at.1 * 512) as usize * 512 + (x.floor() as i64 - at.0 * 512) as usize])
    }
    fn obstacles(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) {
        for t in &self.tiles {
            let far = |v: f64, k: i64| (v - k as f64 * 512. - 256.).abs() > r + 425.;
            if far(x, t.at.0) || far(z, t.at.1) { continue }
            out.extend(t.cells.within(x, z, r).into_iter().map(|i| t.walls[i as usize].clone()));
        }
    }
    fn walks(&self) -> &[Walk] { &self.walks }
}
struct World { roads: Roads, town: Baked }
static WORLD: LazyLock<World> = LazyLock::new(|| {
    let mut roads = Roads::load_for_driving(&here().join("../../public")).unwrap();
    let town = Baked::load();
    let tiles: Vec<_> = town.tiles.iter().map(|t| (t.at, t.samples.clone())).collect();
    roads.cover = Some(Box::new(move |x, z| Some(match cover(&tiles, x, z)? { 3 => Surface::Water, 2 | 5 => Surface::Grass, _ => Surface::Paving })));
    World { roads, town }
});

fn numbers(v: &Value) -> Vec<f64> { v.as_array().unwrap().iter().map(|v| v.as_f64().unwrap()).collect() }
struct Frame { taxi: VehicleState, horn: bool, flash: bool, pickup: bool }
fn place(s: &mut VehicleState, v: &[f64]) { [s.x, s.y, s.z, s.heading, s.vx, s.vz] = v.try_into().unwrap(); }
fn steer(car: &mut FleetCar, v: &[f64], dt: f64) {
    if v.is_empty() { assert!(car.fall.is_some(), "{} should lie on the ground", car.id); return }
    let [x, y, z, heading, speed, roll, braking] = v.try_into().unwrap();
    (car.x, car.y, car.z, car.heading, car.speed, car.roll, car.braking) = (x, y, z, heading, speed, roll, braking != 0.);
    car.vx = speed * sin(heading); car.vz = -speed * cos(heading);
    car.spin += speed * dt / DIMENSIONS[car.kind].radius;
}
/// Play a scene. `seen` gets the frame number, the people and the cars after every frame.
fn play(c: &Scene, people: &mut People, mut seen: impl FnMut(usize, &VehicleState, &People, &[FleetCar], f64)) {
    let World { roads, town } = &*WORLD;
    let mut f = Frame { taxi: VehicleState::default(), horn: false, flash: false, pickup: false };
    let mut cars: Vec<FleetCar> = c.kinds.iter().enumerate().map(|(i, kind)| FleetCar { id: i as i64 + 1, kind: *kind, ..Default::default() }).collect();
    place(&mut f.taxi, &c.opening[0]);
    for (car, v) in cars.iter_mut().zip(&c.opening[1..]) { steer(car, v, 0.) }
    people.density = c.density;
    let [wider, longer, ahead, behind, taller] = c.cab.unwrap_or_default();
    people.cab = Cab { wider, longer, ahead, behind, taller, ..Default::default() };
    people.reset(roads, town, &f.taxi, &cars);
    let (mut clock, mut events) = (0., c.events.iter().peekable());
    for (i, input) in c.inputs.iter().enumerate() {
        let (frame, dt) = (i + 1, c.frames[i % c.frames.len()]);
        clock += dt;
        let bits = input[0].as_u64().unwrap();
        (f.horn, f.flash, f.pickup) = (bits & 1 != 0, bits & 2 != 0, bits & 4 != 0);
        place(&mut f.taxi, &numbers(&input[1]));
        let mut hits = vec![];
        let mut thrown = vec![];
        while let Some(e) = events.next_if(|e| e[0].as_u64() == Some(frame as u64)) {
            let v: Vec<f64> = e[2..].iter().map(|v| v.as_f64().unwrap()).collect();
            if e[1] == "topple" { thrown.push(v) }
            else { hits.push(Impact { id: Some(PEOPLE + v[0] as u64), speed: v[1], local_x: v[2], vx: v[3], vz: v[4],
                x: 0., y: 0., z: 0., local_z: 0., energy: 0., impulse: 0., spin: 0., wheel: false }) }
        }
        for (k, car) in cars.iter_mut().enumerate() {
            let v = numbers(&input[2 + k]);
            // A machine is knocked over where it had got to in this very frame.
            if let Some(t) = thrown.iter().find(|t| t[0] == car.id as f64) {
                assert!(v.is_empty());
                steer(car, &numbers(&input[2 + c.kinds.len() + k]), dt);
                topple(car, t[1], t[2], t[3]);
            } else { steer(car, &v, dt) }
        }
        let taxi = Taxi { state: &f.taxi, cab: &people.cab };
        for k in 0..cars.len() {
            if cars[k].fall.is_none() { continue }
            let bodies: Vec<_> = cars.iter().map(MovingShape::of).collect();
            tumble(&mut cars[k], dt, roads, town, &bodies, Some(taxi));
        }
        people.pickup = f.pickup.then_some(Pickup { x: f.taxi.x, z: f.taxi.z, heading: f.taxi.heading });
        let t = Instant::now();
        people.impacts(&hits);
        people.update(dt, roads, town, &f.taxi, &cars, clock, f.horn, f.flash);
        seen(frame, &f.taxi, people, &cars, t.elapsed().as_secs_f64());
    }
}
const WALKER: [&str; 20] = ["id", "x", "y", "z", "heading", "phase", "pace", "head", "alarm", "lean", "slope", "speech", "sip", "nod",
    "right hand", "left hand", "seed", "dodges", "lies", "place of body"];
fn walker(a: &Figure) -> Vec<f64> {
    let s = a.activity.unwrap();
    let t = a.fall.unwrap_or_default();
    vec![a.id as f64, a.x, a.y, a.z, a.heading, a.phase, a.pace, a.head_turn, a.alarm, a.lean, a.slope, s.speech, s.sip, s.nod, s.right.weight, s.left.weight,
        a.look.seed, a.dodge.is_some() as u8 as f64, a.fall.is_some() as u8 as f64, t.x, t.y, t.z, t.pitch, t.up]
}
/// The same columns out of a row of the recording.
fn recorded(v: &[f64]) -> Vec<f64> {
    let bits = v[11] as u32;
    let mut out = v[..11].to_vec();
    out.extend(&v[13..19]);
    out.extend([(bits >> 4 & 1) as f64, (bits >> 5) as f64]);
    out.extend(if v.len() > 19 { v[19..24].to_vec() } else { vec![0.; 5] });
    out
}
fn off(a: &[f64], b: &[f64]) -> Option<usize> {
    if a.len() != b.len() { return Some(usize::MAX) }
    a.iter().zip(b).position(|(a, b)| !((a - b).abs() <= CLOSE))
}

#[test]
fn everybody_walks_the_same_way() {
    let mut people = People::new();
    let mut wrong = vec![];
    for c in &GOLDEN.scenes {
        let mut shots = c.shots.iter().peekable();
        let (mut fallen, mut first, mut compared) = (vec![], None, 0);
        play(c, &mut people, |frame, _, people, cars, _| {
            fallen.extend(people.fallen.iter().map(|f| [frame as f64, f.female as u8 as f64, f.seed]));
            let Some((_, walkers, couriers, machines)) = shots.next_if(|s| s.0 == frame) else { return };
            if first.is_some() { return }
            let mut say = |what: String| if first.is_none() { first = Some(format!("{} at frame {frame}: {what}", c.name)) };
            let ours: Vec<_> = people.figures().filter(|a| a.delivery.is_none()).map(walker).collect();
            if ours.len() != walkers.len() { say(format!("{} people, not {}", ours.len(), walkers.len())) }
            let mut users = vec![];
            people.crossing_users(&mut users);
            if let Some((u, b)) = users.iter().zip(walkers).find(|(u, b)| u.crossing != (b[11] as u32 & 1 != 0)) { say(format!("person {} crossing: {}", b[0], u.crossing)) }
            for (a, b) in ours.iter().zip(walkers) {
                let b = recorded(b);
                compared += b.len();
                if let Some(k) = off(a, &b) { say(format!("{} of person {} is {} and not {}\n  ours   {a:?}\n  theirs {b:?}", WALKER[k.min(19)], b[0], a[k], b[k])) }
            }
            let ours: Vec<_> = people.figures().filter_map(|a| a.delivery.map(|r| (a, r)))
                .map(|(a, r)| vec![a.x, a.y, a.z, a.heading, a.head_turn, r.pitch, r.roll, r.pedal, r.foot, r.cadence, r.glance]).collect();
            if ours.len() != couriers.len() { say(format!("{} couriers, not {}", ours.len(), couriers.len())) }
            for (a, b) in ours.iter().zip(couriers) { compared += b.len(); if off(a, b).is_some() { say(format!("courier\n  ours   {a:?}\n  theirs {b:?}")) } }
            let ours: Vec<_> = cars.iter().filter(|a| a.fall.is_some()).map(|a| vec![a.id as f64, a.x, a.y, a.z, a.heading, a.roll, a.vx, a.vz, a.spin]).collect();
            if ours.len() != machines.len() { say(format!("{} machines on the ground, not {}", ours.len(), machines.len())) }
            for (a, b) in ours.iter().zip(machines) { compared += b.len(); if off(a, b).is_some() { say(format!("machine\n  ours   {a:?}\n  theirs {b:?}")) } }
        });
        println!("{}: {} frames, {compared} values compared, {} fallen, {}", c.name, c.inputs.len(), fallen.len(), if first.is_some() { "DIFFERS" } else { "the same to the end" });
        if first.is_none() && fallen != c.fallen { first = Some(format!("{}: fallen {fallen:?}, not {:?}", c.name, c.fallen)) }
        wrong.extend(first);
    }
    assert!(wrong.is_empty(), "{}", wrong.join("\n"));
}

#[test]
fn routes_and_gardens_are_the_same() {
    let World { roads, town } = &*WORLD;
    let mut wrong = vec![];
    let mut hits = [0; 3];
    for &[x, z, bits] in &GOLDEN.spots {
        let (x, z) = (x / 100., z / 100.);
        let ours = [gardens::custom_garden(x, z), gardens::plaza_beds(x, z), gardens::under_deck(x, z)];
        for k in 0..3 { hits[k] += ours[k] as usize; if ours[k] != (bits as u8 >> k & 1 != 0) { wrong.push(format!("{} at {x}, {z}: {}", ["garden", "bed", "deck"][k], ours[k])) } }
    }
    println!("{} places, {hits:?} in gardens, beds and under decks, {} wrong", GOLDEN.spots.len(), wrong.len());
    let mut routes = Routes::default();
    for v in &GOLDEN.sides {
        let seg = roads.roads.iter().find(|r| r.id as f64 == v[0]).unwrap().segments[v[1] as usize];
        let ours: Vec<f64> = routes.footway(roads, seg, v[2]).into_iter().flatten().collect();
        if off(&ours, &v[3..]).is_some() { wrong.push(format!("footway {v:?}: {ours:?}")) }
    }
    println!("{} footways", GOLDEN.sides.len());
    let mut routes = Routes::default();
    for c in &GOLDEN.scenes {
        routes.refresh(roads, town, XZ { x: c.opening[0][0], z: c.opening[0][2] }, true);
        let theirs: Vec<Vec<f64>> = c.paths.iter().map(|p| p.iter().map(|v| v.unwrap_or(-99.)).collect()).collect();
        let ours: Vec<_> = routes.paths.iter().map(|p| vec![p.x, p.z, p.length, p.heading, p.kind as u8 as f64, p.signal.unwrap_or(-99.)]).collect();
        println!("{}: {} paths", c.name, ours.len());
        if ours.len() != theirs.len() { wrong.push(format!("{}: {} paths, not {}", c.name, ours.len(), theirs.len())) }
        if let Some((a, b)) = ours.iter().zip(&theirs).find(|(a, b)| off(a, b).is_some()) { wrong.push(format!("{}: path {a:?}, not {b:?}", c.name)) }
    }
    assert!(wrong.is_empty(), "{} wrong\n{}", wrong.len(), wrong[..wrong.len().min(30)].join("\n"));
}

/// What must hold whether or not the recording is matched.
#[test]
fn the_crowd_behaves() {
    fn shared<T: Send + Sync>() {}
    shared::<People>();
    let World { roads, town } = &*WORLD;
    let mut people = People::new();
    let mut ids: BTreeMap<u64, f64> = BTreeMap::new();
    for c in &GOLDEN.scenes {
        let mut last: BTreeMap<u64, (f64, f64)> = BTreeMap::new();
        let (mut strayed, mut all) = (0, 0);
        play(c, &mut people, |frame, taxi, people, _, _| {
            let mut now = BTreeMap::new();
            for a in people.figures() {
                assert!([a.x, a.y, a.z, a.heading, a.phase, a.pace, a.head_turn, a.lean, a.slope].iter().all(|v| v.is_finite()), "{a:?}");
                assert_eq!(a.id >= RIDERS, a.delivery.is_some());
                assert_eq!(*ids.entry(a.id).or_insert(a.look.seed), a.look.seed, "id {} is somebody else", a.id);
                assert!(now.insert(a.id, (a.x, a.z)).is_none(), "id {} twice", a.id);
                if a.delivery.is_some() { continue }
                let ground = roads.land.at(a.x, a.z);
                assert!(a.y > ground - 1.5 && a.y < ground + 9., "{} is at {} over {ground}, frame {frame}", a.id, a.y);
                // Nobody jumps, apart from those whom a car pushes out of itself.
                if let Some((x, z)) = last.get(&a.id) { let d = (a.x - x).hypot(a.z - z); assert!(d < 3., "{} jumps {d:.2} m, frame {frame}", a.id) }
                all += 1;
                strayed += matches!(town.sample(a.x, a.z), None | Some(3)) as usize;
            }
            last = now;
            let mut out = vec![];
            people.colliders(taxi.x, taxi.z, 30., &mut out);
            assert!(out.iter().all(|c| c.id >= PEOPLE));
            let mut users: Vec<Pedestrian> = vec![];
            people.crossing_users(&mut users);
            assert!(users.len() as f64 <= 88. * c.density);
        });
        assert!(all > c.inputs.len() * 50, "too few people: {all}");
        assert_eq!(strayed, 0, "in the water or off the map");
    }
    people.density = 0.;
    people.update(0.02, roads, town, &VehicleState::default(), &[], 0., false, false);
    assert_eq!(people.figures().filter(|a| a.delivery.is_none()).count(), 0);
}

/// Everything that is not in the recordings: long after the last of them, and
/// with couriers of both kinds in the same street.
#[test]
fn couriers_keep_their_riders() {
    let mut people = People::new();
    let mut riders: BTreeMap<u64, bool> = BTreeMap::new();
    play(&GOLDEN.scenes[1], &mut people, |_, _, people, cars, _| {
        let now: Vec<_> = people.figures().filter_map(|a| a.delivery.map(|r| (a.id, r.motor))).collect();
        assert_eq!(now.len(), cars.iter().filter(|c| c.kind == BICYCLE || c.kind == SCOOTER).count());
        riders.extend(now);
    });
    assert_eq!(riders.len(), 4, "a rider was replaced");
}

/// The rider lands beside a bicycle that slides on, and the cranks go with it.
#[test]
fn a_fallen_rider_knows_the_bicycle() {
    let World { roads, town } = &*WORLD;
    let taxi = VehicleState { x: 792., z: 204., ..Default::default() };
    let mut cars = vec![FleetCar { id: 7, kind: BICYCLE, x: 800., z: 204., y: roads.land.at(800., 204.), speed: 5., ..Default::default() }];
    let mut people = People::new();
    people.reset(roads, town, &taxi, &cars);
    topple(&mut cars[0], 5., -2., 0.7);
    let mut apart = 0f64;
    for frame in 0..180 {
        tumble(&mut cars[0], 1. / 60., roads, town, &[], None);
        people.update(1. / 60., roads, town, &taxi, &cars, frame as f64 / 60., false, false);
        let (a, c) = (people.figures().find(|a| a.delivery.is_some()).unwrap(), &cars[0]);
        assert_eq!(a.delivery.unwrap().machine, Some([c.x, c.y, c.z, c.heading, c.pitch, c.roll]));
        apart = apart.max((a.x - c.x).hypot(a.z - c.z));
    }
    assert!(apart > 0.3, "the rider never left the machine");
}

/// Ten minutes in each of several places, with what the recordings leave out: a
/// change of the crowd, cars that come and go, jumps without a reset, frames of
/// no time or far too much, and streets without tiles.
#[test]
fn ten_minutes_anywhere() {
    let World { roads, town } = &*WORLD;
    let mut people = People::new();
    let mut seeds: BTreeMap<u64, f64> = BTreeMap::new();
    for (place, (x0, z0)) in [(792., 204.), (128., -215.), (420., 700.), (-500., -300.), (400., -180.), (9000., 9000.)].into_iter().enumerate() {
        let mut rng = Random::new(place as i64);
        let mut s = VehicleState { x: x0, z: z0, y: roads.land.at(x0, z0), ..Default::default() };
        let mut cars: Vec<FleetCar> = (0..14).map(|i| FleetCar {
            id: if i < 3 { -1 - i } else { i }, parked: i < 3,
            kind: [0, 4, 2, BICYCLE, SCOOTER, BICYCLE, 6, SCOOTER, 1, 3, 0, 5, 2, BICYCLE][i as usize], ..Default::default()
        }).collect();
        let (mut next, mut clock, mut most, mut hit, mut busy) = (100, 0f64, 0, 0, 0.);
        let mut last: BTreeMap<u64, (f64, f64)> = BTreeMap::new();
        people.density = 1.;
        people.reset(roads, town, &s, &cars);
        for frame in 0..18_000 {
            let dt = match frame % 997 { 0 => 0., 1 => 0.4, _ => 1. / 30. };
            clock += dt;
            // Round and round, over pavements and people, with a halt now and then.
            let pace = if clock % 40. > 32. { 0. } else { 3. + 9. * (clock * 0.05).sin().abs() };
            s.heading += dt * 0.12 * (clock * 0.021).sin();
            (s.vx, s.vz) = (pace * sin(s.heading), -pace * cos(s.heading));
            (s.x, s.z) = (s.x + s.vx * dt, s.z + s.vz * dt);
            let jump = frame % 3600 == 3599 || (s.x - x0).hypot(s.z - z0) > 260.;
            if jump { (s.x, s.z) = (x0 + 300. * (rng.next() - 0.5), z0 + 300. * (rng.next() - 0.5)) }
            s.y = roads.ground(s.x, s.z, roads.land.at(s.x, s.z)).y;
            if frame % 2000 == 1999 { people.density = [1., 0., 1.7, 0.3, 1.][frame / 2000 % 5] }
            for (i, a) in cars.iter_mut().enumerate() {
                let (turn, far) = (clock * 0.05 + i as f64, 6. + 9. * i as f64);
                if let Some(f) = &a.fall {
                    if f.rider.up == 1. && f.rider.age > 6. { a.fall = None; a.roll = 0. } else { continue }
                }
                let (x, z) = (x0 + far * sin(turn), z0 - far * cos(turn));
                if a.parked { (a.x, a.z) = (x0 + far, z0); continue }
                (a.vx, a.vz) = if dt > 0. { (clamp((x - a.x) / dt, -20., 20.), clamp((z - a.z) / dt, -20., 20.)) } else { (0., 0.) };
                (a.x, a.z, a.heading, a.speed) = (x, z, turn + 1.57, a.vx.hypot(a.vz));
                (a.y, a.spin) = (roads.land.at(x, z), a.spin + a.speed * dt / 0.3);
                // Traffic takes cars away and puts new ones elsewhere.
                if rng.next() < 0.0005 { (a.id, next) = (next, next + 1) }
            }
            if frame % 700 == 699 && let Some(a) = cars.iter_mut().filter(|a| a.fall.is_none() && (a.kind == BICYCLE || a.kind == SCOOTER)).nth(frame / 700 % 3) {
                topple(a, 6. * sin(s.heading), -6. * cos(s.heading), 0.7);
            }
            let bodies: Vec<_> = cars.iter().map(MovingShape::of).collect();
            for a in &mut cars { tumble(a, dt, roads, town, &bodies, Some(Taxi { state: &s, cab: &people.cab })) }
            let mut near = vec![];
            people.colliders(s.x, s.z, 6., &mut near);
            let hits: Vec<_> = near.iter().filter_map(|w| {
                let Shape::Pole { at, .. } = &w.shape else { panic!("{w:?}") };
                let (dx, dz, sn, cs) = (at.x - s.x, at.z - s.z, sin(s.heading), cos(s.heading));
                let side = dx * cs + dz * sn;
                (pace > 1. && (dx * sn - dz * cs).abs() < 1.98 && side.abs() < 1.02).then(|| Impact { id: Some(w.id), speed: pace, local_x: side,
                    vx: s.vx * 1.1, vz: s.vz * 1.1, x: 0., y: 0., z: 0., local_z: 0., energy: 0., impulse: 0., spin: 0., wheel: false })
            }).collect();
            if frame % 500 == 0 {
                let mut walls = vec![];
                town.obstacles(s.x, s.z, 5., &mut walls);
                for w in walls { people.gone(w.id) }
            }
            people.pickup = (clock % 90. > 60.).then_some(Pickup { x: s.x, z: s.z, heading: s.heading });
            let t = Instant::now();
            people.impacts(&hits);
            hit += people.struck;
            people.update(dt, roads, town, &s, &cars, clock, clock % 25. < 0.4, clock % 31. < 0.2);
            busy += t.elapsed().as_secs_f64();

            let mut now = BTreeMap::new();
            for a in people.figures() {
                let lies = a.fall.or(a.delivery.and_then(|r| r.thrown)).unwrap_or_default();
                assert!([a.x, a.y, a.z, a.heading, a.phase, a.pace, a.head_turn, a.lean, a.slope, a.alarm, lies.x, lies.y, lies.pitch].iter().all(|v| v.is_finite()), "{a:?}");
                assert_eq!(*seeds.entry(a.id).or_insert(a.look.seed), a.look.seed, "id {} is somebody else", a.id);
                assert!(now.insert(a.id, (a.x, a.z)).is_none(), "id {} twice", a.id);
                // Down for three seconds and up in two, unless the taxi keeps at them.
                assert!(lies.age < 20., "{} still lies there: {lies:?}", a.id);
                if a.delivery.is_some() { continue }
                if let Some((x, z)) = last.get(&a.id) { let d = (a.x - x).hypot(a.z - z); assert!(d < 4., "{} jumps {d:.2} m in frame {frame}", a.id) }
            }
            let walkers = now.range(..RIDERS).count();
            assert!(walkers as f64 <= 88. * people.density + 0.5, "{walkers} people");
            most = most.max(walkers);
            last = now;
        }
        println!("{x0}, {z0}: up to {most} people, {hit} knocked down, {:.3} ms a frame", busy / 18.);
        if place < 5 { assert!(most > 30, "only {most} people at {x0}, {z0}") } else { assert_eq!(most, 0) }
    }
}

/// A gauge and not a test:
/// cargo test --release --test people -- --ignored --nocapture
#[test]
#[ignore]
fn speed() {
    LazyLock::force(&WORLD);
    let mut people = People::new();
    for c in &GOLDEN.scenes {
        let (mut times, mut most) = (vec![], 0);
        play(c, &mut people, |_, _, people, _, t| { times.push(t); most = most.max(people.figures().count()) });
        times.sort_by(f64::total_cmp);
        let n = times.len();
        println!("{}: {most} figures, {:.3} ms a frame, median {:.3}, 99 % under {:.3}, worst {:.3}", c.name,
            times.iter().sum::<f64>() / n as f64 * 1e3, times[n / 2] * 1e3, times[n * 99 / 100] * 1e3, times[n - 1] * 1e3);
    }
}

/// What the web game does not do: friends who stay together, threes, the old
/// and the rain. They still walk, and through nobody.
#[test]
fn a_lively_street() {
    let World { roads, town } = &*WORLD;
    for rain in [0., 1.] {
        for (x, z) in [(792., 204.), (400., -180.)] {
            let s = VehicleState { x, z, y: roads.land.at(x, z), ..Default::default() };
            let mut people = People::new();
            (people.lively, people.rain) = (true, rain);
            people.reset(roads, town, &s, &[]);
            let (mut since, mut ages): (BTreeMap<u64, usize>, Vec<usize>) = Default::default();
            let (mut moved, mut all, mut close, mut three, mut old, mut young) = (0., 0, 0, 0, (0., 0), (0., 0));
            for frame in 0..14_400 {
                people.update(1. / 60., roads, town, &s, &[], frame as f64 / 60., false, false);
                if frame % 30 != 0 { continue }
                let mut now: BTreeMap<u64, usize> = BTreeMap::new();
                for (party, _) in people.parties() { *now.entry(party).or_default() += 1 }
                three += now.values().any(|n| *n > 2) as usize;
                for (party, n) in &mut since { if now.contains_key(party) { *n += 1 } else if *n > 0 { ages.push(*n); *n = 0 } }
                for party in now.keys() { since.entry(*party).or_insert(1); }
                let list: Vec<_> = people.figures().collect();
                for (i, a) in list.iter().enumerate() {
                    moved += a.pace; all += 1;
                    if a.pace > 0.5 { let t = if a.look.elder { &mut old } else { &mut young }; t.0 += a.pace; t.1 += 1 }
                    close += list[..i].iter().filter(|b| (a.x - b.x).hypot(a.z - b.z) < 0.4 && (a.y - b.y).abs() < 1.).count();
                }
            }
            ages.extend(since.values().filter(|n| **n > 0));
            let (mean, old, young) = (ages.iter().sum::<usize>() as f64 / 2. / ages.len().max(1) as f64, old.0 / old.1 as f64, young.0 / young.1 as f64);
            println!("{x}, {z}, rain {rain}: {} parties for {mean:.0} s on average, threes in {three} of 480 pictures, {:.2} m/s, the old {old:.2} and the others {young:.2}, {close} of {all} too close",
                ages.len(), moved / all as f64);
            assert!(mean > 25. && three > 100 && old < young - 0.2 && moved / all as f64 > 0.6 && close * 200 < all);
        }
    }
}
