//! The five riders with a story of their own, their whole ride: what they say,
//! what they want and what it pays. From src/taxi/cast.ts.
use super::{tens, words::{Line, TABLES, Talk, known}};
use crate::{car::{VehicleState, math::{exp, hypot, pow}}, roads::js::{clamp, clamp01, round}};
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Deserialize, Debug)]
pub struct Role {
    pub id: &'static str, pub name: &'static str, pub female: bool,
    /// What the phone says about them.
    pub tag: &'static str,
    /// Their patience, against an ordinary rider's.
    pub time: f64,
    /// Where they go. Anywhere, if empty.
    #[serde(default)] pub drops: Vec<&'static str>,
    /// They want the nearest of those places.
    #[serde(default)] pub nearest: bool,
}
pub fn role(id: &str) -> Option<&'static Role> { TABLES.roles.iter().find(|r| r.id == id) }
/// Every third call, once the driver has done the first three rides. They take turns.
pub fn cast_for(id: i64, trip: i64) -> Option<&'static Role> {
    let all = &TABLES.roles;
    (trip > 3 && id % 3 == 2).then(|| &all[((id / 3) as usize + all.len() - 1) % all.len()])
}

/// What goes on around the rider.
#[derive(Clone, Copy, Debug, Default)]
pub struct Scene {
    /// Somebody is talking.
    pub busy: bool,
    /// No stop coming up, and time in hand for a chat.
    pub calm: bool,
    pub hit: bool, pub hole: bool,
    /// Got past another car cleanly.
    pub passed: bool,
    pub wrong_turn: bool, pub horn: bool, pub radio: bool,
    /// Metres to the stop.
    pub ahead: f64,
}
#[derive(Clone, Debug, PartialEq)]
pub struct Said { pub lines: Talk, pub urgent: bool }

