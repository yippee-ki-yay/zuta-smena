//! The railway from Novi Beograd station to the tunnel under Bežanijska kosa.
//! The height map is flat here, so this raises the embankment, leaves openings
//! for the streets below it and digs the cutting in front of the tunnel. Shared
//! by terrain, wheels and traffic: no road graph in here. The axis follows the
//! two tracks in OpenStreetMap; levels are estimated from the headroom of the
//! bridges in street photographs.
use super::js::{fade, sign};
use std::sync::LazyLock;

type P = [f64; 2];
type Table = [(f64, f64)];
fn table(t: &Table, s: f64) -> f64 {
    if s <= t[0].0 { return t[0].1 }
    for i in 1..t.len() {
        if s < t[i].0 {
            let ((a, u), (b, v)) = (t[i - 1], t[i]);
            return u + (v - u) * (s - a) / (b - a);
        }
    }
    t[t.len() - 1].1
}
const STRAIGHT: [P; 4] = [[-3665., 130.], [-3918.5, -32.], [-4155., -186.], [-5005.3, -734.9]];
const BEND: [P; 9] = [[-4908., -671.9], [-5005.3, -734.9], [-5066.2, -778.7], [-5101.8, -807.3], [-5138., -842.5],
    [-5161.5, -869.8], [-5178.1, -889.1], [-5211.7, -933.1], [-5238., -969.]];
const BENT: usize = STRAIGHT.len() - 1;
/// West face of the station viaduct.
pub const START: f64 = -0.76;

