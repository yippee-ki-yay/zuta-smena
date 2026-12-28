//! Room between things that move: what traffic, people and whoever has been
//! knocked over ask of each other. From src/yielding.ts.
use crate::car::math::{atan2, cos, hypot, sin};
use crate::car::{shape::Cab, types::VehicleState};
use crate::fleet::{DIMENSIONS, FleetCar};
use crate::tumble::Thrown;
use crate::{Collider, Shape};

/// `MovingShape::id` of the taxi, which no car of the city has.
pub const TAXI: i64 = i64::MIN;
/// A box on the move, from above, with its middle at x and z.
#[derive(Clone, Copy, Debug, Default)]
pub struct MovingShape {
    /// `FleetCar::id`, or `TAXI`. Where the original compares objects this decides.
    pub id: i64,
    pub x: f64, pub y: f64, pub z: f64, pub heading: f64,
    pub width: f64, pub length: f64, pub height: f64,
}
impl MovingShape {
    pub fn of(a: &FleetCar) -> Self { MovingShape::kind(a.id, a.kind, a.x, a.y, a.z, a.heading) }
    pub fn kind(id: i64, kind: usize, x: f64, y: f64, z: f64, heading: f64) -> Self {
        let d = &DIMENSIONS[kind];
        MovingShape { id, x, y, z, heading, width: d.width, length: d.length, height: d.height }
    }
    pub fn taxi(s: &VehicleState, cab: &Cab) -> Self {
        MovingShape { id: TAXI, x: s.x, y: s.y, z: s.z, heading: s.heading, width: 1.56 + cab.wider, length: 3.49 + cab.longer, height: 1.4 + cab.taller }
    }
}

/// Someone on foot, as the drivers see them.
#[derive(Clone, Copy, Debug, Default)]
pub struct Pedestrian {
    pub x: f64, pub y: f64, pub z: f64,
    /// They move at `pace` metres a second the way they face.
    pub heading: f64, pub pace: f64,
    pub crossing: bool,
    /// Knocked down by the taxi.
    pub fall: Option<Thrown>,
}

/// Metres between two boxes along the axis that keeps them furthest apart, negative where they overlap.
pub fn separation(a: &MovingShape, b: &MovingShape) -> f64 {
    let (x, z) = (a.x - b.x, a.z - b.z);
    let (p, q) = (cos(a.heading), sin(a.heading));
    let (r, s) = (cos(b.heading), sin(b.heading));
    let (c, d) = ((p * r + q * s).abs(), (p * s - q * r).abs());
    ((p * x + q * z).abs() - (a.width + b.width * c + b.length * d) * 0.5)
        .max((q * x - p * z).abs() - (a.length + b.length * c + b.width * d) * 0.5)
        .max((r * x + s * z).abs() - (b.width + a.width * c + a.length * d) * 0.5)
        .max((s * x - r * z).abs() - (b.length + a.length * c + a.width * d) * 0.5)
}
/// The same to something that stands still. Infinite where one passes over the other.
pub fn obstacle_gap(a: &MovingShape, b: &Collider) -> f64 {
    if a.y + a.height < b.y || b.y + b.height < a.y + 0.1 { return f64::INFINITY }
    let boxed = |x, z, heading, width, length| separation(a, &MovingShape { id: 0, x, y: b.y, z, heading, width, length, height: b.height });
    match &b.shape {
        Shape::Box { at, width, length, heading } => boxed(at.x, at.z, *heading, *width, *length),
        &Shape::Wall { x1, z1, x2, z2, thickness } => {
            let (dx, dz) = (x2 - x1, z2 - z1);
            boxed((x2 + x1) * 0.5, (z2 + z1) * 0.5, atan2(dx, -dz), thickness.unwrap_or(0.12), hypot(dx, dz))
        }
        Shape::Pole { at, radius, .. } => {
            let (dx, dz, s, c) = (at.x - a.x, at.z - a.z, sin(a.heading), cos(a.heading));
            hypot(((dx * s - dz * c).abs() - a.length * 0.5).max(0.), ((dx * c + dz * s).abs() - a.width * 0.5).max(0.)) - radius
        }
    }
}
