//! Who says what about the drive. From src/taxi/banter.ts. Every kind of remark
//! has its own rest, so a bad road gets a reaction and not a monologue.
use super::{cast::Said, floor, words::{Line, TABLES, Talk}};
use crate::{car::{VehicleState, math::{cos, sin}}, fleet::FleetCar, roads::js::Random};
use std::collections::HashMap;

/// The driver's stories that also make sense in an empty car.
const ALONE: [Line; 10] = ["d-francuska", "d-lottery", "d-city", "d-parking", "d-bus", "d-goodday", "d-tram", "d-scooter", "d-wisdom", "d-diet"];
/// Only true from the seat of a Yugo.
const ZASTAVA: [Line; 5] = ["d-tough", "d-yugo", "d-goodday", "d-zika", "d-fallapart"];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Feedback { Smooth, Brake, Corner }
#[derive(Clone, Copy, Debug, Default)]
pub struct Drive {
    pub riding: bool, pub feedback: Option<Feedback>,
    /// On the road with nobody in the back.
    pub alone: bool,
    /// Nobody is talking, no favour is being asked and no stop is coming up.
    pub calm: bool,
    pub busy: bool, pub urgent: bool, pub hit: bool,
    /// A hit that bends metal.
    pub crash: bool,
    pub hole: bool, pub passed: bool,
    /// Another car honked back.
    pub retort: bool,
    pub horn: bool, pub stuck: bool, pub wrong_turn: bool, pub late: bool, pub rain: bool, pub night: bool,
}
/// Held up behind slow traffic. `crashed` cars count too.
pub fn held_up(s: &VehicleState, cars: &[FleetCar]) -> bool {
    if s.speed.abs() > 4. { return false }
    let (sn, cs) = (sin(s.heading), cos(s.heading));
    cars.iter().any(|a| {
        if a.parked || a.speed > 4. || (a.y - s.y).abs() > 2. { return false }
        let (x, z) = (a.x - s.x, a.z - s.z);
        let ahead = x * sn - z * cs;
        ahead > 2. && ahead < 13. && (x * cs + z * sn).abs() < 1.7 && cos(a.heading - s.heading) > 0.7
    })
}
pub struct CabTalk {
    rest: HashMap<&'static str, f64>,
    packs: HashMap<String, Vec<Talk>>,
    /// The last things said, so that no line turns up twice in a few minutes.
    recent: Vec<Line>,
    who: Option<&'static str>,
    comments: bool, hello: bool, quiet: f64, chat: f64, solo: f64, fast: f64, slow: f64, clock: f64, horn: bool, stock: bool,
}
impl CabTalk {
    pub fn new(r: &mut Random) -> Self {
        CabTalk { rest: HashMap::new(), packs: HashMap::new(), recent: vec![], who: None, comments: false, hello: false, quiet: 0., chat: 0., solo: 34. + r.next() * 22., fast: 0., slow: 0., clock: 0., horn: false, stock: true }
    }
    /// A new passenger settles in before making conversation. The driver may welcome them first.
    pub fn start(&mut self, r: &mut Random, who: Option<&'static str>, hello: bool) {
        self.who = who;
        self.hello = hello && r.next() < 0.7;
        self.chat = 12. + r.next() * 7.;
        // Rolled once per passenger. Repeated turns never buy extra chances.
        self.comments = who.is_some() && r.next() < 0.4;
        (self.fast, self.slow) = (0., 0.);
        self.rest.remove("late");
    }
    /// The driver only brags about the Yugo while he has one.
    pub fn behind(&mut self, car: &str) {
        if self.stock == (car == "yugo") { return }
        self.stock = !self.stock;
        self.packs.clear();
    }
    fn ready(&mut self, kind: &'static str, seconds: f64) -> bool {
        if self.rest.get(kind).is_some_and(|r| *r > self.clock) { return false }
        self.rest.insert(kind, self.clock + seconds);
        true
    }
    /// Fill an empty pack, and tell where in it the talk is that was not just heard.
    fn pack(&mut self, name: &str, list: &mut dyn Iterator<Item = Talk>) -> Vec<usize> {
        if self.packs.get(name).is_none_or(|p| p.is_empty()) {
            let stock = self.stock;
            self.packs.insert(name.into(), list.filter(|t| stock || !t.iter().any(|l| ZASTAVA.contains(l))).collect());
        }
        self.packs[name].iter().enumerate().filter(|(_, t)| !t.iter().any(|l| self.recent.contains(l))).map(|(i, _)| i).collect()
    }
    /// Everything in a list comes up once before any of it comes up again.
    fn deal(&mut self, r: &mut Random, name: &str, list: &mut dyn Iterator<Item = Talk>) -> Talk {
        let fresh = self.pack(name, list);
        let all = self.packs.get_mut(name).expect("just filled");
        let pick = |n: usize, r: &mut Random| floor(r.next() * n as f64).min(n - 1);
        let i = if fresh.is_empty() { pick(all.len(), r) } else { fresh[pick(fresh.len(), r)] };
        all.remove(i)
    }
    /// One way of putting it, not used again until all the others have been.
    pub fn line(&mut self, r: &mut Random, kind: &'static str) -> Line { self.deal(r, kind, &mut TABLES.remarks[kind].iter().map(|l| vec![*l]))[0] }
    fn topic(&mut self, r: &mut Random, d: &Drive) -> Talk {
        if d.urgent { return if r.next() < 0.25 { vec!["fastest", "d-fastest"] } else { vec![self.line(r, "hurry"), self.line(r, "dHurry")] } }
        if d.rain && self.ready("rain", 260.) { return vec!["rain", "d-rain"] }
        if d.night && self.ready("night", 420.) { return vec!["longshift", "d-night"] }
        let t = &*TABLES;
        let Some(who) = self.who else { return self.deal(r, "chats", &mut t.chats.iter().cloned()) };
        let decks: [(&str, &[Talk]); 3] = [(who, &t.own[who]), ("tales", &t.tales), ("chats", &t.chats)];
        let x = r.next();
        let first = if x < 0.5 { 0 } else if x < 0.75 { 1 } else { 2 };
        // Down to one subject whose answer was just given? Talk about something else first.
        let (name, list) = [first, 0, 1, 2].into_iter().map(|i| decks[i]).find(|(name, list)| !self.pack(name, &mut list.iter().cloned()).is_empty()).unwrap_or(decks[first]);
        let mut talk = self.deal(r, name, &mut list.iter().cloned());
        if t.react.contains(&talk[0]) { talk.push(self.line(r, "impressed")) }
        talk
    }
    fn speak(&mut self, lines: Talk, urgent: bool) -> Option<Said> {
        self.quiet = 7.;
        self.chat = self.chat.max(13.);
        self.solo = self.solo.max(20.);
        self.recent.extend(&lines);
        self.recent.drain(..self.recent.len().saturating_sub(12));
        Some(Said { lines, urgent })
    }
    /// The passenger objects, the driver curses or plays it down, or both.
    fn both(&mut self, r: &mut Random, d: &Drive, rider: &'static str, driver: &'static str, urgent: bool) -> Option<Said> {
        // A passenger who has just complained leaves the next few knocks to the driver.
        let lines = if !d.riding || !self.ready("grumble", 24.) { vec![self.line(r, driver)] } else {
            let x = r.next();
            if x < 0.6 { vec![self.line(r, rider), self.line(r, driver)] } else { vec![self.line(r, if x < 0.8 { rider } else { driver })] }
        };
        self.speak(lines, urgent)
    }
    pub fn update(&mut self, r: &mut Random, dt: f64, speed: f64, d: &Drive) -> Option<Said> {
        self.clock += dt;
        self.quiet = (self.quiet - dt).max(0.);
        let (v, honked) = (speed.abs(), d.horn && !self.horn);
        self.horn = d.horn;
        self.fast = if v > 22. { self.fast + dt } else { 0. };
        self.slow = if d.stuck { self.slow + dt } else { 0. };
        if (d.hit || d.crash) && self.ready("hit", 7.) { return if d.crash { self.both(r, d, "crash", "dCrash", true) } else { self.both(r, d, "hit", "dHit", true) } }
        if d.busy { return None }
        // A pothole is over in a moment, so the remark cannot wait for a pause.
        if d.hole && self.ready("hole", 15.) { return self.both(r, d, "hole", "dHole", false) }
        if self.quiet > 0. { return None }
        if d.retort && self.ready("retort", 14.) { let l = self.line(r, "dRetort"); return self.speak(vec![l], false) }
        if d.stuck && honked && self.ready("honk", 11.) { let l = self.line(r, "dHonk"); return self.speak(vec![l], false) }
        if d.riding {
            if self.hello {
                self.hello = false;
                let l = self.line(r, "dHello");
                return self.speak(vec![l], false);
            }
            if d.wrong_turn && self.ready("turn", 100.) { let l = vec![self.line(r, "turn"), self.line(r, "dTurn")]; return self.speak(l, false) }
            if d.passed && self.ready("passed", 50.) { return self.speak(if r.next() < 0.6 { vec!["wow", "d-proud"] } else { vec!["d-proud"] }, false) }
            // One remark about the speed covers a good while, however fast it gets.
            let flying = v > 31.;
            // The rest is drawn before anyone asks whether it is over.
            if flying || self.fast > 1.6 && !d.urgent {
                let rest = 110. + r.next() * 70.;
                if self.ready("pace", rest) {
                    let mut lines = vec![self.line(r, if flying { "flying" } else { "fast" })];
                    if r.next() < 0.7 { lines.push(self.line(r, "dFast")) }
                    return self.speak(lines, false);
                }
            }
            if d.late && self.ready("late", 600.) && r.next() < 0.6 { let l = vec![self.line(r, "hurry"), self.line(r, "dHurry")]; return self.speak(l, false) }
            if let Some(feedback) = d.feedback.filter(|_| self.comments && d.calm && !d.late && !d.hit && !d.hole && !d.stuck) && self.ready("driving", 75.) {
                self.comments = false;
                let kind = match feedback { Feedback::Smooth => "smooth", Feedback::Brake => "brake", Feedback::Corner => "corner" };
                let prefix = format!("{}-{kind}-", self.who.unwrap_or_default());
                let talk = self.deal(r, &prefix, &mut TABLES.driving.iter().filter(|l| l.starts_with(&prefix)).map(|l| vec![*l]));
                return self.speak(talk, false);
            }
        }
        if self.slow > 7. && self.ready("stuck", 55.) {
            self.slow = 0.;
            let kind = if d.riding && r.next() < 0.45 { "jam" } else { "dJam" };
            let l = self.line(r, kind);
            return self.speak(vec![l], false);
        }
        if d.alone {
            self.solo -= dt;
            if self.solo > 0. { return None }
            self.solo = 52. + r.next() * 40.;
            let thought = if d.rain && self.ready("rain", 260.) { vec!["d-rain"] } else if d.night && self.ready("night", 420.) { vec!["d-night"] } else { self.deal(r, "alone", &mut ALONE.iter().map(|l| vec![*l])) };
            return self.speak(thought, false);
        }
        if !d.riding || !d.calm { return None }
        self.chat -= dt;
        if self.chat > 0. { return None }
        self.chat = 17. + r.next() * 13.;
        let talk = self.topic(r, d);
        self.speak(talk, false)
    }
}
