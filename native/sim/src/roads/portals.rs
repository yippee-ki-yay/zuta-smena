//! Openings in the ground: the short open trenches at tunnel mouths and the
//! stairs of the foot underpasses of Novi Beograd.
use super::buckets::Buckets;
use std::sync::LazyLock;

struct Mouths { rows: Vec<[f64; 5]>, cells: Buckets<usize> }
static MOUTHS: LazyLock<Mouths> = LazyLock::new(|| {
    let rows: Vec<[f64; 5]> = serde_json::from_str(include_str!("../../data/mouths.json")).expect("data/mouths.json");
    let mut cells = Buckets::new(32.);
    for (k, [x, z, u, v, w]) in rows.iter().enumerate() { cells.insert(k, *x, *z, *u, *v, *w) }
    Mouths { rows, cells }
});
#[derive(Clone, Copy)]
enum Style { Canopy, Slot, Rail }
use Style::*;
// Middle of the deep end, then the top of the stairs. Positions follow
// OpenStreetMap and aerials. Some are moved by a metre or two to keep the same
// strip of ground between them and the kerbs of the game.
const WELLS: [(Style, [f64; 4]); 22] = [
    // Jurija Gagarina, Blok 61 to Blok 44 (ways 276996850, 316214504, 316214505).
    (Canopy, [-5970.3, 796.4, -5982.8, 800.]), (Canopy, [-5963.8, 794.5, -5951.4, 790.7]),
    (Canopy, [-5959.4, 838.9, -5971.6, 842.6]), (Canopy, [-5952.8, 836.9, -5940.5, 833.2]),
    // Bulevar Mihajla Pupina at Ušće (169670174, 169670182, 169670183).
    (Canopy, [-2023.6, -567.5, -2032.7, -571.5]), (Canopy, [-2017.8, -564.9, -2008.7, -560.8]),
    (Canopy, [-2048.6, -528.9, -2057.6, -533.]), (Canopy, [-2042.4, -526.2, -2033.3, -521.9]),
    // The motorway at Bežanijska kosa (257846108).
    (Slot, [-5642.7, -1905.8, -5630.4, -1899.9]), (Slot, [-5669.3, -1859.9, -5657.5, -1852.9]),
    // At Blok 30 and Studentski grad (698895039).
    (Slot, [-4769.3, -1351.2, -4758.6, -1344.7]), (Slot, [-4800.4, -1301.3, -4787.7, -1295.4]),
    // At Sava Centar (118597160).
    (Slot, [-2234.8, 280.7, -2245.1, 273.7]), (Slot, [-2267.5, 330.5, -2278.6, 323.5]),
    // The oval at Španskih boraca (202745204, 200851920).
    (Rail, [-3347.8, -314.9, -3354., -304.6]), (Rail, [-3319.3, -296.8, -3326.3, -286.2]),
    (Rail, [-3268.1, -435.3, -3260.9, -446.1]), (Rail, [-3241.8, -418.8, -3235., -429.8]),
    // The oval at Antifašističke borbe (202791783, 202791784).
    (Rail, [-3018.2, -102.5, -3023.9, -93.]), (Rail, [-2990.3, -82.4, -2996.1, -72.4]),
    (Rail, [-2937., -223., -2931.1, -233.1]), (Rail, [-2911.6, -206.9, -2904.8, -217.]),
];
/// The passages at the ovals come up for air between the two legs of each approach.
const PITS: [&[f64]; 4] = [
    &[-3337., -306., -3330., -301.4, -3327.2, -304.7, -3321.2, -309.4, -3327.4, -312.3, -3334.9, -317.9, -3335.6, -314.4, -3337.4, -309.5],
    &[-3255.2, -430.9, -3251.8, -429., -3254.7, -421.3, -3256., -415.3, -3260.5, -418.6, -3266.2, -421.6],
    &[-3009.5, -94.7, -2999.1, -88.7, -2994.8, -93.2, -2990.9, -96.3, -3000.2, -101.3, -3005.6, -105.3],
    &[-2925., -218.2, -2922.3, -216.1, -2926., -202.5, -2932., -207.1, -2936.1, -209.2, -2931.7, -212.2],
];
struct Wells { rings: Vec<Vec<f64>>, cells: Buckets<usize> }
static RINGS: LazyLock<Wells> = LazyLock::new(|| {
    let mut rings: Vec<Vec<f64>> = WELLS.iter().map(|(style, [x, z, tx, tz])| {
        let length = (tx - x).hypot(tz - z);
        let (ux, uz) = ((tx - x) / length, (tz - z) / length);
        // Clear width between the side walls, and the thickness of those.
        let (width, wall) = match style { Canopy => (3.3, 0.5), Slot => (3., 0.35), Rail => (2.4, 0.3) };
        let v = (width + wall) / 2.;
        [[-wall / 2., -v], [length, -v], [length, v], [-wall / 2., v]].iter()
            .flat_map(|[a, b]| [x + ux * a - uz * b, z + uz * a + ux * b]).collect()
    }).collect();
    rings.extend(PITS.iter().map(|p| p.to_vec()));
    let mut cells = Buckets::new(32.);
    for (k, r) in rings.iter().enumerate() {
        let ends = |o: usize| r.iter().skip(o).step_by(2).fold((f64::INFINITY, f64::NEG_INFINITY), |(a, b), v| (a.min(*v), b.max(*v)));
        let ((x0, x1), (z0, z1)) = (ends(0), ends(1));
        cells.insert(k, x0, z0, x1, z1, 6.);
    }
    Wells { rings, cells }
});
fn within(ring: &[f64], x: f64, z: f64, pad: f64) -> bool {
    let mut odd = false;
    let mut j = ring.len() - 2;
    for i in (0..ring.len()).step_by(2) {
        let (ax, az, bx, bz) = (ring[j], ring[j + 1], ring[i], ring[i + 1]);
        j = i;
        let (dx, dz) = (bx - ax, bz - az);
        if (az > z) != (bz > z) && x < dx * (z - az) / dz + ax { odd = !odd }
        if pad == 0. { continue }
        let t = (((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)).min(1.).max(0.);
        if (x - ax - dx * t).powi(2) + (z - az - dz * t).powi(2) < pad * pad { return true }
    }
    odd
}
/// Whether a point lies in the mouth of a foot underpass, or within `pad` metres of one (up to 6).
pub fn is_well(x: f64, z: f64, pad: f64) -> bool {
    RINGS.cells.at(x, z).iter().any(|k| within(&RINGS.rings[*k], x, z, pad))
}
/// Whether the ground is open here, at a tunnel or a foot underpass.
pub fn is_mouth(px: f64, pz: f64) -> bool {
    if is_well(px, pz, 0.6) { return true }
    MOUTHS.cells.at(px, pz).iter().any(|k| {
        let [x, z, u, v, w] = MOUTHS.rows[*k];
        let (a, b) = (u - x, v - z);
        let t = ((px - x) * a + (pz - z) * b) / (a * a + b * b);
        (0. ..=1.).contains(&t) && (px - x - a * t).powi(2) + (pz - z - b * t).powi(2) < w * w
    })
}
