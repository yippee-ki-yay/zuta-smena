//! Moving traffic, from src/traffic.ts and the files beside it: where a car
//! goes and how fast its street lets it (`course`), who gives way to whom
//! (`yielding`), what drivers do to each other and the taxi (`drivers`), what
//! a crash does to a car (`impact`), and all of them together (`flow`).
pub mod course;
pub mod drivers;
pub mod flow;
pub mod impact;
pub mod lanes;
pub mod parking;
pub mod yielding;

pub use course::{Course, Manner, Rng, Spot, Waypoint};
pub use drivers::{Answer, Driver, Honk, HonkKind, Reply, Signals};
pub use flow::{Mind, Scene, Traffic, car_id, collider_id};
pub use lanes::{Lanes, stop_line, transit_lanes};
