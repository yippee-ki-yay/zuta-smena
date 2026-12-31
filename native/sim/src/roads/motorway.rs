//! The motorway through Novi Beograd runs in a shallow cut wherever a boulevard
//! crosses it, so the boulevards stay level, and climbs evenly through the edge
//! of the plateau at Bežanijska kosa. The height map shows neither. Depths are
//! estimates from Panoramax street views of 2024 to 2026 and the headroom signs.
//! Shared by terrain, wheels and traffic: no road graph in here.

// The axis between the carriageways is straight to half a metre.
const X: f64 = -2163.9; const Z: f64 = 359.9; const EX: f64 = -0.8409; const EZ: f64 = -0.5412;
/// Metres along the motorway toward Zagreb, and across it toward Zemun.
pub fn along(x: f64, z: f64) -> f64 { (x - X) * EX + (z - Z) * EZ }
pub fn across(x: f64, z: f64) -> f64 { (z - Z) * EX - (x - X) * EZ }
/// Level of the lanes at some distances along. Between two cuts there is
/// nothing: the lanes lie on the ground of the height map.
const FLOORS: [&[(f64, f64)]; 4] = [
    &[(205., 74.7), (325., 71.1), (372., 71.1), (520., 74.6)],      // Milentija Popovića
    &[(1795., 75.2), (1922., 71.1), (1970., 71.1), (2100., 74.7)],  // Bulevar umetnosti
    &[(2205., 74.1), (2320., 70.9), (2372., 70.9), (2490., 73.6), (2640., 73.9), (2732., 72.), (2776., 72.), (2925., 76.2)], // Omladinskih, Narodnih heroja
    &[(3400., 79.2), (3549., 83.8), (3700., 88.4), (3860., 93.2), (3910., 94.1), (4010., 96.3)], // Bežanijska kosa
];
const FLAT: f64 = 16.4; const REACH: f64 = 46.;
fn floor(u: f64) -> Option<f64> {
    for (k, f) in FLOORS.iter().enumerate() {
        let n = f.len() - 1;
        if u <= f[0].0 || u >= f[n].0 { continue }
        let mut i = 1;
        while f[i].0 < u { i += 1 }
        let ((a, ya), (b, yb)) = (f[i - 1], f[i]);
        let t = (u - a) / (b - a);
        // The long climb is one even grade. Elsewhere the lanes dip gently.
        return Some(ya + (yb - ya) * if k == 3 { t } else { t * t * (3. - 2. * t) });
    }
    None
}
/// Metres of bank to each metre of height.
const RUN: f64 = 2.;
pub fn place(u: f64, v: f64) -> [f64; 2] { [X + u * EX - v * EZ, Z + u * EZ + v * EX] }
pub fn motorway_cut(x: f64, z: f64, source: f64) -> f64 {
    let v = across(x, z);
    if !(-REACH..=REACH).contains(&v) { return source }
    let u = along(x, z);
    let Some(y) = floor(u) else { return source };
    let cut = source.min(y + (v.abs() - FLAT).max(0.) / RUN);
    // The last few centimetres of the cut at Narodnih heroja fade into the
    // ground before the entry lane toward the city crosses the seam.
    if u > 2905. && u < 2925. { cut + (source - cut) * (u - 2905.) / 20. } else { cut }
}
/// Slip lanes leave the motorway before the bank rises: start, full width from
/// and to, end, half width.
const SLIPS: [[f64; 5]; 5] = [
    [205., 222., 272., 309., 22.8],    // Milentija Popovića
    [423., 445., 494., 520., 21.],
    [1976., 1997., 2078., 2100., 27.], // Bulevar umetnosti
    [2205., 2226., 2276., 2314., 23.], // Omladinskih brigada
    [3930., 3955., 3988., 4010., 23.], // Partizanske avijacije
];
/// Carries the grade of the lanes out past the outer kerb of a slip lane, then
/// blends it back into the bank.
pub fn ramp_bed(x: f64, z: f64, ground: f64) -> f64 {
    let v = across(x, z).abs();
    if v > REACH { return ground }
    let u = along(x, z);
    let Some([start, a, b, end, width]) = SLIPS.into_iter().find(|s| u > s[0] && u < s[3]) else { return ground };
    let weight = f64::min(1., (u - start) / (a - start)).min((end - u) / (end - b)).min((width + 18. - v) / 18.);
    if weight <= 0. { return ground }
    floor(u).map_or(ground, |y| ground + (y - ground) * weight)
}
