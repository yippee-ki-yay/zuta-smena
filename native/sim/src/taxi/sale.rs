//! A job at the pump, paid for as it goes. From src/fuel/sale.ts.
use super::ledger::{DURABILITY, ShiftBook};
use crate::roads::js::round;

/// Slow enough to stop where you want.
const LITRES_PER_SECOND: f64 = 6.5;
const REPAIR_PER_SECOND: f64 = 0.2;
#[derive(Clone, Debug)]
pub struct PumpSale {
    pub repair: bool,
    /// Dinars taken so far.
    pub paid: i64,
    /// Litres pumped, or points of damage mended.
    pub amount: f64,
    /// All that is needed, or all the cash covers.
    pub limit: f64,
    price: i64, rate: f64, worked: f64, damage: i64, brim: f64,
}
impl PumpSale {
    pub fn start(b: &ShiftBook, repair: bool) -> Option<PumpSale> {
        let (limit, price, rate) = if repair {
            if !b.can_repair() { return None }
            (b.repair_offer() as f64, b.repair_offer_price(), DURABILITY as f64 * REPAIR_PER_SECOND)
        } else {
            if !b.can_refuel() { return None }
            let sold = b.fuel_offer() >= 1.;
            (if sold { b.fuel_offer() } else { b.slate() }, if sold { b.fuel_price() } else { 0 }, LITRES_PER_SECOND)
        };
        Some(PumpSale { repair, paid: 0, amount: 0., limit, price, rate, worked: 0., damage: b.damage, brim: b.fuel + if repair { 0. } else { limit } })
    }
    pub fn done(&self) -> f64 { self.amount / self.limit }
    /// Work for a while. True once there is no more to do.
    pub fn run(&mut self, b: &mut ShiftBook, seconds: f64) -> bool {
        if b.totaled() { return true }
        self.worked += self.rate * seconds;
        // Damage is mended in whole points, as it is counted.
        let now = self.limit.min(if self.repair { self.worked.floor() } else { self.worked });
        let step = now - self.amount;
        if self.repair { b.damage = (b.damage - step as i64).max(0) } else { b.fuel = self.brim.min(b.fuel + step) }
        self.amount = now;
        let due = self.price.min((self.price as f64 * self.done() - 1e-7).ceil() as i64);
        b.dinars -= due - self.paid;
        self.paid = due;
        now >= self.limit
    }
    /// Finish here, early or not, and write it down.
    pub fn close(self, b: &mut ShiftBook) {
        // A part repair takes out the oldest dents and leaves the rest.
        if self.repair && !b.totaled() {
            let left = if b.damage > 0 { round(b.dents.len() as f64 * (b.damage as f64 / self.damage as f64).min(1.)) as usize } else { 0 };
            b.dents.drain(..b.dents.len() - left);
        }
        b.settle();
    }
}
