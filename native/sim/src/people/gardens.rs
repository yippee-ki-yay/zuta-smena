//! Beds, terraces and yards where nobody walks: `customGarden` of
//! src/landmarks/streets.ts with the predicates of the *.sites.ts files, and
//! `plazaBeds`, `underDeck` and `blokAt`. gardens.json has the lists that the
//! original works out from its models, written by golden/people.mts.
use crate::car::math::{cos, hypot, pow, sin};
use crate::roads::{Buckets, js::sq, motorway};
use serde::Deserialize;
use std::sync::LazyLock;

type P = [f64; 2];
fn abs(v: f64) -> f64 { v.abs() }
fn disc(x: f64, z: f64, u: f64, v: f64, r: f64) -> bool { sq(x - u) + sq(z - v) < sq(r) }
/// Within a square of `r` to every side of one of these places.
fn spots(x: f64, z: f64, list: &[P], r: f64) -> bool { list.iter().any(|p| abs(x - p[0]) < r && abs(z - p[1]) < r) }
fn ring(p: &[P], x: f64, z: f64) -> bool {
    let mut hit = false;
    let mut j = p.len() - 1;
    for i in 0..p.len() {
        let ([a, b], [c, d]) = (p[i], p[j]);
        j = i;
        if (b > z) != (d > z) && x < (c - a) * (z - b) / (d - b) + a { hit = !hit }
    }
    hit
}
/// Along and across axes that are turned by `yaw` about u and v.
fn frame(x: f64, z: f64, u: f64, v: f64, yaw: f64) -> (f64, f64) {
    let (c, s) = (cos(yaw), sin(yaw));
    ((x - u) * c + (z - v) * s, (z - v) * c - (x - u) * s)
}

#[derive(Deserialize)]
struct Lists { /** x, z, yaw, width, depth. */ waterfront: Vec<[f64; 5]>, banovo: Vec<[f64; 5]>, /** x, z, height. */ kaplari: Vec<[f64; 3]> }
#[derive(Deserialize)]
struct Tasmajdan { beds: Vec<[P; 2]>, fountain: [f64; 4] }
static LISTS: LazyLock<Lists> = LazyLock::new(|| serde_json::from_str(include_str!("gardens.json")).expect("gardens.json"));
static TASMAJDAN: LazyLock<Tasmajdan> =
    LazyLock::new(|| serde_json::from_str(include_str!("../../../../scripts/landmarks/tasmajdan-plan.json")).expect("tasmajdan-plan.json"));

