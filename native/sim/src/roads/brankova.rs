//! Brankova crosses the slip road from Zeleni venac on an overpass just before
//! Brankov most. The 16 m DEM averages the two levels, which left the lower
//! lanes painted across the upper ones. Sink the slip road, its loop and the
//! foot of Pop Lukina to their real level. Shared by terrain, wheel probes and
//! traffic, so it must not depend on the road graph.
use super::js::fade;

// Each floor follows a street: [x, z, height, half width, slope of the banks].
/// Pop Lukina down to the overpass, under it, and round to the bridge.
const POP_LUKINA: [[f64; 5]; 23] = [
    [-540., -489., 90.85, 5.2, 0.18], [-540., -503., 90.2, 5.2, 0.18], [-541.7, -508.3, 90.05, 5.2, 0.18],
    [-543.1, -517.7, 89.4, 5.2, 0.18], [-545., -525.8, 88.75, 5.2, 0.18], [-546.6, -531.6, 88.3, 5.2, 0.3],
    [-550.7, -542.3, 87.55, 5.2, 0.5], [-555.2, -550.5, 87.2, 5.8, 0.6], [-561.1, -560.8, 86.95, 6.4, 0.7],
    [-573.3, -577.4, 86.65, 6.4, 0.7], [-578.2, -582.4, 86.65, 6.6, 0.7], [-581.4, -585.5, 86.68, 6.6, 0.7],
    [-586., -588.3, 86.75, 6.6, 0.7], [-591.4, -590.9, 86.85, 6.6, 0.7], [-597., -592.9, 87., 6.6, 0.7],
    [-602., -593.7, 87.16, 6.6, 0.7], [-607.4, -593.9, 87.37, 6.4, 0.7], [-614., -592.9, 87.6, 6., 0.7],
    [-619.7, -591.1, 87.8, 5.4, 0.7], [-624.4, -589., 87.98, 5., 0.7], [-633., -583.9, 88.25, 5., 0.7],
    [-643.3, -574.8, 87.75, 5., 0.7], [-653.7, -565.6, 86.77, 5., 0.7]
];
/// The exit from the bridge to Zeleni venac, and the link between the two.
const EXIT: [[f64; 5]; 9] = [
    [-612.4, -532.8, 87.95, 5.2, 0.3], [-602., -531.1, 88., 5.2, 0.3], [-590.8, -529.5, 88.1, 5.2, 0.3],
    [-575.1, -528., 88.2, 5.2, 0.27], [-569., -526.8, 88.22, 5.2, 0.24], [-563.2, -525.6, 88.4, 5.2, 0.24],
    [-556.3, -522.7, 88.87, 5.2, 0.24], [-549.6, -518.2, 89.4, 5.2, 0.24], [-541.7, -508.3, 90.05, 5.2, 0.2]
];
const LINK: [[f64; 5]; 6] = [
    [-575.1, -528., 88.2, 2.6, 0.2], [-568., -529.3, 88.22, 2.6, 0.2], [-564.7, -530.5, 88.2, 2.6, 0.2],
    [-558.3, -535.3, 87.95, 3.4, 0.3], [-555.1, -544.7, 87.45, 4.2, 0.4], [-555.2, -550.5, 87.2, 4.2, 0.5]
];
const FLOORS: [&[[f64; 5]]; 3] = [&POP_LUKINA, &EXIT, &LINK];
/// The foot of the retaining wall, from the loop (OSM way 1371309523 and its
/// neighbours) past both abutments to the corner of the VOX building. Behind it
/// the streets keep their height. The last leg, from WALL points on, runs inside
/// houses.
const UPPER: [[f64; 2]; 19] = [
    [-630.6, -593.5], [-622.2, -597.9], [-618.7, -599.2], [-609.6, -600.7], [-602.7, -600.7], [-598.2, -600.1],
    [-565., -593.], [-564.8, -582.2], [-558.2, -573.6], [-557.1, -565.], [-550.6, -557.], [-549.4, -549.5],
    [-526., -546.5], [-527., -509.], [-527., -494.], [-500., -480.], [-380., -480.], [-380., -720.],
    [-645., -720.]
];
/// How many points of UPPER are the wall itself.
const WALL: usize = 13;
pub fn wall() -> &'static [[f64; 2]] { &UPPER[..WALL] }
const WEST: f64 = -672.; const EAST: f64 = -505.; const NORTH: f64 = -618.; const SOUTH: f64 = -476.;
// The ground steps up this far behind the face, so that no triangle of the
// 1 m terrain grid reaches through the wall.
const BACK: f64 = 1.45; const LEDGE: f64 = 1.95;

