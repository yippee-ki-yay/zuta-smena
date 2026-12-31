//! What Žika sells and what it does to the car. From src/garage/catalogue.ts,
//! with src/garage/refreshments.ts and src/fuel/tank.ts.
use super::words::TABLES;
use crate::{car::{Setup, VehicleState}, roads::js::{clamp01, round}};
use serde::Deserialize;

/// What a part changes. Left out means nothing.
#[derive(Deserialize, Clone, Copy, Debug, Default, PartialEq)]
#[serde(default)]
pub struct Bonus {
    /// Chance of a big tip, tyre grip, metres of lift, body strength, seconds of nitro, litres, RSD off a litre: added.
    pub tips: f64, pub grip: f64, pub steer: f64, pub torque: f64, pub downforce: f64, pub rough: f64, pub lift: f64, pub armour: f64,
    pub nitro: f64, pub tank: f64, pub cheaper: f64, pub gears: f64, pub traction: f64, pub fare: f64,
    /// Factors.
    pub wet: Option<f64>, pub rolling: Option<f64>, pub shift: Option<f64>, #[serde(rename = "antiRoll")] pub anti_roll: Option<f64>,
    pub spring: Option<f64>, pub drag: Option<f64>, pub gearing: Option<f64>, pub brakes: Option<f64>,
}
#[derive(Deserialize, Clone, Debug)]
#[serde(default)]
pub struct Item {
    pub id: String, pub category: String, pub name: String,
    /// What it is called over the counter.
    pub local: String, pub about: String,
    pub price: i64,
    /// Parts of one slot take each other's place.
    pub slot: Option<String>,
    /// Where the showroom camera stands.
    pub angle: String,
    pub perks: Option<Bonus>,
    /// Welded, plumbed or wired in.
    pub permanent: bool,
    /// Used up: rakija, coffee, treat or life.
    pub supply: Option<String>,
    /// Fills the nitro bottle.
    pub refill: bool,
    pub colour: Option<String>,
    pub car: Option<String>, pub class: Option<String>,
    /// What it does, in the words of its label.
    pub labels: Vec<String>,
}
impl Default for Item {
    fn default() -> Self {
        Item { id: String::new(), category: String::new(), name: String::new(), local: String::new(), about: String::new(), price: 0, slot: None, angle: String::new(),
            perks: None, permanent: false, supply: None, refill: false, colour: None, car: None, class: None, labels: vec![] }
    }
}
/// All parts on a car added up.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Perks {
    pub tips: f64, pub grip: f64, pub wet: f64, pub rolling: f64, pub steer: f64, pub shift: f64, pub torque: f64, pub downforce: f64,
    pub anti_roll: f64, pub spring: f64, pub rough: f64, pub lift: f64, pub armour: f64, pub nitro: f64, pub tank: f64, pub cheaper: f64,
    pub drag: f64, pub gearing: f64, pub gears: f64, pub brakes: f64, pub traction: f64, pub fare: f64,
}
pub const RAKIJA_SECONDS: f64 = 60.; pub const COFFEE_SECONDS: f64 = 90.; pub const TREAT_CHANCE: f64 = 0.25;
/// The most of one thing in the glovebox.
pub const POCKET: i64 = 9;
/// What Žika gives for a car in perfect condition.
pub const TRADE_SHARE: f64 = 0.6;
/// Nobody tips on every ride.
pub const BEST_CHANCE: f64 = 0.9;
pub const TAXI_YELLOW: &str = "#ffbd16";

