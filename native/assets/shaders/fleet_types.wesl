// What fleet.wesl and fleet_ground.wesl share. Mirrors src/fleet.rs.
import super::gloss::Sheen;
struct Weather {
    rain: f32,
    night: f32,
    /// 1 when traffic drives with its lights on.
    lamps: f32,
    pad: f32,
    sheen: Sheen,
}
struct Car {
    /// Cosine and sine of the wheels' turn, now and one frame ago.
    spin: vec4<f32>,
    /// Linear colour, and the height of the driver's eyes.
    paint: vec4<f32>,
    /// Lamps: -1 parked, else 1 for braking and 2 for flashing added up; number
    /// of the plate; side of a lit indicator; shape of the dark patch below:
    /// 0 car, 1 bicycle, 2 scooter, -1 none.
    lamp: vec4<f32>,
    /// Point on the road and, last, the width.
    place: vec4<f32>,
    turn: vec4<f32>,
    length: f32,
    /// The line on the displays of a bus.
    board: f32,
    /// Metres driven, for what the paint mirrors.
    gone: f32,
    pad: f32,
}
fn unlit_state(state: f32) -> bool { return state < -0.5; }
