//! The port against the original: golden/ground.mts asked the TypeScript game
//! the same questions. Lengths are stored in millimetres where they are input
//! and in micrometres where they are answers.
use serde::Deserialize;
use std::{collections::HashMap, io::Read, path::PathBuf, sync::LazyLock, time::Instant};
use zuta_sim::roads::{Roads, TramRails, Travel, area::improved, kerbs::widened, portals::is_mouth, profiles::{branko_roof, is_in_tunnel}, railway};
use zuta_sim::{GroundHit, Surface};

/// Answers may differ by this much: 0.01 mm. Asked for was 1 mm. The golden file
/// is itself rounded to 0.001 mm.
const CLOSE: f64 = 1e-5;

#[derive(Deserialize)]
struct Count { roads: usize, segments: usize, nodes: usize, controls: usize, holes: usize }
#[derive(Deserialize)]
struct Golden {
    places: Vec<String>, count: Count,
    points: [Vec<f64>; 4], hits: [Vec<f64>; 7], sides: [Vec<f64>; 5], pieces: Vec<Vec<f64>>, kerbs: Vec<Vec<f64>>,
    snaps: Vec<Vec<Option<f64>>>, placed: Vec<Vec<Option<f64>>>, asked: [Vec<f64>; 10], holes: [Vec<f64>; 6],
    onward: Vec<Vec<f64>>, near: Vec<Vec<f64>>, borders: [Vec<f64>; 11],
}
fn here() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
fn public() -> PathBuf { here().join("../../public") }
static GOLDEN: LazyLock<Golden> = LazyLock::new(|| {
    let raw = std::fs::read(here().join("golden/ground.json.gz")).expect("run golden/ground.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
});
static ROADS: LazyLock<Roads> = LazyLock::new(|| Roads::load_for_driving(&public()).unwrap());

/// Collects what differs, and prints the worst of it by place.
#[derive(Default)]
struct Report { asked: usize, worst: HashMap<String, (f64, String)>, wrong: Vec<String> }
impl Report {
    fn near(&mut self, place: &str, what: impl Fn() -> String, ours: f64, theirs: f64) {
        self.asked += 1;
        let d = (ours - theirs).abs();
        let w = self.worst.entry(place.into()).or_default();
        if !(d <= w.0) { *w = (d, format!("{} ours {ours:.6}, theirs {theirs:.6}", what())) }
        if !(d <= CLOSE) { self.wrong.push(format!("{place}: {} ours {ours:.6}, theirs {theirs:.6}", what())) }
    }
    fn same<T: PartialEq + std::fmt::Debug>(&mut self, place: &str, what: impl Fn() -> String, ours: T, theirs: T) {
        self.asked += 1;
        if ours != theirs { self.wrong.push(format!("{place}: {} ours {ours:?}, theirs {theirs:?}", what())) }
    }
    fn end(self, title: &str) {
        let mut worst: Vec<_> = self.worst.into_iter().collect();
        worst.sort_by(|a, b| b.1.0.total_cmp(&a.1.0));
        println!("{title}: {} values, {} wrong", self.asked, self.wrong.len());
        for (place, (d, what)) in worst.iter().take(40) { println!("  {:>10.4} um  {place}  {what}", d * 1e6) }
        assert!(self.asked > 0);
        assert!(self.wrong.is_empty(), "{} of {} differ in {title}:\n{}", self.wrong.len(), self.asked, self.wrong[..self.wrong.len().min(40)].join("\n"));
    }
}

#[test]
fn ground_is_the_same_everywhere() {
    let g = &*GOLDEN;
    let mut wet = Roads::load(&public()).unwrap();
    // Neither rails nor potholes yet: the third way of asking.
    let hits = |mode: f64, roads: &Roads, report: &mut Report| {
        for i in 0..g.hits[0].len() {
            if g.hits[1][i] != mode { continue }
            let p = g.hits[0][i] as usize;
            let [k, x, z, y] = [0, 1, 2, 3].map(|c| g.points[c][p]);
            let place = &g.places[k as usize];
            let [x, z, y] = [x / 1000., z / 1000., y / 1000.];
            let hit: GroundHit = if mode == 2. { roads.ground(x, z, y) } else { roads.wheel_ground(x, z, y) };
            let at = || format!("at {x}, {z} from {y}, mode {mode}");
            report.same(place, || "surface ".to_string() + &at(), hit.surface,
                [Surface::Road, Surface::Paving, Surface::Grass, Surface::Water][g.hits[3][i] as usize]);
            report.near(place, || "height ".to_string() + &at(), hit.y, g.hits[2][i] / 1e6);
            report.near("grip", at, hit.grip, g.hits[4][i] / 1e6);
            report.near("dip", at, hit.dip, g.hits[5][i] / 1e6);
            report.near("size of pothole", at, hit.pothole.map_or(0., |h| h.size), g.hits[6][i] / 1e6);
        }
    };
    let mut report = Report::default();
    hits(2., &wet, &mut report);
    hits(0., &ROADS, &mut report);
    let rails = TramRails::load(&public(), &wet).unwrap();
    wet.rail_at = Some(Box::new(move |x, z, r, y| rails.near(x, z, r, Some(y))));
    wet.potholes = Some(zuta_sim::roads::Potholes::new(&wet));
    wet.wet = 0.7;
    wet.cover = Some(Box::new(|x, z| {
        [None, Some(Surface::Grass), Some(Surface::Paving), Some(Surface::Water), Some(Surface::Grass)]
            [((x / 7.).floor() * 3. + (z / 11.).floor()).rem_euclid(5.) as usize]
    }));
    hits(1., &wet, &mut report);
    println!("{} points, {} answers", g.points[0].len(), g.hits[0].len());
    report.end("ground");
}

#[test]
fn both_levels_at_the_railway_walls() {
    let (g, mut report) = (&*GOLDEN, Report::default());
    for i in 0..g.sides[0].len() {
        let (x, z) = (g.sides[0][i] / 1000., g.sides[1][i] / 1000.);
        for side in 0..3 {
            report.near(["wall", "street", "bank"][side], || format!("at {x}, {z}"), ROADS.land.at_side(x, z, side as u8), g.sides[2 + side][i] / 1e6);
        }
    }
    report.end("railway");
}

#[test]
fn the_graph_is_the_same() {
    let (g, roads, mut report) = (&*GOLDEN, &*ROADS, Report::default());
    let all: Vec<_> = roads.roads.iter().flat_map(|r| &r.segments).copied().collect();
    let count = |what: &str, a: usize, b: usize, report: &mut Report| report.same("count", || what.into(), a, b);
    count("roads", roads.roads.len(), g.count.roads, &mut report);
    count("segments", all.len(), g.count.segments, &mut report);
    count("nodes", roads.by_key.len(), g.count.nodes, &mut report);
    count("controls", roads.controls.len(), g.count.controls, &mut report);
    let raised: Vec<_> = all.iter().filter(|s| roads.segs[**s].elevated).collect();
    count("raised pieces", raised.len(), g.pieces.len(), &mut report);
    let fields = ["id", "i", "along", "length", "ya", "yb", "marks", "walk", "flare a", "flare b", "flare length", "shore a", "shore a", "shore a", "shore a", "shore b", "shore b", "shore b", "shore b"];
    for (s, theirs) in raised.iter().zip(&g.pieces) {
        let (q, id) = (&roads.segs[**s], roads.road(**s).id);
        let mut ours = vec![id as f64 * 1e-6, q.i, q.along, q.length, q.ya, q.yb, (q.cut as u8 + 2 * q.bank as u8) as f64 * 1e-6, q.walk.unwrap_or(0.)];
        ours.extend(q.flare.unwrap_or_default());
        ours.extend(q.shore_a.unwrap_or_default());
        ours.extend(q.shore_b.unwrap_or_default());
        assert_eq!(ours.len(), theirs.len());
        for (k, v) in ours.iter().enumerate() { report.near(fields[k], || format!("way {id}, piece {}", q.i), *v, theirs[k] / 1e6) }
    }
    let tapered: Vec<_> = roads.roads.iter().filter(|r| r.kerbs.is_some()).collect();
    count("tapered ways", tapered.len(), g.kerbs.len(), &mut report);
    for (r, theirs) in tapered.iter().zip(&g.kerbs) {
        let mut ours = vec![r.id as f64 * 1e-6];
        for (k, side) in r.kerbs.as_ref().unwrap().iter().enumerate() {
            for e in side { ours.extend([k as f64 * 1e-6, e.at_start as u8 as f64 * 1e-6, e.by, e.length, e.plain as u8 as f64 * 1e-6]) }
        }
        assert_eq!(ours.len(), theirs.len(), "eases of way {}", r.id);
        for (v, t) in ours.iter().zip(theirs) { report.near("kerbs", || format!("way {}", r.id), *v, t / 1e6) }
    }
    report.end("graph");
}

#[test]
fn snap_and_place() {
    let (g, roads, mut report) = (&*GOLDEN, &*ROADS, Report::default());
    for q in &g.snaps {
        let v = |k: usize| q[k].unwrap();
        let at = || format!("{:?}", &q[..6]);
        let hit = roads.snap(v(0) / 1000., v(1) / 1000., v(2), q[3].map(|y| y / 1000.), v(4) != 0., q[5].map(|a| a / 1e6));
        report.same("snap found", at, hit.is_some(), q.len() > 6);
        let (Some(h), true) = (hit, q.len() > 6) else { continue };
        report.same("snap way", at, roads.road(h.seg).id, v(6) as i64);
        for (k, ours) in [roads.segs[h.seg].i, h.x, h.y, h.z, h.t, h.distance, h.angle].into_iter().enumerate() { report.near("snap", at, ours, v(7 + k) / 1e6) }
    }
    for q in &g.placed {
        let v = |k: usize| q[k].unwrap();
        let at = || format!("{:?}", &q[..5]);
        let hit = roads.place(v(0) / 1000., v(1) / 1000., q[2].map(|a| a / 1e6), v(3) != 0., q[4].map(|y| y / 1000.));
        report.same("place found", at, hit.is_some(), q.len() > 5);
        let (Some(h), true) = (hit, q.len() > 5) else { continue };
        report.same("place way", at, roads.roads[h.road].id, v(5) as i64);
        for (k, ours) in [roads.segs[h.seg].i, h.x, h.y, h.z, h.heading].into_iter().enumerate() { report.near("place", at, ours, v(6 + k) / 1e6) }
    }
    report.end("snap and place");
}

#[test]
fn potholes_mouths_tunnels_and_water() {
    let (g, roads, mut report) = (&*GOLDEN, &*ROADS, Report::default());
    let holes = &roads.potholes.as_ref().unwrap().all;
    report.same("count", || "potholes".into(), holes.len(), g.count.holes);
    for (k, h) in holes.iter().step_by(4).enumerate().take(g.holes[0].len()) {
        let at = || format!("hole {} at {}, {}", 4 * k, h.x, h.z);
        for (c, ours) in [h.x, h.z].into_iter().enumerate() { report.same("hole", at, (ours * 1000. + 0.5).floor(), g.holes[c][k]) }
        for (c, ours) in [h.y, h.long, h.wide, h.angle].into_iter().enumerate() { report.near("hole", at, ours, g.holes[2 + c][k] / 1e6) }
    }
    for i in 0..g.asked[0].len() {
        let v = |c: usize| g.asked[c][i];
        let [x, z, y, x2, z2, y2] = [v(0), v(1), v(2), v(6), v(7), v(8)].map(|v| v / 1000.);
        let at = || format!("{x}, {z}, {y}");
        report.same("mouth", at, is_mouth(x, z), v(3) != 0.);
        report.same("tunnel", at, is_in_tunnel(roads, x, y, z), v(4) != 0.);
        report.same("water", at, roads.is_water(x, z), v(5) != 0.);
        report.near("roof of Brankov most", || format!("{x2}, {z2}, {y2}"), branko_roof(x2, y2, z2, (i % 2 * 3) as f64), v(9) / 1e6);
    }
    report.end("potholes and places");
}

#[test]
fn ways_onward_and_lanes() {
    let (g, roads, mut report) = (&*GOLDEN, &*ROADS, Report::default());
    let seg = |id: f64, i: f64| *roads.roads[roads.by_id[&(id as i64)]].segments.iter().find(|s| (roads.segs[**s].i - i / 1e6).abs() < 1e-6).unwrap();
    for (k, q) in g.onward.iter().enumerate() {
        let s = Travel { seg: seg(q[0], q[1]), rev: q[2] != 0. };
        let at = || format!("{:?}", &q[..5]);
        let p = roads.on_lane(s, q[3] / 1000., q[4]);
        for (ours, theirs) in [p.x, p.z, roads.angle(s)].into_iter().zip(&q[5..8]) { report.near("lane", at, ours, theirs / 1e6) }
        // The script let every third one go against a one-way street.
        let ours: Vec<_> = roads.outgoing(roads.to(s), k % 3 == 0).into_iter().map(|t| (t, roads.permitted(s, t.seg))).collect();
        let theirs: Vec<_> = q[8..].chunks(4).map(|c| (Travel { seg: seg(c[0], c[1]), rev: c[2] != 0. }, c[3] != 0.)).collect();
        report.same("onward", at, ours, theirs);
    }
    report.end("ways onward");
}

#[test]
fn holes_nearby_and_borders() {
    let (g, roads, mut report) = (&*GOLDEN, &*ROADS, Report::default());
    let potholes = roads.potholes.as_ref().unwrap();
    for q in &g.near {
        let ours: Vec<_> = potholes.within(q[0] / 1000., q[1] / 1000., q[2]).into_iter()
            .map(|h| potholes.all.iter().position(|o| std::ptr::eq(o, h)).unwrap()).collect();
        report.same("holes nearby", || format!("{:?}", &q[..3]), ours, q[3..].iter().map(|v| *v as usize).collect());
    }
    for i in 0..g.borders[0].len() {
        let v = |c: usize| g.borders[c][i];
        report.same("improved", || format!("{}, {}", v(0), v(1)), improved(v(0) / 1000., v(1) / 1000.), v(2) != 0.);
        report.near("bearing", || format!("{}", v(3)), railway::bearing(v(3) / 1000.), v(4) / 1e6);
        report.near("rail top", || format!("{}", v(3)), railway::rail_top(v(3) / 1000.), v(5) / 1e6);
        let s = *roads.roads[roads.by_id[&(v(6) as i64)]].segments.iter().find(|s| (roads.segs[**s].i - v(7) / 1e6).abs() < 1e-6).unwrap();
        report.near("widened", || format!("way {} at {}, {}", v(6), v(8), v(9)), widened(roads, s, v(8) / 1000., v(9) / 1000.), v(10) / 1e6);
    }
    report.end("holes nearby and borders");
}

#[test]
fn embedded_tables_match_the_sources() {
    for (ours, theirs) in [("area.json", "area.json"), ("slavija-aprons.json", "slavija-aprons.json"), ("mouths.json", "spans/mouths.json"), ("streets.json", "city-things/streets.json"), ("bus-routes.json", "traffic/bus-routes.json")] {
        let read = |p: PathBuf| std::fs::read(&p).unwrap_or_else(|e| panic!("{}: {e}", p.display()));
        assert!(read(here().join("data").join(ours)) == read(here().join("../../src").join(theirs)), "native/sim/data/{ours} is older than src/{theirs}");
    }
}

/// cargo test --release --test ground -- --ignored --nocapture
#[test]
#[ignore]
fn speed() {
    for _ in 0..3 {
        let t = Instant::now();
        let r = Roads::load(&public()).unwrap();
        let (load, t) = (t.elapsed(), Instant::now());
        drop(r);
        let (free, t) = (t.elapsed(), Instant::now());
        let r = Roads::load_for_driving(&public()).unwrap();
        println!("load {load:?}, with rails and potholes {:?} (freeing one: {free:?})", t.elapsed());
        drop(r);
    }
    let (g, roads) = (&*GOLDEN, &*ROADS);
    let (n, t, mut sum) = (g.points[0].len(), Instant::now(), 0.);
    for _ in 0..20 { for i in 0..n { sum += roads.wheel_ground(g.points[1][i] / 1000., g.points[2][i] / 1000., g.points[3][i] / 1000.).y } }
    println!("ground: {:.0} ns a call at scattered points ({sum:.0})", t.elapsed().as_nanos() as f64 / (20 * n) as f64);
}
