//! The favour a rider asks for on the way. From src/taxi/stories.ts. All of
//! them react to the controls or the physics, and a missed one costs only the extra tip.
use super::{dispatch::Signals, words::Line};
use crate::{car::VehicleState, roads::js::clamp};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Twist { Hello, Music, Cake, Snooze, Deadline, Wave, Quiet, #[default] Off }
/// Arriving early means with this share of the ride's time used, or less.
pub const EARLY: f64 = 0.9;
pub fn has_detour(trip: i64) -> bool { trip == 2 || trip > 4 && (trip % 4 == 1 || trip % 7 == 0) }
/// Three of each in 30 calls, leaving every third call free for the riders with a story.
pub fn rush_order(id: i64) -> bool { [3, 13, 24].contains(&(id % 30)) }
pub fn no_hurry(id: i64) -> bool { [6, 16, 27].contains(&(id % 30)) }
fn choose(trip: i64, radio: bool) -> Twist {
    let tune = if radio { Twist::Quiet } else { Twist::Music };
    match trip {
        1 => Twist::Hello,
        4 => Twist::Cake,
        5 | 6 => tune,
        _ => [Twist::Cake, Twist::Wave, Twist::Snooze, tune, Twist::Hello][((trip * 7 + trip / 5) % 5) as usize],
    }
}
/// A line for the rider to say and for how long to show it.
type Remark = Option<(Line, f64)>;
#[derive(Default)]
pub struct PassengerStory {
    pub kind: Twist, pub bonus: i64,
    /// What the favour is worth.
    pub reward: i64,
    seconds: f64, prior_horn: bool, taps: u32, fast: f64, grace: f64, finished: bool, limit: f64, start_at: f64, clock: f64, delay: f64,
}
impl PassengerStory {
    pub fn active(&self) -> bool { self.kind != Twist::Off && !self.finished && self.seconds > 0. }
    pub fn time_left(&self) -> f64 { self.seconds }
    /// No favour is coming up or under way, apart from a ride against the clock.
    pub fn settled(&self) -> bool { self.kind == Twist::Off || self.finished || self.kind == Twist::Deadline && self.start_at > 0. }
    pub fn hint(&self) -> &'static str {
        if !self.active() { return "" }
        match self.kind {
            Twist::Music => "Radio on · K",
            Twist::Quiet => "Radio off · K",
            Twist::Hello => "Honk · H",
            Twist::Wave => if self.taps > 0 { "One more honk · H" } else { "Honk twice · H" },
            Twist::Cake => "Under 40 km/h",
            Twist::Snooze => "No bumps or honks",
            Twist::Deadline => "Arrive early",
            Twist::Off => "",
        }
    }
    pub fn label(&self) -> String {
        if self.hint().is_empty() { String::new() } else { format!("{}  ·  {} s  ·  +{} RSD", self.hint(), self.seconds.ceil(), self.reward) }
    }
    pub fn start(&mut self, trip: i64, duration: f64, radio: bool, via: bool, urgent: bool) {
        *self = PassengerStory {
            kind: if urgent { Twist::Deadline } else if via && trip == 2 { Twist::Off } else { choose(trip, radio) },
            delay: if via { 26. } else if trip == 1 { 7.2 } else { 6.2 },
            reward: if trip == 1 { 60 } else if trip >= 6 { 150 } else { 100 },
            ..Default::default()
        };
        if self.kind == Twist::Deadline { self.limit = duration * EARLY }
    }
    /// A rider with a ride of their own asks for nothing else.
    pub fn skip(&mut self) { *self = Default::default() }
    /// A detour adds time to the ride.
    pub fn extend(&mut self, seconds: f64) {
        if self.kind != Twist::Deadline || self.finished || !(seconds > 0.) { return }
        self.limit += seconds * EARLY;
        if self.start_at != 0. { self.seconds += seconds * EARLY }
    }
    fn finish(&mut self, success: bool, reply: Line) -> Remark {
        if self.finished { return None }
        self.finished = true;
        if success { self.bonus = self.reward }
        Some((reply, 4.25))
    }
    fn ask(&mut self, signals: &Signals) -> Remark {
        if matches!(self.kind, Twist::Music | Twist::Quiet) { self.kind = if signals.radio { Twist::Quiet } else { Twist::Music } }
        self.seconds = match self.kind { Twist::Deadline => self.limit - self.clock, Twist::Cake | Twist::Snooze => 24., _ => 17. };
        self.start_at = self.clock;
        self.grace = if self.kind == Twist::Cake { 3.2 } else { 1.15 };
        self.prior_horn = signals.horn;
        Some((match self.kind {
            Twist::Hello => "hello", Twist::Music => "music", Twist::Cake => "cake", Twist::Snooze => "snooze",
            Twist::Deadline => "deadline", Twist::Wave => "wave", Twist::Quiet => "quiet", Twist::Off => return None,
        }, 6.4))
    }
    pub fn arrive(&mut self) -> Remark {
        if self.active() && matches!(self.kind, Twist::Cake | Twist::Snooze | Twist::Deadline) { self.finish(true, "made") } else { None }
    }
    pub fn update(&mut self, dt: f64, s: &VehicleState, signals: &Signals, speaking: bool, progress: f64) -> Remark {
        if self.finished || self.kind == Twist::Off { return None }
        self.clock += dt;
        if self.start_at == 0. {
            let now = !speaking && self.clock > self.delay && (progress > 36. || self.clock > 14.);
            return if now { self.ask(signals) } else { None };
        }
        let horn = signals.horn;
        if horn && !self.prior_horn { self.taps += 1 }
        self.prior_horn = horn;
        self.seconds = (self.seconds - dt).max(0.);
        self.grace = (self.grace - dt).max(0.);
        let (over, bump) = (self.seconds == 0., |most: f64| s.impacts.iter().any(|i| i.energy > most));
        match self.kind {
            Twist::Hello | Twist::Wave => {
                if self.taps >= if self.kind == Twist::Hello { 1 } else { 2 } { return self.finish(true, "smile") }
                if over { return self.finish(false, "gone") }
            }
            Twist::Quiet | Twist::Music => {
                if signals.radio == (self.kind == Twist::Music) { return self.finish(true, if signals.radio { "tune" } else { "boss" }) }
                if over { return self.finish(false, "later") }
            }
            Twist::Cake => {
                self.fast = clamp(self.fast + dt * if s.speed.abs() > 11.22 { 1. } else { -1.35 }, 0., 1.3);
                if self.grace == 0. && self.fast > 0.55 || bump(0.067) { return self.finish(false, "frosting") }
                if over { return self.finish(true, "tiers") }
            }
            Twist::Snooze => {
                if (horn || bump(0.048)) && self.grace == 0. { return self.finish(false, "awake") }
                if over { return self.finish(true, "slept") }
            }
            Twist::Deadline => if over { return self.finish(false, "missed") },
            Twist::Off => {}
        }
        None
    }
}
