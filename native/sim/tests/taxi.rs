//! Fares, books, bets and talk against the web game, see golden/taxi.mts.
use serde_json::Value;
use std::{io::Read, path::PathBuf, sync::LazyLock};
use zuta_sim::{
    car::{Impact, VehicleState}, fleet::FleetCar, navigation::Position,
    roads::{Roads, js::Random},
    taxi::{self, *, betting::{FULL_TIME, Slip, draw_round, total_odds}, catalogue::{perks_of, setup_of}, clean_pass::CleanPass, dispatch::{Quote, SHIFT_START, here, make_fare}, reputation::TIERS, sale::PumpSale, shortcut::flat_out},
    traffic::{Answer, Reply},
};

fn root() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")) }
static GOLDEN: LazyLock<Value> = LazyLock::new(|| {
    let raw = std::fs::read(root().join("golden/taxi.json.gz")).expect("run golden/taxi.mts first");
    let mut text = vec![];
    flate2::read::GzDecoder::new(&raw[..]).read_to_end(&mut text).unwrap();
    serde_json::from_slice(&text).unwrap()
});
static ROADS: LazyLock<Roads> = LazyLock::new(|| Roads::load(&root().join("../../public")).unwrap());
fn rows(v: &Value) -> &Vec<Value> { v.as_array().unwrap() }
fn n(v: &Value) -> f64 { v.as_f64().unwrap_or_else(|| panic!("{v} is no number")) }
fn s(v: &Value) -> &str { v.as_str().unwrap() }
fn yes(v: &Value) -> bool { n(v) != 0. }
/// The same but for the last digits of a sum.
fn same(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Number(_), Value::Number(_)) => (n(a) - n(b)).abs() < 1e-7,
        (Value::Array(x), Value::Array(y)) => x.len() == y.len() && x.iter().zip(y).all(|(x, y)| same(x, y)),
        (Value::Object(x), Value::Object(y)) => x.len() == y.len() && x.iter().all(|(k, v)| y.get(k).is_some_and(|w| same(v, w))),
        _ => a == b,
    }
}
#[track_caller]
fn check(ours: Value, theirs: &Value, what: impl std::fmt::Display) {
    if same(&ours, theirs) { return }
    if let (Value::Object(x), Value::Object(y)) = (&ours, theirs) {
        for k in x.keys().chain(y.keys()) { if !same(x.get(k).unwrap_or(&Value::Null), y.get(k).unwrap_or(&Value::Null)) { println!("{k}: {:?} for {:?}", x.get(k), y.get(k)) } }
    }
    panic!("{what}\n  ours   {ours}\n  theirs {theirs}");
}

#[test]
fn parts_add_up() {
    for (i, f) in rows(&GOLDEN["fits"]).iter().enumerate() {
        let fitted: Vec<String> = serde_json::from_value(f[0].clone()).unwrap();
        let p = perks_of(&fitted, s(&f[1]));
        check(serde_json::json!([p.tips, p.lift, p.armour, p.nitro, p.tank, p.cheaper, p.fare]), &f[4], format!("perks {i}"));
        let g = setup_of(&p, f[2] == true, f[3] == true);
        check(serde_json::json!([g.grip, g.wet, g.rolling, g.steer, g.shift, g.torque, g.drag, g.downforce, g.anti_roll, g.spring, g.rough, g.gearing, g.gears, g.brakes, g.traction as u8]), &f[5], format!("setup {i}"));
    }
}
#[test]
fn matches_and_slips() {
    for r in rows(&GOLDEN["rounds"]) {
        let slip: Slip = serde_json::from_value(r[0].clone()).unwrap();
        let round = draw_round(slip.round);
        let ours: Vec<Value> = round.iter().map(|m| serde_json::json!([m.home.name, m.away.name, m.odds[0], m.odds[1], m.odds[2]])).collect();
        check(ours.into(), &r[1], format!("round {}", slip.round));
        assert_eq!(total_odds(&round, &slip.picks), slip.odds);
        let result = slip.result();
        let games: Vec<Value> = result.games.iter().map(|g| serde_json::json!([g.score[0], g.score[1], g.goals.iter().map(|a| if a.home { a.minute } else { -a.minute }).collect::<Vec<_>>()])).collect();
        check(games.into(), &r[2], format!("goals of {}", slip.luck));
        assert_eq!((result.missed as f64, result.pays as f64), (n(&r[3]), n(&r[4])));
        // Told in pieces, every goal comes up once.
        assert_eq!((0..FULL_TIME).map(|m| slip.goals_between(m, m + 1).len()).sum::<usize>(), result.games.iter().map(|g| g.goals.len()).sum::<usize>());
    }
}
fn impact(energy: f64, speed: f64, x: f64, z: f64, wheel: bool) -> Impact { Impact { energy, speed, local_x: x, local_z: z, wheel, ..Default::default() } }