fn sava_hills(x: f64, z: f64) -> bool {
    const KERB: [P; 8] = [[-757., 1796.], [-642.4, 1825.2], [-598.9, 1838.4], [-561., 1853.4], [-540.3, 1863.5], [-501.8, 1886.], [-447.8, 1921.], [-378.2, 1964.3]];
    if x > -1120. && x < -1050. && z > 1385. && z < 1425. {
        let (c, s) = (-0.9364, 0.3508);
        let (u, v) = (c * (x + 1088.7) + s * (z - 1408.1), -s * (x + 1088.7) + c * (z - 1408.1));
        return u > -7. && u < 16. && v > 0. && v < 8.;
    }
    if x <= -757. || x >= -378.2 || !(1690. ..=1968.).contains(&z) { return false }
    let i = KERB.iter().position(|p| p[0] > x).unwrap();
    let (a, b) = (KERB[i - 1], KERB[i]);
    let edge = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    z < edge + 1.5 && z > edge - 112.
}
fn old_town(x: f64, z: f64) -> bool {
    const YARDS: [[P; 4]; 5] = [
        [[-656.8, -897.], [-618.3, -859.], [-577.8, -898.2], [-606., -921.]],
        [[-642.4, -849.5], [-638.6, -853.1], [-646.2, -861.1], [-649.9, -857.5]], [[-656.0, -863.9], [-652.2, -867.5], [-659.6, -875.3], [-663.3, -871.7]],
        [[-608.6, 2441.3], [-633.2, 2422.6], [-610.5, 2392.6], [-588., 2409.6]], [[-594., 2383.], [-586., 2383.], [-586., 2393.], [-594., 2393.]],
    ];
    x > -1900. && x < 1230. && YARDS.iter().any(|p| ring(p, x, z))
}
fn jgs(x: f64, z: f64) -> bool {
    const BEDS: [[f64; 3]; 4] = [[-3788., 568.51, 3.746], [-3761., 616., 2.356], [-3798., 615., 2.661], [-3742., 607., 2.182]];
    if !(-3805. ..=-2765.).contains(&x) || !(70. ..=790.).contains(&z) { return false }
    if x < -3736. && z > 560. && z < 624. {
        if BEDS.iter().any(|&[u, v, r]| disc(x, z, u, v, r + 1.53)) { return true }
        if x > -3786. && x < -3768. && z > 601. && z < 611. { return true }
    }
    if x > -3705. && x < -3448. && z > 306. && z < 594. {
        let (u, v) = frame(x, z, -3596., 456., 0.57);
        if u > -79. && u < 91. && v > -99. && v < 95. { return true }
    }
    if x > -3582. && x < -3552. && z > 710. && z < 728. { return true }
    if x > -3538. && x < -3496. && z > 704. && z < 733. { return true }
    let (u, v) = frame(x, z, -3364., 336., 0.57);
    if !(-369. ..=678.).contains(&u) { return false }
    if u < 116. { return v > -46. && v < 16.6 }
    if u < 246. { return v > -42. && v < 16.8 }
    if u < 612. { return v > -30. && v < 11. }
    v > -34. && v < 9. - (u - 612.) * 0.35
}
fn jgw(x: f64, z: f64) -> bool {
    if z > 1208. && z < 1264. && x > -6938. && x < -6879. { return true }
    if !(655. ..=783.).contains(&z) { return false }
    if (-5348. ..-5158.).contains(&x) { let d = z - (708. - 0.126 * (x + 5338.)); return d > -9. && d < 38. }
    if (-5488. ..-5360.).contains(&x) { let d = z - (726. - 0.188 * (x + 5469.)); return d > -12. && d < 46. }
    false
}
fn francuska(x: f64, z: f64) -> bool {
    const BEDS: [&[P]; 2] = [
        &[[120.43, -759.87], [122.42, -758.78], [130.88, -758.11], [131.73, -761.66], [139.67, -770.53],
          [144.77, -775.49], [144.91, -780.98], [150.47, -786.17], [148.59, -787.82], [146.48, -788.06],
          [144.76, -787.84], [120.58, -766.25], [119.48, -764.25], [119.45, -761.89]],
        &[[168.97, -755.26], [171.52, -755.85], [173.29, -757.22], [174.42, -758.74], [174.37, -761.5],
          [173.1, -763.69], [152.88, -783.92], [148.17, -779.52], [148.03, -774.07], [142.05, -768.25],
          [134.73, -760.08], [134.2, -757.85]],
    ];
    if !(118. ..=208.).contains(&x) || !(-843. ..=-740.).contains(&z) { return false }
    if disc(x, z, 198.56, -744.68, 0.81) || disc(x, z, 206.66, -748.77, 0.81) || disc(x, z, 194.02, -749.63, 0.81) { return true }
    if (119. ..=175.).contains(&x) && (-789. ..=-755.).contains(&z) && BEDS.iter().any(|p| ring(p, x, z)) { return true }
    if disc(x, z, 170.11, -839.012, 3.423) || disc(x, z, 124.55, -764.21, 3.606) { return true }
    let (dx, dz) = (x - 182.678, z + 782.8253);
    abs(dx * 0.699 + dz * 0.715) < 14.874 && abs(dz * 0.699 - dx * 0.715) < 2.147
}
fn kaplari(x: f64, z: f64) -> bool {
    (-2430. ..=-2010.).contains(&x) && (-690. ..=-290.).contains(&z) && LISTS.kaplari.iter().any(|&[a, b, h]| disc(x, z, a, b, 0.391 * h))
}
fn drapsin(x: f64, z: f64) -> bool {
    const PAVED: [P; 6] = [[-119.242, -1385.708], [-109.275, -1396.032], [-99.729, -1406.756], [-89.405, -1416.743], [-79.438, -1427.067], [-62.781, -1444.772]];
    if !(-120. ..=-62.).contains(&x) || !(-1454. ..=-1385.).contains(&z) { return false }
    let (u, v) = frame(x, z, -74.681, -1446.156, 0.60374933);
    spots(x, z, &PAVED, 0.025) || abs(u) < 5.82 && abs(v) < 2.67
}
fn press(x: f64, z: f64) -> bool {
    if x > 237. && x < 291. && z > -537. && z < -501. {
        return disc(x, z, 239.22, -502.47, 1.21) || disc(x, z, 247.61, -508.06, 1.21) || disc(x, z, 287.46, -534.5, 1.21);
    }
    (431. ..=450.).contains(&x) && (-593. ..=-573.).contains(&z)
        && (disc(x, z, 433.29, -588.52, 1.34) || disc(x, z, 433.23, -575.28, 1.34) || disc(x, z, 447.4, -589.73, 1.34))
}
fn petar(x: f64, z: f64) -> bool {
    const PAVED: [P; 7] = [[-238.712, -1244.610], [-230.957, -1253.918], [-222.031, -1262.114],
        [-185.689, -1316.297], [-177.522, -1324.616], [-169.571, -1333.140], [-175.734, -1311.618]];
    (-239. ..=-169.).contains(&x) && (-1334. ..=-1244.).contains(&z) && spots(x, z, &PAVED, 0.025)
}
fn kolar(x: f64, z: f64) -> bool {
    if !(-45. ..=175.).contains(&x) || !(-727. ..=-380.).contains(&z) { return false }
    if disc(x, z, 91.58, -659.19, 6.71) { return true }
    x < 43. && x > 31. && z > -574. && z < -552. && abs((x - 42.5) * 0.963 + (z + 573.72) * 0.269) < 2.43
}
fn vracar(x: f64, z: f64) -> bool {
    if !(832. ..=864.).contains(&x) || !(524. ..=558.).contains(&z) { return false }
    let (u, v) = frame(x, z, 843.78, 546.74, 0.800693);
    u > -9.7 && u < 7.92 && v > -20. && v < 5.6
}
fn kalenic(x: f64, z: f64) -> bool {
    if !(1148. ..=1291.).contains(&x) || !(1005. ..=1184.).contains(&z) { return false }
    let (u, v) = frame(x, z, 1225., 1095., crate::car::math::atan2(-70.12, 92.71));
    v > -57.4 && v < 97.8 && u > -50. + 0.197 * (v + 55.) && u < 72.4 - 0.425 * (v + 55.)
}
fn marakana(x: f64, z: f64) -> bool {
    if !(225. ..=500.).contains(&x) || !(2830. ..=3130.).contains(&z) { return false }
    let (u, v) = ((x - 387.17) * 0.951009 - (z - 2980.94) * 0.309164, (x - 387.17) * 0.309164 + (z - 2980.94) * 0.951009);
    u * u / 10369. + v * v / 18496. < 1. || (u < -106. && u > -128.7 && v > -99. && v < 87.)
        || (u > -146. && u < -119. && v > -108. && v < -36.) || (x > 240. && x < 255. && z > 3016. && z < 3028.)
}
fn partizan(x: f64, z: f64) -> bool {
    const TOWERS: [P; 4] = [[-83.4, 2467.4], [33.7, 2378.1], [-62.7, 2251.7], [-179.8, 2340.2]];
    let (dx, dz) = (x + 72.2, z - 2360.7);
    let (u, v) = (dx * 0.6061 + dz * 0.7954, dz * 0.6061 - dx * 0.7954);
    // Spares two powers at every step of everybody in the rest of the city.
    if abs(u) > 160. || abs(v) > 160. { return false }
    pow(abs(u) / 124., 2.4) + pow(abs(v) / 78., 2.4) < 1. || TOWERS.iter().any(|&[a, b]| hypot(x - a, z - b) < 3.)
        || (abs(u + 2.3) < 9. && v > 70. && v < 92.)
}
fn groblje(x: f64, z: f64) -> bool {
    const RUN: [P; 6] = [[2009.5, 5.9], [1950., 58.7], [1916.8, 88.2], [1903., 100.7], [1888.8, 113.7], [1866.5, 134.2]];
    if !(1860. ..=2112.).contains(&x) || !(-104. ..=140.).contains(&z) { return false }
    let to_wall = RUN.windows(2).map(|w| {
        let ([a, b], [u, v]) = (w[0], w[1]);
        let (dx, dz) = (u - a, v - b);
        let t = (((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)).min(1.).max(0.);
        hypot(x - a - dx * t, z - b - dz * t)
    }).fold(f64::INFINITY, f64::min);
    if to_wall < 1.7 || hypot(x - 2017., z - 6.8) < 12. || hypot(x - 2061., z + 22.3) < 7. { return true }
    let (u, v) = ((x - 2010.05) * 0.7515 - (z + 80.25) * 0.6597, (x - 2010.05) * 0.6597 + (z + 80.25) * 0.7515);
    abs(u) < 28. && v > -2.4 && v < 6.
}
fn zeleni(x: f64, z: f64) -> bool {
    let u = (x + 200.) * 0.928 - (z + 375.) * 0.373;
    x > -245. && x < -164. && z > -424. && z < -330. && u < 30. && u > -30.
}
fn tehnicki(x: f64, z: f64) -> bool {
    if hypot(x - 1394., z - 571.) < 11. { return true }
    let (u, v) = ((x - 1049.9) * 0.854 + (z - 348.1) * 0.521, (z - 348.1) * 0.854 - (x - 1049.9) * 0.521);
    if u > 0. && u < 52. && v > -1. && v < 17. { return true }
    let (a, b) = ((x - 1251.5) * 0.853 + (z - 491.9) * 0.522, (z - 491.9) * 0.853 - (x - 1251.5) * 0.522);
    a > -10. && a < 38. && b > -9. && b < 5.
}
fn konak(x: f64, z: f64) -> bool {
    let (u, v) = ((x + 607.7) * -0.747 + (z + 796.9) * -0.665, (x + 607.7) * 0.665 - (z + 796.9) * 0.747);
    abs(u) < 15.5 && v > -21. && v < 4. || abs(u) < 4. && v > 0. && v < 20. || v > 12.4 && v < 16.4 && abs(u) < 24.
}
fn pijace(x: f64, z: f64) -> bool {
    const BAJLONI: [P; 8] = [[532., -1004.], [549., -964.5], [567., -945.5], [599.8, -907.], [640., -922.], [638., -985.], [634., -996.], [617.2, -1059.2]];
    const DJERAM: [P; 4] = [[2094., 1002.], [2153., 1035.], [2190., 971.], [2136., 940.]];
    ring(&BAJLONI, x, z) || ring(&DJERAM, x, z) || disc(x, z, 506.5, -984.5, 4.2)
}
fn tasmajdan(x: f64, z: f64) -> bool {
    // All of it lies in here.
    if !(740. ..=1100.).contains(&x) || !(-20. ..=200.).contains(&z) { return false }
    let (u, v) = frame(x, z, 1003.25, 74.45, 0.7359);
    if u > -55. && u < 31. && v > -61. && v < 40. { return true }
    let along = |[a, b]: P, [p, q]: P| {
        let l = hypot(p - a, q - b);
        (l, ((x - a) * (p - a) + (z - b) * (q - b)) / l, ((z - b) * (p - a) - (x - a) * (q - b)) / l)
    };
    let plan = &*TASMAJDAN;
    if plan.beds.iter().any(|&[a, b]| { let (l, d, r) = along(a, b); d > -1. && d < l + 1. && abs(r) < 4.2 }) { return true }
    let [x0, z0, x1, z1] = plan.fountain;
    let (l, d, e) = along([x0, z0], [x1, z1]);
    hypot(x - 847.9, z - 54.5) < 4. || d > -3. && d < l + 3. && abs(e) < 9.
}
fn dorcol(x: f64, z: f64) -> bool {
    if !(-639. ..=-297.).contains(&x) || !(-2316. ..=-2143.).contains(&z) { return false }
    (x > -555. && x < -421. && z > -2274. && z < -2209.)
        || (x < -483. && z < -2147. && z > -2275. && (x > -590. || z < -2181.))
        || (x > -452. && x < -399. && z > -2291. && z < -2256.)
        || (x > -435. && x < -385. && z > -2251. && z < -2191.)
        || (x > -471. && x < -342. && z > -2187. && z < -2152.)
        || (x > -392. && x < -298. && z < -2254.)
}
fn vozdovac(x: f64, z: f64) -> bool { x > 2790. && x < 2820. && z > 2860. && z < 2868.5 }
fn banovo(x: f64, z: f64) -> bool {
    const OPEN: [P; 9] = [[-3307.05, 2464.3], [-3309.61, 2466.64], [-3317.67, 2469.11], [-3327.97, 2474.57],
        [-3345.19, 2482.88], [-3354.9, 2488.3], [-3210.87, 3075.56], [-3199.11, 3068.86], [-3329.78, 3091.89]];
    if !(-3630. ..=-3170.).contains(&x) || !(2394. ..=4031.).contains(&z) || (z > 2650. && z < 3050.) || (z > 3103. && z < 3951.) { return false }
    if z > 2510. && z < 2650. {
        let u = -0.903883 * (x + 3288.16) + 0.42778 * (z - 2463.36);
        let v = -0.42778 * (x + 3288.16) - 0.903883 * (z - 2463.36);
        return u > 7. && u < 75. && v < -122. && v > -166.;
    }
    if spots(x, z, &OPEN, 0.61) { return true }
    LISTS.banovo.iter().any(|&[cx, cz, a, w, d]| {
        let (u, v) = frame(x, z, cx, cz, a);
        abs(u) < w * 0.5 + 1.15 && abs(v) < d * 0.5 + 1.15
    })
}
fn istok(x: f64, z: f64) -> bool {
    if !(-685. ..=-556.).contains(&z) || !(1810. ..=2570.).contains(&x) { return false }
    if x > 2510. && z < -607. {
        let (u, v) = (0.634 * (x - 2541.1) - 0.774 * (z + 648.3), 0.774 * (x - 2541.1) + 0.634 * (z + 648.3));
        if u > -35. && u < 33. && v > -1. && v < 10.75 { return true }
    }
    (x > 1957. && x < 2002. && z < -561. && z > -671.) || (x > 1938. && x < 2025. && z < -577. && z > -655.)
        || (x > 1827. && x < 1860. && z < -597. && z > -651.) || disc(x, z, 2459.4, -617.3, 18.)
        || (x > 2475. && x < 2499. && z > -645. && z < -621.) || disc(x, z, 2504., -576., 13.)
}
fn skadarlija(x: f64, z: f64) -> bool {
    if !(30. ..=521.).contains(&x) || !(-1188. ..=-665.).contains(&z) { return false }
    let (u, v) = frame(x, z, 281.75, -918.63, 0.86045 - std::f64::consts::PI / 2.);
    (u > -10. && u < 14. && v < -5.93 && v > -14.13) || (u > -61. && u < 17. && v > 2.16 && v < 10.25)
        || (u > 24. && u < 100. && v > 1.04 && v < 9.5) || (u > 21. && u < 82. && v < -6.12 && v > -16.97)
        || (v > 10. && v < 67. && abs(u - 19. - v * 0.219) < 9.7) || (u > 5. && u < 70. && v > 65. && v < 81.)
}
fn waterfront(x: f64, z: f64) -> bool {
    /// By blocks of 32 m, as [x, z, cos, sin, half width, half depth].
    static GRID: LazyLock<Buckets<[f64; 6]>> = LazyLock::new(|| {
        let mut grid = Buckets::new(32.);
        for &[x, z, a, w, d] in &LISTS.waterfront {
            let (c, s) = (cos(a), sin(a));
            let (dx, dz) = ((abs(w * c) + abs(d * s)) * 0.5 + 0.91, (abs(w * s) + abs(d * c)) * 0.5 + 0.91);
            grid.insert([x, z, c, s, w * 0.5 + 0.66, d * 0.5 + 0.66], x - dx, z - dz, x + dx, z + dz, 0.);
        }
        grid
    });
    (-1382. ..=-531.).contains(&x) && (-371. ..=1000.).contains(&z) && GRID.at(x, z).iter().any(|&[u, v, c, s, w, h]| {
        let (dx, dz) = (x - u, z - v);
        abs(dx * c + dz * s) < w && abs(dx * s - dz * c) < h
    })
}
fn madera(x: f64, z: f64) -> bool {
    if !(754. ..=848.).contains(&x) || !(121. ..=213.).contains(&z) { return false }
    let (u, v) = (0.7668 * (x - 775.29) + 0.6419 * (z - 177.17), 0.7668 * (z - 177.17) - 0.6419 * (x - 775.29));
    (u > -4.4 && u < 25. && v < 5.5 && v > -33.6) || (u > -4.5 && u < 28.3 && v < -32. && v > -59.6) || (u > -0.6 && u < 34.8 && v > 4.2 && v < 8.45)
}
fn nemanjina(x: f64, z: f64) -> bool {
    if !(-235. ..=379.).contains(&x) || !(249. ..=820.).contains(&z) { return false }
    let (u, v) = frame(x, z, 20.98, 473.85, 40.45 * std::f64::consts::PI / 180.);
    if u > 9. && u < 51. && v > -13.4 && v < -11.8 && [10.08, 24.43, 36.54, 48.65].iter().any(|t| abs(u - t) < 0.24) { return true }
    (u > 21. && u < 52. && v > -79. && v < -18.) || (u > 15. && u < 60. && v > 21. && v < 99.)
        || (u > -134. && u < -114. && v > -20. && v < -12.7) || (u > -124. && u < -113. && v > 14.7 && v < 21.)
        || (u > -27. && u < -13. && v > -29. && v < -13.)
        || (u > -21. && u < -12. && ((v > 44. && v < 59.) || (v > 93. && v < 107.)))
        || (u > 203. && u < 289. && v > 16. && v < 29.) || (u > 373. && u < 399. && v > 16.8 && v < 23.)
}
fn fort(x: f64, z: f64) -> bool {
    if !(-1001. ..=-695.).contains(&x) || !(-1611. ..=-1360.).contains(&z) { return false }
    if x > -992. && x < -808. && z > -1550. && z < -1374.
        && z > -1444. - 1.46 * (x + 992.) && z < -1441. + 0.34 * (x + 992.) + (x + 925.).max(0.) { return true }
    hypot(x + 972.43, z + 1447.77) < 16.32 || hypot(x + 737.05, z + 1460.39) < 13.1 || hypot(x + 715.6, z + 1415.8) < 10.4
}
fn hram(x: f64, z: f64) -> bool {
    if !(468. ..=792.).contains(&x) || !(1209. ..=1458.).contains(&z) { return false }
    if x < 469. + (z - 1248.) * 0.157 || z < (if x < 626. { 1236.8 + 0.025 * (x - 468.) } else { 1241.1 - 0.323 * (x - 626.) }) { return false }
    if x > 728. && z < 1286. && x > 730. + 0.679 * (z - 1209.) { return false }
    if x > 781. && z < 1381. && sq(x - 712.) + sq(z - 1322.) > sq(80.) { return false }
    if x > 733. && z > 1340. && x > 790. - 0.447 * (z - 1341.) { return false }
    z < (if x < 554. { 1450.9 + 0.076 * (x - 499.) } else if x < 674. { 1456. - 0.181 * (x - 554.) } else { 1434. + 0.12 * (x - 674.) })
}
fn slavija_sw(x: f64, z: f64) -> bool {
    const PITS: [P; 6] = [[475.97, 882.33], [465.29, 870.25], [391.9, 809.38], [402.52, 818.98], [430.07, 841.13], [413.22, 810.29]];
    const TREES: [P; 4] = [[481.24, 906.371], [478.329, 928.872], [476.977, 939.205], [474.79, 957.161]];
    if !(374. ..=487.).contains(&x) || !(805. ..=965.).contains(&z) { return false }
    if z < 889. && PITS.iter().any(|p| sq(x - p[0]) + sq(z - p[1]) < 0.29) { return true }
    if x > 468. && z > 899. {
        if abs(x - 477.349) < 1.51 && abs(z - 946.246) < 2.353 { return true }
        if TREES.iter().any(|p| sq(p[0] - x) + sq(p[1] - z) < 10.56) { return true }
    }
    let (u, v) = (0.661 * (x - 429.115) - 0.75 * (z - 859.355), 0.75 * (x - 429.115) + 0.661 * (z - 859.355));
    if u > -14.8 && u < 14.2 && v > -10.2 && v < 13.2 { return true }
    let (a, b) = (0.803 * (x - 459.585) + 0.596 * (z - 875.965), 0.596 * (x - 459.585) - 0.803 * (z - 875.965));
    a > -7. && a < 7.9 && b > -1.2 && b < 3.85
}
fn slavija_ne(x: f64, z: f64) -> bool {
    if !(486. ..=625.).contains(&x) || !(613. ..=766.).contains(&z) { return false }
    let along = x + 0.872 * z;
    along > 1113.5 && along < 1189.9 && x > 216.1 + 0.382 * z && x - z < -18.
}
fn slavija_nw(x: f64, z: f64) -> bool {
    let (u, v) = frame(x, z, 418.11, 787.48, -48.5 * std::f64::consts::PI / 180.);
    if !(-1.1..=80.).contains(&u) { return false }
    if u > 33.7 && v < 0. { return v > -10.4 }
    v >= -0.48 && v < (if u < 1.2 { 23.8 } else if u < 3.4 { 34.7 } else if u < 59. { 41.78 } else { 1.2 + (79.5 - u) * 2.06 })
}
fn zemun(x: f64, z: f64) -> bool {
    if x > -3834. && x < -3782. && z < -4169. && z > -4222. {
        let (u, v) = ((x + 3806.54) * 0.898794 - (z + 4198.31) * 0.438371, (x + 3806.54) * 0.438371 + (z + 4198.31) * 0.898794);
        if u > -25.35 && u < 16.15 && v > -16. && v < 16.51 { return true }
    }
    if x > -3738. && x < -3707. && z < -4220. && z > -4259. {
        let (u, v) = ((x + 3722.08) * 0.6374 - (z + 4236.49) * 0.7705, (x + 3722.08) * 0.7705 + (z + 4236.49) * 0.6374);
        if u > -10.2 && u < 7.3 && v > -7. && v < 10.4 { return true }
    }
    if !(-4010. ..=-3944.).contains(&x) || !(-4292. ..=-4226.).contains(&z) { return false }
    let (u, v) = frame(x, z, -3975.75, -4257.90, -25.8 * std::f64::consts::PI / 180.);
    u > -20. && u < 18. && v > -19. && v < 22.
}
/// Surveyed landscaping shared by the grove, street furniture and walks.
pub fn custom_garden(x: f64, z: f64) -> bool {
    const GARDENS: [fn(f64, f64) -> bool; 34] = [
        sava_hills, old_town, jgs, jgw, francuska, kaplari, drapsin, press, petar, kolar, vracar, kalenic, marakana, partizan, groblje, zeleni,
        tehnicki, konak, pijace, tasmajdan, dorcol, vozdovac, banovo, istok, skadarlija, waterfront, madera, nemanjina, fort, hram, slavija_sw,
        slavija_ne, slavija_nw, zemun,
    ];
    GARDENS.iter().any(|g| g(x, z))
}

/// The flower beds of Trg republike and the round one beside them.
pub fn plaza_beds(x: f64, z: f64) -> bool {
    let (a, b) = (x - 261.13, z + 263.08);
    let (u, v) = (0.739 * a + 0.674 * b, 0.739 * b - 0.674 * a);
    sq((abs(u) - 26.45).max(0.)) + v * v < sq(4.05) || disc(x, z, 230.47, -300.28, 3.6)
}
/// Ground below and right beside a deck over the motorway.
pub fn under_deck(x: f64, z: f64) -> bool {
    const EDGES: [P; 5] = [[326.3, 366.], [1930., 1969.2], [2323.5, 2362.], [2737., 2757.4], [3868.4, 3904.6]];
    const PIPES: [P; 4] = [[372.7, 26.5], [1923.9, 26.5], [2730.8, 25.5], [1331., 35.]];
    let v = motorway::across(x, z);
    if !(-31. ..=31.).contains(&v) { return false }
    let u = motorway::along(x, z);
    EDGES.iter().any(|e| u > e[0] - 1. && u < e[1] + 1.) || PIPES.iter().any(|p| abs(u - p[0]) < 2.2 + 1. && abs(v) < p[1])
}
/// Whether a point lies in one of the numbered bloks of Novi Beograd.
pub fn in_blok(x: f64, z: f64) -> bool {
    #[derive(Deserialize)]
    struct Blok { ring: Vec<f64> }
    static BLOKS: LazyLock<Vec<Vec<f64>>> = LazyLock::new(|| {
        let all: Vec<Blok> = serde_json::from_str(include_str!("../../../../src/novi/bloks.json")).expect("bloks.json");
        all.into_iter().map(|b| b.ring).collect()
    });
    x <= NOVI_EAST && BLOKS.iter().any(|r| crate::roads::in_ring(x, z, r))
}
pub const NOVI_EAST: f64 = -1450.;
