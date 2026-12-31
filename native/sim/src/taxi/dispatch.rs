//! The shift: a call, the way to the rider, the ride and the receipt. From
//! src/taxi/dispatch.ts. Sounds and spoken lines go out through `TaxiShift::out`.
use super::{
    banter::{CabTalk, Drive, Feedback}, cast::{Act, Scene, cast_for}, clean_pass::CleanPass, floor, ledger::ShiftBook, reputation::*, shortcut::flat_out,
    stories::{PassengerStory, Twist, has_detour, no_hurry, rush_order}, tens, words::*,
};
use crate::{
    car::{VehicleState, math::{cos, hypot, sin}},
    navigation::{Destination, Navigation, Position, Route, route_between},
    roads::{Roads, XZ, inside, js::{Random, clamp, round, sign}},
};
use std::{collections::HashSet, f64::consts::PI};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Duty { Offer, Pickup, Boarding, Riding, Leaving, Receipt, Missed, #[default] Off, Wrecked }
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Cue { Request, Accept, Open, Close, Talk, Success, Late, Fail, Time, Crash, Bonus }
/// What the caller should let the player hear.
#[derive(Clone, Debug, PartialEq)]
pub enum Out {
    Cue(Cue),
    /// These lines are coming up, so they can be loaded.
    Prepare(Vec<Line>),
    /// Say these. Report each one with `TaxiShift::hear` as it starts.
    Say { ticket: u64, rider: i64, female: bool, lines: Vec<Line>, interrupt: bool },
    Hush,
}
/// How the cab's voices are doing. `None` while they are off.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Voice { pub talking: Option<bool>, /** It is the passenger and not the driver. */ pub rider: Option<bool>, pub mouth: Option<f64> }
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Signals {
    pub radio: bool, pub horn: bool,
    /// The driver is still reaching for the keys.
    pub collecting: bool,
    pub stuck: bool, pub retort: bool, pub rain: bool, pub night: bool,
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Quote { pub price: i64, pub duration: f64, pub distance: f64 }
#[derive(Clone, Debug, PartialEq)]
pub struct Fare {
    pub id: i64, pub name: &'static str, pub female: bool,
    pub pickup: &'static TaxiStop, pub drop: &'static TaxiStop, pub via: Option<&'static TaxiStop>,
    pub intro: bool, pub quote: Quote,
    /// Before and after the rider changes plans.
    pub original: Option<Quote>, pub detour: Option<Quote>,
    pub urgent: bool, pub relaxed: bool,
    /// Only for drivers the dispatcher trusts. Pays half as much again.
    pub premium: bool,
    /// One of the riders with a story of their own.
    pub cast: Option<&'static str>,
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Passenger { pub id: i64, pub name: &'static str, pub female: bool, pub x: f64, pub z: f64, pub heading: f64, pub cast: Option<&'static str>, pub stage: Duty, pub talking: bool, pub mouth: Option<f64> }
/// Somebody at the kerb hands in the keys.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct KeyVisit { pub id: i64, pub x: f64, pub z: f64, pub heading: f64, pub elapsed: f64 }

pub const SHIFT_START: (f64, f64, f64) = (792.042, 204.236, -0.8755057);
/// A big tip against the fare, and the least one a rider leaves.
const BAKSHISH_SHARE: f64 = 0.6; const BAKSHISH_FLOOR: i64 = 150;
const MAX_LATE_SHARE: f64 = 0.5;
/// Above this a knock is a proper crash, with a dent to swear about.
const BENT: f64 = 0.12;
const WOMEN: [&str; 12] = ["Jelena", "Milica", "Vesna", "Anja", "Mina", "Nataša", "Zorica", "Teodora", "Ivana", "Sonja", "Nina", "Nevena"];
const MEN: [&str; 12] = ["Milan", "Dragan", "Aleksa", "Đorđe", "Saša", "Filip", "Nemanja", "Stefan", "Vlada", "Marko", "Dušan", "Luka"];

pub fn clock(seconds: f64) -> String { let n = seconds.ceil().max(0.) as i64; format!("{}:{:02}", n / 60, n % 60) }
fn place(id: &str) -> &'static TaxiStop { stop(id).unwrap_or_else(|| panic!("no stop {id}")) }
/// Mila's trip is easier. Flat out it takes about two fifths of its time.
fn first() -> Fare {
    Fare { id: 1, name: "Mila", female: true, pickup: place("madera"), drop: place("skupstina"), via: None, intro: true, quote: Quote { price: 450, distance: 432., duration: 64. },
        original: None, detour: None, urgent: false, relaxed: false, premium: false, cast: None }
}
/// Women and men arrive two at a time, which also selects the voice. Each group
/// is counted on its own, so all twelve names come up before one returns.
pub fn select_name(k: i64) -> (&'static str, bool) {
    let female = k % 4 == 1 || k % 4 == 0;
    let turn = k / 4 * 2 + k % 2;
    ((if female { WOMEN } else { MEN })[((turn * 7 + 10) % 12) as usize], female)
}
fn dist(x: f64, z: f64, p: &TaxiStop) -> f64 { hypot(x - p.x, z - p.z) }
fn between(a: &TaxiStop, b: &TaxiStop) -> f64 { dist(a.x, a.z, b) }
fn position(roads: &Roads, p: &TaxiStop) -> Position { Position { x: p.x, y: roads.land.at(p.x, p.z), z: p.z, heading: p.heading } }
pub fn here(s: &VehicleState) -> Position { Position { x: s.x, y: s.y, z: s.z, heading: s.heading } }
pub fn approach(roads: &Roads, s: Position, stop: &TaxiStop) -> Option<Route> {
    let goal = |curb| Destination { title: stop.title.into(), detail: stop.street.into(), x: stop.x, z: stop.z, heading: Some(stop.heading), landmark: false, curb };
    route_between(roads, s, &goal(true)).or_else(|| route_between(roads, s, &goal(false)))
}
/// An unhurried drive that stops at the lights. The wait at the pickup is based on it.
fn time_for(roads: &Roads, route: &Route) -> f64 {
    let (mut seconds, mut last) = (0., 0.);
    for l in &route.legs {
        let (s, h) = (&roads.segs[l.travel.seg], roads.angle(l.travel));
        if roads.nodes[s.a].signal & 1 != 0 || roads.nodes[s.b].signal & 1 != 0 { seconds += 2.6 }
        if seconds > 0. && cos(h - last) < 0.83 { seconds += 1.75 }
        let limit = roads.road(l.travel.seg).limit;
        seconds += l.distance / clamp(if limit != 0. { limit } else { 36. } / 4.3, 5., 14.);
        last = h;
    }
    seconds
}
/// Seconds a fast driver needs on an empty road without waiting at the lights.
/// Fitted to 25 fares driven in the physics at up to 1.6 times the limit.
fn brisk_time(roads: &Roads, route: &Route) -> f64 {
    let (mut seconds, mut last) = (20., None);
    for l in &route.legs {
        let (road, h) = (roads.road(l.travel.seg), roads.segs[l.travel.seg].angle + if l.travel.rev { PI } else { 0. });
        if road.bits & 8 != 0 { seconds += l.distance / 2.7 } else {
            if last.is_some_and(|last: f64| cos(h - last) < 0.88) { seconds += 4.5 }
            seconds += l.distance / f64::min(20., if road.limit != 0. { road.limit } else { 36. } / 2.4);
        }
        last = Some(h);
    }
    seconds
}
/// The rider's patience: about four fifths of a fast drive that skips the lights. A ride
/// that the stock Yugo could not make by breaking every rule gets what that takes and more.
fn patience(roads: &Roads, brisk: f64, urgent: bool, winter: bool, stops: &[Position]) -> f64 {
    let mut least = 0.;
    for w in stops.windows(2) { least += flat_out(roads, w[0], w[1]).unwrap_or(0.) }
    round(f64::max(brisk * if urgent { 0.71 } else { 0.79 }, least * if urgent { 1.39 } else { 1.45 }) * if winter { 1.18 } else { 1. } / 5.) * 5.
}
fn by<T>(list: &mut [T], key: impl Fn(&T) -> f64) { list.sort_by(|a, b| key(a).total_cmp(&key(b))) }

/// The next call. `rate` is what this driver's fares pay, `standing` the rest of the tier.
#[allow(clippy::too_many_arguments)]
pub fn make_fare(roads: &Roads, s: Position, id: i64, avoid: Option<&TaxiStop>, trip: i64, standing: &Tier, rate: f64, winter: bool) -> Option<Fare> {
    let same = |a: &TaxiStop, b: &TaxiStop| a.id == b.id;
    let opening = id == 2 && trip == 2 && avoid.is_some_and(|a| a.id == "skupstina" && dist(s.x, s.z, a) < 75.);
    let mut near: Vec<&'static TaxiStop> = if opening { vec![place("dvor")] } else { stops().iter().filter(|p| avoid.is_none_or(|a| a.id != p.id)).collect() };
    let toward = |a: &TaxiStop| (a.x - s.x) * sin(s.heading) - (a.z - s.z) * cos(s.heading);
    by(&mut near, |p| dist(s.x, s.z, p) + (64. - toward(p)).max(0.) * 0.63);
    let (mut pickup, mut score) = (None, f64::INFINITY);
    for q in near.into_iter().take(6) {
        let d = dist(s.x, s.z, q);
        if d > score * 1.35 { break }
        let Some(path) = approach(roads, s, q) else { continue };
        let key = path.distance + if d < 13. { 0. } else { (80. - toward(q)).max(0.) } + d * 0.12;
        if key < score { (score, pickup) = (key, Some(q)) }
    }
    let pickup = pickup?;
    // A rider with a story has to have somewhere to go. On the whole map everyone does.
    let role = cast_for(id, trip).filter(|r| r.drops.is_empty() || stops().iter().any(|p| r.drops.contains(&p.id) && avoid.is_none_or(|a| a.id != p.id) && between(p, pickup) > 360.));
    let (urgent, relaxed) = (role.is_none() && rush_order(id), role.is_none() && no_hurry(id));
    let (from, detour) = (position(roads, pickup), role.is_none() && has_detour(trip));
    // Fare two uses a real shared approach through Terazije. The detour branches
    // at the square, leaving time to change lanes after the call.
    let scripted = id == 2 && trip == 2 && pickup.id == "dvor";
    // Drivers with a name get the long runs: two of every seven calls go far across town.
    let far = if standing.long && trip > 3 && role.is_none() { [0., 0., 3400., 0., 0., 4100., 0.][(id % 7) as usize] } else { 0. };
    let target = if trip == 2 { 1050. } else if trip == 3 { 1420. } else if far != 0. { far } else { [1650., 2450., 940., 1350., 2600., 1300., 1820.][(id % 7) as usize] };
    let premium = role.is_none() && premium_call(standing, trip, urgent);
    let pay = rate * if premium { PREMIUM_RATE } else { 1. } * if far != 0. { LONG_RATE } else { 1. };
    let fee = |metres: f64, stop: bool| 10 * round((25. + metres * 0.023 + if urgent { 13. } else { 0. } + if stop { 11. } else { 0. }) * pay) as i64;
    let mut list: Vec<&'static TaxiStop> = stops().iter().filter(|p| !same(p, pickup) && avoid.is_none_or(|a| !same(p, a)) && between(p, pickup) > 360.).collect();
    by(&mut list, |p| (target * 0.76 - between(p, pickup)).abs() + 0.12 * between(p, pickup));
    if let Some(r) = role {
        if !r.drops.is_empty() { list.retain(|p| r.drops.contains(&p.id)) }
        if r.nearest { by(&mut list, |p| between(p, pickup)) }
    }
    let (name, female) = role.map_or_else(|| select_name(id), |r| (r.name, r.female));
    let wait = |brisk: f64, along: &[Position]| 5. * round(patience(roads, brisk, urgent, winter, along) * role.map_or(1., |r| r.time) / 5.);
    // A skipped offer always proposes a different job, including at the same rank.
    if scripted { list.sort_by_key(|p| p.id != "republika") }
    if list.is_empty() { return None }
    let pivot = if scripted || role.is_some_and(|r| r.nearest) { 0 } else { (id * 17) as usize % list.len().min(8) };
    let base = |drop, via, distance, price, duration| Fare {
        id, name, female, pickup, drop, via, intro: false, quote: Quote { price, duration, distance }, original: None, detour: None, urgent, relaxed, premium, cast: role.map(|r| r.id),
    };
    let mut fallback: Option<Fare> = None;
    for j in 0..list.len().min(10) {
        let drop = list[(pivot + j) % list.len()];
        let Some(direct) = approach(roads, from, drop).filter(|d| d.distance >= 230.) else { continue };
        let end = position(roads, drop);
        if direct.distance > target * 2.1 {
            if fallback.as_ref().is_none_or(|f| direct.distance < f.quote.distance) {
                fallback = Some(base(drop, None, direct.distance, fee(direct.distance, false), wait(brisk_time(roads, &direct), &[from, end])));
            }
            continue;
        }
        let (mut via, mut distance, mut travel) = (None, direct.distance, brisk_time(roads, &direct));
        // Choose a physically reachable request with a meaningful detour.
        if detour {
            let middle = direct.points[floor(direct.points.len() as f64 * 0.56)];
            let mut options: Vec<&'static TaxiStop> = stops().iter().filter(|p| !same(p, pickup) && !same(p, drop) && between(pickup, p) > 173. && between(drop, p) > 184.).collect();
            by(&mut options, |p| dist(middle.x, middle.z, p));
            if scripted { options.sort_by_key(|p| p.id != "skadarlija") }
            for p in options.into_iter().take(7) {
                let Some(one) = approach(roads, from, p).filter(|o| o.distance >= 210. && o.distance <= direct.distance * 0.94 + 280.) else { continue };
                // A change of plans should change the next turn without asking a moving
                // cab to reverse on a one-way road just passed.
                let overlap: f64 = one.legs.iter().zip(&direct.legs).take_while(|(l, r)| l.travel == r.travel).map(|(l, r)| l.distance.min(r.distance)).sum();
                if overlap < 103. { continue }
                let Some(two) = approach(roads, position(roads, p), drop) else { continue };
                let total = one.distance + two.distance;
                if total < direct.distance + 85. || total > direct.distance * 1.69 + 320. { continue }
                (via, distance, travel) = (Some(p), total, brisk_time(roads, &one) + brisk_time(roads, &two));
                break;
            }
        }
        let price = fee(distance, via.is_some());
        let along: Vec<Position> = [Some(from), via.map(|v| position(roads, v)), Some(end)].into_iter().flatten().collect();
        let mut candidate = base(drop, via, distance, price, wait(travel, &along));
        if via.is_some() {
            let original = Quote { distance: direct.distance, price: fee(direct.distance, false), duration: patience(roads, brisk_time(roads, &direct), urgent, winter, &[from, end]) };
            candidate.detour = Some(Quote { duration: candidate.quote.duration.max(original.duration + 15.), ..candidate.quote });
            (candidate.original, candidate.quote) = (Some(original), original);
        }
        if !detour || via.is_some() { return Some(candidate) }
        if fallback.as_ref().is_none_or(|f| distance < f.quote.distance) { fallback = Some(candidate) }
    }
    fallback
}

#[derive(Clone, Debug)]
struct Caption { id: u64, text: String, time: f64, driver: bool }
/// Lines on their way to the player's ears, and the caption of each.
struct Speech { ticket: u64, clips: Vec<Line>, captions: Vec<Option<u64>> }
/// The ride a wreck broke off, for a driver with a life to spend.
struct Cut { stage: Duty, elapsed: f64, meter: f64, clock_warn: bool }
#[derive(Clone, Copy, PartialEq)]
enum Paused { Offer, Search }

pub struct TaxiShift {
    pub stage: Duty,
    pub fare: Fare,
    pub rides: Navigation,
    pub book: ShiftBook,
    pub story: PassengerStory,
    /// The ride of a rider with a story, up to the next fare.
    pub act: Option<Act>,
    pub remaining: f64, pub budget: f64, pub elapsed: f64,
    /// The caption, how long it stays, and whether the driver is speaking.
    pub message: String, pub message_for: f64, pub driver_speaking: bool,
    pub charge: i64, pub tip: i64, pub driving_tip: i64,
    pub passes: CleanPass,
    /// Chance of a big tip, from the parts on the car and what the rider was offered.
    pub charm: f64,
    /// The big tip in the last ride's pay.
    pub bakshish: i64,
    /// The rider saw the taxi hit someone, and leaves nothing on top of the fare.
    pub tipless: bool,
    pub stars: f64, pub reason: &'static str,
    /// What the last ride did to the driver's standing, and the tier it reached.
    pub standing: i64, pub promoted: &'static str,
    /// On the old map, where nobody calls a taxi.
    pub outside: bool,
    pub at_curb: bool,
    /// Time ran out with the rider aboard. They want to be let out here, and they are not paying.
    pub walkout: bool,
    pub winter: bool,
    pub voice: Voice,
    pub out: Vec<Out>,
    pub random: Random,
    met: HashSet<&'static str>, closing: bool, captions: Vec<Caption>, speeches: Vec<Speech>, tickets: u64,
    talk: CabTalk, detours: u32, praised: i64, hello: Line, smoothness: f64, jolt: f64,
    /// What the edge of the taxi zone took off the phone.
    paused: Option<Paused>,
    serial: i64, via_done: bool, asked: bool, clock_warn: bool, stop_for: f64, last_hit: f64, near_dist: f64, via_at: f64, meter: f64, handoff: f64,
    exit: Option<KeyVisit>, cut: Option<Cut>, hint: &'static str,
}
impl TaxiShift {
    pub fn new(book: ShiftBook, mut random: Random) -> Self {
        let talk = CabTalk::new(&mut random);
        TaxiShift {
            stage: Duty::Off, fare: first(), rides: Navigation::default(), book, story: Default::default(), act: None, remaining: 0., budget: 0., elapsed: 0., message: String::new(), message_for: 0., driver_speaking: false,
            charge: 0, tip: 0, driving_tip: 0, passes: Default::default(), charm: 0., bakshish: 0, tipless: false, stars: 5., reason: "", standing: 0, promoted: "", outside: false, at_curb: false, walkout: false,
            winter: false, voice: Default::default(), out: vec![], random, met: Default::default(), closing: false, captions: vec![], speeches: vec![], tickets: 0, talk, detours: 0, praised: 0, hello: "greeting", smoothness: 1., jolt: 0.,
            paused: None, serial: 1, via_done: false, asked: false, clock_warn: false, stop_for: 0., last_hit: 0., near_dist: f64::INFINITY, via_at: 0., meter: 0., handoff: -1., exit: None, cut: None, hint: "",
        }
    }
    pub fn resume_stop(&self) -> Option<&'static TaxiStop> { stop(&self.book.last_stop) }
    /// Where the shift was saved.
    pub fn saved_stop(&self) -> Option<&'static TaxiStop> { stop(&self.book.checkpoint.as_ref()?.last_stop) }
    pub fn collecting(&self) -> bool { self.stage == Duty::Riding && self.handoff >= 0. }
    pub fn keys(&self) -> bool { self.via().is_some() && self.book.rides % 2 == 1 }
    pub fn exchange(&self) -> Option<KeyVisit> {
        self.via().filter(|_| self.keys()).map(|p| KeyVisit { id: self.fare.id, x: p.x, z: p.z, heading: p.heading, elapsed: self.handoff })
    }
    pub fn wrecked(&self) -> bool { self.stage == Duty::Wrecked }
    pub fn active(&self) -> bool { matches!(self.stage, Duty::Pickup | Duty::Boarding | Duty::Riding | Duty::Leaving) }
    pub fn locked(&self) -> bool { matches!(self.stage, Duty::Boarding | Duty::Leaving) || self.collecting() }
    /// No rider aboard or waiting, and the car still runs. The roof sign is lit.
    pub fn free(&self) -> bool { !self.active() && !self.wrecked() }
    pub fn via(&self) -> Option<&'static TaxiStop> { self.fare.via.filter(|_| self.stage == Duty::Riding && !self.walkout && self.asked && !self.via_done) }
    /// The rider of a missed ride has left, so there is nobody to try again with.
    pub fn deserted(&self) -> bool { self.stage == Duty::Missed && !self.fare.intro && matches!(self.reason, "Pickup timed out" | "Time ran out") }
    pub fn target(&self) -> Option<&'static TaxiStop> {
        if self.walkout { return None }
        match self.stage {
            Duty::Pickup | Duty::Boarding => Some(self.fare.pickup),
            Duty::Riding | Duty::Leaving => Some(self.via().unwrap_or(self.fare.drop)),
            _ => None,
        }
    }
    pub fn passenger(&self) -> Option<Passenger> {
        if matches!(self.stage, Duty::Off | Duty::Receipt | Duty::Missed | Duty::Wrecked) { return None }
        let (a, leaving) = (&self.fare, self.stage == Duty::Leaving);
        let p = if leaving { a.drop } else { a.pickup };
        let (x, z, heading) = self.exit.filter(|_| leaving).map_or((p.x, p.z, p.heading), |e| (e.x, e.z, e.heading));
        Some(Passenger { id: a.id, name: a.name, female: a.female, cast: a.cast, x, z, heading, stage: self.stage, mouth: self.voice.mouth, talking: self.voice.rider.unwrap_or(self.message_for > 0. && !self.driver_speaking) })
    }
    pub fn distance(&self) -> f64 { self.near_dist }
    /// A rider across the median can be a few metres away with several turns still
    /// to make. This is the driving distance until the final approach.
    pub fn approach_distance(&self) -> f64 {
        let remaining = self.rides.step.as_ref().map(|s| s.remaining).or(self.rides.route.as_ref().map(|r| r.distance));
        match remaining { Some(r) if !self.at_curb && !self.locked() && r > self.near_dist + f64::max(14., 0.28 * self.near_dist) => r, _ => self.near_dist }
    }
    pub fn pickup(&self) -> bool { self.stage == Duty::Pickup }
    pub fn line(&self) -> Vec<XZ> {
        let Some(t) = self.target() else { return vec![] };
        if self.approach_distance() < 40. { vec![XZ { x: t.x, z: t.z }] } else { self.rides.line.clone() }
    }
    pub fn stop_text(&self) -> String {
        if self.walkout { return if self.locked() { "Getting out…" } else { "Stop the car" }.into() }
        if self.collecting() { return "Collecting keys…".into() }
        if self.locked() { return if self.stage == Duty::Boarding { "Boarding…" } else { "Getting out…" }.into() }
        if let Some(via) = self.via().filter(|_| !self.keys()) { return format!("Pass {}", via.name()) }
        if !self.hint.is_empty() { return self.hint.into() }
        if self.keys() { return "Stop for keys".into() }
        format!("{} {}", if self.pickup() { "Pick up" } else { "Drop off" }, self.fare.name)
    }
    pub fn prompt(&self) -> &'static str {
        if self.outside && self.free() && self.stage != Duty::Offer { return "No fares here" }
        match self.stage {
            Duty::Offer => "Accept", Duty::Receipt => "Next fare", Duty::Off => "Find fare",
            Duty::Missed => if self.deserted() { "Next fare" } else { "Try again" },
            _ => "Map",
        }
    }
    pub fn current_duration(&self) -> f64 { self.fare.quote.duration - self.remaining }
    /// Shared by the dashboard phone and the full map. Pickup has its own clock.
    pub fn time_label(&self) -> String {
        if self.pickup() { return clock(self.remaining) }
        if self.fare.relaxed { return "No hurry".into() }
        let seconds = if self.stage == Duty::Offer { self.fare.quote.duration } else { self.remaining };
        if self.fare.urgent { return format!("Rush {}", clock(seconds)) }
        if seconds < 0. { return if self.late_fee() > 0 { format!("Late −{} RSD", self.late_fee()) } else { "Late".into() } }
        format!("Target {}", clock(seconds))
    }
    /// The deduction grows until the trip takes twice the target time.
    pub fn late_fee(&self) -> i64 {
        if self.fare.urgent || self.fare.relaxed || self.remaining >= 0. || self.budget == 0. { return 0 }
        round(self.fare.quote.price as f64 * MAX_LATE_SHARE * f64::min(1., -self.remaining / self.budget)) as i64
    }
    pub fn projected_tip(&self) -> i64 {
        if self.stars < 4. || self.tipless || self.act.as_ref().is_some_and(|a| a.spoiled) || self.walkout { return 0 }
        tens(self.fare.quote.price as f64 * if self.stars == 5. { 0.18 } else { 0.08 })
    }
    fn cue(&mut self, c: Cue) { self.out.push(Out::Cue(c)) }
    fn hush(&mut self) {
        self.out.push(Out::Hush);
        self.speeches.clear();
        if self.voice.talking.is_some() { self.voice.talking = Some(false) }
    }
    fn talking(&self) -> bool { self.voice.talking == Some(true) }
    fn motion_feedback(&mut self, dt: f64, s: &VehicleState) -> Option<Feedback> {
        // Leave out parking manoeuvres and the final settling of the suspension.
        if s.speed.abs() < 2. { self.jolt = 0.; return None }
        let braking = (-sign(s.speed) * s.longitudinal_g - 0.4).max(0.);
        let turning = (s.lateral_g.abs() - 0.4).max(0.);
        self.smoothness = (self.smoothness - dt * 0.4 * (braking + turning)).max(0.);
        // A complaint needs a sustained jolt. No praise for idling, speeding or a rough ride.
        self.jolt = if braking.max(turning) > 0.2 { self.jolt + dt } else { 0. };
        if self.jolt >= 0.25 { return Some(if braking > turning { Feedback::Brake } else { Feedback::Corner }) }
        let smooth = self.meter > 130. && self.elapsed > 16. && s.speed > 4. && s.speed < 20. && braking == 0. && turning == 0.
            && self.stars == 5. && self.smoothness > 0.94 && !self.tipless && s.impacts.is_empty();
        smooth.then_some(Feedback::Smooth)
    }
    fn say(&mut self, line: Line, time: f64, place: Option<&'static TaxiStop>, urgent: bool) {
        let mut clips = vec![line];
        let mut text = String::from(caption(line).unwrap_or_default());
        if let Some(p) = place {
            clips.push(p.line);
            text += p.name();
            text += if matches!(line, "keys" | "change") { "!" } else { "." };
        }
        self.speak(clips, vec![Some((text, time, false))], urgent || matches!(line, "keys" | "change" | "now" | "pension"));
        self.cue(Cue::Talk);
    }
    fn converse(&mut self, lines: Talk, urgent: bool) {
        let captions = lines.iter().map(|l| (!is_effect(l)).then(|| (caption(l).unwrap_or_default().to_string(), reading(l), of_driver(l)))).collect();
        self.speak(lines, captions, urgent);
    }
    fn speak(&mut self, clips: Vec<Line>, captions: Vec<Option<(String, f64, bool)>>, urgent: bool) {
        if urgent || !self.talking() {
            self.captions.clear();
            self.message.clear();
            (self.message_for, self.driver_speaking) = (0., false);
        }
        self.tickets += 1;
        let ticket = self.tickets;
        let ids = captions.into_iter().enumerate().map(|(i, c)| c.map(|(text, time, driver)| {
            let id = ticket << 8 | i as u64;
            self.captions.push(Caption { id, text, time, driver });
            id
        })).collect();
        if urgent { self.speeches.clear() }
        if self.voice.talking.is_some() {
            self.voice.talking = Some(true);
            self.speeches.push(Speech { ticket, clips: clips.clone(), captions: ids });
        }
        self.out.push(Out::Say { ticket, rider: self.fare.id, female: self.fare.female, lines: clips, interrupt: urgent });
        if !self.talking() { self.next_caption(0.) }
    }
    /// A line has begun and will last this long.
    pub fn hear(&mut self, ticket: u64, index: usize, duration: f64) {
        let Some(s) = self.speeches.iter().find(|s| s.ticket == ticket) else { return };
        let (caption, place) = (s.captions.get(index).copied().flatten(), s.clips.get(index).is_some_and(|c| c.starts_with("to-")));
        if caption.is_some() && self.captions.first().map(|c| c.id) == caption { self.next_caption(duration) }
        // The destination completes the preceding sentence in the same box.
        else if place { self.message_for = self.message_for.max(duration) }
    }
    fn next_caption(&mut self, duration: f64) {
        if self.captions.is_empty() { return }
        let next = self.captions.remove(0);
        (self.message, self.message_for, self.driver_speaking) = (next.text, next.time.max(duration), next.driver);
    }
    fn react(&mut self, dt: f64, s: &VehicleState, signals: &Signals, feedback: Option<Feedback>) {
        let riding = self.stage == Duty::Riding && !self.collecting();
        let felt = |wheel: bool, least: f64| s.impacts.iter().any(|i| i.wheel == wheel && i.speed > 1.4 && i.energy > 0.002 && i.energy > least);
        let (hit, hole) = (felt(false, 0.), s.impacts.iter().any(|i| i.wheel));
        let passed = self.passes.tips() > self.praised;
        self.praised = self.passes.tips();
        let wrong_turn = self.rides.detours != self.detours;
        self.detours = self.rides.detours;
        self.talk.behind(&self.book.car);
        let busy = self.message_for > 0. || self.talking() || self.locked() || self.collecting();
        let ahead = self.approach_distance();
        let mut own = None;
        if riding && !self.walkout && let Some(act) = &mut self.act {
            let had = act.bonus;
            own = act.update(dt, s, &Scene { busy, passed, wrong_turn, hit, hole, horn: signals.horn, radio: signals.radio, ahead, calm: ahead > 130. && self.remaining > 12. });
            if act.spoiled && had > act.bonus { self.cue(Cue::Fail) }
        }
        let calm = self.story.settled() && self.via().is_none() && !(self.fare.via.is_some() && !self.asked) && ahead > 130.;
        // The voices in a rider's story are their own. The driver still swears at the road.
        let said = self.talk.update(&mut self.random, dt, s.speed, &Drive {
            riding: riding && self.act.is_none(), wrong_turn, passed, urgent: self.fare.urgent, feedback,
            alone: matches!(self.stage, Duty::Off | Duty::Offer | Duty::Pickup) && s.speed.abs() > 3.,
            hit, crash: felt(false, BENT),
            // A rider with a cake or a nap has something to say about bumps already.
            hole: hole && !(self.story.active() && matches!(self.story.kind, Twist::Cake | Twist::Snooze)),
            rain: signals.rain, night: signals.night, busy, calm, retort: signals.retort, horn: signals.horn, stuck: signals.stuck,
            late: riding && self.fare.urgent && self.remaining < 20.,
        });
        if let Some(said) = own.or(said) { self.converse(said.lines, said.urgent) }
    }
    fn enter(&mut self, stage: Duty) {
        // A rider with a story finishes the sentence on the pavement.
        if stage != Duty::Riding && !(stage == Duty::Receipt && self.act.is_some()) { self.hush() }
        self.stage = stage;
        self.handoff = -1.;
        if stage != Duty::Leaving { (self.walkout, self.exit) = (false, None) }
        (self.at_curb, self.hint) = (false, "");
        (self.elapsed, self.stop_for, self.message_for, self.meter) = (0., 0., 0., 0.);
        // A bump on the way to the pickup must not excuse the first crashes with the rider aboard.
        self.last_hit = -100.;
        self.message.clear();
        self.captions.clear();
        (self.driver_speaking, self.near_dist, self.clock_warn) = (false, f64::INFINITY, false);
    }
    fn next_job(&mut self, roads: &Roads, s: Position, last: Option<&TaxiStop>) -> Option<Fare> {
        self.serial += 1;
        let (tier, perk) = (self.book.tier(), self.book.perks().fare);
        // Riders pay more for a better car.
        let rate = if perk != 0. { tier.rate * (1. + perk) } else { tier.rate };
        make_fare(roads, s, self.serial, last, self.book.rides + 1, tier, rate, self.winter)
    }
    /// Mila, who teaches the game.
    pub fn first(&mut self) {
        self.rides.clear();
        self.cut = None;
        self.fare = first();
        self.enter(if self.book.totaled() { Duty::Wrecked } else { Duty::Offer });
        self.serial = self.book.rides.max(1);
        if !self.wrecked() { self.cue(Cue::Request) }
    }
    pub fn resume(&mut self, roads: &Roads, s: Position) {
        let last = self.resume_stop();
        self.rides.clear();
        self.cut = None;
        // Carry on after the last rider dropped, whose number is ahead of the ride
        // count once an offer has been skipped.
        self.serial = self.book.rides.max(self.book.last_fare).max(1);
        self.enter(if self.book.totaled() { Duty::Wrecked } else { Duty::Off });
        if self.wrecked() { return }
        if !inside(s.x, s.z, 0.) { (self.outside, self.paused) = (true, Some(Paused::Search)); return }
        if let Some(job) = self.next_job(roads, s, last) {
            self.fare = job;
            self.enter(Duty::Offer);
            self.cue(Cue::Request);
        }
    }
    /// Start over, from the save if there is one. Call once the car is there.
    pub fn restart(&mut self, roads: &Roads, s: Position) {
        self.book.restart();
        if self.book.rides > 0 { self.resume(roads, s) } else { self.first() }
    }
    /// Pay for the written-off car and carry on with the same shift.
    pub fn rebuild(&mut self, roads: &Roads, s: Position) -> bool {
        if !self.book.rebuild() { return false }
        self.resume(roads, s);
        true
    }
    /// Spend a life and carry on with the ride the wreck broke off.
    pub fn revive(&mut self, roads: &Roads, s: Position) -> bool {
        if !self.book.revive() { return false }
        let Some(cut) = self.cut.take() else { self.resume(roads, s); return true };
        self.enter(cut.stage);
        (self.elapsed, self.meter, self.clock_warn) = (cut.elapsed, cut.meter, cut.clock_warn);
        self.relocated(roads, s);
        true
    }
    /// The game put the taxi back on a road with the ride still running.
    pub fn relocated(&mut self, roads: &Roads, s: Position) {
        self.passes.abort();
        let Some(t) = self.target().filter(|_| self.active() && !self.locked()) else { return };
        self.guide(roads, s, t);
        self.near_dist = dist(s.x, s.z, t);
        self.stop_for = 0.;
    }
    pub fn off(&mut self) {
        self.rides.clear();
        self.paused = None;
        self.enter(Duty::Off);
    }
    pub fn offer(&mut self, roads: &Roads, s: Position) -> bool {
        if !inside(s.x, s.z, 0.) { self.off(); (self.outside, self.paused) = (true, Some(Paused::Search)); return false }
        let last = (self.stage != Duty::Off).then_some(self.fare.drop);
        let Some(job) = self.next_job(roads, s, last) else { self.off(); return false };
        self.fare = job;
        self.enter(Duty::Offer);
        self.cue(Cue::Request);
        true
    }
    /// No calls beyond the taxi zone. What was on the phone comes back with the taxi.
    fn border(&mut self, roads: &Roads, s: Position) {
        self.outside = !inside(s.x, s.z, 0.);
        if self.outside {
            let offer = self.stage == Duty::Offer;
            if !offer && !(self.stage == Duty::Receipt && self.elapsed >= 9.) { return }
            self.off();
            self.paused = Some(if offer { Paused::Offer } else { Paused::Search });
        } else if self.stage == Duty::Off && let Some(paused) = self.paused.take() {
            if paused == Paused::Search { self.offer(roads, s); } else { self.enter(Duty::Offer); self.cue(Cue::Request) }
        }
    }
    /// Whether a call will come in once the taxi is back in its zone.
    pub fn waiting(&self) -> bool { self.paused.is_some() }
    fn guide(&mut self, roads: &Roads, s: Position, target: &TaxiStop) -> Option<f64> {
        let path = approach(roads, s, target);
        self.rides.clear();
        let time = path.as_ref().map(|p| time_for(roads, p));
        if let Some(p) = path { self.rides.follow(p) }
        time
    }
    pub fn accept(&mut self, roads: &Roads, s: Position) -> bool {
        if self.stage != Duty::Offer { return false }
        if let Some(q) = self.fare.original { self.fare.quote = q }
        self.enter(Duty::Pickup);
        let to = self.fare.pickup;
        let time = self.guide(roads, s, to);
        self.near_dist = dist(s.x, s.z, to);
        self.budget = if self.fare.intro && self.near_dist < 75. { 65. } else { (time.unwrap_or(self.near_dist / 6.) * 1.65 + 62.).ceil() };
        self.remaining = self.budget;
        (self.act, self.closing, self.stars) = (None, false, 5.);
        (self.charge, self.tip, self.driving_tip, self.bakshish, self.asked, self.via_done) = (0, 0, 0, 0, false, false);
        let lines = if let Some(who) = self.fare.cast {
            let act = Act::new(who);
            let hello = act.hello(self.met.contains(who));
            self.act = Some(act);
            hello
        } else {
            self.hello = if self.fare.intro { "intro" } else { self.talk.line(&mut self.random, if self.fare.urgent { "rush" } else { "greeting" }) };
            let to = self.fare.drop.line;
            if self.fare.intro { vec!["intro", "hello", "smile", "thanks"] } else if self.fare.urgent { vec![self.hello, to, "deadline"] } else { vec![self.hello, to] }
        };
        self.out.push(Out::Prepare(lines));
        self.cue(Cue::Accept);
        true
    }
    fn fail(&mut self, why: &'static str) {
        self.off();
        self.enter(Duty::Missed);
        self.lose(why);
    }
    fn lose(&mut self, why: &'static str) {
        self.reason = why;
        self.cue(Cue::Fail);
        let before = self.book.reputation;
        self.book.miss();
        (self.standing, self.promoted) = (self.book.reputation - before, "");
    }
    /// The rider's time is up. They ask to be let out, and leave once the car has stopped.
    fn give_up(&mut self) {
        self.lose("Time ran out");
        (self.remaining, self.walkout, self.elapsed, self.at_curb, self.hint, self.near_dist) = (0., true, 0., false, "", f64::INFINITY);
        self.rides.clear();
        match self.act.as_ref().map(Act::too_late) { Some(lines) => self.converse(lines, true), None => self.say("pension", 3.4, None, true) }
    }
    fn let_out(&mut self, s: &VehicleState) {
        // Give them time to say it, even if the taxi was standing still.
        if self.elapsed < 2.6 || hypot(s.speed, s.side_speed) > 0.5 { return }
        self.enter(Duty::Leaving);
        self.exit = Some(KeyVisit { id: self.fare.id, x: s.x, z: s.z, heading: s.heading, elapsed: 0. });
        self.cue(Cue::Open);
    }
    /// The driver's own move with a rider who allows one: a fee for the foreigner.
    pub fn press(&mut self) -> bool { self.stage == Duty::Riding && !self.locked() && !self.walkout && self.act.as_mut().is_some_and(Act::press) }
    pub fn cancel(&mut self) { if !self.walkout { if self.active() { self.fail("Ride cancelled") } else { self.off() } } }
    /// Hit a pedestrian with a rider aboard. True the first time it costs the tip.
    pub fn drop_tip(&mut self) -> bool { self.stage == Duty::Riding && !std::mem::replace(&mut self.tipless, true) }
    fn start_ride(&mut self, roads: &Roads, s: Position, radio: bool) {
        self.passes.reset();
        (self.tipless, self.smoothness, self.jolt) = (false, 1., 0.);
        self.enter(Duty::Riding);
        let (drop, via, intro, urgent, duration) = (self.fare.drop, self.fare.via, self.fare.intro, self.fare.urgent, self.fare.quote.duration);
        (self.budget, self.remaining) = (duration, duration);
        self.cue(Cue::Close);
        self.near_dist = dist(s.x, s.z, drop);
        self.guide(roads, s, drop);
        if let Some(act) = &self.act {
            let (who, hello) = (act.who, act.hello(self.met.contains(act.who)));
            self.talk.start(&mut self.random, None, false);
            self.story.skip();
            self.converse(hello, true);
            self.met.insert(who);
            return;
        }
        self.talk.start(&mut self.random, Some(character(self.fare.id, self.fare.female)), !intro && !urgent && via.is_none());
        self.story.start(self.book.rides + 1, duration, radio, via.is_some(), urgent);
        self.say(self.hello, 4.5, (!intro).then_some(drop), false);
        if let Some(via) = via {
            self.out.push(Out::Prepare(vec![if self.book.rides % 2 != 0 { "keys" } else { "change" }, via.line]));
            self.via_at = (dist(s.x, s.z, via) / 33.).max(4.7).min(10.);
        }
    }
    fn pay(&mut self) {
        self.stars = round(clamp(self.stars, 1., 5.));
        self.driving_tip = self.projected_tip();
        self.tip = self.driving_tip;
        self.charge = self.fare.quote.price - self.late_fee();
        // A nice cab gets a rider to round up, even after a ride that was only fair.
        self.bakshish = if self.stars >= 3. && self.charm > 0. && self.random.next() < self.charm { BAKSHISH_FLOOR.max(tens(self.fare.quote.price as f64 * BAKSHISH_SHARE)) } else { 0 };
        if let Some(act) = &self.act {
            self.charge = (self.charge + act.extra()).max(100);
            self.tip += act.bonus;
            self.closing = true;
        }
        self.tip += self.story.bonus + self.passes.tips() + self.bakshish;
        if self.tipless { (self.tip, self.bakshish) = (0, 0) }
        let (before, tier) = (self.book.reputation, self.book.tier().name);
        self.book.credit(self.charge + self.tip, self.stars, self.fare.drop.id, self.fare.id);
        self.standing = self.book.reputation - before;
        self.promoted = if self.book.tier().name == tier { "" } else { self.book.tier().name };
        self.enter(Duty::Receipt);
        self.cue(if self.promoted.is_empty() { Cue::Success } else { Cue::Bonus });
    }
    fn finish_detour(&mut self, roads: &Roads, s: Position) {
        (self.via_done, self.handoff, self.stop_for, self.at_curb, self.hint) = (true, -1., 0., false, "");
        let drop = self.fare.drop;
        self.guide(roads, s, drop);
        self.say("now", 4.3, Some(drop), true);
        self.near_dist = dist(s.x, s.z, drop);
    }
    fn check_stop(&mut self, roads: &Roads, dt: f64, s: &VehicleState, t: &TaxiStop) {
        let (dx, dz) = (s.x - t.x, s.z - t.z);
        let side = (dx * cos(t.heading) + dz * sin(t.heading)).abs();
        let forward = dz * cos(s.heading) - dx * sin(s.heading);
        let right = -(dx * cos(s.heading) + dz * sin(s.heading));
        let level = (s.y - roads.land.at(t.x, t.z)).abs() < 2.8;
        self.at_curb = side < 3.1 && self.near_dist < 6.6 && level;
        let speed = s.speed.abs();
        self.stop_for = if self.at_curb && speed < 0.42 { self.stop_for + dt } else { 0. };
        self.hint = if self.at_curb { if speed < 0.42 { "Hold the brake" } else { "Brake to a stop" } }
            else if self.near_dist < 19. && level {
                if forward < -4.1 { "Zone behind you" } else if right.abs() > 2.72 { if right > 0. { "Pull right" } else { "Pull left" } } else { "Pull into the zone" }
            } else if forward > 0. && self.near_dist < 54. && speed * speed > 4.75 * self.near_dist { "Slow down" } else { "" };
        if self.stop_for < 0.4 { return }
        let keys = self.keys();
        if keys { self.handoff = 0. }
        self.rides.clear();
        if keys { self.cue(Cue::Accept) } else if self.pickup() {
            self.enter(Duty::Boarding);
            self.cue(Cue::Open);
        } else {
            if let Some((line, time)) = self.story.arrive() { self.say(line, time, None, false) }
            self.enter(Duty::Leaving);
            self.cue(Cue::Open);
            if let Some(act) = &self.act { let lines = act.farewell(); self.converse(lines, true) } else {
                let line = if self.stars < 4. { self.talk.line(&mut self.random, "rough") } else if self.fare.intro { "thanks" } else { self.talk.line(&mut self.random, "thanks") };
                self.say(line, 2.75, None, true);
            }
        }
    }
    fn end_shift(&mut self) {
        self.rides.clear();
        // A rider on the way through the door does it again. One who had given up on
        // the driver does not come back.
        let back = (!self.walkout && self.active()).then(|| if matches!(self.stage, Duty::Pickup | Duty::Boarding) { Duty::Pickup } else { Duty::Riding });
        self.cut = back.map(|stage| Cut { stage, elapsed: if self.stage == stage { self.elapsed } else { 0. }, meter: self.meter, clock_warn: self.clock_warn });
        self.enter(Duty::Wrecked);
        self.cue(Cue::Crash);
    }
    /// The taxi went into the water. No condition survives that.
    pub fn drown(&mut self) {
        if self.wrecked() { return }
        self.book.write_off();
        self.end_shift();
    }
    /// `approaching`: the rider is still walking up to the door.
    pub fn update(&mut self, roads: &Roads, dt: f64, s: &VehicleState, approaching: bool, signals: &Signals) {
        if self.wrecked() { return }
        if self.book.impact(&s.impacts) != 0 && self.book.totaled() { self.end_shift(); return }
        let at = here(s);
        if approaching && self.stage == Duty::Boarding { self.elapsed = 0. } else { self.elapsed += dt }
        self.message_for = (self.message_for - dt).max(0.);
        self.border(roads, at);
        // Muted or blocked voices still get a reading time for each line.
        if self.message_for == 0. && !self.talking() { self.next_caption(0.) }
        if self.walkout && self.stage == Duty::Riding { self.let_out(s); return }
        let stage = self.stage;
        let hit = s.impacts.iter().any(|i| i.speed > 1.4 && i.energy > 0.002);
        let feedback = if stage == Duty::Riding && !self.collecting() { self.motion_feedback(dt, s) } else { None };
        self.react(dt, s, signals, feedback);
        if stage == Duty::Offer { return }
        if stage == Duty::Receipt {
            // Alone again, the driver has the last word.
            if self.closing && self.elapsed >= 2.6 && !self.talking() {
                self.closing = false;
                if let Some(lines) = self.act.as_ref().map(Act::after) { self.converse(lines, false) }
            }
            if self.elapsed >= 9. { self.offer(roads, at); }
            return;
        }
        if !self.active() { return }
        if self.collecting() {
            self.handoff += dt;
            if self.handoff >= 11. || self.handoff >= 1.75 && !signals.collecting { self.finish_detour(roads, at) }
            return;
        }
        if self.locked() {
            if self.elapsed >= if stage == Duty::Boarding { 3.54 } else { 3.6 } {
                if stage == Duty::Boarding { self.start_ride(roads, at, signals.radio) } else {
                    self.cue(Cue::Close);
                    if self.walkout { self.rides.clear(); self.enter(Duty::Missed) } else { self.pay() }
                }
            }
            return;
        }
        self.remaining -= dt;
        self.meter += s.speed.abs() * dt;
        let hard = self.pickup() || self.fare.urgent;
        if hard && self.remaining <= 0. {
            if self.pickup() { self.fail("Pickup timed out") } else { self.give_up() }
            return;
        }
        if hard && !self.clock_warn && self.remaining <= 15. { self.clock_warn = true; self.cue(Cue::Time) }
        if hit && self.elapsed - self.last_hit > 1. {
            self.last_hit = self.elapsed;
            self.stars = (self.stars - 1.).max(1.);
        }
        if stage == Duty::Riding {
            let value = self.story.bonus;
            let speaking = self.message_for > 0. || self.talking() || self.via().is_some();
            if let Some((line, time)) = self.story.update(dt, s, signals, speaking, self.meter) { self.say(line, time, None, false) }
            if value < self.story.bonus { self.cue(Cue::Bonus) }
        }
        if stage == Duty::Riding && !self.asked && let Some(via) = self.fare.via && (self.elapsed >= self.via_at || self.meter > 68. || dist(s.x, s.z, self.fare.drop) < 40.) {
            self.asked = true;
            if let Some(q) = self.fare.detour {
                self.remaining += q.duration - self.budget;
                self.story.extend(q.duration - self.budget);
                self.budget = q.duration;
                self.fare.quote = q;
                self.cue(Cue::Request);
            }
            self.guide(roads, at, via);
            self.say(if self.book.rides % 2 != 0 { "keys" } else { "change" }, 7.5, Some(via), true);
        }
        let Some(t) = self.target() else { return };
        self.near_dist = dist(s.x, s.z, t);
        if self.via().is_some() && !self.keys() {
            if self.near_dist < 22. && (s.y - roads.land.at(t.x, t.z)).abs() < 3.5 { self.finish_detour(roads, at) }
        } else { self.check_stop(roads, dt, s, t) }
        if self.locked() { return }
        if self.near_dist > 19. && self.rides.route.is_none() && let Some(t) = self.target() { self.guide(roads, at, t); }
        self.rides.update(roads, dt, at);
    }
}
