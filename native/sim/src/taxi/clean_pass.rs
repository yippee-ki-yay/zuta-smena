//! A rider tips for getting past a moving car cleanly: from behind it,
//! alongside in the same direction, and clear. From src/taxi/clean-pass.ts.
use crate::{car::{VehicleState, math::{cos, sin}}, fleet::{FleetCar, courier}, traffic::{Answer, Reply}};

struct Target { id: i64, left: f64, alongside: bool }
#[derive(Default)]
pub struct CleanPass { paid: Vec<i64>, target: Option<Target>, delayed: f64 }
impl CleanPass {
    pub fn tips(&self) -> i64 { 40 * self.paid.len() as i64 }
    pub fn reset(&mut self) { *self = Default::default() }
    pub fn abort(&mut self) { (self.target, self.delayed) = (None, 1.4) }
    /// The tip just earned, if any. `crashed` tells of the car at an index.
    pub fn update(&mut self, dt: f64, s: &VehicleState, cars: &[FleetCar], crashed: impl Fn(usize) -> bool, reply: Option<&Reply>) -> i64 {
        if self.paid.len() >= 3 { return 0 }
        if s.impacts.iter().any(|i| i.energy > 0.003) { self.abort() }
        self.delayed = (self.delayed - dt).max(0.);
        if self.delayed > 0. || self.target.is_none() && reply.is_none() && s.boost <= 0.08 { return 0 }
        let (sn, cs) = (sin(s.heading), cos(s.heading));
        if self.target.is_none() {
            let signaled = reply.filter(|r| r.kind != Answer::Retort);
            let mut nearest = if signaled.is_some() { 48. } else { 24. };
            for (i, a) in cars.iter().enumerate() {
                if signaled.is_some_and(|r| r.id != a.id) || courier(a.kind) { continue }
                if crashed(i) || a.parked || self.paid.contains(&a.id) || a.speed < 1.4 || (a.y - s.y).abs() > 2. { continue }
                let (x, z) = (a.x - s.x, a.z - s.z);
                let d = x * sn - z * cs;
                if d < 3.5 || d > nearest || (x * cs + z * sn).abs() > 4.2 || cos(s.heading - a.heading) < 0.85 { continue }
                nearest = d;
                self.target = Some(Target { id: a.id, left: 6., alongside: false });
            }
        }
        let Some(t) = &mut self.target else { return 0 };
        t.left -= dt;
        let Some((i, a)) = cars.iter().enumerate().find(|(_, c)| c.id == t.id) else { self.target = None; return 0 };
        let (x, z) = (a.x - s.x, a.z - s.z);
        let (gap, side) = (x * sn - z * cs, (x * cs + z * sn).abs());
        if t.left <= 0. || crashed(i) || (a.y - s.y).abs() > 2. || cos(s.heading - a.heading) < 0.77 || side > 6. || gap > 49. || gap < -10. || s.speed < -1. {
            self.target = None;
            return 0;
        }
        if gap.abs() < 2.6 && (1.85..5.3).contains(&side) && s.speed > a.speed + 1. && s.speed > 6. { t.alongside = true }
        if gap > -5. { return 0 }
        let alongside = t.alongside;
        self.target = None;
        if !alongside || s.speed < 5. || s.speed < a.speed || a.speed < 0.1 { return 0 }
        self.paid.push(a.id);
        40
    }
}