#[test]
fn the_books_agree() {
    let mut steps = 0;
    for shift in rows(&GOLDEN["books"]) {
        let seed = n(&shift[0]) as i64;
        let mut b = if yes(&shift[1]) { ShiftBook::trial(seed) } else { ShiftBook::new(seed) };
        for (i, step) in rows(&shift[2]).iter().enumerate() {
            let (kind, a) = (s(&step[0]), &step[1]);
            match kind {
                "credit" => b.credit(n(&a[0]) as i64, n(&a[1]), s(&a[2]), n(&a[3]) as i64),
                "buy" => { b.buy(s(&a[0])); }
                "fit" => { b.fit(s(&a[0]), a[1] == true); }
                "use" => { b.consume(s(&a[0])); }
                "burn" => b.burn(n(&a[0])),
                "nitro" => b.spend_nitro(n(&a[0])),
                "hit" => { b.impact(&rows(a).iter().map(|i| impact(n(&i[0]), 0., n(&i[1]), n(&i[2]), i[3] == true)).collect::<Vec<_>>()); }
                "swap" => { b.swap(s(&a[0])); }
                "pump" | "mend" => if let Some(mut sale) = PumpSale::start(&b, kind == "mend") {
                    for t in rows(a) { if sale.run(&mut b, n(t)) { break } }
                    sale.close(&mut b);
                },
                "tow" => { b.tow(); }
                "rebuild" => { b.rebuild(); }
                "revive" => { b.revive(); }
                "restart" => if !rows(a).is_empty() { b.restart() },
                "bet" => { b.bet(&serde_json::from_value(a[0].clone()).unwrap(), n(&a[1]) as i64); }
                "follow" => { b.follow(n(&a[0])); }
                "miss" => b.miss(),
                "refill" => { b.refill(); }
                "reload" => { let all = serde_json::to_vec(&b.snapshot()).unwrap(); assert!(b.read(serde_json::from_slice(&all).unwrap())) }
                other => panic!("{other}"),
            }
            let what = format!("book {seed}, step {i}: {kind} {a}");
            check(serde_json::to_value(b.snapshot()).unwrap(), &step[2], &what);
            check(serde_json::json!([b.condition(), b.repair_price(), b.refill_price(), b.fuel_price(), b.repair_offer_price(), b.trade_in(), b.can_repair() as u8, b.can_refuel() as u8, b.totaled() as u8, b.tank_size(), b.nitro_size()]), &step[3], &what);
            steps += 1;
        }
    }
    println!("{steps} entries in the books");
}
#[test]
fn a_shift_is_kept_on_disk() {
    let folder = std::env::temp_dir().join(format!("zuta-taxi-{}", std::process::id()));
    let file = folder.join("shift.json");
    let mut b = ShiftBook::open(&file, 1);
    b.credit(5000, 5., "dvor", 3);
    assert!(b.buy(&words::TABLES.items.iter().find(|i| i.slot.is_some() && i.price < 5000).unwrap().id.clone()));
    assert_eq!(b.trouble, None);
    let again = ShiftBook::open(&file, 2);
    assert_eq!(serde_json::to_value(again.snapshot()).unwrap(), serde_json::to_value(b.snapshot()).unwrap());
    // Half a save is put aside and never written over.
    std::fs::write(&file, "{\"rides\": 4, ").unwrap();
    assert_eq!(ShiftBook::open(&file, 3).rides, 0);
    assert_eq!(std::fs::read_to_string(folder.join("shift.damaged.json")).unwrap(), "{\"rides\": 4, ");
    std::fs::remove_dir_all(&folder).unwrap();
}
#[test]
fn the_same_calls_come_in() {
    let quote = |q: &Quote| serde_json::json!([q.price, q.duration, q.distance]);
    let calls = rows(&GOLDEN["calls"]);
    // Apart from each other, so all cores can take a share.
    std::thread::scope(|scope| for part in calls.chunks(calls.len().div_ceil(3)) { scope.spawn(move || for c in part {
        let at = Position { x: n(&c[0][0]), y: n(&c[0][1]), z: n(&c[0][2]), heading: n(&c[0][3]) };
        let tier = &TIERS[n(&c[4]) as usize];
        let f = make_fare(&ROADS, at, n(&c[1]) as i64, stop(s(&c[2])), n(&c[3]) as i64, tier, tier.rate, yes(&c[5])).unwrap();
        let ours = serde_json::json!([f.id, f.name, f.female as u8, f.pickup.id, f.drop.id, f.via.map_or("", |v| v.id), f.urgent as u8, f.relaxed as u8, f.premium as u8, f.cast.unwrap_or(""),
            quote(&f.quote), f.original.as_ref().map(quote), f.detour.as_ref().map(quote)]);
        let near = |a: &Value, b: &Value| a.is_null() && b.is_null() || a[0] == b[0] && n(&a[1]) == n(&b[1]) && (n(&a[2]) - n(&b[2])).abs() < 0.00051;
        assert!((0..10).all(|k| ours[k] == c[6][k]) && (10..13).all(|k| near(&ours[k], &c[6][k])), "call {}\n  ours   {ours}\n  theirs {}", c[1], c[6]);
    }); });
    for d in rows(&GOLDEN["dashes"]) {
        let at = |id: &Value| { let p = stop(s(id)).unwrap(); Position { x: p.x, y: 0., z: p.z, heading: p.heading } };
        check(serde_json::json!(flat_out(&ROADS, at(&d[0]), at(&d[1]))), &d[2], format!("{} to {}", d[0], d[1]));
    }
}
#[test]
fn passes_pay() {
    for (k, run) in rows(&GOLDEN["passes"]).iter().enumerate() {
        let (mut p, mut state) = (CleanPass::default(), VehicleState { heading: n(&run[0]), speed: n(&run[1]), ..Default::default() });
        let info = rows(&run[2]);
        let mut cars: Vec<FleetCar> = info.iter().map(|a| FleetCar { id: n(&a[0]) as i64, kind: n(&a[1]) as usize, speed: if yes(&a[5]) { 0. } else { n(&a[2]) }, heading: n(&a[3]), parked: yes(&a[5]), ..Default::default() }).collect();
        for (i, step) in rows(&run[3]).iter().enumerate() {
            (state.x, state.z, state.boost) = (n(&step[0]), n(&step[1]), n(&step[2]));
            state.impacts = if yes(&step[3]) { vec![impact(0.05, 0., 0., 0., false)] } else { vec![] };
            for (a, at) in cars.iter_mut().zip(rows(&step[5])) { (a.x, a.z) = (n(&at[0]), n(&at[1])) }
            let reply = (!step[4].is_null()).then(|| Reply { kind: if s(&step[4][0]) == "left" { Answer::Left } else { Answer::Retort }, id: n(&step[4][1]) as i64, x: 0., z: 0. });
            assert_eq!(p.update(0.1, &state, &cars, |c| yes(&info[c][4]), reply.as_ref()) as f64, n(&step[6]), "run {k}, step {i}");
        }
    }
}

