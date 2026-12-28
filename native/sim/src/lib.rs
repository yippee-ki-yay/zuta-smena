//! The driving half of Žuta Smena: roads, ground and car, without graphics.
//! World metres, x east, y up, z south. Heading 0 faces -z and grows clockwise.
pub mod car;
pub mod roads;
pub mod sound;
pub mod types;
pub use types::*;

/// Keeps the example in the README compiling.
#[cfg(doctest)]
#[doc = include_str!("../README.md")]
struct Readme;
