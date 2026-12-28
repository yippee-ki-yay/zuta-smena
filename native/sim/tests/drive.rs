//! Whole drives over the real map: golden/drive.mts drove the web game along
//! real streets and wrote down the inputs of every frame. The same inputs must
//! bring this car to the same places.
use serde::Deserialize;
use std::{collections::BTreeMap, io::Read, path::PathBuf, sync::LazyLock, time::Instant};
use zuta_sim::car::*;
use zuta_sim::roads::{Roads, TaxiGround, profiles::is_in_tunnel};
use zuta_sim::{Collider, Nearby, Surface};

/// The largest difference allowed in any column: metres, radians, m/s, rpm and
/// newtons alike. What is seen is the last bit of a 64-bit number.
const CLOSE: f64 = 1e-9;

#[derive(Deserialize)]
struct Drive {
    name: String, start: [f64; 4], wet: f64,
    /// None for the Yugo of the first day, which the game never fits.
    car: Option<String>, setup: BTreeMap<String, f64>, keys: bool, frames: Vec<f64>,
    /// Throttle, brake and steering of every frame.
    inputs: [Vec<f64>; 3],
    rows: Vec<Vec<f64>>, hits: Vec<Vec<f64>>, jolts: Vec<Vec<f64>>,
}
#[derive(Deserialize)]
struct Golden { names: Vec<String>, drives: Vec<Drive> }
fn here() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
fn public() -> PathBuf { here().join("../../public") }
static GOLDEN: LazyLock<Golden> = LazyLock::new(|| {
    let raw = std::fs::read(here().join("golden/drive.json.gz")).expect("run golden/drive.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
});

struct Nothing;
impl Nearby for Nothing { fn nearby(&self, _: f64, _: f64, _: f64, _: &mut Vec<Collider>) {} }

fn setup(given: &BTreeMap<String, f64>) -> Setup {
    let mut s = Setup::STOCK;
    for (k, v) in given {
        match k.as_str() {
            "gears" => s.gears = *v as i32, "torque" => s.torque = *v, "grip" => s.grip = *v, "brakes" => s.brakes = *v,
            "rough" => s.rough = *v, "wet" => s.wet = *v,
            other => panic!("no setting called {other}"),
        }
    }
    s
}
fn row(frame: usize, p: &Physics) -> Vec<f64> {
    let (s, r) = (&p.state, p.render_state());
    let surface = [Surface::Road, Surface::Paving, Surface::Grass, Surface::Water].iter().position(|k| *k == s.surface).unwrap();
    let mut row = vec![frame as f64, s.x, s.y, s.z, s.heading, s.speed, s.gear as f64, s.rpm, s.vy, s.steer, s.yaw_rate, s.brake,
        s.engine_load, s.slip, s.roll, surface as f64, s.grounded as u8 as f64];
    for four in [s.travel, s.wheel_load, s.wheel_grip] { row.extend(four) }
    row.extend([r.x, r.y, r.z, r.heading]);
    row
}
struct Run { rows: Vec<Vec<f64>>, hits: Vec<Vec<f64>>, jolts: Vec<Vec<f64>> }
fn repeat(d: &Drive, roads: &Roads) -> Run {
    let ground = TaxiGround(roads);
    let mut p = Physics::new();
    if let Some(car) = &d.car { p.fit(&chassis_of(shape_of(car))) }
    p.tune(&setup(&d.setup));
    p.reset(d.start[0], d.start[1], d.start[2], d.start[3], 0., &ground);
    let mut run = Run { rows: vec![row(0, &p)], hits: vec![], jolts: vec![] };
    for i in 0..d.inputs[0].len() {
        let input = DriveInput { throttle: d.inputs[0][i], brake: d.inputs[1][i], steer: d.inputs[2][i], brake_only: true,
            digital_steer: d.keys, digital_pedals: d.keys, ..Default::default() };
        let frame = i + 1;
        let s = p.step(d.frames[i % d.frames.len()], &input, 0., &ground, &Nothing);
        run.hits.extend(s.impacts.iter().map(|h| vec![frame as f64, h.wheel as u8 as f64, h.x, h.y, h.z, h.speed, h.impulse, h.energy]));
        if let Some(j) = s.pothole { run.jolts.push(vec![frame as f64, j.size, j.side]) }
        if frame % 10 == 0 { run.rows.push(row(frame, &p)) }
    }
    run
}
fn same(ours: &[Vec<f64>], theirs: &[Vec<f64>]) -> bool {
    ours.len() == theirs.len() && ours.iter().zip(theirs).all(|(a, b)| a.len() == b.len() && a.iter().zip(b).all(|(a, b)| (a - b).abs() <= CLOSE))
}

#[test]
fn the_same_inputs_lead_to_the_same_places() {
    let mut roads = Roads::load_for_driving(&public()).unwrap();
    let mut wrong = vec![];
    for d in &GOLDEN.drives {
        roads.wet = d.wet;
        let run = repeat(d, &roads);
        assert_eq!(run.rows.len(), d.rows.len(), "{}", d.name);
        let time = d.frames.iter().sum::<f64>() / d.frames.len() as f64;
        println!("{}: {} frames, {:.1} s, {} potholes, {} impacts", d.name, d.inputs[0].len(), d.inputs[0].len() as f64 * time, d.jolts.len(), d.hits.len());
        let high = d.rows.iter().map(|r| r[2] - roads.land.at(r[1], r[3])).fold(0., f64::max);
        let covered = d.rows.iter().filter(|r| is_in_tunnel(&roads, r[1], r[2], r[3])).count();
        println!("  up to {high:.1} m over the land, {covered} of {} rows in a tunnel", d.rows.len());
        if d.name.starts_with("Brankov") { assert!(high > 5., "never on the bridge") }
        if d.name.starts_with("Terazijski") { assert!(covered > 20, "never in the tunnel") }
        for (k, name) in GOLDEN.names.iter().enumerate() {
            let (mut worst, mut at, mut first) = (0.0f64, 0, None);
            for (i, (a, b)) in run.rows.iter().zip(&d.rows).enumerate() {
                assert_eq!(a.len(), b.len());
                let e = (a[k] - b[k]).abs();
                if !(e <= worst) { worst = e; at = i }
                if first.is_none() && !(e <= CLOSE) { first = Some(i) }
            }
            if worst != 0. { println!("  {name:>14}: at most {worst:.2e}, at frame {}", at * 10) }
            if let Some(i) = first {
                wrong.push(format!("{}: {name} is {} and not {} at frame {}, and {worst:.2e} off at frame {}", d.name, run.rows[i][k], d.rows[i][k], i * 10, at * 10));
            }
        }
        if !same(&run.hits, &d.hits) { wrong.push(format!("{}: impacts are {:?}, not {:?}", d.name, run.hits, d.hits)) }
        if !same(&run.jolts, &d.jolts) { wrong.push(format!("{}: potholes are {:?}, not {:?}", d.name, run.jolts, d.jolts)) }
    }
    assert!(GOLDEN.drives.len() >= 4 && wrong.is_empty(), "{}", wrong.join("\n"));
}

/// A gauge and not a test:
/// cargo test --release --test drive -- --ignored --nocapture
#[test]
#[ignore]
fn speed() {
    for _ in 0..3 {
        let t = Instant::now();
        let roads = Roads::load_for_driving(&public()).unwrap();
        println!("the map with rails and potholes loads in {:.0} ms", t.elapsed().as_secs_f64() * 1e3);
        drop(roads);
    }
    let roads = Roads::load_for_driving(&public()).unwrap();
    for d in &GOLDEN.drives {
        let time = d.frames.iter().sum::<f64>() / d.frames.len() as f64;
        let ticks = 120. * time * d.inputs[0].len() as f64;
        let best = (0..5).map(|_| { let t = Instant::now(); repeat(d, &roads); t.elapsed().as_secs_f64() }).fold(f64::INFINITY, f64::min);
        println!("{}: {:.2} us a tick, {ticks:.0} ticks", d.name, best * 1e6 / ticks);
    }
}
