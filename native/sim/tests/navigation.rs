//! Routes and directions against the web game, see golden/navigation.mts.
use serde::Deserialize;
use std::{io::Read, path::PathBuf, sync::LazyLock, time::Instant};
use zuta_sim::{navigation::{Destination, Direction, Navigation, Notice, Position, length_label, route_between}, roads::Roads};

/// Metres. The recording is rounded to a micrometre, and a route adds up hundreds of legs.
const CLOSE: f64 = 1e-5;
type Goal = (String, f64, f64, Option<f64>, bool);
#[derive(Deserialize)]
struct Drive { goal: Goal, start: [f64; 4], track: Vec<[f64; 4]>, steps: Vec<Vec<serde_json::Value>>, said: Vec<String> }
#[derive(Deserialize)]
struct Golden { routes: Vec<([f64; 4], Goal, Option<Vec<f64>>)>, drives: Vec<Drive>, labels: Vec<(f64, String)>, inside: Vec<[f64; 3]>, axes: Vec<[f64; 5]> }

fn here() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
static GOLDEN: LazyLock<Golden> = LazyLock::new(|| {
    let raw = std::fs::read(here().join("golden/navigation.json.gz")).expect("run golden/navigation.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
});
static ROADS: LazyLock<Roads> = LazyLock::new(|| Roads::load(&here().join("../../public")).unwrap());
fn at([x, y, z, heading]: [f64; 4]) -> Position { Position { x, y, z, heading } }
fn goal((title, x, z, heading, curb): &Goal) -> Destination {
    Destination { title: title.clone(), x: *x, z: *z, heading: *heading, curb: *curb, ..Default::default() }
}

#[test]
fn routes_are_the_same() {
    let (mut wrong, mut found) = (vec![], 0);
    for (i, (a, b, theirs)) in GOLDEN.routes.iter().enumerate() {
        let ours = route_between(&ROADS, at(*a), &goal(b)).map(|r| {
            let last = r.legs.len().wrapping_sub(1);
            let mut v = vec![r.distance, r.legs.len() as f64];
            for (_, l) in r.legs.iter().enumerate().filter(|(k, _)| k % 7 == 0 || *k == last) {
                v.extend([ROADS.road(l.travel.seg).id as f64, l.travel.rev as u8 as f64, l.end.x, l.end.z]);
            }
            v
        });
        found += ours.is_some() as usize;
        let same = match (&ours, theirs) {
            (Some(a), Some(b)) => a.len() == b.len() && a.iter().zip(b).all(|(a, b)| (a - b).abs() <= CLOSE),
            (None, None) => true,
            _ => false,
        };
        if !same { wrong.push(format!("route {i} to {}: {:?}\n  not {:?}", b.0, ours.map(|v| v[..v.len().min(10)].to_vec()), theirs.as_ref().map(|v| &v[..v.len().min(10)]))) }
    }
    println!("{found} of {} routes found", GOLDEN.routes.len());
    assert!(found > 400 && wrong.is_empty(), "{} wrong\n{}", wrong.len(), wrong[..wrong.len().min(8)].join("\n"));
}

#[test]
fn the_driver_hears_the_same() {
    let (mut wrong, mut detours) = (vec![], 0);
    for (n, d) in GOLDEN.drives.iter().enumerate() {
        let mut nav = Navigation::default();
        nav.follow(route_between(&ROADS, at(d.start), &goal(&d.goal)).expect("a route"));
        let (mut said, mut steps) = (vec![], d.steps.iter());
        for (i, p) in d.track.iter().enumerate() {
            match nav.update(&ROADS, 1. / 15., at(*p)) {
                Some(Notice::Arrived(title)) => said.push(format!("Arrived · {title}")),
                Some(Notice::Updated) => said.push("Route updated".into()),
                None => {}
            }
            if i % 5 != 0 && nav.route.is_some() { continue }
            let theirs = steps.next().unwrap();
            let number = |k: usize| theirs[k].as_f64().unwrap();
            let mut same = number(0) == i as f64 && number(1) == said.len() as f64 && number(2) == nav.detours as f64 && (theirs.len() > 3) == nav.step.is_some();
            if let (true, Some(s)) = (same, &nav.step) {
                let direction = match s.direction {
                    Direction::Left => "left", Direction::Right => "right", Direction::Straight => "straight", Direction::UTurn => "uTurn",
                    Direction::Destination => "destination", Direction::SlightLeft => "slightLeft", Direction::SlightRight => "slightRight", Direction::Circle => "circle",
                };
                same = theirs[3] == direction && (number(4) - s.distance).abs() <= CLOSE && (number(5) - s.remaining).abs() <= CLOSE
                    && theirs[6] == *s.street && number(7) == nav.line.len() as f64;
            }
            if !same { wrong.push(format!("drive {n} to {}, step {i}: {:?}, {} on the line, said {said:?}\n  not {theirs:?}", d.goal.0, nav.step, nav.line.len())); break }
        }
        detours += nav.detours;
        if said != d.said { wrong.push(format!("drive {n}: said {said:?}, not {:?}", d.said)) }
    }
    println!("{} drives, {detours} detours", GOLDEN.drives.len());
    assert!(detours > 5 && wrong.is_empty(), "{} wrong\n{}", wrong.len(), wrong[..wrong.len().min(8)].join("\n"));
}

#[test]
fn lights_belong_to_the_same_junctions() {
    let (mut inside, mut axes) = (vec![], vec![]);
    for road in &ROADS.roads {
        for &id in &road.segments {
            let s = &ROADS.segs[id];
            let key = [road.id as f64, s.ax, s.az];
            if ROADS.inside_junction(id) { inside.push(key) }
            for (end, n) in [(0., s.a), (1., s.b)] {
                let axis = ROADS.signal_axis(n, id, 99.);
                if axis != 99. { axes.push([key[0], key[1], key[2], end, axis]) }
            }
        }
    }
    println!("{} links inside junctions, {} shifted lights", inside.len(), axes.len());
    assert!(!GOLDEN.inside.is_empty() && !GOLDEN.axes.is_empty());
    let near = |a: &[f64], b: &[f64]| a.iter().zip(b).all(|(a, b)| (a - b).abs() <= CLOSE);
    let odd: Vec<_> = inside.iter().filter(|a| !GOLDEN.inside.iter().any(|b| near(*a, b))).take(5).collect();
    assert!(inside.len() == GOLDEN.inside.len() && odd.is_empty(), "{} and not {}: {odd:?}", inside.len(), GOLDEN.inside.len());
    let odd: Vec<_> = axes.iter().filter(|a| !GOLDEN.axes.iter().any(|b| near(*a, b))).take(5).collect();
    assert!(axes.len() == GOLDEN.axes.len() && odd.is_empty(), "{} and not {}: {odd:?}", axes.len(), GOLDEN.axes.len());
}

#[test]
fn lengths_read_the_same() {
    for (m, label) in &GOLDEN.labels { assert_eq!(length_label(*m), *label, "{m}") }
}

/// A gauge and not a test.
#[test]
#[ignore]
fn speed() {
    let mut times: Vec<_> = GOLDEN.routes.iter().map(|(a, b, _)| { let t = Instant::now(); route_between(&ROADS, at(*a), &goal(b)); t.elapsed().as_secs_f64() * 1e3 }).collect();
    times.sort_by(f64::total_cmp);
    println!("a route takes {:.2} ms, at most {:.2}", times[times.len() / 2], times[times.len() - 1]);
}