struct Line {
    /// Centre between the two running tracks, with the bend at its end rounded.
    line: Vec<P>,
    along: Vec<f64>,
    dirs: Vec<[f64; 3]>,
}
static LINE: LazyLock<Line> = LazyLock::new(|| {
    let mut line = STRAIGHT.to_vec();
    for i in 1..BEND.len() - 2 {
        for j in 1..=4 {
            let t = j as f64 / 4.;
            let [a, b, c, d] = [BEND[i - 1], BEND[i], BEND[i + 1], BEND[i + 2]];
            line.push([0, 1].map(|k| 0.5 * (2. * b[k] + (c[k] - a[k]) * t + (2. * a[k] - 5. * b[k] + 4. * c[k] - d[k]) * t * t
                + (3. * b[k] - a[k] - 3. * c[k] + d[k]) * t.powi(3))));
        }
    }
    let mut along = vec![0.];
    let dirs = (1..line.len()).map(|i| {
        let (dx, dz) = (line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
        let l = dx.hypot(dz);
        along.push(along[i - 1] + l);
        [dx / l, dz / l, l]
    }).collect();
    Line { line, along, dirs }
});
/// The mouth of the tunnel.
pub fn end() -> f64 { LINE.along[LINE.along.len() - 1] }

/// The distance along the line, and to its right, north-east.
pub fn locate(x: f64, z: f64) -> (f64, f64) {
    let Line { line, along, dirs } = &*LINE;
    let n = line.len();
    let (mut best, mut s, mut r) = (f64::INFINITY, 0., 0.);
    let curved = x < -4960.;
    for i in if curved { BENT - 1..n - 1 } else { 0..BENT } {
        let [dx, dz, l] = dirs[i];
        let (u, v) = (x - line[i][0], z - line[i][1]);
        let mut t = u * dx + v * dz;
        if t < 0. && i > 0 { t = 0. } else if t > l && i < n - 2 { t = l }
        let d = (u - dx * t).powi(2) + (v - dz * t).powi(2);
        if d < best { best = d; s = along[i] + t; r = v * dx - u * dz }
    }
    // On the outside of a bend the nearest point is a corner.
    (s, sign(r) * best.sqrt())
}
/// The way back: a point beside the line. Bends are mitred.
pub fn place(s: f64, r: f64) -> P {
    let Line { line, along, dirs } = &*LINE;
    let n = line.len();
    let mut i = 0;
    while i < n - 2 && s > along[i + 1] { i += 1 }
    let [dx, dz, l] = dirs[i];
    let d = s - along[i];
    let t = (d / l).max(0.).min(1.);
    let ([ax, az, _], [bx, bz, _]) = (dirs[i.saturating_sub(1)], dirs[(n - 2).min(i + 1)]);
    let mitre = |ux: f64, uz: f64| { let k = 1. + ux * dx + uz * dz; [-(uz + dz) / k, (ux + dx) / k] };
    let (p, q) = (mitre(ax, az), mitre(bx, bz));
    [line[i][0] + dx * d + (p[0] + (q[0] - p[0]) * t) * r, line[i][1] + dz * d + (p[1] + (q[1] - p[1]) * t) * r]
}
/// Bearing of the line, in the sense of Segment::angle.
pub fn bearing(s: f64) -> f64 {
    let ([ax, az], [bx, bz]) = (place(s - 0.5, 0.), place(s + 0.5, 0.));
    (bx - ax).atan2(az - bz)
}

/// Top of the rails.
pub fn rail_top(s: f64) -> f64 { table(&[(0., 83.7), (480., 81.85), (957., 81.8), (1742., 85.), (1890., 85.55)], s) }
/// The formation lies this far below the rails.
const BED: f64 = 1.03;
pub fn bed(s: f64) -> f64 { rail_top(s) - BED }
/// Edge of the ballast from the axis: the sidings of the station run out
/// within its first 160 m.
const NORTH_BALLAST: &Table = &[(0., 26.3), (35., 25.3), (79., 19.8), (132., 9.4), (161., 5.8), (300., 5.), (390., 4.3)];
const SOUTH_BALLAST: &Table = &[(0., 20.2), (42., 19.), (75., 15.2), (101., 12.2), (161., 5.9), (219., 5.6), (300., 4.9), (390., 4.3)];
pub fn ballast(s: f64, north: bool) -> f64 { table(if north { NORTH_BALLAST } else { SOUTH_BALLAST }, s) }
// Half width of the top. It reaches the parapets of the station viaduct, the
// faces of the structure at Bulevar umetnosti and the platforms of the halt.
const CREST: &Table = &[(518., 0.), (540., 13.6), (588., 13.6), (610., 0.), (1468., 0.), (1482., 8.7), (1592., 8.7), (1606., 0.)];
const NORTH_END: &Table = &[(0., 33.), (8., 33.), (24., 0.)];
const SOUTH_END: &Table = &[(0., 26.6), (8., 26.6), (24., 0.)];
pub fn half_width(s: f64, north: bool) -> f64 {
    (ballast(s, north) + 1.5).max(table(CREST, s))
        .max(if s < 24. { table(if north { NORTH_END } else { SOUTH_END }, s) } else { 0. })
}
// Metres of slope to each metre of height: steeper beside the car parks at the
// station and the houses at the halt.
const NORTH_SLOPE: &Table = &[(130., 1.3), (170., 1.6), (1530., 1.6), (1556., 1.2), (1614., 1.2), (1640., 1.6)];
const SOUTH_SLOPE: &Table = &[(60., 1.2), (110., 1.6), (1530., 1.6), (1556., 1.2), (1614., 1.2), (1640., 1.6)];
const CUT: f64 = 1.25; const HEAD: f64 = 14.;
/// Half width of the concrete channel in front of the tunnel.
pub const CHANNEL: f64 = 6.2;
/// Lowest and highest the ground may lie at this spot beside the line.
fn limits(s: f64, r: f64) -> (f64, f64) {
    let (north, h, end) = (r > 0., bed(s), end());
    let e = (r.abs() - half_width(s, north)).max(0.);
    let low = h - e / table(if north { NORTH_SLOPE } else { SOUTH_SLOPE }, s);
    let mut high = h + e / CUT;
    // The hillside comes down on both sides of the portal.
    if s > end - HEAD { high = high.max(h + (s - end + HEAD) * 0.9) }
    (low, high)
}

// ---- Openings through the bank ------------------------------------------
struct Opening {
    /// Convex pieces in world coordinates.
    pieces: Vec<Vec<P>>,
    /// The channel of the tunnel is level with the track; streets keep theirs.
    channel: bool,
    bounds: [f64; 4],
}
/// Two faces across the line, and where the wing walls beyond them end:
/// [s at the axis, s for each metre of r, s of the ends on the south and north]
pub struct Gap { pub a: [f64; 4], pub b: [f64; 4], pub half: f64, pub reach: f64 }
/// Omladinskih brigada, Tošin bunar and Bulevar umetnosti.
pub const GAPS: [Gap; 3] = [
    Gap { a: [937.2, 0., 931.2, 931.2], b: [975.4, 0., 981.4, 981.4], half: 5., reach: 17.5 },
    Gap { a: [1720.8, 0.55, 1705.5, 1725.], b: [1769.8, 0.62, 1764.5, 1784.], half: 5., reach: 17. },
    Gap { a: [544., 0., 539., 536.], b: [584., 0., 593., 592.], half: 13., reach: 26. },
];
pub fn face_at(f: &[f64; 4], r: f64) -> f64 { f[0] + f[1] * r }
/// Corners of a wing wall: at the bridge and at the foot of the bank.
pub fn wing(g: &Gap, f: &[f64; 4], k: f64) -> [P; 2] {
    [[face_at(f, k * g.half), k * g.half], [if k < 0. { f[2] } else { f[3] }, k * g.reach]]
}
/// Both mouths of the foot tunnel at the halt: south, north, half width, face and reach.
pub const PASSAGE: [f64; 5] = [1547.5, 1551.6, 2., 13., 25.];

static OPENINGS: LazyLock<Vec<Opening>> = LazyLock::new(|| {
    let mut openings = vec![];
    let mut open = |pieces: Vec<[P; 4]>, channel: bool| {
        let pieces: Vec<Vec<P>> = pieces.iter().map(|p| p.iter().map(|q| place(q[0], q[1])).collect()).collect();
        let mut bounds = [f64::INFINITY, f64::INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY];
        for [x, z] in pieces.iter().flatten() {
            bounds = [bounds[0].min(*x), bounds[1].min(*z), bounds[2].max(*x), bounds[3].max(*z)];
        }
        openings.push(Opening { pieces, channel, bounds });
    };
    open(vec![[[-40., -60.], [START, -60.], [START, 60.], [-40., 60.]]], false);
    for g in &GAPS {
        let ([a, a1], [b, b1]) = (wing(g, &g.a, -1.), wing(g, &g.b, -1.));
        let ([c, c1], [d, d1]) = (wing(g, &g.a, 1.), wing(g, &g.b, 1.));
        open(vec![[a, b, d, c], [a1, b1, b, a], [c, d, d1, c1]], false);
    }
    let [south, north, half, face, reach] = PASSAGE;
    for k in [-1., 1.] {
        let s = if k < 0. { south } else { north };
        open(vec![[[s - half, k * face], [s + half, k * face], [s + half, k * reach], [s - half, k * reach]]], false);
    }
    let end = end();
    open(vec![[[end - HEAD, -CHANNEL], [end, -CHANNEL], [end, CHANNEL], [end - HEAD, CHANNEL]]], true);
    openings
});
fn in_ring(x: f64, z: f64, ring: &[P]) -> bool {
    let mut sign = 0.;
    let mut j = ring.len() - 1;
    for i in 0..ring.len() {
        let ([ax, az], [bx, bz]) = (ring[j], ring[i]);
        j = i;
        let c = (bx - ax) * (z - az) - (bz - az) * (x - ax);
        if sign != 0. && c * sign < 0. { return false }
        if c != 0. { sign = c }
    }
    true
}
fn open_at(x: f64, z: f64) -> Option<&'static Opening> {
    OPENINGS.iter().find(|o| x >= o.bounds[0] && x <= o.bounds[2] && z >= o.bounds[1] && z <= o.bounds[3]
        && o.pieces.iter().any(|p| in_ring(x, z, p)))
}

