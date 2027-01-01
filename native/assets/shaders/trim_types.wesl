// What trim.wesl and pane.wesl know of the taxi, see trim.rs.
import super::gloss::Sheen;

struct Trim {
    sheen: Sheen,
    /// Where the part turns, in the car's frame, and what it is made of.
    pivot: vec4<f32>,
    /// Light of its own, as it appears in the picture, and 1 on a bought car.
    glow: vec4<f32>,
    /// What the lamps throw on the body: taxi sign, tail, head. And how brightly the dashboard is lit.
    spill: vec4<f32>,
    /// Display: km/h and gear. Dials: 1 for the rev counter. All: how much the
    /// wheels blur, and 1 with the handbrake on. Panes: metres that the driver's is down.
    gauge: vec4<f32>,
    /// Wipers: seconds into this stroke and the last, and how wet the panes are.
    wipe: vec4<f32>,
}
