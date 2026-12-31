//! The driver's standing with the dispatcher. From src/taxi/reputation.ts.
use crate::roads::js::round;

#[derive(Debug, PartialEq)]
pub struct Tier {
    pub name: &'static str,
    /// Reputation at which the tier begins.
    pub from: i64,
    /// What every fare pays, against a rookie's.
    pub rate: f64,
    /// Fares across the river and to the far districts.
    pub long: bool,
    /// Every how many fares a premium rider calls. Zero for never.
    pub premium: i64,
    pub perk: &'static str,
}
pub static TIERS: [Tier; 4] = [
    Tier { name: "Rookie", from: 0, rate: 1., long: false, premium: 0, perk: "City fares" },
    Tier { name: "Regular", from: 10, rate: 1.1, long: true, premium: 0, perk: "Long hauls, and fares pay 10% more" },
    Tier { name: "Trusted", from: 40, rate: 1.2, long: true, premium: 5, perk: "Premium riders, and fares pay 20% more" },
    Tier { name: "Legend", from: 120, rate: 1.3, long: true, premium: 3, perk: "More premium riders, and fares pay 30% more" },
];
/// A long haul pays a little over the meter, a premium rider half as much again.
pub const LONG_RATE: f64 = 1.25;
pub const PREMIUM_RATE: f64 = 1.5;
pub const MISS_PENALTY: i64 = 2;
/// For a written-off car handed back and not rebuilt.
pub const WRECK_PENALTY: i64 = 6;

fn index(reputation: i64) -> usize { TIERS.iter().rposition(|t| reputation >= t.from).unwrap_or(0) }
pub fn tier_of(reputation: i64) -> &'static Tier { &TIERS[index(reputation)] }
/// Five stars earn three points, three stars one, one star costs a point.
pub fn earned(stars: f64) -> i64 { round(stars.clamp(1., 5.)) as i64 - 2 }
/// A tier once reached is kept: a bad night costs progress towards the next.
pub fn adjust(reputation: i64, by: i64) -> i64 { tier_of(reputation).from.max(reputation + by) }
/// From 0 to 1 through the current tier, and the next one with what is still needed for it.
pub fn progress(reputation: i64) -> (f64, Option<(&'static Tier, i64)>) {
    let i = index(reputation);
    match TIERS.get(i + 1) {
        Some(next) => ((reputation - TIERS[i].from) as f64 / (next.from - TIERS[i].from) as f64, Some((next, next.from - reputation))),
        None => (1., None),
    }
}
pub fn standing_line(reputation: i64) -> String {
    progress(reputation).1.map_or("Top of the rank".into(), |(next, left)| format!("{left} to {}", next.name))
}
/// Premium riders start after the opening fares, and never on a rush order's clock.
pub fn premium_call(tier: &Tier, trip: i64, urgent: bool) -> bool { tier.premium > 0 && trip > 3 && !urgent && trip % tier.premium == 0 }
