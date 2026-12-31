//! Bethoven Bet: matches drawn from a number, and slips on them. From
//! src/betting/match.ts and slip.ts.
use super::words::TABLES;
use crate::{car::math::{exp, pow}, roads::js::Random};
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Debug, PartialEq)]
pub struct Club { pub name: &'static str, pub short: &'static str, pub colours: [&'static str; 2], pub strength: f64 }
#[derive(Deserialize, Debug)]
pub struct League { pub name: &'static str, pub clubs: Vec<Club>, pub games: usize }

/// Home win, draw or away win.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Mark { #[serde(rename = "1")] Home, #[serde(rename = "X")] Draw, #[serde(rename = "2")] Away }
#[derive(Clone, Debug, PartialEq)]
pub struct Match {
    pub home: &'static Club, pub away: &'static Club, pub league: &'static str, pub derby: bool,
    /// By `Mark`.
    pub odds: [f64; 3],
    /// Goals each side can expect.
    pub rates: [f64; 2],
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Goal { pub minute: i64, pub home: bool }
/// What the bookmaker keeps for himself on every pick.
const MARGIN: f64 = 0.07;
/// The last whistle, stoppage time and all.
pub const FULL_TIME: i64 = 94;
const MOST: usize = 9;

/// How likely 0, 1, 2… goals are.
fn spread(rate: f64) -> Vec<f64> {
    let mut p = vec![exp(-rate)];
    for n in 1..=MOST { p.push(p[n - 1] * rate / n as f64) }
    let sum = p.iter().copied().reduce(|a, b| a + b).unwrap_or(1.);
    p.iter().map(|v| v / sum).collect()
}
fn outcome([a, b]: [i64; 2]) -> Mark { if a > b { Mark::Home } else if a < b { Mark::Away } else { Mark::Draw } }
fn fixture(home: &'static Club, away: &'static Club, league: &'static str) -> Match {
    let edge = (home.strength - away.strength) * 0.027;
    let rates = [1.5 * exp(edge), 1.15 * exp(-edge)];
    let mut p = [0.; 3];
    for (i, a) in spread(rates[0]).iter().enumerate() { for (j, b) in spread(rates[1]).iter().enumerate() { p[outcome([i as i64, j as i64]) as usize] += a * b } }
    let big = |c: &Club| matches!(c.short, "Zvezdica" | "Partizanac");
    Match { home, away, league, rates, derby: big(home) && big(away), odds: p.map(|p| f64::max(1.01, (100. * (1. - MARGIN) / p + 1e-9).floor() / 100.)) }
}
/// The six games on the coupon.
pub fn draw_round(seed: i64) -> Vec<Match> {
    let mut roll = Random::new(seed);
    TABLES.leagues.iter().flat_map(|l| {
        let mut left: Vec<&'static Club> = l.clubs.iter().collect();
        let mut pull = || left.remove((roll.next() * left.len() as f64) as usize);
        (0..l.games).map(|_| { let home = pull(); fixture(home, pull(), l.name) }).collect::<Vec<_>>()
    }).collect()
}
/// Every goal of the round in order. The later minutes see more of them.
fn play_round(round: &[Match], luck: i64) -> Vec<Vec<Goal>> {
    let mut roll = Random::new(luck);
    round.iter().map(|m| {
        let mut goals = vec![];
        for home in [true, false] {
            let (mut u, mut n) = (roll.next(), 0);
            let p = spread(m.rates[if home { 0 } else { 1 }]);
            while n < MOST && u >= p[n] { u -= p[n]; n += 1 }
            for _ in 0..n { goals.push(Goal { home, minute: 1 + (FULL_TIME as f64 * pow(roll.next(), 0.8)).floor() as i64 }) }
        }
        goals.sort_by_key(|g| g.minute);
        goals
    }).collect()
}
pub fn minute_text(minute: i64) -> String { if minute > 90 { format!("90+{}′", minute - 90) } else { format!("{minute}′") } }

pub type Picks = Vec<Option<Mark>>;
/// A paid slip, as it is saved. The two seeds bring back its games and goals.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Slip { pub round: i64, pub luck: i64, pub picks: Picks, pub stake: i64, pub odds: f64, pub time: f64 }
/// The most a slip pays.
pub const TOP_PRIZE: i64 = 50000;
pub const STAKES: [i64; 5] = [50, 100, 200, 500, 1000];
/// Seconds of driving from the first whistle to the last.
pub const MATCH_SECONDS: f64 = 150.;
pub fn total_odds(round: &[Match], picks: &[Option<Mark>]) -> f64 {
    let all = picks.iter().zip(round).fold(1., |all, (m, r)| m.map_or(all, |m| all * r.odds[m as usize]));
    (100. * all + 1e-6).floor() / 100.
}
pub fn prize(odds: f64, stake: i64) -> i64 { TOP_PRIZE.min((odds * stake as f64 + 1e-6).floor() as i64) }
impl Slip {
    pub fn minute(&self) -> i64 { FULL_TIME.min((FULL_TIME as f64 * self.time / MATCH_SECONDS).floor() as i64) }
    pub fn finished(&self) -> bool { self.time >= MATCH_SECONDS }
    /// Whether a slip out of a save makes sense.
    pub fn sound(&self) -> bool {
        STAKES.contains(&self.stake) && self.time.is_finite() && self.time >= 0. && self.odds.is_finite() && self.odds >= 1.
            && self.picks.len() == draw_round(self.round).len() && self.picks.iter().any(Option::is_some)
    }
    /// The games on the slip as they stand at a minute.
    pub fn games(&self, minute: i64) -> Vec<Game> {
        let round = draw_round(self.round);
        let goals = play_round(&round, self.luck);
        round.into_iter().zip(goals).zip(&self.picks).filter_map(|((game, goals), pick)| {
            let pick = (*pick)?;
            let count = |home| goals.iter().filter(|g| g.minute <= minute && g.home == home).count() as i64;
            let score = [count(true), count(false)];
            Some(Game { game, pick, score, good: outcome(score) == pick, goals })
        }).collect()
    }
    pub fn result(&self) -> SlipResult {
        let games = self.games(FULL_TIME);
        let missed = games.iter().filter(|g| !g.good).count();
        SlipResult { slip: self.clone(), missed, pays: if missed > 0 { 0 } else { prize(self.odds, self.stake) }, games }
    }
    /// Goals after one minute and up to another.
    pub fn goals_between(&self, from: i64, to: i64) -> Vec<(Game, Goal)> {
        if to <= from { return vec![] }
        self.games(to).into_iter().flat_map(|g| g.goals.clone().into_iter().filter(|a| a.minute > from && a.minute <= to).map(|a| (g.clone(), a)).collect::<Vec<_>>()).collect()
    }
}
#[derive(Clone, Debug, PartialEq)]
pub struct Game { pub game: Match, pub pick: Mark, pub goals: Vec<Goal>, pub score: [i64; 2], pub good: bool }
/// What the final whistle leaves of a slip.
#[derive(Clone, Debug, PartialEq)]
pub struct SlipResult { pub slip: Slip, pub games: Vec<Game>, pub missed: usize, pub pays: i64 }
