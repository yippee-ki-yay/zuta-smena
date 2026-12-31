//! The driver's books: rides, cash, the car and what is on it, and how they are
//! kept on this computer. From src/taxi/ledger.ts and test-drive.ts. A save
//! has the web game's format.
use super::{betting::{Goal, Game, MATCH_SECONDS, Picks, STAKES, Slip, SlipResult, draw_round, total_odds}, catalogue::*, new_seed, reputation::*, tens};
use crate::{car::Impact, roads::js::{Random, round}};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, path::{Path, PathBuf}};

/// Points of damage that write a car off.
pub const DURABILITY: i64 = 4000;
pub const NITRO_CAPACITY: f64 = 6.;
const REFILL_RATE: f64 = 40.;
/// Three times the dearest repair made in time, or four good fares.
pub const REBUILD_PRICE: i64 = 3000;
/// The shift is saved each time this many more rides are done.
pub const SAVED_RIDES: i64 = 3;

/// What starting over goes back to.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct Checkpoint {
    pub rides: i64, pub dinars: i64, pub gross: i64, pub stars: i64, pub missed: i64, pub sold: i64, pub won: i64,
    pub car: String, pub parts: Vec<String>, pub fitted: Vec<String>, pub pantry: BTreeMap<String, i64>, pub last_stop: String, pub last_fare: i64,
}
/// Everything a save holds.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct Saved {
    pub rides: i64, pub dinars: i64, pub gross: i64, pub stars: i64, pub missed: i64, pub damage: i64, pub best: i64, pub career: i64,
    pub capacity: Option<i64>, pub nitro: Option<f64>, pub fuel: Option<f64>,
    pub last_stop: String, pub last_fare: i64, pub dents: Vec<[f64; 3]>, pub reputation: Option<i64>,
    pub parts: Vec<String>, pub fitted: Vec<String>, pub pantry: BTreeMap<String, i64>, pub car: String,
    #[serde(skip_serializing_if = "Option::is_none")] pub checkpoint: Option<Checkpoint>,
    pub sold: i64, pub won: i64, pub round: i64,
    #[serde(skip_serializing_if = "Option::is_none")] pub slip: Option<Slip>,
}
pub struct ShiftBook {
    pub rides: i64, pub dinars: i64, pub gross: i64, pub stars: i64, pub missed: i64, pub damage: i64, pub best: i64, pub career: i64,
    pub nitro: f64, pub fuel: f64,
    pub last_stop: String,
    /// Number of the last rider dropped. Skipped offers use up numbers.
    pub last_fare: i64,
    /// Across, along and how hard.
    pub dents: Vec<[f64; 3]>,
    pub reputation: i64,
    /// Bought from Žika, those of them on the car, and what is in the glovebox, lives included.
    pub parts: Vec<String>, pub fitted: Vec<String>, pub pantry: BTreeMap<String, i64>,
    pub car: String,
    pub checkpoint: Option<Checkpoint>,
    /// Cash Žika paid back on cars, and the bookmaker on slips.
    pub sold: i64, pub won: i64,
    /// The games on the coupon, and the slip being played.
    pub round: i64, pub slip: Option<Slip>,
    /// A test drive's book, where everything is free and nothing is written down.
    pub trial: bool,
    pub random: Random,
    /// Why the last save was not written.
    pub trouble: Option<String>,
    perks: Perks, saved_nitro: f64, saved_fuel: f64,
    file: Option<PathBuf>,
}
impl ShiftBook {
    /// An empty book that is never written down.
    pub fn new(seed: i64) -> Self {
        let mut random = Random::new(seed);
        ShiftBook {
            rides: 0, dinars: 0, gross: 0, stars: 0, missed: 0, damage: 0, best: 0, career: 0, nitro: NITRO_CAPACITY, fuel: TANK_LITRES,
            last_stop: String::new(), last_fare: 0, dents: vec![], reputation: 0, parts: vec![], fitted: vec![], pantry: BTreeMap::new(), car: "yugo".into(),
            checkpoint: None, sold: 0, won: 0, round: new_seed(&mut random), slip: None, trial: false, random, trouble: None,
            perks: perks_of(&[], "yugo"), saved_nitro: NITRO_CAPACITY, saved_fuel: TANK_LITRES, file: None,
        }
    }
    pub fn trial(seed: i64) -> Self { ShiftBook { trial: true, ..Self::new(seed) } }
    /// The book kept in a file. One that makes no sense is put aside, not written over.
    pub fn open(file: &Path, seed: i64) -> Self {
        let mut book = Self::new(seed);
        if let Ok(text) = std::fs::read(file) {
            let read = serde_json::from_slice::<Saved>(&text).is_ok_and(|p| book.read(p));
            if !read { let _ = std::fs::rename(file, file.with_extension("damaged.json")); }
        }
        book.file = Some(file.into());
        book
    }
    /// Take over a saved shift. Anything malformed leaves this one as it is.
    pub fn read(&mut self, p: Saved) -> bool {
        // The first saves counted damage on a scale of 1,000 without naming it.
        let max = p.capacity.unwrap_or(1000);
        let (sold, won) = (p.sold.max(0), p.won.max(0));
        if ![1000, 2000, DURABILITY].contains(&max) || p.damage > max || p.dinars > p.gross + sold + won
            || [p.rides, p.dinars, p.gross, p.stars, p.missed, p.damage, p.best, p.career].iter().any(|n| *n < 0) { return false }
        (self.rides, self.dinars, self.gross, self.stars, self.missed, self.best, self.career, self.sold, self.won) = (p.rides, p.dinars, p.gross, p.stars, p.missed, p.best, p.career, sold, won);
        self.round = if p.round > 0 { p.round } else { new_seed(&mut self.random) };
        self.slip = p.slip.filter(Slip::sound);
        self.car = car_of(&p.car).and_then(|c| c.car.clone()).unwrap_or("yugo".into());
        // The parts come first: they decide how much fuel and nitro fits.
        let part = |id: &str| item_of(id).filter(|i| i.supply.is_none() && !i.refill);
        let known = |list: Vec<String>| list.into_iter().fold(vec![], |mut all: Vec<String>, id| { if part(&id).is_some() && !all.contains(&id) { all.push(id) } all });
        self.parts = known(p.parts);
        let on = known(p.fitted).into_iter().filter(|id| self.parts.contains(id)).chain(self.parts.iter().filter(|id| part(id).is_some_and(|i| i.permanent)).cloned()).collect::<Vec<_>>();
        self.wear(on);
        self.pantry = p.pantry.into_iter().filter(|(id, n)| *n > 0 && item_of(id).is_some_and(|i| i.supply.is_some())).map(|(id, n)| (id, n.min(POCKET))).collect();
        self.damage = round(p.damage as f64 * DURABILITY as f64 / max as f64) as i64;
        let fits = |v: Option<f64>, size: f64| v.filter(|v| *v >= 0. && *v <= size).unwrap_or(size);
        self.nitro = fits(p.nitro, self.nitro_size());
        self.fuel = fits(p.fuel, self.tank_size());
        (self.saved_nitro, self.saved_fuel) = (self.nitro, self.fuel);
        (self.last_stop, self.last_fare) = (p.last_stop, p.last_fare.max(0));
        self.dents = if p.damage > 0 { p.dents.into_iter().filter(|a| a.iter().all(|v| v.is_finite()) && a[0].abs() < 4. && a[1].abs() < 5. && a[2] > 0.026 && a[2] <= 1.).collect() } else { vec![] };
        self.dents.drain(..self.dents.len().saturating_sub(24));
        self.reputation = p.reputation.filter(|r| *r >= 0).unwrap_or((p.stars - 2 * p.rides).max(0));
        self.checkpoint = p.checkpoint.filter(|c| c.rides >= 0 && c.dinars >= 0 && c.gross >= 0);
        true
    }
    pub fn snapshot(&self) -> Saved {
        Saved {
            rides: self.rides, dinars: self.dinars, gross: self.gross, stars: self.stars, missed: self.missed, damage: self.damage, best: self.best, career: self.career,
            capacity: Some(DURABILITY), nitro: Some(self.nitro), fuel: Some(self.fuel), last_stop: self.last_stop.clone(), last_fare: self.last_fare, dents: self.dents.clone(),
            reputation: Some(self.reputation), parts: self.parts.clone(), fitted: self.fitted.clone(), pantry: self.pantry.clone(), car: self.car.clone(),
            checkpoint: self.checkpoint.clone(), sold: self.sold, won: self.won, round: self.round, slip: self.slip.clone(),
        }
    }
    fn save(&mut self) {
        (self.saved_nitro, self.saved_fuel) = (self.nitro, self.fuel);
        let Some(file) = &self.file else { return };
        // Written beside the old one first, so that a crash never leaves half a save.
        let next = file.with_extension("new");
        let write = || -> std::io::Result<()> {
            if let Some(folder) = file.parent() { std::fs::create_dir_all(folder)? }
            std::fs::write(&next, serde_json::to_vec(&self.snapshot())?)?;
            std::fs::rename(&next, file)
        };
        let result = write();
        self.trouble = result.err().map(|e| e.to_string());
    }
    fn charge(&self, price: i64) -> i64 { if self.trial { 0 } else { price } }
    /// Put exactly these parts on the car, one to a slot.
    fn wear(&mut self, ids: Vec<String>) {
        self.fitted = ids.iter().fold(vec![], |on, id| refit(&on, id, true));
        self.perks = perks_of(&self.fitted, &self.car);
    }
    pub fn perks(&self) -> &Perks { &self.perks }
    pub fn tank_size(&self) -> f64 { TANK_LITRES + self.perks.tank }
    /// RSD a litre, for petrol or for plin.
    pub fn litre(&self) -> f64 { LITRE_PRICE - self.perks.cheaper }
    pub fn nitro_size(&self) -> f64 { NITRO_CAPACITY + self.perks.nitro }
    /// What Žika gives for the car as it stands. Damage never takes off more than half.
    pub fn trade_in(&self) -> i64 {
        let worth = car_of(&self.car).map_or(0, |c| c.price) as f64 * TRADE_SHARE;
        tens(worth * (1. - 0.5 * self.damage as f64 / DURABILITY as f64))
    }
    /// The difference to pay for another car. Below zero when there is cash back.
    pub fn swap_price(&self, id: &str) -> i64 { self.charge(car_of(id).map_or(0, |c| c.price) - self.trade_in()) }
    pub fn can_swap(&self, id: &str) -> bool { car_of(id).is_some() && id != self.car && !self.totaled() && self.dinars >= self.swap_price(id) }
    /// Sell the car, pay the difference and drive away in the other one. The parts move over.
    pub fn swap(&mut self, id: &str) -> bool {
        if !self.can_swap(id) { return false }
        let (cost, full) = (self.swap_price(id), self.fuel / self.tank_size());
        self.dinars -= cost;
        if cost < 0 { self.sold -= cost }
        self.car = id.into();
        self.wear(self.fitted.clone());
        self.fuel = self.tank_size().min(full * self.tank_size());
        self.damage = 0;
        self.dents.clear();
        self.save();
        true
    }
    pub fn owns(&self, id: &str) -> bool { self.parts.iter().any(|p| p == id) }
    pub fn stock(&self, id: &str) -> i64 { self.pantry.get(id).copied().unwrap_or(0) }
    /// What an item costs now. A refill is charged by what is missing from the bottle.
    pub fn price_of(&self, id: &str) -> i64 { item_of(id).map_or(0, |i| if i.refill { self.refill_price() } else { self.charge(i.price) }) }
    pub fn can_buy(&self, id: &str) -> bool {
        let Some(item) = item_of(id) else { return false };
        if item.refill { return self.can_refill() }
        !self.totaled() && self.dinars >= self.price_of(id) && if item.supply.is_some() { self.stock(id) < POCKET } else { !self.owns(id) }
    }
    /// Pay for something and fit it, or put it in the glovebox.
    pub fn buy(&mut self, id: &str) -> bool {
        let Some(item) = item_of(id).filter(|_| self.can_buy(id)) else { return false };
        if item.refill { return self.refill() }
        self.dinars -= self.price_of(id);
        if item.supply.is_some() { *self.pantry.entry(id.into()).or_default() += 1 } else {
            let nitro = self.nitro_size();
            self.parts.push(id.into());
            self.wear(self.fitted.iter().cloned().chain([id.into()]).collect());
            self.nitro += self.nitro_size() - nitro;
        }
        self.save();
        true
    }
    pub fn is_fixed(&self, id: &str) -> bool { !self.trial && item_of(id).is_some_and(|i| i.permanent) }
    /// Fit a part from the garage or take it off.
    pub fn fit(&mut self, id: &str, on: bool) -> bool {
        if !self.owns(id) || self.fitted.iter().any(|p| p == id) == on || !on && self.is_fixed(id) { return false }
        self.wear(refit(&self.fitted, id, on));
        self.nitro = self.nitro.min(self.nitro_size());
        self.fuel = self.fuel.min(self.tank_size());
        self.save();
        true
    }
    /// Take one out of the glovebox.
    pub fn consume(&mut self, id: &str) -> bool {
        let Some(n) = self.pantry.get_mut(id) else { return false };
        *n -= 1;
        if *n <= 0 { self.pantry.remove(id); }
        self.save();
        true
    }
    pub fn tier(&self) -> &'static Tier { tier_of(self.reputation) }
    pub fn health(&self) -> i64 { DURABILITY - self.damage }
    pub fn totaled(&self) -> bool { self.health() <= 0 }
    /// Percent.
    pub fn condition(&self) -> i64 { (100. * self.health() as f64 / DURABILITY as f64).ceil() as i64 }
    /// Damage from 0 to 1000, for glass and smoke.
    pub fn severity(&self) -> f64 { 1000. * self.damage as f64 / DURABILITY as f64 }
    pub fn repair_price(&self) -> i64 { if self.damage > 0 { self.charge(((95. + self.severity() * 0.98) / 10.).ceil() as i64 * 10) } else { 0 } }
    pub fn refill_price(&self) -> i64 { self.charge(((self.nitro_size() - self.nitro) * REFILL_RATE - 1e-7).ceil() as i64) }
    pub fn bottle_full(&self) -> bool { self.nitro_size() - self.nitro < 1e-7 }
    pub fn can_refill(&self) -> bool { !self.totaled() && !self.bottle_full() && self.dinars >= self.refill_price() }
    pub fn refill(&mut self) -> bool {
        if !self.can_refill() { return false }
        self.dinars -= self.refill_price();
        self.nitro = self.nitro_size();
        self.save();
        true
    }
    pub fn spend_nitro(&mut self, seconds: f64) {
        if !seconds.is_finite() || seconds <= 0. || self.totaled() || self.nitro <= 0. { return }
        self.nitro = (self.nitro - seconds).max(0.);
        if self.nitro < 1e-7 { self.nitro = 0. }
        // Not a write for every frame of a burst.
        if self.nitro == 0. || self.saved_nitro - self.nitro >= 0.25 { self.save() }
    }
    /// Write what has trickled away: a quarter litre while driving, all of it on leaving.
    pub fn flush(&mut self, all: bool) {
        if self.saved_nitro != self.nitro || self.saved_fuel - self.fuel >= if all { 1e-6 } else { 0.25 } { self.save() }
    }
    pub fn burn(&mut self, litres: f64) {
        if !(litres > 0.) || self.fuel == 0. { return }
        self.fuel = (self.fuel - litres).max(0.);
        if self.fuel < 1e-6 { self.fuel = 0.; self.save() }
    }
    pub fn dry(&self) -> bool { self.fuel <= 0. }
    pub fn low_fuel(&self) -> bool { self.fuel <= RESERVE_LITRES }
    /// Litres the pump can sell now: what fits, or what the cash covers.
    pub fn fuel_offer(&self) -> f64 {
        let room = self.tank_size() - self.fuel;
        if room < 2. { 0. } else if self.trial { room } else { room.min(self.dinars as f64 / self.litre()) }
    }
    pub fn fuel_price(&self) -> i64 { if self.trial { 0 } else { self.dinars.min((self.fuel_offer() * self.litre() - 1e-7).ceil() as i64) } }
    /// An empty pocket and an empty tank get a few litres lent.
    pub fn fuel_on_the_slate(&self) -> bool { self.fuel < RESERVE_LITRES / 2. && (self.dinars as f64) < self.litre() && !self.totaled() }
    pub fn can_refuel(&self) -> bool { !self.totaled() && (self.fuel_offer() >= 1. || self.fuel_on_the_slate()) }
    pub fn slate(&self) -> f64 { SLATE_LITRES - self.fuel }
    /// Write down a job at the pump.
    pub fn settle(&mut self) { self.save() }
    /// A tow to the nearest pump takes what the driver has, up to the fee.
    pub fn tow(&mut self) -> i64 {
        let cost = self.dinars.min(self.charge(TOW_PRICE));
        self.dinars -= cost;
        self.save();
        cost
    }
    /// Points of damage the pump can mend now: all of it, or what the cash covers.
    pub fn repair_offer(&self) -> i64 {
        let price = self.repair_price();
        if self.dinars >= price { self.damage } else { (self.damage as f64 * self.dinars as f64 / price as f64).floor() as i64 }
    }
    pub fn repair_offer_price(&self) -> i64 {
        if self.damage == 0 { return 0 }
        self.dinars.min((self.repair_price() as f64 * self.repair_offer() as f64 / self.damage as f64 - 1e-7).ceil() as i64)
    }
    /// Less than one percent is not worth lifting the bonnet for.
    pub fn can_repair(&self) -> bool { !self.totaled() && self.damage > 0 && (self.repair_offer() == self.damage || self.repair_offer() >= DURABILITY / 100) }
    pub fn can_rebuild(&self) -> bool { self.totaled() && self.dinars >= REBUILD_PRICE }
    /// Pay to put a written-off car back on the road. The shift and its cash carry on.
    pub fn rebuild(&mut self) -> bool {
        if !self.can_rebuild() { return false }
        self.dinars -= REBUILD_PRICE;
        self.damage = 0;
        self.dents.clear();
        self.fuel = self.fuel.max(SLATE_LITRES);
        self.save();
        true
    }
    pub fn lives(&self) -> i64 { self.stock("life") }
    pub fn can_revive(&self) -> bool { self.totaled() && (self.trial || self.lives() > 0) }
    /// Spend a life on a written-off car. On a test drive another car is waiting.
    pub fn revive(&mut self) -> bool {
        if !self.can_revive() { return false }
        self.damage = 0;
        self.dents.clear();
        if self.trial { (self.fuel, self.nitro) = (self.tank_size(), self.nitro_size()); return true }
        self.fuel = self.fuel.max(SLATE_LITRES);
        self.consume("life")
    }
    /// Start over in a sound car with a full tank: from the save if there is one.
    /// Standing stays, less a little for a car that was not rebuilt.
    pub fn restart(&mut self) {
        let reputation = if self.totaled() { adjust(self.reputation, -WRECK_PENALTY) } else { self.reputation };
        let c = self.checkpoint.clone();
        let fresh = Saved { capacity: Some(DURABILITY), best: self.best, career: self.career, reputation: Some(reputation), checkpoint: c.clone(), round: self.round, slip: self.slip.clone(), ..Default::default() };
        let from = c.map_or(fresh.clone(), |c| Saved {
            rides: c.rides, dinars: c.dinars, gross: c.gross, stars: c.stars, missed: c.missed, sold: c.sold, won: c.won, car: c.car, parts: c.parts, fitted: c.fitted,
            pantry: c.pantry, last_stop: c.last_stop, last_fare: c.last_fare, ..fresh.clone()
        });
        if !self.read(from) { self.read(Saved { checkpoint: None, ..fresh }); }
        self.save();
    }
    pub fn can_bet(&self, picks: &Picks, stake: i64) -> bool {
        self.slip.is_none() && !self.totaled() && picks.iter().any(Option::is_some) && STAKES.contains(&stake) && self.dinars >= self.charge(stake)
    }
    /// Pay for a slip. The games start at once. The stake leaves the saved shift
    /// too, or starting over would refund a bad bet.
    pub fn bet(&mut self, picks: &Picks, stake: i64) -> bool {
        if !self.can_bet(picks, stake) { return false }
        let cost = self.charge(stake);
        self.dinars -= cost;
        if let Some(c) = &mut self.checkpoint { c.dinars = (c.dinars - cost).max(0) }
        let luck = new_seed(&mut self.random);
        self.slip = Some(Slip { round: self.round, luck, picks: picks.clone(), stake, odds: total_odds(&draw_round(self.round), picks), time: 0. });
        self.save();
        true
    }
    /// Let the games run on: the goals that fell, and the result at the final whistle.
    pub fn follow(&mut self, dt: f64) -> (Vec<(Game, Goal)>, Option<SlipResult>) {
        let Some(slip) = self.slip.as_mut().filter(|_| dt > 0.) else { return (vec![], None) };
        let from = slip.minute();
        slip.time = MATCH_SECONDS.min(slip.time + dt);
        let goals = slip.goals_between(from, slip.minute());
        if !slip.finished() { return (goals, None) }
        let result = slip.result();
        self.slip = None;
        self.round = new_seed(&mut self.random);
        self.dinars += result.pays;
        self.won += result.pays;
        if let Some(c) = &mut self.checkpoint { c.dinars += result.pays; c.won += result.pays }
        self.save();
        (goals, Some(result))
    }
    pub fn credit(&mut self, amount: i64, stars: f64, stop: &str, fare: i64) {
        self.last_stop = stop.into();
        self.last_fare = self.last_fare.max(fare);
        self.rides += 1;
        self.stars += stars as i64;
        (self.dinars, self.gross, self.career) = (self.dinars + amount, self.gross + amount, self.career + amount);
        self.best = self.best.max(self.gross);
        self.reputation = adjust(self.reputation, earned(stars));
        if self.rides % SAVED_RIDES == 0 {
            self.checkpoint = Some(Checkpoint {
                rides: self.rides, dinars: self.dinars, gross: self.gross, stars: self.stars, missed: self.missed, sold: self.sold, won: self.won, car: self.car.clone(),
                parts: self.parts.clone(), fitted: self.fitted.clone(), pantry: self.pantry.clone(), last_stop: self.last_stop.clone(), last_fare: self.last_fare,
            });
        }
        self.save();
    }
    /// Whether the last ride was one that saved the shift.
    pub fn just_saved(&self) -> bool { self.checkpoint.as_ref().is_some_and(|c| c.rides == self.rides) }
    pub fn miss(&mut self) { self.missed += 1; self.reputation = adjust(self.reputation, -MISS_PENALTY); self.save() }
    /// Lost outright, however good its condition was.
    pub fn write_off(&mut self) { self.damage = DURABILITY; self.save() }
    /// Points lost to this frame's knocks.
    pub fn impact(&mut self, impacts: &[Impact]) -> i64 {
        // One hit may come as several contacts. The hardest counts, the others a little.
        if impacts.is_empty() || self.totaled() { return 0 }
        let (mut peak, mut sum) = (0f64, 0.);
        for i in impacts.iter().filter(|i| i.energy > 0.014 && i.energy.is_finite()) {
            peak = peak.max(i.energy);
            sum += i.energy;
            if i.energy > 0.026 && !i.wheel && (i.local_x + i.local_z).is_finite() {
                if self.dents.len() == 24 { self.dents.remove(0); }
                self.dents.push([i.local_x, i.local_z, i.energy]);
            }
        }
        let lost = round(((peak - 0.014).max(0.) + 0.14 * (sum - peak)) * 1150. / (1. + self.perks.armour)) as i64;
        if lost > 0 {
            self.damage = (self.damage + lost).clamp(0, DURABILITY);
            if self.totaled() || self.file.is_some() { self.save() }
        }
        lost
    }
}