/// West, east, north and south edges of the two decks.
const SLABS: [[f64; 4]; 2] = [[-582.4, -547.6, -565.2, -550.4], [-587.5, -554.9, -573.4, -564.7]];
fn near(x: f64, z: f64, ax: f64, az: f64, bx: f64, bz: f64) -> (f64, f64) {
    let (dx, dz) = (bx - ax, bz - az);
    let t = (((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)).min(1.).max(0.);
    ((x - ax - dx * t).hypot(z - az - dz * t), t)
}
/// Share of the original ground kept: 0 below the wall, 1 behind its ledge.
fn held(x: f64, z: f64) -> f64 {
    let (mut inside, mut d) = (false, LEDGE);
    let mut j = UPPER.len() - 1;
    for i in 0..UPPER.len() {
        let ([ax, az], [bx, bz]) = (UPPER[i], UPPER[j]);
        j = i;
        if (az > z) != (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax { inside = !inside }
        d = d.min(near(x, z, ax, az, bx, bz).0);
    }
    if inside { fade((d - BACK) / (LEDGE - BACK)) } else { 0. }
}
/// One even grade for both carriageways across the overpass. The hillside
/// tilts sideways, which left a lip of up to .4 m at the ends of the decks.
pub fn brankova_height(x: f64) -> f64 { 91.5 + 0.0707 * (x + 587.5) }
fn bed(x: f64, z: f64, source: f64) -> f64 {
    let w = fade((x + 622.) / 28.) * fade((-520. - x) / 23.) * fade((z + 584.) / 10.) * fade((-541. - z) / 9.);
    source + (brankova_height(x) - source) * w
}
pub fn brankova(x: f64, z: f64, source: f64) -> f64 {
    if x < WEST || x > EAST || z < NORTH || z > SOUTH { return source }
    let source = bed(x, z, source);
    let mut y = source;
    for f in FLOORS {
        let (mut best, mut floor) = (1e6, source);
        for i in 1..f.len() {
            let (a, b) = (f[i - 1], f[i]);
            let (d, t) = near(x, z, a[0], a[1], b[0], b[1]);
            if d >= best { continue }
            best = d;
            floor = a[2] + (b[2] - a[2]) * t + (a[4] + (b[4] - a[4]) * t) * (d - a[3] - (b[3] - a[3]) * t).max(0.);
        }
        y = y.min(floor);
    }
    // The last bend below the bridge and the merge share a broad apron. Its
    // nearest centre line changes at an angle, so one smooth grade leads from
    // the crest of the loop right through the merge instead.
    if x < -616. && x > -666. && z < -558. && z > -600. {
        let along = -(x + 633.) * 0.767 + (z + 583.9) * 0.642;
        let across = (x + 633.) * 0.642 + (z + 583.9) * 0.767;
        let apron = 88.19 - 0.00205 * along * along;
        let f = fade((x + 666.) / 12.) * fade((-616. - x) / 10.) * fade((z + 600.) / 6.) * fade((-558. - z) / 6.);
        let lane = fade((11. - across.abs()) / 5.);
        let merge = fade((-637. - x) / 11.) * fade((z + 577.) / 9.);
        let approach = 86.75 + 0.082 * (x + 653.7);
        let target = apron + (approach - apron) * merge;
        y += (target - y) * f * lane.max(merge);
    }
    if y < source { y += (source - y) * held(x, z) } else { y = source }
    // The map holds pavement and kerbs below the decks. Keep them under the slab
    // near its ends, where the ground comes up to the level of the lanes.
    // The last vertex of the terrain at each approach stays on the plane of the
    // road, or its asphalt would be pulled down under the deck.
    // The upper approach rounds the corner of the wall at Pop Lukina.
    if x > -556. && x < -554. && z > -566. && z < -564. {
        y += (brankova_height(x) - y) * fade(1. - (x + 555.).abs()) * fade(1. - (z + 565.).abs());
    }
    let low = brankova_height(x) - 0.8;
    if y > low {
        for [x0, x1, z0, z1] in SLABS {
            y += (low - y).min(0.) * fade((x - x0.ceil()) / 0.75) * fade((x1.floor() - x) / 0.75) * fade((z - z0) / 0.9) * fade((z1 - z) / 0.9);
        }
    }
    y
}
/// The mapped decks of the two carriageways.
pub fn is_overpass(id: i64) -> bool { matches!(id, 41235874 | 41235876) }
