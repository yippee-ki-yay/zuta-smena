//! The 16 m DEM blends the quays, bridge and hillside into one slope. Keep
//! both branches of Karađorđeva on the lower terrace and give Brankova a
//! separate landing. Used by terrain, wheel probes and all traffic.
use super::js::fade;
const LANDING: f64 = 86.65;
pub fn east_height(x: f64) -> f64 { LANDING + (92.1 - LANDING) * fade((-690. - x) / 179.) }

pub fn savamala(x: f64, z: f64, source: f64) -> f64 {
    let terrace = fade((x + 811.) / 30.)
        * fade((-632. - x) / 82.)
        * fade((z + 649.) / 65.)
        * (1. - fade((x + 736.) / 37.) * fade((-579. - z) / 27.))
        * fade((-443. - z) / 83.);
    let bed = 76.12 + 0.034 * (x + 775.) - 0.008 * (z + 554.);
    let base = source + (bed - source) * terrace;
    // Both ends of the divided deck meet the surface at the same height.
    // The shoulder falls away behind a retaining wall, before Crnogorska.
    let side = (z + 559. + 0.056 * (x + 690.)).abs();
    let flare = fade((x + 689.) / 65.);
    let cap = fade((x + 709.) / 17.) * fade((-608. - x) / 75.) * fade((15.8 + 47. * flare - side) / (3.4 + 36. * flare));
    let top = LANDING + 0.00065 * (x + 680.).max(0.).powi(2);
    base + (top - base) * cap
}
