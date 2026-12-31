//! Taxi work: calls, riders and what they say, pay, standing, the shop's
//! prices and the driver's books. From src/taxi, src/garage, src/fuel and
//! src/betting. The caller plays sounds and voices and shows the words.
pub mod banter;
pub mod betting;
pub mod cast;
pub mod catalogue;
pub mod clean_pass;
pub mod dispatch;
pub mod ledger;
pub mod reputation;
pub mod sale;
pub mod shortcut;
pub mod stories;
pub mod words;

pub use dispatch::{Cue, Duty, Out, Signals, TaxiShift, Voice};
pub use ledger::ShiftBook;
pub use words::{Line, TaxiStop, stop, stops};

use crate::roads::js::Random;
/// Math.random for the taxi: the caller picks the seed.
pub(crate) fn floor(v: f64) -> usize { v.floor().max(0.) as usize }
/// A number to draw a round of matches from.
pub(crate) fn new_seed(r: &mut Random) -> i64 { 1 + (r.next() * 4294967294.).floor() as i64 }
/// Whole tens, as all prices are.
pub(crate) fn tens(v: f64) -> i64 { 10 * crate::roads::js::round(v / 10.) as i64 }
