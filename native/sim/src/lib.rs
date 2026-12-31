//! The moving half of Žuta Smena: roads, ground, the taxi, traffic and people,
//! without graphics.
//! World metres, x east, y up, z south. Heading 0 faces -z and grows clockwise.
pub mod car;
pub mod figure;
pub mod fleet;
pub mod gap;
pub mod look;
pub mod navigation;
pub mod people;
pub mod roads;
pub mod signals;
pub mod sound;
pub mod taxi;
pub mod town;
pub mod traffic;
pub mod tumble;
pub mod types;
pub use types::*;

/// Keeps the example in the README compiling.
#[cfg(doctest)]
#[doc = include_str!("../README.md")]
struct Readme;
