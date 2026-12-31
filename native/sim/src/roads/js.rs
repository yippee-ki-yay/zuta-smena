//! Arithmetic that differs between JavaScript and Rust.
pub fn sign(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { v } }
/// Math.round: halves go up, also below zero.
pub fn round(v: f64) -> f64 { let r = v.floor(); if v - r >= 0.5 { r + 1. } else { r } }
pub fn clamp(a: f64, min: f64, max: f64) -> f64 { min.max(a.min(max)) }
pub fn clamp01(a: f64) -> f64 { clamp(a, 0., 1.) }
pub fn mix(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
pub fn fade(t: f64) -> f64 { if t <= 0. { 0. } else if t >= 1. { 1. } else { t * t * (3. - 2. * t) } }
pub fn sq(v: f64) -> f64 { v * v }
/// The seeded generator of geo.ts: same seed, same sequence.
pub struct Random(u32);
impl Random {
    pub fn new(seed: i64) -> Self { Random(seed as u32) }
    pub fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6D2B79F5);
        let mut a = self.0;
        a = (a ^ (a >> 15)).wrapping_mul(a | 1);
        a ^= a.wrapping_add((a ^ (a >> 7)).wrapping_mul(a | 61));
        (a ^ (a >> 14)) as f64 / 4294967296.
    }
}
