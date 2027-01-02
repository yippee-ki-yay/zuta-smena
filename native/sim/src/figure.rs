//! A person as the simulation moves them and the renderer draws them.
//! The shapes of src/people/{ensemble,gestures,dodge,rider}.ts.
use crate::tumble::Thrown;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Habit { Call, Text, Photo, Coffee, Pocket, Bag, Strap, #[default] None }
#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Hold { #[default] Free, Call, Text, Photo, Talk, Cross, Pocket, Strap, Coffee, Bag }
#[derive(Clone, Copy, Debug, Default)]
pub struct Hand { pub hold: Hold, pub weight: f64 }
#[derive(Clone, Copy, Debug, Default)]
pub struct Activity {
    pub right: Hand, pub left: Hand,
    pub timer: f64, pub busy: bool,
    pub speech: f64, pub sip: f64, pub nod: f64,
}
#[derive(Clone, Copy, Debug, Default)]
pub struct Dodge { pub roll: bool, pub age: f64, pub dx: f64, pub dz: f64, pub speed: f64 }
/// A courier on a bicycle or scooter.
#[derive(Clone, Copy, Debug, Default)]
pub struct Ride {
    pub motor: bool, pub pitch: f64, pub roll: f64, pub pedal: f64, pub foot: f64,
    pub cadence: f64, pub spin: f64, pub glance: f64,
    /// Set once the courier has been knocked off.
    pub thrown: Option<Thrown>,
    /// Then where the machine lies: x, y, z, heading, pitch and roll. The cranks stay on it.
    pub machine: Option<[f64; 6]>,
}
/// Who someone is and what they wear, all from one seed. Made by `look::look`.
#[derive(Clone, Debug, Default)]
pub struct Look {
    pub seed: f64, pub female: bool, pub scale: f64, pub width: f64, pub stride: f64,
    pub phone: bool, pub habit: Habit,
    /// Bent and slower. The web game only turns their hair grey.
    pub elder: bool,
    /// Four numbers for every `Fabric` of src/people/model.ts, linear colour and amount.
    pub colors: Vec<f32>,
}
#[derive(Clone, Debug, Default)]
pub struct Figure {
    /// Never used twice, so the renderer can keep last frame's pose.
    pub id: u64,
    /// Placed by the feet.
    pub x: f64, pub y: f64, pub z: f64,
    pub heading: f64, pub phase: f64, pub pace: f64, pub head_turn: f64, pub alarm: f64,
    pub lean: f64, pub slope: f64,
    pub look: std::sync::Arc<Look>,
    pub activity: Option<Activity>,
    pub delivery: Option<Ride>,
    pub fall: Option<Thrown>,
    pub dodge: Option<Dodge>,
    /// Everyone who belongs together has one number, from 1. Only in a lively street.
    pub party: u64,
}