/// What the driver can think of to charge a foreigner for.
const FEES: [(i64, &[Line]); 6] = [
    (150, &["d-nigel-today", "nigel-today"]), (150, &["d-nigel-luggage", "nigel-luggage"]), (200, &["d-nigel-air", "nigel-air"]),
    (250, &["d-nigel-cobbles", "nigel-cobbles"]), (300, &["d-nigel-museum", "nigel-museum"]), (400, &["d-nigel-airport", "nigel-airport", "d-nigel-airport2"]),
];
#[derive(Clone, Copy, PartialEq, Eq, Hash)]
enum Trick { Speed, Pass, Horn, Slide, Nitro, Hit }
impl Trick {
    fn worth(self) -> f64 { match self { Trick::Speed => 160., Trick::Pass => 260., Trick::Horn => 70., Trick::Slide => 200., Trick::Nitro => 240., Trick::Hit => 180. } }
    fn name(self) -> &'static str { match self { Trick::Speed => "speed", Trick::Pass => "pass", Trick::Horn => "horn", Trick::Slide => "slide", Trick::Nitro => "nitro", Trick::Hit => "hit" } }
}
enum Part {
    /// Been at a slava since yesterday. Bends, braking and bumps stir his stomach.
    Gane { stomach: f64, load: f64, asked: bool, stops: u32, sang: bool },
    /// Believes everything he is told, up to a point.
    Nigel { doubt: f64, added: usize, wait: f64, asking: bool },
    /// Left her own wedding by the window. The guests are coming after her.
    Jovana { lead: f64, best: bool, honked: bool },
    /// Live on the phone. Doing the same thing twice bores the viewers.
    Lana { viewers: f64, times: HashMap<Trick, i32>, idle: f64, fast: f64, top: bool, honked: bool },
    /// As fast as it goes and then, for a few seconds at a time, as gentle as it goes.
    Marija { until: f64, pain: f64, strain: f64, count: i32, smooth: i32 },
}
pub struct Act {
    pub who: &'static str,
    /// From 0 to 1, for the bar on the phone.
    pub level: f64,
    /// The bar has reached the part that matters now.
    pub alarm: bool,
    /// On top of the fare and the usual tip.
    pub bonus: i64,
    /// It went wrong. There is no tip, and nothing on top.
    pub spoiled: bool,
    part: Part,
    clock: f64, next: Option<(Said, f64)>, rests: HashMap<&'static str, f64>, quiet: f64, told: usize,
}
/// How hard the car is thrown about, in g.
fn shove(s: &VehicleState) -> f64 { hypot(s.lateral_g, s.longitudinal_g) }
fn knock(s: &VehicleState) -> f64 { s.impacts.iter().fold(0., |n, i| n.max(i.energy)) }
fn chats(who: &str) -> &'static [&'static str] {
    match who {
        "gane" => &["slava", "wife", "pig", "dance", "love"],
        "nigel" => &["guide", "rakija", "honking", "lunch", "retired"],
        "jovana" => &["window", "guests", "mother", "score", "trumpet"],
        "lana" => &["chat", "gummies", "mum", "filter"],
        _ => &["husband", "name", "doctor", "burek"],
    }
}
impl Act {
    pub fn new(who: &'static str) -> Act {
        let part = match who {
            "gane" => Part::Gane { stomach: 0., load: 0., asked: false, stops: 0, sang: false },
            "nigel" => Part::Nigel { doubt: 0., added: 0, wait: 0., asking: false },
            "jovana" => Part::Jovana { lead: 110., best: false, honked: false },
            "lana" => Part::Lana { viewers: 80., times: HashMap::new(), idle: 0., fast: 0., top: false, honked: false },
            _ => Part::Marija { until: 13., pain: 0., strain: 0., count: 0, smooth: 0 },
        };
        Act { who, level: 0., alarm: false, bonus: 0, spoiled: false, part, clock: 0., next: None, rests: HashMap::new(), quiet: 9., told: 0 }
    }
    fn line(&self, name: &str) -> Line { known(&format!("{}-{name}", self.who)) }
    fn both(&self, name: &str) -> Talk { vec![self.line(name), known(&format!("d-{}-{name}", self.who))] }
    /// What to do. It stays still while the numbers in the detail change.
    pub fn hint(&self) -> &'static str {
        let (bad, alarm) = (self.spoiled, self.alarm);
        match self.part {
            Part::Gane { asked, .. } => if bad { "Too late" } else if asked { "Stop for air!" } else { "Drive gently" },
            Part::Nigel { .. } => if bad { "He knows the price" } else if self.open() { "Add a fee" } else { "Nothing left to charge for" },
            Part::Jovana { .. } => if bad { "The wedding caught up" } else if alarm { "Lose the wedding!" } else { "Keep moving" },
            Part::Lana { .. } => if alarm { "They are leaving!" } else { "Put on a show" },
            Part::Marija { .. } => if alarm { "Gently now!" } else { "Go, go, go!" },
        }
    }
    pub fn detail(&self) -> String {
        let bad = self.spoiled;
        match self.part {
            Part::Gane { .. } if bad => "The seat needs cleaning".into(),
            Part::Gane { stomach, sang, .. } => format!("Stomach {}% · {}", round(stomach * 100.), if sang { "Singing helps" } else { "Brake and turn gently" }),
            Part::Nigel { .. } if bad => "Extras struck off".into(),
            Part::Nigel { doubt, .. } => format!("Extras +{} · Suspicion {}%", self.total(), round(doubt * 100.)),
            Part::Jovana { .. } if bad => "They only want the dress".into(),
            Part::Jovana { lead, .. } => if lead >= 220. { "No sign of the wedding".into() } else { format!("The wedding is {} m behind", round(lead)) },
            Part::Lana { viewers, .. } => format!("{} viewers · Speed, slides, passes, nitro, horn", round(viewers)),
            Part::Marija { until, pain, .. } => if self.alarm { format!("Contraction · {} s", pain.ceil()) } else { format!("Next contraction in {} s", until.ceil()) },
        }
    }
    /// For the receipt.
    pub fn result(&self) -> String {
        let bad = self.spoiled;
        match self.part {
            Part::Gane { stops, .. } => if bad { "Cleaning −300".into() } else { format!("Clean seats +{}", if stops > 0 { 250 } else { 350 }) },
            Part::Nigel { added, .. } => if bad { "Extras refused".into() } else if added > 0 { format!("Extras +{}", self.total()) } else { format!("Honest fare +{}", self.bonus) },
            Part::Jovana { .. } => if bad { "Dress returned".into() } else { format!("Got away +{}", self.bonus) },
            Part::Lana { viewers, .. } => if self.bonus > 0 { format!("{} viewers +{}", round(viewers), self.bonus) } else { format!("{} viewers", round(viewers)) },
            Part::Marija { count, smooth, .. } => format!("{smooth} of {count} contractions +{}", self.bonus),
        }
    }
    fn total(&self) -> i64 { if let Part::Nigel { added, .. } = self.part { FEES[..added].iter().map(|f| f.0).sum() } else { 0 } }
    /// Added to the fare itself, or taken off it.
    pub fn extra(&self) -> i64 {
        match self.part { Part::Gane { .. } if self.spoiled => -300, Part::Nigel { .. } if !self.spoiled => self.total(), _ => 0 }
    }
    fn honest(&self) -> bool { matches!(self.part, Part::Nigel { added: 0, .. }) && !self.spoiled }
    pub fn farewell(&self) -> Talk { if self.honest() { vec!["nigel-bye-honest"] } else { vec![self.line(if self.spoiled { "bye-bad" } else { "bye" })] } }
    pub fn after(&self) -> Talk {
        if self.honest() { return vec!["d-nigel-after-honest"] }
        vec![known(&format!("d-{}-{}", self.who, if self.spoiled { "after-bad" } else { "after" }))]
    }
    pub fn hello(&self, again: bool) -> Talk { self.both(if again { "again" } else { "hello" }) }
    pub fn too_late(&self) -> Talk { vec![self.line("late")] }
    /// The driver can put something on the meter.
    pub fn open(&self) -> bool { matches!(self.part, Part::Nigel { added, .. } if added < FEES.len()) && !self.spoiled }
    /// He does. True if this was the moment for it.
    pub fn press(&mut self) -> bool {
        let open = self.open();
        match &mut self.part { Part::Nigel { wait, asking, .. } if open && *wait <= 0. && !*asking => { *asking = true; true } _ => false }
    }
    fn say(&mut self, lines: Talk, urgent: bool) {
        if urgent || !self.next.as_ref().is_some_and(|n| n.0.urgent) { self.next = Some((Said { lines, urgent }, 5.)) }
    }
    fn ready(&mut self, what: &'static str, seconds: f64) -> bool {
        if self.rests.get(what).is_some_and(|r| *r > self.clock) { return false }
        self.rests.insert(what, self.clock + seconds);
        true
    }
    pub fn update(&mut self, dt: f64, s: &VehicleState, d: &Scene) -> Option<Said> {
        self.clock += dt;
        if d.hit && self.ready("hit", 14.) {
            // As in the web game, the rest just taken for "hit" keeps Lana's own answer from ever being heard.
            if matches!(self.part, Part::Lana { .. }) { self.trick(Trick::Hit, vec!["lana-hit", "d-lana-hit"], 0.) } else { self.say(vec![self.line("hit")], true) }
        } else if d.hole && self.ready("hole", 26.) {
            self.say(if self.who == "nigel" { self.both("bump") } else { vec![self.line("bump")] }, false);
        }
        self.play(dt, s, d);
        if let Some((next, left)) = &mut self.next {
            if next.urgent || !d.busy {
                self.quiet = self.quiet.max(5.);
                return self.next.take().map(|n| n.0);
            }
            // A remark that had to wait this long is about something long gone.
            *left -= dt;
            if *left <= 0. { self.next = None }
            return None;
        }
        let chats = chats(self.who);
        if d.busy || !d.calm || self.told >= chats.len() { return None }
        self.quiet -= dt;
        if self.quiet > 0. { return None }
        self.quiet = 8.;
        self.told += 1;
        Some(Said { lines: self.both(chats[self.told - 1]), urgent: false })
    }
    fn trick(&mut self, kind: Trick, lines: Talk, rest: f64) {
        if !self.ready(kind.name(), rest) { return }
        let Part::Lana { viewers, times, idle, .. } = &mut self.part else { return };
        let n = times.entry(kind).or_default();
        *viewers += kind.worth() * pow(0.62, *n as f64);
        (*n, *idle) = (*n + 1, 0.);
        let n = *n - 1;
        if n < 2 { self.say(if n > 0 { lines } else { std::iter::once("fx-lana-hearts").chain(lines).collect() }, kind == Trick::Hit) }
    }
    fn play(&mut self, dt: f64, s: &VehicleState, d: &Scene) {
        // Each works on a copy of its own numbers and puts it back.
        match std::mem::replace(&mut self.part, Part::Nigel { doubt: 0., added: 0, wait: 0., asking: false }) {
            Part::Gane { mut stomach, mut load, mut asked, mut stops, mut sang } => {
                if self.spoiled { self.level = 1. } else {
                    // Sustained load, not the tap of a digital pedal. Knocks count on their own.
                    let still = s.speed.abs() < 0.6;
                    load = if still { 0. } else { load + (shove(s).min(1.) - load) * (1. - exp(-dt / 0.35)) };
                    stomach += dt * (load - 0.4).max(0.) * 0.2;
                    stomach += (knock(s) * 1.1).min(0.16);
                    // Air does him good, and so does a song.
                    if still { stomach -= dt * 0.13 } else if load < 0.35 { stomach -= dt * if d.radio { 0.026 } else { 0.015 } }
                    stomach = clamp01(stomach);
                    if d.radio && !sang && self.clock > 6. { sang = true; self.say(vec!["gane-sing"], false) }
                    if stomach >= 1. {
                        (self.spoiled, self.alarm, self.bonus, asked) = (true, true, 50, false);
                        self.say(vec!["fx-gane-retch", "gane-sick", "d-gane-sick"], true);
                    } else if stomach > 0.78 && !asked {
                        asked = true;
                        self.say(vec!["fx-gane-hiccup", "gane-stop", "d-gane-stop"], true);
                    } else if asked && stomach < 0.3 {
                        (asked, stops) = (false, stops + 1);
                        self.say(vec!["gane-air"], true);
                    } else if stomach > 0.42 && !asked && self.ready("queasy", 17.) {
                        let line = if self.ready("first", 1e9) { "gane-queasy" } else { "gane-queasy2" };
                        self.say(vec!["fx-gane-hiccup", line], false);
                    }
                    if !self.spoiled { (self.bonus, self.alarm) = (if stops > 0 { 250 } else { 350 }, asked) }
                    self.level = stomach;
                }
                self.part = Part::Gane { stomach, load, asked, stops, sang };
            }
            Part::Nigel { mut doubt, mut added, mut wait, mut asking } => {
                wait = (wait - dt).max(0.);
                if self.spoiled { self.level = 1. } else {
                    // Moving, he looks out of the window. Standing still, he looks at the meter.
                    doubt += dt * if s.speed.abs() > 5. { -0.017 } else if added > 0 { 0.008 } else { 0. };
                    if d.wrong_turn && self.ready("turn", 30.) { doubt += 0.12; self.say(vec!["nigel-turn", "d-nigel-turn"], false) }
                    if asking {
                        (asking, wait) = (false, 6.);
                        let fee = FEES[added].1;
                        added += 1;
                        doubt = doubt.max(0.) + 0.27 + 0.02 * added as f64;
                        if doubt < 1. { self.say(std::iter::once("fx-nigel-meter").chain(fee.iter().copied()).collect(), true) }
                    }
                    doubt = clamp01(doubt);
                    if doubt >= 1. {
                        (self.spoiled, self.alarm, self.bonus) = (true, true, 0);
                        self.say(vec!["fx-nigel-tap", "nigel-caught", "d-nigel-caught"], true);
                    } else {
                        if doubt > 0.78 && self.ready("app", 22.) { self.say(vec!["nigel-app"], false) }
                        else if doubt > 0.5 && self.ready("hmm", 40.) { self.say(vec!["nigel-hmm", "d-nigel-hmm"], false) }
                        // An honest driver is such a surprise that it pays, too.
                        (self.bonus, self.alarm) = (if added > 0 { 0 } else { 200 }, doubt > 0.6);
                    }
                    self.level = doubt;
                }
                self.part = Part::Nigel { doubt, added, wait, asking };
            }
            Part::Jovana { mut lead, mut best, mut honked } => {
                if self.spoiled { self.level = 1. } else {
                    // They know the city, but they stop to toast. Pulling in for the drop-off is safe.
                    if self.clock > 7. && d.ahead > 70. { lead = clamp(lead + dt * clamp(s.speed.abs() - 9.5, -5.5, 10.), 0., 220.) }
                    if d.hit && self.ready("slowed", 2.) { lead -= 18. }
                    if d.horn && !honked {
                        lead -= 15.;
                        if self.ready("honk", 30.) { self.say(vec!["jovana-honk"], false) }
                    }
                    honked = d.horn;
                    if lead <= 0. {
                        lead = 0.;
                        (self.spoiled, self.alarm, self.bonus) = (true, true, 0);
                        self.say(vec!["fx-jovana-ring", "jovana-caught", "d-jovana-caught"], true);
                    } else {
                        self.alarm = lead < 55.;
                        if self.alarm && self.ready("near", 22.) {
                            let talk = if self.ready("first", 1e9) { vec!["fx-jovana-convoy", "jovana-near", "d-jovana-near"] } else { vec!["fx-jovana-convoy", "jovana-near2"] };
                            self.say(talk, true);
                        }
                        if lead >= 200. && !best { best = true; self.say(vec!["jovana-lost", "d-jovana-lost"], false) }
                        self.bonus = if lead > 150. { 450 } else { 300 };
                    }
                    self.level = 1. - lead / 220.;
                }
                self.part = Part::Jovana { lead, best, honked };
            }
            Part::Lana { viewers, times, idle, fast, top, honked } => {
                let v = s.speed.abs();
                let fast = if v > 22. { fast + dt } else { 0. };
                self.part = Part::Lana { viewers, times, idle, fast, top, honked: d.horn };
                if fast > 1.4 { self.trick(Trick::Speed, vec!["lana-speed"], 12.) }
                if d.passed { self.trick(Trick::Pass, vec!["lana-pass"], 1.) }
                if d.horn && !honked { self.trick(Trick::Horn, vec!["lana-horn"], 4.) }
                if v > 8. && s.side_speed.abs() > 2.4 { self.trick(Trick::Slide, vec!["lana-slide"], 6.) }
                if s.boost > 0.6 { self.trick(Trick::Nitro, vec!["lana-nitro"], 9.) }
                let Part::Lana { viewers, idle, .. } = &mut self.part else { return };
                *idle += dt;
                if *idle > 9. { *viewers = (*viewers * exp(-dt * 0.05)).max(3.) }
                let viewers = *viewers;
                self.alarm = *idle > 9.;
                if self.alarm && self.ready("bored", 24.) { self.say(vec!["fx-lana-leaving", "lana-bored", "d-lana-bored"], false) }
                if viewers >= 1000. && !top {
                    if let Part::Lana { top, .. } = &mut self.part { *top = true }
                    self.say(vec!["fx-lana-hearts", "lana-thousand", "d-lana-thousand"], true);
                }
                self.bonus = if viewers < 150. { 0 } else { tens(viewers * 0.4).min(600) };
                self.spoiled = viewers < 150.;
                self.level = clamp01(viewers / 1000.);
            }
            Part::Marija { mut until, mut pain, mut strain, mut count, mut smooth } => {
                // They come closer together.
                let gap = |count: i32| f64::max(10., 20. - 2.5 * count as f64);
                let mut over = None;
                if pain > 0. {
                    pain = (pain - dt).max(0.);
                    // The first moments are for getting off the gas.
                    if pain < 5.5 {
                        strain += dt * (shove(s) - 0.3).max(0.) * 2.4 + if s.speed.abs() > 17. { dt * 0.5 } else { 0. };
                        if knock(s) > 0.03 { strain = 1. }
                    }
                    if strain >= 1. { over = Some(false) } else if pain == 0. { over = Some(true) } else { self.level = pain / 7.5 }
                } else {
                    until -= dt;
                    self.level = clamp01(1. - until / gap(count));
                    if until <= 0. {
                        (pain, strain, self.alarm) = (7.5, 0., true);
                        self.say(if count % 2 != 0 { vec!["marija-coming2", "fx-marija-breathing"] } else { vec!["marija-coming", "fx-marija-breathing", "d-marija-coming"] }, true);
                    }
                }
                if let Some(calm) = over {
                    (count, pain, self.alarm) = (count + 1, 0., false);
                    if calm { smooth += 1 }
                    let line = if calm { if smooth % 2 != 0 { "marija-eased" } else { "marija-eased2" } } else if (count - smooth) % 2 != 0 { "marija-ouch" } else { "marija-ouch2" };
                    self.say(vec![line], true);
                    until = gap(count);
                    self.bonus = (smooth as i64 * 100).min(500);
                    // More rough ones than smooth ones, and the child gets a different name.
                    self.spoiled = smooth * 2 < count;
                }
                self.part = Part::Marija { until, pain, strain, count, smooth };
            }
        }
    }
}
