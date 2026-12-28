//! The traffic lights of the city, all on one clock.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Phase { Green, Amber, Red }

/// What a light shows `t` seconds into the day to someone heading along `axis`.
pub fn light_phase(t: f64, axis: f64) -> Phase {
    let a = crate::car::math::cos(axis * 2. - 0.32) < 0.;
    let seconds = (t + if a { 16. } else { 0. }) % 32.;
    if seconds < 12.8 { Phase::Green } else if seconds < 15. { Phase::Amber } else { Phase::Red }
}