/// The recording's voice: every line lasts as long as it takes to read, more or less.
#[derive(Default)]
struct Mouth { queue: Vec<(Line, u64, usize)>, active: bool, left: f64 }
impl Mouth {
    fn say(&mut self, ticket: u64, lines: &[Line], interrupt: bool) {
        if interrupt { self.clear() }
        self.queue.extend(lines.iter().enumerate().map(|(i, l)| (*l, ticket, i)));
    }
    fn clear(&mut self) { (self.queue, self.active) = (vec![], false) }
    fn update(&mut self, dt: f64) -> Option<(u64, usize, f64)> {
        if self.active { self.left -= dt; if self.left <= 0. { self.active = false } }
        if self.active || self.queue.is_empty() { return None }
        let (line, ticket, i) = self.queue.remove(0);
        (self.active, self.left) = (true, if line.starts_with("to-") { 0.8 } else { words::reading(line) * 0.6 });
        Some((ticket, i, self.left))
    }
}
fn told(out: Vec<Out>, mouth: &mut Option<Mouth>, log: &mut Vec<String>) {
    for o in out {
        // Without a voice there is nobody to tell.
        match (o, mouth.as_mut()) {
            (Out::Cue(c), _) => log.push(format!("c:{}", format!("{c:?}").to_lowercase())),
            (Out::Prepare(l), Some(_)) => log.push(format!("p:{}", l.join(","))),
            (Out::Say { ticket, lines, interrupt, .. }, Some(m)) => { log.push(format!("{}:{}", if interrupt { 'S' } else { 's' }, lines.join(","))); m.say(ticket, &lines, interrupt) }
            (Out::Hush, Some(m)) => { log.push("h".into()); m.clear() }
            _ => {}
        }
    }
}
fn replay(shift: &Value) -> (usize, i64) {
    let seed = n(&shift["seed"]) as i64;
    let (past, mute) = (&shift["past"], yes(&shift["mute"]));
    let mut book = ShiftBook::new(seed * 7);
    (book.rides, book.reputation, book.last_fare) = (n(&past[0]) as i64, n(&past[1]) as i64, n(&past[2]) as i64);
    (book.dinars, book.gross, book.car) = (book.rides * 600, book.rides * 600, s(&shift["car"]).into());
    let snap = book.snapshot();
    assert!(book.read(snap));
    let mut t = TaxiShift::new(book, Random::new(seed));
    t.charm = n(&shift["charm"]);
    let mut mouth = (!mute).then(Mouth::default);
    let talking = |m: &Option<Mouth>| m.as_ref().map(|m| m.active || !m.queue.is_empty());
    let mut log = vec![];
    let start = VehicleState { x: SHIFT_START.0, z: SHIFT_START.1, y: (ROADS.land.at(SHIFT_START.0, SHIFT_START.1) * 1e3).round() / 1e3, heading: SHIFT_START.2, ..Default::default() };
    t.voice.talking = talking(&mouth);
    if t.book.rides > 0 { t.resume(&ROADS, here(&start)) } else { t.first() }
    let (seen, numbers) = (rows(&shift["seen"]), rows(&shift["numbers"]));
    let (mut at, mut next, mut num, mut text, mut paid) = ([0.; 9], 0, 0, String::new(), 0);
    let steps = rows(&shift["steps"]);
    let mut before = start;
    for (i, step) in steps.iter().enumerate() {
        for k in 0..9 { if step[k].is_array() { at[k] = n(&step[k][0]) } }
        let now = VehicleState { x: at[0], y: at[1], z: at[2], heading: at[3], ..Default::default() };
        // The recording's keys were pressed where the taxi stood the step before.
        t.voice.talking = talking(&mouth);
        let from = here(&before);
        for a in s(&step[11]).chars() {
            match a {
                'v' => { t.revive(&ROADS, from); }
                'b' => { t.rebuild(&ROADS, from); }
                'r' => t.restart(&ROADS, from),
                's' => { t.offer(&ROADS, from); }
                'a' => { t.accept(&ROADS, from); }
                'c' => t.cancel(),
                'p' => { t.press(); }
                'd' => { t.drop_tip(); }
                'w' => t.drown(),
                _ => panic!("{a}"),
            }
        }
        told(std::mem::take(&mut t.out), &mut mouth, &mut log);
        before = VehicleState { speed: at[4], side_speed: at[5], lateral_g: at[6], longitudinal_g: at[7], boost: at[8], ..now };
        let hits = &step[9];
        before.impacts = if hits.is_array() { vec![impact(n(&hits[0]), n(&hits[1]), n(&hits[2]), n(&hits[3]), yes(&hits[4]))] } else { vec![] };
        let bits = n(&step[10]) as u32;
        let bit = |k: u32| bits >> k & 1 != 0;
        let signals = Signals { radio: bit(0), horn: bit(1), collecting: bit(2), stuck: bit(3), retort: bit(4), rain: bit(5), night: bit(6) };
        if let Some((ticket, line, long)) = mouth.as_mut().and_then(|m| m.update(0.2)) { t.hear(ticket, line, long) }
        t.voice.talking = talking(&mouth);
        t.update(&ROADS, 0.2, &before, bit(7), &signals);
        told(std::mem::take(&mut t.out), &mut mouth, &mut log);
        let act = t.act.as_ref().map_or(String::new(), |a| format!("{}|{}|{}|{}|{}", a.hint(), a.detail(), a.result(), a.bonus, a.extra()));
        let mut words = vec![format!("{:?}", t.stage).to_lowercase(), t.message.clone(), (t.driver_speaking as u8).to_string(), t.stop_text(), t.prompt().into(), t.time_label(), t.story.label(), act];
        words.extend([t.charge, t.tip, t.bakshish].map(|v| v.to_string()));
        words.push(t.promoted.into());
        words.extend([t.standing, t.book.dinars, t.book.damage, t.book.reputation].map(|v| v.to_string()));
        words.push(t.reason.into());
        words.append(&mut log);
        let words = words.join("~");
        if words != text {
            assert!(next < seen.len(), "shift {seed}, step {i}, more happens: {words}");
            assert_eq!((i as f64, words.as_str()), (n(&seen[next][0]), s(&seen[next][1])), "shift {seed}, step {i}");
            if words.contains("c:success") || words.contains("~receipt") { paid += 1 }
            (text, next) = (words, next + 1);
        }
        assert!(seen.get(next).is_none_or(|e| n(&e[0]) > i as f64), "shift {seed}, step {i}, nothing happens: {}", seen[next]);
        if i % 10 == 0 {
            let f = |v: f64| if v.is_finite() { v } else { -1. };
            let ours = [i as f64, t.remaining, t.budget, t.message_for, f(t.distance()), f(t.approach_distance()), t.stars, t.act.as_ref().map_or(0., |a| a.level)];
            for (k, v) in ours.iter().enumerate() { assert!((v - n(&numbers[num][k])).abs() < 1e-5, "shift {seed}, step {i}, number {k}: {v} for {}", numbers[num][k]) }
            num += 1;
        }
    }
    assert_eq!(next, seen.len());
    (steps.len(), paid)
}
#[test]
fn whole_shifts_go_the_same_way() {
    let shifts = rows(&GOLDEN["shifts"]);
    let done: Vec<_> = std::thread::scope(|scope| {
        let all: Vec<_> = shifts.chunks(shifts.len().div_ceil(3)).map(|part| scope.spawn(move || part.iter().map(replay).collect::<Vec<_>>())).collect();
        all.into_iter().flat_map(|t| t.join().unwrap()).collect()
    });
    println!("{} steps, {} rides paid", done.iter().map(|d| d.0).sum::<usize>(), done.iter().map(|d| d.1).sum::<i64>());
}
#[test]
fn every_line_has_a_caption_and_a_recording() {
    let t = &*words::TABLES;
    let files = root().join("../../public/audio/dialogue");
    let lines = t.remarks.values().flatten().chain(t.chats.iter().chain(&t.tales).chain(t.own.values().flatten()).flatten()).chain(&t.driving);
    let known: std::collections::HashSet<String> = std::fs::read_dir(&files).unwrap().map(|f| f.unwrap().file_name().to_string_lossy().split('.').next().unwrap().to_string()).collect();
    for l in lines { assert!(words::caption(l).is_some(), "{l} has no caption") }
    for l in t.tales.iter().flatten().chain(&t.driving).filter(|l| words::of_driver(l) || t.driving.contains(l)) {
        let name = words::recording(1, true, l);
        assert!(known.contains(&name), "nobody recorded {name}");
    }
    let _ = taxi::stops();
}
