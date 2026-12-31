//! The 16 m DEM averages the motorway at Autokomanda with the flyovers and the
//! street junction above it, which left the lanes a metre or two under the
//! slabs. Lower the motorway to its real level. Shared by terrain, wheel
//! probes and traffic, so it must not depend on the road graph.
use super::js::fade;
const X: f64 = 576.5; const Z: f64 = 2071.8; const EX: f64 = 0.7002; const EZ: f64 = 0.714;
const LOW: f64 = 90.05; const TOP: f64 = 94.9;

/// Metres along the motorway toward Niš, and across it toward the junction.
pub fn along(x: f64, z: f64) -> f64 { (x - X) * EX + (z - Z) * EZ }
pub fn across(x: f64, z: f64) -> f64 { (x - X) * EZ - (z - Z) * EX }
pub fn place(u: f64, v: f64) -> [f64; 2] { [X + u * EX + v * EZ, Z + u * EZ - v * EX] }

// The level floor widens east of the decks, where the slip road runs in. The
// junction side is steep behind a wall between the two slopes.
fn edge(u: f64) -> f64 { 6.9 + 10.4 * ((u - 12.) / 70.).max(0.).min(1.) }
fn run(u: f64) -> f64 { 1.6 + 4.4 * fade((-72. - u) / 18.) + 12.4 * fade((u + 8.) / 28.) }
fn side(u: f64, v: f64) -> f64 {
    if v > 0. { 1. - fade((v - edge(u)) / run(u)) } else { 1. - fade((-18. - v) / 6.) }
}
pub fn underpass(x: f64, z: f64, source: f64) -> f64 {
    let (u, v) = (along(x, z), across(x, z));
    if u < -225. || u > 155. || v < -24. || v > 32. { return source }
    let floor = LOW + (TOP - LOW) * fade((-32. - u) / 175.) + 2.65 * fade((u - 5.) / 95.);
    let weight = fade((u + 225.) / 55.) * fade((155. - u) / 55.) * side(u, v);
    source.min(source + (floor - source) * weight)
}
