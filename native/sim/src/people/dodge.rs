//! A last-second leap or dive out of the way of a car. From src/people/dodge.ts.
use crate::figure::Dodge;
use crate::roads::js::clamp01;
use std::f64::consts::PI;

/// Joint angles in radians from standing straight. Forward is negative for the body and positive for a limb.
#[derive(Clone, Copy, Debug, Default)]
pub struct Stance {
    /// Metres covered since the start, and the gap under the lowest part of the body.
    pub reach: f64, pub lift: f64,
    pub pitch: f64, pub thigh: f64, pub shin: f64, pub split: f64, pub bend: f64,
    pub arm: f64, pub fore: f64, pub out: f64,
}
/// Seconds, then the fields of a stance in the same order.
type Key = [f64; 11];
const LEAP: [Key; 7] = [
    [0., 0., 0., 0., 0., 0., 0., -0.03, -0.10, 0.10, 0.05],
    [0.10, 0.08, 0., -0.10, 0.66, -0.66, 0.06, -0.45, -0.70, -0.3, 0.20],
    [0.26, 0.75, 0.30, -0.22, 0.55, -0.70, 0.50, -0.15, 2.1, 2.5, 0.50],
    [0.42, 1.55, 0.32, -0.12, 0.60, -0.50, 0.50, -0.12, 2.0, 2.3, 0.75],
    [0.58, 2.20, 0., -0.04, 0.60, -0.62, 0.22, -0.50, 1.0, 1.4, 0.65],
    [0.72, 2.42, 0., -0.05, 0.90, -0.92, 0.10, -0.72, 0.55, 1.1, 0.50],
    [1.15, 2.55, 0., 0., 0., 0., 0., -0.03, -0.10, 0.10, 0.05],
];
const DIVE: [Key; 8] = [
    [0., 0., 0., 0., 0., 0., 0., -0.03, -0.10, 0.10, 0.05],
    [0.11, 0.12, 0., -0.30, 0.80, -0.75, 0.05, -0.50, 0.60, 0.90, 0.20],
    [0.28, 0.95, 0.28, -1.30, 0.10, -0.30, 0.18, -0.15, 2.6, 2.7, 0.22],
    [0.42, 1.60, 0.04, -2.25, 1.2, -0.60, 0.10, -0.95, 2.0, 2.5, 0.20],
    [0.60, 2.25, 0., -3.70, 2.1, -0.35, 0.04, -1.1, 1.4, 2.0, 0.18],
    [0.78, 2.80, 0., -5.10, 2.0, -0.70, 0.04, -0.90, 1.2, 1.7, 0.22],
    [0.96, 3.15, 0., -6.05, 1.2, -1.2, 0.12, -0.70, 0.80, 1.3, 0.35],
    [1.50, 3.30, 0., -2. * PI, 0., 0., 0., -0.03, -0.10, 0.10, 0.05],
];
fn keys(roll: bool) -> &'static [Key] { if roll { &DIVE } else { &LEAP } }
pub fn dodge_time(roll: bool) -> f64 { let k = keys(roll); k[k.len() - 1][0] }
/// How far a dodge carries someone with nothing in the way.
pub fn dodge_reach(roll: bool) -> f64 { let k = keys(roll); k[k.len() - 1][1] }

/// Field `n` (from 1) of the pose at `age` seconds.
fn field(keys: &[Key], i: usize, age: f64, n: usize) -> f64 {
    let last = keys.len() - 1;
    let (a, b, before, after) = (i, i + 1, i.saturating_sub(1), last.min(i + 2));
    let h = keys[b][0] - keys[a][0];
    let t = clamp01((age - keys[a][0]) / h);
    let u = 1. - t;
    // A smooth curve through the keys that never overshoots one of them.
    let slope = |p: usize, q: usize, r: usize| {
        let rise = |p: usize, q: usize| if p == q { 0. } else { (keys[q][n] - keys[p][n]) / (keys[q][0] - keys[p][0]) };
        let (l, m) = (rise(p, q), rise(q, r));
        if l * m <= 0. { 0. } else { 2. * l * m / (l + m) }
    };
    let (ma, mb) = (slope(before, a, b) * h, slope(a, b, after) * h);
    keys[a][n] * u * u * (1. + 2. * t) + keys[b][n] * t * t * (3. - 2. * t) + ma * t * u * u - mb * t * t * u
}
fn piece(keys: &[Key], age: f64) -> usize {
    let mut i = 0;
    while i < keys.len() - 2 && keys[i + 1][0] <= age { i += 1 }
    i
}
/// The pose at `age` seconds.
pub fn stance_at(roll: bool, age: f64) -> Stance {
    let k = keys(roll);
    let i = piece(k, age);
    let [reach, lift, pitch, thigh, shin, split, bend, arm, fore, out] = std::array::from_fn(|n| field(k, i, age, n + 1));
    Stance { reach, lift, pitch, thigh, shin, split, bend, arm, fore, out }
}
pub(super) fn reach_at(roll: bool, age: f64) -> f64 { let k = keys(roll); field(k, piece(k, age), age, 1) }
/// 1 in the middle of the move, easing in from and out to their usual pose.
pub fn blend(d: &Dodge) -> f64 { clamp01((d.age / 0.09).min((dodge_time(d.roll) - d.age) / 0.16)) }
