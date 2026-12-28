//! What people do with their hands while they walk, wait and talk. From
//! src/people/gestures.ts, without the posing of arms and head.
use crate::car::math::{exp, sin};
use crate::figure::{Activity, Figure, Habit, Hand, Hold};
use crate::roads::js::clamp;

/// Repeatable per-person variation without another random stream.
fn chance(seed: f64, n: f64) -> f64 {
    let v = sin(seed * 12.9898 + n * 78.233) * 43758.5453;
    v - v.floor()
}
fn phone(habit: Habit) -> bool { matches!(habit, Habit::Call | Habit::Text | Habit::Photo) }
pub fn activity(seed: f64, habit: Habit) -> Activity {
    let busy = phone(habit) && chance(seed, 1.) < 0.72;
    Activity { timer: 2. + chance(seed, 2.) * 24., busy, ..Default::default() }
}
fn reach(hand: &mut Hand, want: Hold, dt: f64) {
    // Finish lowering one thing before picking up another.
    if hand.hold != want {
        hand.weight = (hand.weight - dt * 2.6).max(0.);
        if hand.weight == 0. { hand.hold = want }
    } else if want != Hold::Free { hand.weight = (hand.weight + dt * 1.9).min(1.) }
}
/// Two people take turns. Both derive the same answer from the shared clock,
/// so a pair needs no extra messages or conversation object.
fn has_floor(p: f64, q: f64, first: bool, clock: f64) -> bool {
    let pair = p + q;
    let turn = (clock / (3.1 + chance(pair, 3.) * 2.2) + chance(pair, 4.) * 9.).floor();
    (chance(pair, turn + 5.) < 0.5) == (p < q || p == q && first)
}

/// Whom they are with: the seed of their looks, and where they stand.
#[derive(Clone, Copy)]
pub struct Friend { pub seed: f64, pub x: f64 }
#[derive(Clone, Copy, Default)]
pub struct Situation { pub standing: bool, pub waiting: bool, pub friend: Option<Friend> }
pub fn act(a: &mut Figure, dt: f64, clock: f64, now: Situation) {
    let (seed, habit) = (a.look.seed, a.look.habit);
    let startled = a.alarm > 0.35 || a.pace > 2.;
    let x = a.x;
    let Some(s) = &mut a.activity else { return };
    s.timer -= dt;
    if s.timer <= 0. {
        let phone = phone(habit);
        s.busy = !s.busy && (phone || now.waiting);
        let n = clock.floor();
        s.timer = if s.busy { 11. + chance(seed, n) * 27. } else if phone { 5. + chance(seed, n) * 13. } else { 3. + chance(seed, n) * 8. };
        // Someone without a phone habit still checks it while standing around.
        if s.busy && !phone { s.timer = 5. + chance(seed, n) * 7. }
    }
    use Hold::*;
    let (mut right, mut left, mut speaking) = match habit {
        Habit::Bag => (Free, Bag, false),
        Habit::Coffee => (Free, Coffee, false),
        Habit::Pocket => (Pocket, Pocket, false),
        Habit::Strap => (Strap, Free, false),
        _ => (Free, Free, false),
    };
    if let Some(f) = now.friend {
        speaking = has_floor(seed, f.seed, x < f.x, clock);
        if speaking { right = Talk }
        else if now.standing && (left == Free || left == Pocket) && chance(seed, 7.) < 0.34 { left = Cross; right = Cross }
        else if now.standing && left == Free && right == Free && chance(seed, 8.) < 0.5 { left = Pocket; right = Pocket }
    } else if s.busy {
        right = if habit == Habit::Call { Call } else if habit == Habit::Photo && now.standing { Photo } else { Text };
        if left == Pocket && habit != Habit::Call { left = Free }
        // Listen to the other end between bursts of speech.
        speaking = habit == Habit::Call && sin(clock * 0.83 + seed) + 0.62 * sin(clock * 0.37 + seed * 1.7) > -0.12;
    }
    if startled { speaking = false; right = Free; left = if habit == Habit::Bag { Bag } else { Free } }
    reach(&mut s.right, right, dt);
    reach(&mut s.left, left, dt);
    // Whoever gets the floor mid-sip lowers the cup before the first word.
    let syllable = if speaking && s.sip < 0.3 { 0.28 + 0.72 * (sin(clock * 8.7 + seed) * sin(clock * 5.3 + seed * 0.3)).abs() } else { 0. };
    s.speech += (syllable - s.speech) * (1. - exp(-dt * 22.));
    // A listener nods now and then. A speaker's head keeps a livelier rhythm.
    let beat = if speaking { 0.045 * sin(clock * 3.7 + seed) + 0.025 * sin(clock * 6.1) }
        else if now.friend.is_some() { 0.075 * sin(clock * 5.2 + seed).max(0.) * sin(clock * 0.9 + seed * 0.7).max(0.) } else { 0. };
    s.nod += (beat - s.nod) * (1. - exp(-dt * 9.));
    // Nobody drinks in the middle of their own sentence.
    let drink = habit == Habit::Coffee && !startled && !speaking && sin(clock * 0.41 + seed) > 0.86;
    s.sip += clamp(if drink { 1. } else { 0. } - s.sip, -dt * 1.7, dt * 1.4);
}
