//! The taxi's sound against the web game, whose answers golden/sound.mts wrote
//! down, and the mixer against what a sound card needs.
use serde::Deserialize;
use std::{collections::HashMap, f64::consts::TAU, io::Read, path::PathBuf, sync::{Arc, LazyLock, Mutex}, time::Instant};
use zuta_sim::car::*;
use zuta_sim::roads::{Roads, TaxiGround};
use zuta_sim::sound::{bank::*, levels::*, mixer::*};
use zuta_sim::{Collider, Ground, GroundHit, Nearby, Pothole, Shape, Surface};

fn here() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
fn golden<T: for<'a> Deserialize<'a>>(name: &str) -> T {
    let raw = std::fs::read(here().join("golden").join(name)).expect("run the scripts in golden/ first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
}

#[derive(Deserialize)]
struct Golden {
    reels: Vec<String>, tracks: Vec<WebTrack>, lags: Vec<[Option<f64>; 4]>, buffers: HashMap<String, Folded>,
    states: Vec<Moment>, yard: Vec<[f64; 5]>, drives: Vec<Heard>,
}
#[derive(Deserialize)]
struct WebTrack { bus: String, filter: Option<(String, f64)>, panned: bool, start: f64, first: [f64; 4], reel: Option<String> }
#[derive(Deserialize)]
struct Folded { length: usize, sides: Vec<Vec<f64>> }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Moment {
    speed: f64, brake: f64, grounded: bool, wheel_speeds: [f64; 4], wheel_load: [f64; 4], wheel_surfaces: [usize; 4],
    wheel_grip: [f64; 4], slip_ratios: [f64; 4], slip_angles: [f64; 4], skids: [f64; 4],
    v: f64, tyres: [f64; 11], brakes: [f64; 4],
}
#[derive(Deserialize)]
struct Heard { name: String, rows: Vec<Vec<f64>>, hits: Vec<[f64; 6]> }
static GOLDEN: LazyLock<Golden> = LazyLock::new(|| golden("sound.json.gz"));
static BANK: LazyLock<Arc<Bank>> = LazyLock::new(|| {
    Arc::new(Bank::load(&here().join("../../public/audio"), &here().join("../baked/sound")))
});

const KINDS: [Surface; 4] = [Surface::Road, Surface::Paving, Surface::Grass, Surface::Water];

#[test]
fn tyres_and_brakes_sound_as_on_the_web() {
    let mut sliding = 0;
    for m in &GOLDEN.states {
        let s = VehicleState {
            speed: m.speed, brake: m.brake, grounded: m.grounded, wheel_speeds: m.wheel_speeds, wheel_load: m.wheel_load,
            wheel_surfaces: m.wheel_surfaces.map(|i| KINDS[i]), wheel_grip: m.wheel_grip, slip_ratios: m.slip_ratios,
            slip_angles: m.slip_angles, skids: m.skids, ..Default::default()
        };
        let (t, b) = (tyre_sound(&s, m.v), brake_sound(&s));
        let ours = [t.roughness, t.rolling, t.tread, t.scrub_level, t.scrub_hz, t.front_level, t.rear_level, t.front_pan, t.rear_pan, t.front_rate, t.rear_rate,
            b.rush_level, b.rush_hz, b.squeal_level, b.squeal_hz];
        for (a, b) in ours.iter().zip(m.tyres.iter().chain(&m.brakes)) { assert!((a - b).abs() <= 1e-11, "{a} is not {b} for {s:?}") }
        assert!(f64::hypot(t.front_level, t.rear_level) <= 0.253 && t.scrub_level <= 0.22 && b.rush_level <= 0.5 && b.squeal_level <= 0.06);
        sliding += (t.front_level > 0.01 && t.rear_level > 0.01) as usize;
    }
    assert!(sliding > 100, "only {sliding} moments slide");
}

#[test]
fn calculated_sounds_are_those_of_the_web() {
    let by_name = |name: &str| match name {
        "Hiss" => Reel::Hiss, "Knock" => Reel::Knock, "Metal" => Reel::Metal, "Click" => Reel::Click, "Shower" => Reel::Shower, "Skid" => Reel::Skid,
        other => panic!("no reel called {other}"),
    };
    assert_eq!(GOLDEN.buffers.len(), 6);
    for (name, web) in &GOLDEN.buffers {
        let clip = &BANK[by_name(name)];
        assert_eq!(clip.left.len(), web.length, "{name}");
        assert_eq!(clip.right.is_some(), web.sides.len() == 2, "{name}");
        let mut worst = 0f64;
        for (ours, theirs) in std::iter::once(&clip.left).chain(&clip.right).zip(&web.sides) {
            assert_eq!(ours.len().div_ceil(32), theirs.len());
            for (run, sum) in ours.chunks(32).zip(theirs) {
                let fold: f64 = run.iter().enumerate().map(|(k, v)| *v as f64 * (k + 1) as f64).sum();
                worst = worst.max((fold - sum).abs());
            }
        }
        println!("{name}: {} samples, runs of 32 within {worst:.1e}", web.length);
        assert!(worst < 2e-5, "{name} is off by {worst}");
    }
}

#[test]
fn recordings_are_there_and_run_at_the_engine_speeds_they_are_taken_for() {
    for (i, reel) in [Reel::Idle, Reel::Low, Reel::Mid, Reel::High].into_iter().enumerate() {
        let clip = &BANK[reel];
        let cycles = RPM[i] * clip.left.len() as f64 / clip.rate / 30.;
        assert!((cycles - [44., 56., 200., 236.][i]).abs() < 1e-9, "{reel:?} holds {cycles} cycles");
    }
    assert_eq!(BANK.missing, Vec::<PathBuf>::new(), "run tools/bake-sound.sh");
    // As long as src/audio/prepare.py made them, without the padding of the MP3s.
    for (reel, seconds) in [(Reel::Glass, 3.045), (Reel::City, 12.236)] {
        let clip = &BANK[reel];
        assert_eq!(clip.right.as_ref().map(Vec::len), Some(clip.left.len()));
        assert_eq!(clip.left.len() as f64 / clip.rate, seconds, "{reel:?}");
    }
}

#[test]
fn unreadable_recordings_are_reported_and_silent() {
    let bank = Bank::load("/nowhere".as_ref(), "/nowhere".as_ref());
    assert_eq!(bank.missing.len(), 7);
    let mut stage = Stage::with(Arc::new(bank));
    stage.desk.lock().unwrap().goal.beds.iter_mut().for_each(|v| v.level = 1.);
    assert!(stage.play(1.).iter().all(|v| v.is_finite()));
    for bytes in [&b""[..], b"RIFF\0\0\0\0WAVEfmt \xff\xff\xff\xff", b"RIFF\0\0\0\0WAVEdata\0\0\0\0"] { assert!(read_wav(bytes).is_err()) }
}

#[test]
fn the_mixer_is_wired_like_the_web_graph() {
    for (i, (ours, web)) in TRACKS.iter().zip(&GOLDEN.tracks).enumerate() {
        assert_eq!(format!("{:?}", ours.bus), web.bus, "bed {i}");
        let filter = ours.filter.map(|(kind, q)| (match kind { Kind::Low => "lowpass", Kind::High => "highpass", Kind::Band => "bandpass" }.to_string(), q));
        assert_eq!(filter, web.filter, "bed {i}");
        assert_eq!(ours.panned, web.panned, "bed {i}");
        if let Some(reel) = &web.reel { assert_eq!(&format!("{:?}", ours.reel), reel, "bed {i}") }
        assert!((ours.start - web.start).abs() < 1e-9, "bed {i} starts at {} and not {}", ours.start, web.start);
        let (f, l) = (ours.first, ours.lag);
        for (a, b) in [f.level, f.rate, f.hz, f.pan].iter().zip(web.first) { assert!((a - b).abs() < 1e-9, "bed {i} begins at {f:?}, not {:?}", web.first) }
        for (a, b) in [l.level, l.rate, l.hz, l.pan].iter().zip(GOLDEN.lags[i]) { assert!(b.is_none_or(|b| b == *a), "bed {i} lags {l:?}, not {:?}", GOLDEN.lags[i]) }
    }
    assert_eq!(GOLDEN.tracks.len(), BEDS);
}

#[derive(Deserialize)]
struct Drive {
    name: String, start: [f64; 4], wet: f64, car: Option<String>, setup: HashMap<String, f64>, keys: bool, frames: Vec<f64>, inputs: [Vec<f64>; 3],
}
#[derive(Deserialize)]
struct Drives { drives: Vec<Drive> }

/// The yard of golden/sound.mts: a pothole, setts and four walls.
struct Yard;
impl Ground for Yard {
    fn ground(&self, x: f64, z: f64, _: f64) -> GroundHit {
        let (u, v) = ((-z - 15.) / 0.9, (x - 0.66) / 0.5);
        let r = u * u + v * v;
        let dip = if r < 1. { 0.07 * (1. - r) } else { 0. };
        let pothole = (dip != 0.).then_some(Pothole { size: 0.8, depth: 0.07, long: 0.9 });
        let surface = if pothole.is_none() && z < -60. { Surface::Paving } else { Surface::Road };
        GroundHit { y: -dip, surface, grip: 1., pothole, dip }
    }
}
impl Nearby for Yard {
    fn nearby(&self, _: f64, _: f64, _: f64, out: &mut Vec<Collider>) {
        for (id, [x1, z1, x2, z2]) in [[-50., 30., -50., -150.], [50., 30., 50., -150.], [-50., 30., 50., 30.], [-50., -150., 50., -150.]].into_iter().enumerate() {
            out.push(Collider { id: id as u64, y: -1., height: 4., shape: Shape::Wall { x1, z1, x2, z2, thickness: None } });
        }
    }
}
struct Nothing;
impl Nearby for Nothing { fn nearby(&self, _: f64, _: f64, _: f64, _: &mut Vec<Collider>) {} }

fn yard_input(time: f64, keys: bool) -> DriveInput {
    let [_, throttle, brake, steer, hand] = *GOLDEN.yard.iter().rfind(|row| row[0] <= time).unwrap();
    DriveInput { throttle, brake, steer, handbrake: hand != 0., brake_only: true, digital_steer: keys, digital_pedals: keys, ..Default::default() }
}

/// Drive as golden/sound.mts did and compare what is asked of the mixer.
fn same_drive(web: &Heard, mut p: Physics, frames: &[f64], count: usize, wet: f64, ground: &dyn Ground, near: &dyn Nearby, input: impl Fn(usize) -> DriveInput) {
    let (mut ear, mut desk) = (Ear::default(), Desk::default());
    let (mut rows, mut hits) = (web.rows.iter(), web.hits.iter());
    for i in 0..count {
        let dt = frames[i % frames.len()];
        let s = p.step(dt, &input(i), 0., ground, near);
        ear.listen(dt, s, i % 2000 >= 1000, wet * f64::max(0., (i as f64 / 500.).sin()), &mut desk);
        let lungs = f64::sin(i as f64 / 90.);
        breathe(f64::max(0., lungs), f64::max(0., -lungs), i % 2000 >= 1000, &mut desk);
        for h in &desk.hits {
            let ours = [i as f64, GOLDEN.reels.iter().position(|r| *r == format!("{:?}", h.reel)).unwrap() as f64, h.level, h.rate, h.pan, h.delay];
            let theirs = hits.next().unwrap_or_else(|| panic!("{}: {h:?} at frame {i} is not on the web", web.name));
            assert!(ours.iter().zip(theirs).all(|(a, b)| (a - b).abs() < 1e-6), "{}: {ours:?} is not {theirs:?}", web.name);
        }
        desk.hits.clear();
        if i % 40 == 39 {
            let g = &desk.goal;
            let ours = g.beds.iter().flat_map(|v| [v.level, v.rate, v.hz, v.pan]).chain([g.intake_hz, g.outside, g.outside_hz]);
            for (k, (a, b)) in ours.zip(rows.next().unwrap()).enumerate() {
                // The web leaves a goal alone until it has moved by 0.00005.
                assert!((a - b).abs() < 5.1e-5, "{}: value {} of bed {} is {a} and not {b} at frame {i}", web.name, k % 4, k / 4);
            }
        }
    }
    assert!(rows.next().is_none() && hits.next().is_none(), "{}: the web heard more", web.name);
}

#[test]
fn whole_drives_ask_for_the_same_sounds() {
    let mut roads = Roads::load_for_driving(&here().join("../../public")).unwrap();
    let (yard, streets) = GOLDEN.drives.split_last().unwrap();
    let drives = golden::<Drives>("drive.json.gz").drives;
    assert_eq!(drives.len(), streets.len());
    for (web, d) in streets.iter().zip(&drives) {
        assert_eq!(web.name, d.name);
        roads.wet = d.wet;
        let ground = TaxiGround(&roads);
        let mut p = Physics::new();
        if let Some(car) = &d.car { p.fit(&chassis_of(shape_of(car))) }
        let set = |name: &str| d.setup.get(name).copied().unwrap_or(1.);
        p.tune(&Setup {
            gears: d.setup.get("gears").map_or(4, |g| *g as i32), torque: set("torque"), grip: set("grip"), brakes: set("brakes"), wet: set("wet"),
            rough: d.setup.get("rough").copied().unwrap_or(0.), ..Setup::STOCK
        });
        p.reset(d.start[0], d.start[1], d.start[2], d.start[3], 0., &ground);
        same_drive(web, p, &d.frames, d.inputs[0].len(), d.wet, &ground, &Nothing, |i| DriveInput {
            throttle: d.inputs[0][i], brake: d.inputs[1][i], steer: d.inputs[2][i], brake_only: true, digital_steer: d.keys, digital_pedals: d.keys, ..Default::default()
        });
    }
    let mut p = Physics::new();
    p.reset(0., 0., 0., 0., 0., &Yard);
    same_drive(yard, p, &[1. / 60.], 32 * 60, 1., &Yard, &Yard, |i| yard_input(i as f64 / 60., true));
    for reel in ["Knock", "Metal", "Click", "Glass"] {
        let k = GOLDEN.reels.iter().position(|r| r == reel).unwrap() as f64;
        assert!(yard.hits.iter().any(|h| h[1] == k), "no {reel} in the yard");
    }
}

#[test]
fn a_car_put_back_on_the_road_makes_no_thump() {
    let (mut ear, mut desk) = (Ear::default(), Desk::default());
    let s = |travel: f64, gear| VehicleState { travel: [travel; 4], gear, speed: 9., vx: 9., ..Default::default() };
    let mut heard = |ear: &mut Ear, s: &VehicleState| {
        desk.hits.clear();
        ear.listen(0.2, s, false, 0., &mut desk);
        desk.hits.len()
    };
    assert_eq!(heard(&mut ear, &s(0.08, 1)), 0);
    assert_eq!(heard(&mut ear, &s(0., 1)), 0);
    assert_eq!(heard(&mut ear, &s(0.08, 1)), 1);
    assert_eq!(heard(&mut ear, &s(0., 2)), 2);
    ear.moved();
    assert_eq!(heard(&mut ear, &s(0.08, 1)), 0);
}

// The mixer.

const OUT: u32 = 48000;
struct Stage { mixer: Mixer, desk: Arc<Mutex<Desk>> }
impl Stage {
    fn with(bank: Arc<Bank>) -> Stage {
        let desk = Arc::new(Mutex::new(Desk::default()));
        Stage { mixer: Mixer::new(bank, desk.clone(), OUT), desk }
    }
    fn new() -> Stage { Stage::with(BANK.clone()) }
    fn play(&mut self, seconds: f64) -> Vec<f32> {
        let mut out = vec![0f32; (seconds * OUT as f64) as usize / FRAMES * FRAMES * 2];
        for block in out.chunks_exact_mut(2 * FRAMES) { self.mixer.block(block.try_into().unwrap()) }
        out
    }
}
fn peak(out: &[f32]) -> f32 { out.iter().fold(0., |a, v| a.max(v.abs())) }
fn loud(desk: &mut Desk) {
    desk.goal.beds.iter_mut().for_each(|v| v.level = 1.);
    for reel in [Reel::Knock, Reel::Metal, Reel::Glass, Reel::Click] {
        for pan in [-0.65, 0., 0.65] { desk.play(Hit { reel, level: 1.06, rate: 1.2, pan, delay: 0.01 }) }
    }
}

#[test]
fn everything_at_once_stays_within_bounds_and_then_falls_silent() {
    let mut stage = Stage::new();
    for _ in 0..50 {
        loud(&mut stage.desk.lock().unwrap());
        let out = stage.play(0.2);
        assert!(out.iter().all(|v| v.is_finite()));
        assert!(peak(&out) <= 0.94, "{}", peak(&out));
    }
    stage.desk.lock().unwrap().goal.beds.iter_mut().for_each(|v| v.level = 0.);
    stage.play(8.);
    let rest = peak(&stage.play(1.));
    assert!(rest < 1e-6, "still {rest}");
    assert_eq!(peak(&Stage::new().play(1.)), 0.);
}

#[test]
fn filters_pass_what_web_audio_filters_pass() {
    // Measured with a sine at the corner frequency and far from it.
    let gain = |kind, q: f64, hz: f64, at: f64| {
        let mut f = Filter::default();
        f.tune(kind, hz, q, OUT as f64);
        (0..OUT).map(|i| f.run(0, (TAU * at * i as f64 / OUT as f64).sin())).skip(OUT as usize / 2).fold(0., f64::max)
    };
    let corner = 10f64.powf(0.65 / 20.);
    for (kind, q, at, want) in [(Kind::Low, 0.65, 1000., corner), (Kind::High, 0.65, 1000., corner), (Kind::Band, 0.8, 1000., 1.),
        (Kind::Low, 0.65, 50., 1.), (Kind::High, 0.65, 15000., 1.), (Kind::Band, 0.8, 50., 0.0625)] {
        let g = gain(kind, q, 1000., at);
        assert!((g - want).abs() < 0.01, "{kind:?} at {at} Hz lets {g} through, not {want}");
    }
}

/// Strength of one frequency in the left channel.
fn tone(out: &[f32], hz: f64) -> f64 {
    let n = out.len() / 2;
    let (mut re, mut im) = (0., 0.);
    for (i, v) in out.iter().step_by(2).enumerate() {
        let window = 0.5 - 0.5 * (TAU * i as f64 / n as f64).cos();
        let (s, c) = (TAU * hz * i as f64 / OUT as f64).sin_cos();
        re += *v as f64 * window * c;
        im += *v as f64 * window * s;
    }
    f64::hypot(re, im) / n as f64
}

#[test]
fn the_engine_fires_twice_a_turn_at_every_speed() {
    for rpm in [900., 1700., 2553., 3900., 6000.] {
        let mut stage = Stage::new();
        let state = VehicleState { rpm, engine_load: 0.6, ..Default::default() };
        Ear::default().listen(0., &state, false, 0., &mut stage.desk.lock().unwrap());
        // Without the hum of the city.
        stage.desk.lock().unwrap().bed(Bed::City).level = 0.;
        stage.play(1.);
        let out = stage.play(2.);
        // The pitch whose multiples hold most, looked for a fifth to either side.
        let strength = |f: f64| (1..=4).map(|k| tone(&out, f * k as f64)).sum::<f64>();
        let firing = rpm / 30.;
        let best = (-80..=80).map(|i| firing * (1. + i as f64 * 0.0025)).max_by(|a, b| strength(*a).total_cmp(&strength(*b))).unwrap();
        println!("{rpm} rpm: {best:.2} Hz heard, {firing:.2} Hz expected, peak {:.2}", peak(&out));
        assert!((best / firing - 1.).abs() < 0.004, "{best} Hz at {rpm} rpm instead of {firing}");
        assert!(peak(&out) > 0.02);
    }
}

#[test]
fn a_jump_of_the_levels_does_not_click() {
    // The brakes squeal as pure tones, so any step in the sound stands out.
    let steepest = |out: &[f32]| out.chunks_exact(2).map(|f| f[0]).collect::<Vec<_>>().windows(3).map(|w| (w[2] - 2. * w[1] + w[0]).abs()).fold(0., f32::max);
    let mut stage = Stage::new();
    let set = |stage: &Stage, level: f64, outside: f64, hz: f64| {
        let mut desk = stage.desk.lock().unwrap();
        *desk.bed(Bed::Shoe1) = Voice { level, rate: 700., hz: 0., pan: 0. };
        (desk.goal.outside, desk.goal.outside_hz) = (outside, hz);
    };
    set(&stage, 0.4, 1., 15800.);
    stage.play(2.);
    let steady = steepest(&stage.play(0.5));
    let mut worst = 0f32;
    for (level, outside, hz) in [(0., 1., 15800.), (0.4, 1., 15800.), (0.4, 0.66, 2130.), (0.4, 1., 15800.), (0.1, 0.66, 2130.), (0.4, 1., 15800.)] {
        set(&stage, level, outside, hz);
        worst = worst.max(steepest(&stage.play(0.3)));
    }
    println!("bends by {steady:.5} when steady, {worst:.5} in a jump");
    assert!(worst < steady * 1.15);

    // The panned skid is no pure tone. Compare it with itself at either side.
    let mut stage = Stage::new();
    let pan = |stage: &Stage, pan: f64| *stage.desk.lock().unwrap().bed(Bed::FrontSkid) = Voice { level: 0.3, rate: 0.7, hz: 0., pan };
    pan(&stage, -0.43);
    stage.play(1.);
    let steady = steepest(&stage.play(3.5));
    for side in [0.43, -0.43, 0.43, -0.43] {
        pan(&stage, side);
        assert!(steepest(&stage.play(0.3)) <= steady * 1.05);
    }
}

#[test]
fn an_engine_that_was_silent_comes_back_in_step() {
    // Two stages, one of which was stalled for a while.
    let sound = |stalled: bool| {
        let (mut stage, mut ear) = (Stage::new(), Ear::default());
        let mut run = |stalled, seconds| {
            let s = VehicleState { rpm: 1500., stalled, ..Default::default() };
            ear.listen(0., &s, false, 0., &mut stage.desk.lock().unwrap());
            stage.play(seconds)
        };
        run(false, 1.);
        run(stalled, 2.);
        run(false, 1.);
        run(false, 0.2)
    };
    let worst = sound(false).iter().zip(sound(true)).map(|(a, b)| (a - b).abs()).fold(0., f32::max);
    assert!(worst < 1e-4, "{worst}");
}

/// Printed, not judged: cargo test --release sound_speed -- --ignored --nocapture
#[test]
#[ignore]
fn sound_speed() {
    let start = Instant::now();
    let bank = Arc::new(Bank::load(&here().join("../../public/audio"), &here().join("../baked/sound")));
    println!("the bank takes {:.0} ms", start.elapsed().as_secs_f64() * 1e3);
    let mut stage = Stage::with(bank);
    for name in ["idling in the dry", "everything at once"] {
        if name.starts_with('e') { loud(&mut stage.desk.lock().unwrap()) } else {
            Ear::default().listen(0., &VehicleState::default(), false, 0., &mut stage.desk.lock().unwrap());
        }
        let start = Instant::now();
        let mut slowest = 0f64;
        for _ in 0..10 * OUT as usize / FRAMES {
            let block = Instant::now();
            stage.mixer.block(&mut [0.; 2 * FRAMES]);
            slowest = slowest.max(block.elapsed().as_secs_f64());
        }
        println!("{name}: {:.2} ms for a second of sound, slowest block {:.3} of {:.2} ms", start.elapsed().as_secs_f64() * 100., slowest * 1e3, FRAMES as f64 / OUT as f64 * 1e3);
    }
}

/// To judge by ear: cargo test --release render -- --ignored --nocapture
/// writes 20 seconds to $DRIVE_WAV: idle, away through the gears, brakes, a
/// skid with the handbrake, the wall, and rain at the end, seen from the seat.
#[test]
#[ignore]
fn render_a_drive() {
    let file = std::env::var("DRIVE_WAV").expect("set DRIVE_WAV to the file to write");
    let (mut stage, mut ear, mut p) = (Stage::new(), Ear::default(), Physics::new());
    p.reset(0., 0., 0., 0., 0., &Yard);
    let (mut out, mut events) = (vec![], vec![]);
    let mut gear = 1;
    for i in 0..20 * 60 {
        let t = i as f64 / 60.;
        let base = DriveInput { brake_only: true, digital_steer: true, digital_pedals: true, ..Default::default() };
        let input = match t {
            ..1.5 => base,
            ..9.5 => DriveInput { throttle: 1., ..base },
            ..10.3 => DriveInput { brake: 1., ..base },
            ..12.2 => DriveInput { steer: 1., handbrake: true, ..base },
            _ => DriveInput { throttle: 1., ..base },
        };
        // Cuts: toward the wall, and away again for the rain.
        if let Some((z, speed)) = match i { 780 => Some((-138., 11.)), 900 => Some((0., 7.)), _ => None } {
            p.reset(0., 0., z, 0., speed, &Yard);
            ear.moved();
        }
        let s = p.step(1. / 60., &input, 0., &Yard, &Yard);
        if s.gear != gear { events.push(format!("{t:.1} s gear {}", s.gear)); gear = s.gear }
        for h in &s.impacts { events.push(format!("{t:.1} s hits with {:.2}", h.energy)) }
        if i % 60 == 0 { events.push(format!("{t:.0} s {:.0} km/h, skids {:.1?}", s.speed * 3.6, s.skids)) }
        ear.listen(1. / 60., s, t > 17.5, f64::clamp((t - 14.5) / 1.5, 0., 1.), &mut stage.desk.lock().unwrap());
        out.extend(stage.play((i + 1) as f64 / 60. - out.len() as f64 / 2. / OUT as f64));
    }
    println!("{}", events.join(", "));
    for (i, second) in out.chunks(OUT as usize * 2).enumerate() {
        let rms = (second.iter().map(|v| (v * v) as f64).sum::<f64>() / second.len() as f64).sqrt();
        println!("{i:>2} s: peak {:.2}, average {rms:.3}", peak(second));
    }
    let size = out.len() as u32 * 2;
    let mut wav = vec![];
    wav.extend(b"RIFF");
    wav.extend((36 + size).to_le_bytes());
    wav.extend(b"WAVEfmt ");
    wav.extend(16u32.to_le_bytes());
    for v in [1u16, 2] { wav.extend(v.to_le_bytes()) }
    for v in [OUT, OUT * 4] { wav.extend(v.to_le_bytes()) }
    for v in [4u16, 16] { wav.extend(v.to_le_bytes()) }
    wav.extend(b"data");
    wav.extend(size.to_le_bytes());
    for v in out { wav.extend(((v * 32767.) as i16).to_le_bytes()) }
    std::fs::write(&file, wav).unwrap();
}