pub fn item_of(id: &str) -> Option<&'static Item> { TABLES.items.iter().find(|i| i.id == id) }
pub fn cars() -> &'static [Item] { &TABLES.cars }
pub fn car_of(id: &str) -> Option<&'static Item> { cars().iter().find(|c| c.car.as_deref() == Some(id)) }
pub fn gears_of(id: &str) -> i32 { 4 + car_of(id).and_then(|c| c.perks).map_or(0, |p| p.gears as i32) }
pub fn colour_of(fitted: &[String]) -> &'static str { fitted.iter().find_map(|id| item_of(id)?.colour.as_deref()).unwrap_or(TAXI_YELLOW) }
pub fn perks_of(fitted: &[String], car: &str) -> Perks {
    let mut s = Perks { tips: 0., grip: 1., wet: 1., rolling: 1., steer: 1., shift: 1., torque: 1., downforce: 0., anti_roll: 1., spring: 1., rough: 0., lift: 0.,
        armour: 0., nitro: 0., tank: 0., cheaper: 0., drag: 1., gearing: 1., gears: 4., brakes: 1., traction: 0., fare: 0. };
    for p in std::iter::once(car_of(car)).chain(fitted.iter().map(|id| item_of(id))).filter_map(|i| i?.perks) {
        for (sum, v) in [(&mut s.tips, p.tips), (&mut s.grip, p.grip), (&mut s.steer, p.steer), (&mut s.torque, p.torque), (&mut s.downforce, p.downforce), (&mut s.rough, p.rough),
            (&mut s.lift, p.lift), (&mut s.armour, p.armour), (&mut s.nitro, p.nitro), (&mut s.tank, p.tank), (&mut s.cheaper, p.cheaper), (&mut s.gears, p.gears), (&mut s.traction, p.traction), (&mut s.fare, p.fare)] { *sum += v }
        for (all, v) in [(&mut s.wet, p.wet), (&mut s.rolling, p.rolling), (&mut s.shift, p.shift), (&mut s.anti_roll, p.anti_roll), (&mut s.spring, p.spring), (&mut s.drag, p.drag), (&mut s.gearing, p.gearing), (&mut s.brakes, p.brakes)] { *all *= v.unwrap_or(1.) }
    }
    s.tips = s.tips.min(BEST_CHANCE);
    s
}
/// The parts on the car after this one is put on or taken off.
pub fn refit(fitted: &[String], id: &str, on: bool) -> Vec<String> {
    let slot = item_of(id).and_then(|i| i.slot.as_ref());
    let mut rest: Vec<_> = fitted.iter().filter(|k| *k != id && !(on && slot.is_some() && item_of(k).and_then(|i| i.slot.as_ref()) == slot)).cloned().collect();
    if on { rest.push(id.into()) }
    rest
}
/// What the running gear needs to know, with whatever the driver has drunk.
pub fn setup_of(p: &Perks, rakija: bool, coffee: bool) -> Setup {
    Setup {
        grip: p.grip, wet: p.wet, rolling: p.rolling, steer: p.steer + if coffee { 0.08 } else { 0. }, shift: p.shift,
        // A tenth more speed against the air needs a third more power, shared
        // between a keener engine and a slipperier car.
        torque: p.torque * if rakija { 1.25 } else { 1. }, drag: p.drag * if rakija { 0.82 } else { 1. },
        downforce: p.downforce, anti_roll: p.anti_roll, spring: p.spring, rough: p.rough.min(0.8),
        gearing: p.gearing, gears: p.gears as i32, brakes: p.brakes, traction: p.traction != 0.,
    }
}

/// What driver and rider have had lately, and whether the blue lamp is turning. None of it is saved.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Refreshments { pub rakija: f64, pub coffee: f64, /** The rider aboard has had a ratluk. */ pub treat: bool, pub beacon: bool }
impl Refreshments {
    /// What is left of it, 0 to 1.
    pub fn left(&self, kind: &str) -> f64 {
        match kind { "rakija" => self.rakija / RAKIJA_SECONDS, "coffee" => self.coffee / COFFEE_SECONDS, _ => self.treat as u8 as f64 }
    }
    pub fn take(&mut self, kind: &str) {
        match kind { "rakija" => self.rakija = RAKIJA_SECONDS, "coffee" => self.coffee = COFFEE_SECONDS, _ => self.treat = true }
    }
    /// True when something that changes the driving ran out.
    pub fn update(&mut self, dt: f64) -> bool {
        let had = (self.rakija > 0., self.coffee > 0.);
        (self.rakija, self.coffee) = ((self.rakija - dt).max(0.), (self.coffee - dt).max(0.));
        had != (self.rakija > 0., self.coffee > 0.)
    }
    pub fn chance(&self) -> f64 { if self.treat { TREAT_CHANCE } else { 0. } }
}

/// The Yugo 45 carries 32 litres.
pub const TANK_LITRES: f64 = 32.;
/// Game dinars: a full tank costs about one fare.
pub const LITRE_PRICE: f64 = 15.;
/// The warning lamp comes on with an eighth of a tank left.
pub const RESERVE_LITRES: f64 = 4.;
pub const TOW_PRICE: i64 = 300;
/// What the attendant lends a driver who is dry and broke.
pub const SLATE_LITRES: f64 = 6.;
/// Litres a second. A tank lasts about an hour of city driving.
pub fn burn_rate(s: &VehicleState) -> f64 {
    if s.stalled { return 0. }
    0.0009 + 0.0195 * clamp01(s.engine_load) * clamp01(s.rpm / 6000.) * (1. + 0.5 * clamp01(s.boost))
}
pub fn percent(n: f64) -> String { format!("{}%", round(n * 100.)) }
/// 12.345 RSD, as it is written here.
pub fn rsd(n: i64) -> String { format!("{} RSD", grouped(n)) }
pub fn grouped(n: i64) -> String {
    let digits = n.unsigned_abs().to_string();
    let mut out = String::from(if n < 0 { "-" } else { "" });
    for (i, c) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i) % 3 == 0 { out.push('.') }
        out.push(c);
    }
    out
}