// ---- Tošin bunar --------------------------------------------------------
// The height map smears the hill across the street. Its two carriageways are
// level with each other, with the slope of the hill behind the footway.
const LANE: [P; 6] = [[-5099.6, -972.4], [-5107.6, -925.8], [-5122.2, -838.6], [-5126.2, -817.6], [-5131.9, -787.3], [-5135.8, -768.6]];
/// Level of the street, and how far along its western lanes the bridge is.
const STREET: f64 = 77.75; const CROSS: f64 = 146.;
fn level(x: f64, z: f64, y: f64) -> f64 {
    let (mut best, mut q, mut t, mut run) = (f64::INFINITY, 0., 0., 0.);
    for i in 1..LANE.len() {
        let [ax, az] = LANE[i - 1];
        let (dx, dz) = (LANE[i][0] - ax, LANE[i][1] - az);
        let l = dx.hypot(dz);
        let mut d = ((x - ax) * dx + (z - az) * dz) / l;
        if d < 0. && i > 1 { d = 0. } else if d > l && i < LANE.len() - 1 { d = l }
        let (u, v) = (x - ax - dx * d / l, z - az - dz * d / l);
        let e = u * u + v * v;
        if e < best { best = e; q = sign(v * dx - u * dz) * e.sqrt(); t = run + d }
        run += l;
    }
    let far = (t - CROSS).abs();
    let flat = 19. - 11. * fade((far - 14.) / 30.);
    let spare = (q - flat).max(0.) / 2.2 + (-19. - q).max(0.) / 6. + (far - 45.).max(0.) / 26.;
    (STREET + spare).min((STREET - spare).max(y))
}
/// Ground with the railway. `side` picks one of the two levels at a wall: 1
/// is the street or channel below, 2 the bank as if nothing cut through it.
pub fn railway(x: f64, z: f64, source: f64, side: u8) -> f64 {
    // Distance from the long straight; the bend turns away to the north.
    let off = (x + 4155.) * 0.5424 - (z + 186.) * 0.8401;
    if off > 110. || off < -62. || x > -4960. && off > 62. { return source }
    let y = if x < -5040. && z > -950. && z < -740. { level(x, z, source) } else { source };
    let (s, r) = locate(x, z);
    if r > 62. || r < -62. { return y }
    let end = end();
    // Edges of the openings are tested with a little slack: the ground mesh asks
    // for corners that lie exactly on them.
    if side == 1 { return if r.abs() < CHANNEL + 0.2 && s > end - HEAD - 0.2 && s < end + 0.02 { bed(s) } else { y } }
    if side == 0 && let Some(gap) = open_at(x, z) { return if gap.channel { bed(s) } else { y } }
    // The bank runs on a little below the station viaduct, for the mesh only.
    if s < START - (if side != 0 { 9. } else { 0. }) || s > end - 0.02 { return y }
    let (low, high) = limits(s, r);
    if y < low { low } else if y > high { high } else { y }
}
