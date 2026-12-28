//! What stands in the city, as traffic and people ask for it. The game answers
//! from the baked tiles, the tests from recordings.
use crate::Collider;

/// A mapped footway, the web game's `props.walks`.
#[derive(serde::Deserialize, Clone, Copy, Debug)]
pub struct Walk { pub ax: f64, pub az: f64, pub bx: f64, pub bz: f64 }

pub trait Town {
    /// The raw number of `Block.sample`: 1 paving, 2 and 5 grass, 3 water, 4 and 0
    /// see src/tile.worker.ts. None where no tile is loaded.
    fn sample(&self, x: f64, z: f64) -> Option<u8>;
    /// Everything within `r` that stands still, the web game's `City.obstacles`.
    fn obstacles(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>);
    /// Footways of every loaded tile.
    fn walks(&self) -> &[Walk];
}
