#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Surface { #[default] Road, Paving, Grass, Water }

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Pothole { pub size: f64, pub depth: f64, pub long: f64 }

/// What a wheel stands on.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GroundHit {
    pub y: f64,
    pub surface: Surface,
    /// Friction multiplier for rain and setts.
    pub grip: f64,
    /// The pothole at this point, and how far y lies below the road in it.
    pub pothole: Option<Pothole>,
    pub dip: f64,
}

/// ref_y selects the correct level under a bridge or inside a tunnel.
pub trait Ground { fn ground(&self, x: f64, z: f64, ref_y: f64) -> GroundHit; }

#[derive(Clone, Debug, PartialEq)]
pub struct Movable {
    pub x: f64, pub z: f64,
    /// None for an immovable object.
    pub mass: Option<f64>,
    pub snap: Option<f64>, pub bounce: Option<f64>,
    pub vx: f64, pub vz: f64, pub spin: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Shape {
    Wall { x1: f64, z1: f64, x2: f64, z2: f64, thickness: Option<f64> },
    Pole { at: Movable, radius: f64, bed: Option<f64> },
    Box { at: Movable, width: f64, length: f64, heading: f64 },
}

#[derive(Clone, Debug, PartialEq)]
pub struct Collider {
    /// Stable between calls.
    pub id: u64,
    /// Elevation at the foot, rather than the centre.
    pub y: f64, pub height: f64,
    pub shape: Shape,
}

/// Every obstacle that meets the disc.
pub trait Nearby { fn nearby(&self, x: f64, z: f64, radius: f64, out: &mut Vec<Collider>); }
