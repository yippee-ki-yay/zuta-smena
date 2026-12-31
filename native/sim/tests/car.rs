//! The car against golden/car.json.gz, which golden/car.mts recorded from the
//! web game, and the driving tests of the web game (tests/physics.test.ts,
//! dynamics.test.ts, dynamics-contacts.test.ts, physics-pose.test.ts and
//! righting.test.ts).
use serde_json::Value;
use std::io::Read;
use std::sync::LazyLock;
use zuta_sim::car::math::{vec3, Quat, Vec3};
use zuta_sim::car::*;
use zuta_sim::*;

#[path = "car/driving.rs"]
mod driving;

static GOLDEN: LazyLock<Value> = LazyLock::new(|| {
    let mut json = String::new();
    let packed = include_bytes!("../golden/car.json.gz");
    flate2::read::GzDecoder::new(&packed[..]).read_to_string(&mut json).unwrap();
    serde_json::from_str(&json).unwrap()
});

fn hit(y: f64, surface: Surface) -> GroundHit { GroundHit { y, surface, grip: 1.0, pothole: None, dip: 0.0 } }

/// The grounds of golden/car.mts.
struct Named(&'static str);
impl Ground for Named {
    fn ground(&self, x: f64, z: f64, _: f64) -> GroundHit {
        let road = |y| hit(y, Surface::Road);
        match self.0 {
            "flat" => road(0.0),
            "flat110" => road(110.0),
            "wet" => GroundHit { grip: 0.72, ..road(0.0) },
            "slope" => road(80.0 + 0.04 * x - 0.12 * z),
            "kerb" => if x > 0.0 && z < -4.0 { hit(0.13, Surface::Paving) } else { road(0.0) },
            "bump" => {
                let u = (-z - 14.0) / 2.0;
                road(if u.abs() < 1.0 { 0.08 * (1.0 - u * u) * (1.0 - u * u) } else { 0.0 })
            }
            "jump" => {
                let t = (-z - 20.0) / 12.0;
                road(if t > 0.0 && t < 1.0 { 1.3 * t * t } else { 0.0 })
            }
            "bank" => {
                let t = f64::min(1.0, f64::max(0.0, (-z - 10.0) / 9.0));
                road(if x > 0.0 { 1.9 * t * t } else { 0.0 })
            }
            "split" => if x < 0.0 { GroundHit { grip: 0.78, ..hit(0.0, Surface::Grass) } } else { road(0.0) },
            "hole" => {
                let hole = Pothole { size: 0.8, depth: 0.07, long: 0.9 };
                let (u, v) = ((-z - 15.0) / hole.long, (x - 0.66) / 0.5);
                let r = u * u + v * v;
                let dip = if r < 1.0 { hole.depth * (1.0 - r) } else { 0.0 };
                if dip != 0.0 { GroundHit { pothole: Some(hole), dip, ..road(-dip) } } else { road(0.0) }
            }
            other => panic!("no ground called {other}"),
        }
    }
}

/// All of them, or only those near the query disc.
struct Things(Vec<Collider>, bool);
impl Nearby for Things {
    fn nearby(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) {
        out.extend(self.0.iter().filter(|o| {
            let (x1, z1, x2, z2) = match &o.shape {
                Shape::Wall { x1, z1, x2, z2, .. } => (*x1, *z1, *x2, *z2),
                Shape::Pole { at, .. } | Shape::Box { at, .. } => (at.x, at.z, at.x, at.z),
            };
            !self.1 || x + r >= x1.min(x2) && x - r <= x1.max(x2) && z + r >= z1.min(z2) && z - r <= z1.max(z2)
        }).cloned())
    }
}

fn num(v: &Value) -> f64 { v.as_f64().unwrap_or_else(|| v.as_bool().map_or(0.0, |b| b as u8 as f64)) }
fn row(v: &Value) -> Vec<f64> { v.as_array().unwrap().iter().map(num).collect() }

fn collider(o: &Value) -> Collider {
    let f = |k: &str| num(&o[k]);
    let maybe = |k: &str| o[k].as_f64();
    let at = || Movable { x: f("x"), z: f("z"), mass: maybe("mass"), snap: maybe("snap"), bounce: maybe("bounce"), vx: f("vx"), vz: f("vz"), spin: f("spin") };
    let shape = match o["kind"].as_str().unwrap() {
        "wall" => Shape::Wall { x1: f("x1"), z1: f("z1"), x2: f("x2"), z2: f("z2"), thickness: maybe("thickness") },
        "pole" => Shape::Pole { at: at(), radius: f("radius"), bed: None },
        _ => Shape::Box { at: at(), width: f("width"), length: f("length"), heading: f("heading") },
    };
    Collider { id: o["id"].as_u64().unwrap(), y: f("y"), height: f("height"), shape }
}

fn setup(v: &Value) -> Setup {
    let f = |k: &str, stock: f64| v[k].as_f64().unwrap_or(stock);
    let s = Setup::STOCK;
    Setup {
        grip: f("grip", s.grip), wet: f("wet", s.wet), rolling: f("rolling", s.rolling), steer: f("steer", s.steer),
        shift: f("shift", s.shift), torque: f("torque", s.torque), drag: f("drag", s.drag), downforce: f("downforce", s.downforce),
        anti_roll: f("antiRoll", s.anti_roll), spring: f("spring", s.spring), rough: f("rough", s.rough), gearing: f("gearing", s.gearing),
        gears: f("gears", 4.0) as i32, brakes: f("brakes", s.brakes), traction: f("traction", 0.0) != 0.0,
    }
}

fn drive_input(v: &Value) -> DriveInput {
    let on = |k: &str| v[k].as_bool().unwrap_or(false);
    DriveInput {
        digital_steer: on("digitalSteer"), digital_pedals: on("digitalPedals"), direct_steer: on("directSteer"), clutch: num(&v["clutch"]), throttle: num(&v["throttle"]),
        brake: num(&v["brake"]), steer: num(&v["steer"]), handbrake: on("handbrake"), drift: on("drift"), nitro: on("nitro"), brake_only: on("brakeOnly"),
    }
}

/// The columns of golden/car.mts.
fn columns(s: &VehicleState) -> Vec<f64> {
    let mut row = vec![
        s.x, s.y, s.z, s.heading, s.vx, s.vy, s.vz, s.speed, s.side_speed, s.yaw_rate, s.rpm, s.gear as f64, s.clutch,
        s.stalled as u8 as f64, s.boost, s.steer, s.brake, s.roll, s.longitudinal_g, s.lateral_g, s.engine_load, s.slip, s.grounded as u8 as f64,
        s.overturned as u8 as f64,
    ];
    for list in [s.travel, s.wheel_load, s.wheel_speeds, s.slip_ratios, s.slip_angles, s.skids] { row.extend(list) }
    row
}

#[derive(Default)]
struct Run { rows: Vec<Vec<f64>>, hits: Vec<Vec<f64>>, jolts: Vec<Vec<f64>>, replies: Vec<String>, bottle: f64, pose: Vec<f64> }

/// Repeat one scenario.
fn repeat(s: &'static Value) -> Run {
    let ground = Named(s["ground"].as_str().unwrap_or("flat"));
    let mut things = Things(s["objects"].as_array().map_or(vec![], |list| list.iter().map(collider).collect()), s["stream"].as_bool().unwrap_or(false));
    let follow = s["follow"].as_bool().unwrap_or(false);
    let hz = num(&s["hz"]);
    let every = num(&s["every"]) as usize;
    let mut p = Physics::new();
    if let Some(car) = s["car"].as_str() { p.fit(&chassis_of(shape_of(car))) }
    if s["setup"].is_object() { p.tune(&setup(&s["setup"])) }
    match s["mode"].as_str() {
        Some("manual") => p.set_transmission(Transmission::Manual),
        Some("clutch") => p.set_transmission(Transmission::Clutch),
        _ => {}
    }
    if let Some(n) = s["passenger"].as_f64() { p.set_passenger(n) }
    let start = row(&s["start"]);
    p.reset(start[0], start[1], start[2], start[3], start[4], &ground);
    let mut run = Run { bottle: num(&s["bottle"]), ..Run::default() };
    let record = |run: &mut Run, i: usize, p: &Physics| {
        let mut r = vec![i as f64];
        r.extend(columns(&p.state));
        run.rows.push(r);
    };
    record(&mut run, 0, &p);
    let none = vec![];
    let events = s["events"].as_array().unwrap_or(&none);
    let drive = s["drive"].as_array().unwrap();
    let (mut e, mut d) = (0, 0);
    let frames = (num(&s["seconds"]) * hz).round() as usize;
    for i in 1..=frames {
        let t = (i - 1) as f64 / hz;
        while e < events.len() && num(&events[e][0]) <= t + 1e-9 {
            let (a, b) = (num(&events[e][2]), num(&events[e][3]));
            let reply = |r: Result<(), String>| r.err().unwrap_or_default();
            match events[e][1].as_str().unwrap() {
                "shift" => run.replies.push(reply(p.shift(a as Gear, b))),
                "start" => run.replies.push(reply(p.start(a))),
                "cut" => p.cut(),
                "kill" => p.kill_engine(),
                "passenger" => p.set_passenger(a),
                // Turned about an axis, this high above the road, at a speed to the south.
                what @ ("roll" | "pitch") => {
                    let axis = if what == "roll" { vec3(0.0, 0.0, 1.0) } else { vec3(1.0, 0.0, 0.0) };
                    p.toss(b, Quat::from_axis_angle(axis, a), vec3(0.0, 0.0, num(&events[e][4])), Vec3::ZERO);
                }
                other => panic!("no event called {other}"),
            }
            e += 1;
        }
        while d + 1 < drive.len() && num(&drive[d + 1][0]) <= t + 1e-9 { d += 1 }
        p.step(1.0 / hz, &drive_input(&drive[d][1]), run.bottle, &ground, &things);
        run.bottle -= p.nitro_used;
        for h in &p.state.impacts {
            run.hits.push(vec![i as f64, h.id.map_or(-1.0, |id| id as f64), h.x, h.y, h.z, h.local_x, h.local_z, h.energy, h.speed,
                h.impulse, h.vx, h.vz, h.spin, h.wheel as u8 as f64]);
            if !follow { continue }
            for o in &mut things.0 {
                if Some(o.id) != h.id { continue }
                if let Shape::Pole { at, .. } | Shape::Box { at, .. } = &mut o.shape { at.vx = h.vx; at.vz = h.vz; at.spin = h.spin }
            }
        }
        if let Some(j) = p.state.pothole { run.jolts.push(vec![i as f64, j.size, j.side]) }
        if follow {
            for o in &mut things.0 {
                if let Shape::Pole { at, .. } | Shape::Box { at, .. } = &mut o.shape { at.x += at.vx / hz; at.z += at.vz / hz }
                if let Shape::Box { at, heading, .. } = &mut o.shape { *heading += at.spin / hz }
            }
        }
        if i % every == 0 || i == frames { record(&mut run, i, &p) }
    }
    let q = p.render_state();
    run.pose = vec![q.x, q.y, q.z, q.heading, q.steer, q.roll, q.quaternion.w];
    run
}

/// Names of the flattened columns.
fn names() -> Vec<String> {
    let mut all = vec!["frame".to_string()];
    for (i, c) in GOLDEN["columns"].as_array().unwrap().iter().enumerate() {
        let c = c.as_str().unwrap();
        if i < 24 { all.push(c.into()) } else { all.extend((0..4).map(|w| format!("{c}{w}"))) }
    }
    all
}

fn scenarios() -> impl Iterator<Item = (&'static str, &'static Value)> {
    GOLDEN["scenarios"].as_array().unwrap().iter().map(|s| (s["name"].as_str().unwrap(), s))
}

/// The golden numbers carry ten digits.
fn differs(a: f64, b: f64) -> bool { (a - b).abs() > 1e-9 * f64::max(1.0, b.abs()) }

/// Compare every column of every row. Returns what differed.
fn compare(name: &str, s: &Value, run: &Run) -> Vec<String> {
    let names = names();
    let mut wrong = Vec::new();
    let rows = s["rows"].as_array().unwrap();
    if rows.len() != run.rows.len() { wrong.push(format!("{name}: {} rows, not {}", run.rows.len(), rows.len())) }
    'rows: for (a, b) in run.rows.iter().zip(rows) {
        let b = row(b);
        let frame = a[0];
        assert_eq!(a.len(), b.len());
        for (i, (a, b)) in a.iter().zip(&b).enumerate() {
            // Only the first row that differs, or the list never ends.
            if differs(*a, *b) { wrong.push(format!("{name}: {} at frame {frame} is {a}, not {b}", names[i])); break 'rows }
        }
    }
    let list = |k: &str| s[k].as_array().unwrap().iter().map(row).collect::<Vec<_>>();
    for (what, ours, theirs) in [("impacts", &run.hits, list("hits")), ("jolts", &run.jolts, list("jolts")), ("pose", &vec![run.pose.clone()], vec![row(&s["pose"])])] {
        let same = ours.len() == theirs.len() && ours.iter().zip(&theirs).all(|(a, b)| a.len() == b.len() && a.iter().zip(b).all(|(a, b)| !differs(*a, *b)));
        if !same { wrong.push(format!("{name}: {what} are {ours:?}, not {theirs:?}")) }
    }
    let replies: Vec<&str> = s["replies"].as_array().unwrap().iter().map(|r| r.as_str().unwrap()).collect();
    if replies != run.replies { wrong.push(format!("{name}: replies are {:?}, not {replies:?}", run.replies)) }
    if differs(run.bottle, num(&s["bottleLeft"])) { wrong.push(format!("{name}: bottle left {}", run.bottle)) }
    wrong
}
/// Farthest distance between the two paths, over all the rows.
fn apart(s: &Value, run: &Run) -> f64 {
    run.rows.iter().zip(s["rows"].as_array().unwrap()).map(|(a, b)| {
        let b = row(b);
        (1..4).map(|i| (a[i] - b[i]).powi(2)).sum::<f64>().sqrt()
    }).fold(0.0, f64::max)
}

#[test]
fn drives_like_the_web_game() {
    let (mut wrong, mut farthest, mut count) = (vec![], 0.0f64, 0);
    for (name, s) in scenarios().filter(|(name, _)| !name.starts_with("crash")) {
        let run = repeat(s);
        farthest = farthest.max(apart(s, &run));
        count += 1;
        wrong.extend(compare(name, s, &run));
    }
    println!("{count} drives, at most {farthest:.1e} m apart");
    assert!(count > 60 && wrong.is_empty(), "{}", wrong.join("\n"));
}

#[test]
fn crashes_like_the_web_game() {
    let (mut wrong, mut farthest, mut count, mut strikes) = (vec![], 0.0f64, 0, 0);
    let (mut impulse, mut exit) = ((f64::INFINITY, 0.0f64), 0.0f64);
    for (name, s) in scenarios().filter(|(name, _)| name.starts_with("crash")) {
        let run = repeat(s);
        farthest = farthest.max(apart(s, &run));
        count += 1;
        for (a, b) in run.hits.iter().zip(s["hits"].as_array().unwrap()) {
            let ratio = a[9] / num(&b[9]);
            impulse = (impulse.0.min(ratio), impulse.1.max(ratio));
            strikes += 1;
        }
        exit = exit.max((run.rows.last().unwrap()[8] - num(&s["rows"].as_array().unwrap().last().unwrap()[8])).abs());
        wrong.extend(compare(name, s, &run));
    }
    println!("{count} crashes, {strikes} impacts, impulse ratios {:.9} to {:.9}, exit speeds within {exit:.1e} m/s, paths within {farthest:.1e} m", impulse.0, impulse.1);
    assert!(count > 70 && strikes > 100 && wrong.is_empty(), "{}", wrong.join("\n"));
}

#[test]
fn a_single_tyre_computes_the_same_forces() {
    for t in GOLDEN["tyres"].as_array().unwrap() {
        let t = row(t);
        let (v, load, side, force) = (t[0], t[1], t[2], t[3]);
        let mut w = tyre::Tyre::default();
        w.reset(v);
        for i in 0..6 {
            w.prepare(tyre::Patch { front: load < 1000.0, vx: v, vy: side, grip: 0.92 - 0.1 * i as f64, load, rest: 2100.0, resistance: 0.014,
                brake: if i == 2 { 900.0 } else { 0.0 }, lever: [0.0, 0.0, 0.0, 1.0, 0.08, 0.02][i], digital: v > 1.0 });
            w.finish(force);
            for (k, a) in [w.tread, w.fx, w.fy, w.slip_ratio, w.skid].into_iter().enumerate() {
                let b = t[4 + i * 5 + k];
                assert!((a - b).abs() <= 1e-12 * f64::max(1.0, b.abs()), "{:?} step {i} value {k}: {a}, not {b}", &t[..4]);
            }
        }
    }
}

#[test]
fn all_eight_cars_have_the_same_measurements() {
    let shapes = GOLDEN["shapes"].as_array().unwrap();
    assert_eq!(shapes.len(), CARS.len());
    for g in shapes {
        let id = g["id"].as_str().unwrap();
        assert!(CARS.contains(&id));
        let s = shape_of(id);
        assert_eq!(s.id, id);
        let (c, k) = (chassis_of(s), Cab::measure(s));
        let f = |k: &str| num(&g["chassis"][k]);
        assert_eq!(c, Chassis { half_base: f("halfBase"), half_track: f("halfTrack"), front: f("front"), back: f("back"), half: f("half"),
            belt: f("belt"), roof: f("roof"), roof_front: f("roofFront"), roof_back: f("roofBack") }, "{id}");
        let f = |k: &str| num(&g["cab"][k]);
        assert_eq!(k, Cab { longer: f("longer"), wider: f("wider"), taller: f("taller"), ahead: f("ahead"), behind: f("behind"), nose: f("nose"),
            tail: f("tail"), shift: f("shift"), lift: f("lift"), half_base: f("halfBase"), half_track: f("halfTrack"), door: f("door"),
            hinge: f("hinge"), grip: f("grip"), raise: f("raise"), pitch: f("pitch"), loud: f("loud") }, "{id}");
        if s.tail.is_empty() { continue }
        let p = shape::perch(s);
        let fitted = [shape::top(s, 0.0, 0.0), shape::top(s, 0.5, 0.9), shape::top(s, -0.6, 1.4), shape::rear(s, 0.2, 0.9), shape::rear(s, -0.55, 0.7), p.z, p.y, p.lid as u8 as f64];
        for (a, b) in fitted.iter().zip(row(&g["fitted"])) { assert!((a - b).abs() < 1e-12, "{id}: {fitted:?}, not {}", g["fitted"]) }
    }
}

/// A gauge of the cost, not a test: cargo test --release --test car speed -- --ignored --nocapture
#[test]
#[ignore]
fn speed() {
    for name in ["slalom yugo", "crash streamed street"] {
        let s = scenarios().find(|(n, _)| *n == name).unwrap().1;
        repeat(s);
        let start = std::time::Instant::now();
        for _ in 0..10 { repeat(s); }
        println!("{name}: {:.1} us a tick", start.elapsed().as_secs_f64() * 1e6 / (10.0 * num(&s["seconds"]) * 120.0));
    }
}
