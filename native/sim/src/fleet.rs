//! What traffic, people and the renderer share about the city's vehicles.
use crate::tumble::Fall;
use std::sync::LazyLock;

pub const BICYCLE: usize = 15;
pub const SCOOTER: usize = 16;
pub const BUS: usize = 4;
pub const fn courier(kind: usize) -> bool { kind == BICYCLE || kind == SCOOTER }

#[derive(serde::Deserialize, Clone, Copy, Debug)]
pub struct Dimensions { pub width: f64, pub length: f64, pub height: f64, pub mass: f64, pub radius: f64 }
/// By `FleetCar::kind`, in the order of the models in public/fleet/vehicles.bin.gz.
pub static DIMENSIONS: LazyLock<Vec<Dimensions>> =
    LazyLock::new(|| serde_json::from_str(include_str!("../../../scripts/fleet/dimensions.json")).unwrap());

/// One vehicle of the city: the web game's `FleetCar` and the motion of its `Agent`.
#[derive(Clone, Debug, Default)]
pub struct FleetCar {
    /// Counts up for moving traffic, negative for parked cars.
    pub id: i64,
    /// The web game's `type`, an index into `DIMENSIONS`.
    pub kind: usize,
    pub x: f64, pub y: f64, pub z: f64,
    /// Heading clockwise from north, pitch nose up, then roll.
    pub heading: f64, pub pitch: f64, pub roll: f64,
    /// 0xrrggbb, sRGB.
    pub color: u32,
    pub braking: bool,
    pub parked: bool,
    /// A two-wheeler on its side, with the rider thrown off.
    pub fall: Option<Box<Fall>>,
    /// -1 left, 1 right.
    pub indicator: i8,
    pub blinking: bool,
    pub warning: bool,
    pub speed: f64,
    /// Turn of the wheels so far, in radians.
    pub spin: f64,
    /// The line of a bus, an index into `traffic::ROUTES`.
    pub bus_board: Option<usize>,
    /// Where the poles of a trolleybus touch the wires, left and right.
    pub contacts: Option<[[f64; 3]; 2]>,
    pub vx: f64, pub vz: f64, pub omega: f64,
    /// Seconds without moving.
    pub stuck: f64,
}
