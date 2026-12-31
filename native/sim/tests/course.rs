//! Cars, buses and two-wheelers on the streets of the real map:
//! golden/course.mts drove them with the web game's Course. The same starts and
//! seeds must take the same turns to the same places at the same speeds.
use serde::Deserialize;
use std::{io::Read, path::PathBuf, sync::Arc, time::Instant};
use zuta_sim::fleet::{BUS, FleetCar};
use zuta_sim::roads::{Roads, SegId, Travel};
use zuta_sim::traffic::single_file::stop_gap;
use zuta_sim::traffic::{BusTrip, Buses, Course, Lanes, Manner, Rng, stop_line};

/// Largest difference allowed, in metres, radians and m/s. The recording is
/// rounded to 1e-7.
const CLOSE: f64 = 1e-6;

#[derive(Deserialize)]
struct Drive {
    /// Way, number of the segment, direction, lane, kind of vehicle and seed.
    start: [i64; 6], t: f64, pace: f64, bold: bool, rush: f64,
    line: Vec<Vec<f64>>, rows: Vec<Vec<f64>>, events: Vec<Vec<f64>>,
}
#[derive(Deserialize)]
struct Golden {
    frames: Vec<f64>, ticks: usize, row: usize, aims: Vec<f64>,
    asides: Vec<(i64, usize, Vec<f64>, Vec<f64>)>, stops: Vec<(i64, usize, i64, f64)>, courses: Vec<Drive>,
    narrow: Vec<(i64, Way, Way)>, gaps: Vec<(i64, f64)>, buses: Vec<Bus>, begins: usize,
}
/// Where a passage ends (way, segment, direction), and the same of those that go on.
type Way = ([i64; 3], Vec<[i64; 3]>);
#[derive(Deserialize)]
struct Bus { board: usize, steps: usize, ticks: usize, rows: Vec<Vec<f64>> }
fn golden() -> Golden {
    let raw = std::fs::read(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("golden/course.json.gz")).expect("run golden/course.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
}
fn map() -> Roads { Roads::load(&PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../public")).unwrap() }
fn seg(g: &Roads, way: i64, i: usize) -> SegId { g.roads[g.by_id[&way]].segments[i] }

struct Run { line: Vec<Vec<f64>>, rows: Vec<Vec<f64>>, events: Vec<Vec<f64>> }
fn repeat(g: &Roads, lanes: &Arc<Lanes>, golden: &Golden, k: usize) -> Run {
    let Drive { start: [way, i, rev, lane, kind, seed], t, pace, bold, rush, .. } = golden.courses[k];
    let kind = kind as usize;
    let manner = Manner { pace, rush_until: rush, bold };
    let mut route = Course::new(g, lanes, seg(g, way, i as usize), t, rev == 1, lane, Rng::new(seed), kind == BUS, kind);
    let mut car = FleetCar { id: k as i64, kind, speed: 4., ..Default::default() };
    let line = route.line.iter().map(|p| vec![g.road(p.path.seg).id as f64, p.path.rev as u8 as f64, p.lane as f64, p.stop as f64,
        p.knees.as_ref().map_or(0., |k| k.len() as f64), p.x, p.z, p.y, p.d, p.clearance, p.sharpness]).collect();
    let mut run = Run { line, rows: vec![], events: vec![] };
    let mut clock = (k as f64 * 7.3) % 32.;
    route.place(g, &mut car, 0.);
    for i in 0..golden.ticks {
        let (dt, n) = (golden.frames[i % golden.frames.len()], i as f64);
        clock += dt;
        if i % 70 == 40 {
            let next = route.change_lane(g, None, if (i + k) % 2 == 1 { 1 } else { -1 }, car.speed, (k * 2119 + i) as i64, i % 3 == 0);
            let open = next.is_some();
            if let Some(next) = next { route = next }
            run.events.push(vec![n, 1., open as u8 as f64, route.s]);
        }
        if i % 90 == 65 {
            let mut asked = 0.;
            let made = route.keep_right(g, kind, car.speed, |p, _, d| { asked += 1.; k % 5 > 0 || d < 20. || p.x * 1000. % 7. < 3. });
            run.events.push(vec![n, 2., made as u8 as f64, asked]);
        }
        if i % 50 == 5 {
            let q = route.line[route.current + 1..].iter().find(|q| q.stop & 1 != 0).map(|q| q.id);
            let mode = (i / 5 + k) % 3;
            route.blocked = q.filter(|_| mode == 1);
            route.early = q.filter(|_| mode == 2);
        }
        if i % 210 == 150 {
            let f = (k % 7) as f64 / 4. - 0.75;
            car.x += f;
            car.z -= f * 0.6;
            car.heading += f * 0.24;
            let back = route.rejoin(g, &car);
            run.events.push(vec![n, 3., back as u8 as f64, route.s]);
        }
        let wanted = route.speed(g, clock, &car, manner);
        car.speed = (car.speed + (wanted - car.speed).min(2.4 * dt).max(-6. * dt)).max(0.);
        route.place(g, &mut car, dt);
        let over = route.remaining() < 4.;
        if (i + 1) % golden.row == 0 || over {
            let p = route.target(g, golden.aims[run.rows.len() % golden.aims.len()]);
            let q = &route.line[route.current + 1];
            run.rows.push(vec![n, g.road(q.path.seg).id as f64, q.path.rev as u8 as f64, q.lane as f64, route.current as f64, route.line.len() as f64,
                p.elevated as u8 as f64, car.x, car.y, car.z, car.heading, car.pitch, car.roll, car.spin, car.speed, wanted, route.s, p.x, p.y, p.z]);
        }
        if over { break }
    }
    run
}
/// The first and the largest difference between two tables.
fn compare(what: &str, ours: &[Vec<f64>], theirs: &[Vec<f64>], worst: &mut f64) -> Option<String> {
    let mut first = None;
    for (i, (a, b)) in ours.iter().zip(theirs).enumerate() {
        for (j, (p, q)) in a.iter().zip(b).enumerate() {
            let e = (p - q).abs();
            if !(e <= CLOSE) && first.is_none() { first = Some(format!("{what} {i}, column {j}: {p} and not {q}\n    {a:?}\n    {b:?}")) }
            if e.is_nan() || e > *worst { *worst = e }
        }
    }
    if first.is_none() && ours.len() != theirs.len() { first = Some(format!("{} {what}s and not {}", ours.len(), theirs.len())) }
    first
}

#[test]
fn lanes_move_over_and_stop_as_in_the_original() {
    let (g, golden) = (map(), golden());
    let lanes = Lanes::new(&g);
    let (mut wrong, mut seen, mut worst) = (vec![], 0, 0f64);
    let mut known = golden.asides.iter().peekable();
    for (r, road) in g.roads.iter().enumerate() {
        if !road.one || road.segments.is_empty() { continue }
        for i in 0..road.lanes as usize {
            let bends = lanes.bends(&g, r, i);
            let (mut by, mut d) = (vec![], 0.);
            while d <= road.length { by.push(lanes.aside(&g, r, i, d)); d += 5.3 }
            let (want_bends, want_by) = match known.next_if(|q| q.0 == road.id && q.1 == i) {
                Some(q) => { seen += 1; (q.2.clone(), q.3.clone()) }
                None => (vec![], vec![0.; by.len()]),
            };
            wrong.extend(compare(&format!("way {} lane {i} bends", road.id), &[bends], &[want_bends], &mut worst));
            wrong.extend(compare(&format!("way {} lane {i} aside", road.id), &[by], &[want_by], &mut worst));
        }
    }
    for &(way, i, end, want) in &golden.stops {
        let s = seg(&g, way, i);
        let node = if end == 1 { g.segs[s].b } else { g.segs[s].a };
        wrong.extend(compare(&format!("way {way} segment {i} stop"), &[vec![stop_line(&g, node, s)]], &[vec![want]], &mut worst));
    }
    println!("{seen} lanes that move over, {} stop lines, at most {worst:.1e} off", golden.stops.len());
    assert!(seen == golden.asides.len() && seen > 100 && wrong.is_empty(), "{seen} of {}, {} wrong:\n{}", golden.asides.len(), wrong.len(), wrong[..wrong.len().min(12)].join("\n"));
}
#[test]
fn the_same_starts_take_the_same_ways() {
    let (g, golden) = (map(), golden());
    let lanes = Arc::new(Lanes::new(&g));
    let (mut wrong, mut worst) = (vec![], 0f64);
    for (k, d) in golden.courses.iter().enumerate() {
        let run = repeat(&g, &lanes, &golden, k);
        let mut found: Vec<String> = compare("waypoint", &run.line, &d.line, &mut worst).into_iter().collect();
        found.extend(compare("row", &run.rows, &d.rows, &mut worst));
        found.extend(compare("event", &run.events, &d.events, &mut worst));
        if !found.is_empty() { wrong.push(format!("course {k} from {:?}:\n  {}", d.start, found.join("\n  "))) }
    }
    println!("{} courses, {} rows, at most {worst:.1e} off", golden.courses.len(), golden.courses.iter().map(|c| c.rows.len()).sum::<usize>());
    assert!(golden.courses.len() > 250 && wrong.is_empty(), "{} wrong:\n{}", wrong.len(), wrong[..wrong.len().min(8)].join("\n"));
}
#[test]
fn narrow_streets_let_one_side_through() {
    let (g, golden) = (map(), golden());
    let lanes = Lanes::new(&g);
    let name = |t: Travel| [g.road(t.seg).id, g.road(t.seg).segments.iter().position(|s| *s == t.seg).unwrap() as i64, t.rev as i64];
    let ours: Vec<(i64, Way, Way)> = (0..g.roads.len()).filter_map(|r| {
        let of = |rev| -> Option<Way> { let (end, exits) = lanes.passages.ends(lanes.passages.flow(r, rev)?); Some((name(end), exits.into_iter().map(name).collect())) };
        Some((g.roads[r].id, of(false)?, of(true)?))
    }).collect();
    let odd: Vec<_> = ours.iter().zip(&golden.narrow).filter(|(a, b)| a != b).take(5).collect();
    println!("{} narrow streets", ours.len());
    assert!(ours.len() == golden.narrow.len() && ours.len() > 100 && odd.is_empty(), "{} and not {}: {odd:#?}", ours.len(), golden.narrow.len());
    let gaps: Vec<(i64, f64)> = g.roads.iter().filter(|r| r.one && !r.segments.is_empty())
        .map(|r| (r.id, stop_gap(&g, Travel { seg: *r.segments.last().unwrap(), rev: false }))).filter(|q| q.1 != 6.).collect();
    assert!(gaps.len() == golden.gaps.len() && gaps.iter().zip(&golden.gaps).all(|(a, b)| a.0 == b.0 && (a.1 - b.1).abs() <= CLOSE));
}
#[test]
fn buses_keep_to_their_lines() {
    let (g, golden) = (map(), golden());
    let lanes = Arc::new(Lanes::new(&g));
    let buses = Arc::new(Buses::new(&g));
    assert_eq!((0..g.segs.len()).map(|s| buses.starts(s).len()).sum::<usize>(), golden.begins);
    let (mut wrong, mut worst, mut shoes) = (vec![], 0f64, 0);
    for b in &golden.buses {
        assert_eq!(buses.line(b.board).count(), b.steps);
        let Travel { seg, rev } = buses.way((b.board, 0));
        let mut route = Course::among(&g, None, &lanes, seg, if rev { 1. } else { 0. }, rev, 0, Rng::new(1), true, BUS, Some(BusTrip::new(&buses, (b.board, 0))));
        let mut car = FleetCar { id: b.board as i64, kind: BUS, ..Default::default() };
        route.place(&g, &mut car, 0.);
        let (mut rows, mut clock, mut i) = (vec![], 0., 0);
        while route.remaining() >= 1. {
            clock += 0.05;
            route.keep_time(clock, car.speed);
            let wanted = route.speed(&g, clock, &car, Manner::calm(1.));
            car.speed = (car.speed + (wanted - car.speed).min(0.0665).max(-0.2425)).max(0.);
            route.place(&g, &mut car, 0.05);
            if i % 157 == 0 {
                let mut row = vec![i as f64, route.trip.as_ref().unwrap().stopping() as u8 as f64, car.x, car.y, car.z, car.heading, car.speed, route.s];
                row.extend(car.contacts.iter().flatten().flatten());
                shoes += car.contacts.is_some() as usize;
                rows.push(row);
            }
            i += 1;
        }
        wrong.extend(compare(&format!("line {} row", b.board), &rows, &b.rows, &mut worst));
        if i != b.ticks { wrong.push(format!("line {} takes {i} and not {} ticks", b.board, b.ticks)) }
    }
    println!("{} lines, {shoes} looks at the wires, at most {worst:.1e} off", golden.buses.len());
    assert!(golden.buses.len() == zuta_sim::traffic::ROUTES.len() && shoes > 100 && wrong.is_empty(), "{} wrong:\n{}", wrong.len(), wrong[..wrong.len().min(8)].join("\n"));
}
/// Traffic is worked out away from the main thread.
#[test]
fn a_course_can_change_threads() {
    fn send<T: Send + 'static>() {}
    send::<Course>();
    let (a, b) = (Rng::new(5), Rng::new(5));
    let c = b.clone();
    let alone: Vec<f64> = (0..4).map(|_| a.next()).collect();
    assert_eq!(alone, [b.next(), c.next(), c.next(), b.next()], "a clone goes on in the same sequence");
}

/// A gauge and not a test:
/// cargo test --release --test course -- --ignored --nocapture
#[test]
#[ignore]
fn speed() {
    let (g, golden) = (map(), golden());
    let t = Instant::now();
    let lanes = Arc::new(Lanes::new(&g));
    println!("the lanes of the whole map in {:.1} ms", t.elapsed().as_secs_f64() * 1e3);
    let t = Instant::now();
    let ticks: f64 = (0..golden.courses.len()).map(|k| repeat(&g, &lanes, &golden, k).rows.last().map_or(0., |r| r[0] + 1.)).sum();
    println!("{:.2} us for a car and frame, over {ticks} of them", t.elapsed().as_secs_f64() * 1e6 / ticks);
}
