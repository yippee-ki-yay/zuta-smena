//! What the driver hears, a port of the taxi's part of src/audio. The game
//! listens once a frame and leaves on the desk how loud everything should be.
//! The mixer follows the desk on the sound thread.
pub mod bank;
pub mod levels;
pub mod mixer;
