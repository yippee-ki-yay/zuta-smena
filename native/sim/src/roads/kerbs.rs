//! Where a street gains a lane, the wide piece used to begin with a step in
//! both kerbs. The kerbs now ease from one width to the other: half of the step
//! is given to the narrow piece and half taken from the wide one. The map tiles
//! are cut to this shape by scripts/kerbs.mjs, and the wheels feel the same one.
use super::{Road, RoadId, Roads, SegId, XZ, area::inside, closest_t, lanes};

/// One kerb moved out (or in) by `by` at an end of a way, easing away over `length`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ease { pub at_start: bool, pub by: f64, pub length: f64, /** Straight, not curved. */ pub plain: bool }
/// Sites a taper would spoil: Slavija has mouths of its own.
fn own(n: XZ) -> bool { (n.x - 499.).hypot(n.z - 836.) < 80. }
/// Streets with a house or a planted divider where the kerb would have to go,
/// and the walled lanes where Brankova passes over the Zeleni venac slip road.
const TIGHT: [i64; 13] = [
    23649742, 23789236, 36930474, 41235875, 41235877, 41235879, 354342560, 392188660,
    508955384, 521052116, 839469607, 974002349, 1557327133
];
/// Ways where an eased kerb would stand in the path of traffic, or be felt by
/// the wheels without being drawn: beside a narrow divider or a side street.
/// Both lists are sorted for the search.
const KEPT: [i64; 318] = [
    23098138, 23098163, 23578267, 23672662, 26500482, 26825996, 26826000, 33518928,
    36950709, 41202284, 63204847, 71510070, 121005671, 155396480, 163316444, 174461014,
    188128373, 188351892, 188589729, 188589731, 195144051, 195144093, 195144169, 195144188,
    196297213, 196297254, 196297278, 196297283, 196603667, 197158302, 197772514, 197804168,
    197804169, 199914552, 202745231, 205598215, 207641671, 221369011, 225151366, 238109641,
    275802219, 287299235, 289911373, 289959026, 313492860, 354332213, 355758666, 365056744,
    390600955, 391677784, 399333134, 399333135, 399333136, 412169597, 417007291, 448103774,
    453603987, 473589574, 473657978, 474204430, 477903107, 477903368, 478280129, 478464381,
    505534334, 519116903, 532823590, 543842713, 543843035, 543845743, 543848922, 593951761,
    625018638, 625018641, 625018643, 631673591, 643892533, 647018702, 655092289, 656733526,
    671796525, 674077298, 674962898, 675242539, 675242562, 675275514, 675275516, 675285452,
    675285732, 675288306, 675290125, 675297504, 675297954, 675302536, 675302537, 675312224,
    675312228, 675312232, 675312233, 675318056, 675318057, 675319188, 675319418, 675324013,
    675443514, 675473775, 675473777, 675478050, 675478052, 675478314, 675481181, 675481182,
    675484790, 675486046, 675489761, 675518886, 675540191, 675540193, 675540194, 675546306,
    675556835, 676002071, 676004115, 676016294, 676027981, 676028775, 676030870, 676030872,
    676035675, 676044238, 676051095, 676051096, 676058819, 676058823, 676058824, 676058826,
    676058830, 676058832, 676058836, 676061674, 676066914, 676073903, 676076681, 676076686,
    676076694, 676080627, 676086124, 676090833, 676107888, 676127249, 676259254, 676259263,
    676282375, 676282823, 676289828, 676289829, 676289832, 676311977, 676311979, 676379849,
    676385934, 676385935, 676386555, 676414346, 676415908, 676546702, 676547073, 676549787,
    676549795, 676602680, 676609958, 676640925, 676656295, 676671125, 676859264, 676885849,
    676885851, 676923528, 676923529, 677084946, 677091242, 677092260, 677092261, 677675160,
    677695986, 677704017, 677704023, 677713924, 677746697, 677897869, 677911257, 677914212,
    677918495, 677918496, 677918699, 677919949, 677939983, 678736474, 679327483, 679327484,
    679333447, 679497374, 679513719, 679813345, 679813346, 679813347, 679813348, 679813349,
    679844165, 679845347, 679846006, 679846706, 679869916, 679869917, 679869919, 679869923,
    679869926, 679869929, 680381442, 680913995, 681192586, 681195083, 681255846, 700929590,
    721794451, 721905909, 721905910, 721905912, 724341158, 724361468, 725210330, 725318805,
    725329128, 725344903, 725366167, 725366168, 725366170, 725371442, 751976832, 777346029,
    779973176, 839469582, 839469584, 839469599, 839469608, 839469612, 839469613, 839469614,
    865422480, 865422481, 871350131, 897589548, 917939159, 927066163, 956493438, 956493439,
    984713509, 984713510, 984713513, 1016736533, 1036063033, 1053996705, 1069351250, 1075542233,
    1092899012, 1105781490, 1109041845, 1112589178, 1112589181, 1113041826, 1116941723, 1116941740,
    1117492427, 1117775387, 1119821432, 1120011901, 1122507209, 1166126133, 1181137206, 1184202370,
    1184202372, 1184266802, 1184323926, 1184506306, 1184785076, 1184813595, 1185156043, 1191408501,
    1191501596, 1191501600, 1191501610, 1197530085, 1206277214, 1212704526, 1227482936, 1231180438,
    1239469342, 1239469344, 1239469345, 1273368376, 1274005388, 1280555197, 1281441165, 1282721588,
    1288995639, 1311668223, 1314674289, 1321420155, 1335891575, 1335891578, 1365798851, 1426682761,
    1426682763, 1426682765, 1507565445, 1510507011, 1514379100, 1525295916
];
fn listed(ids: &[i64], id: i64) -> bool { ids.binary_search(&id).is_ok() }
fn flat(roads: &Roads, r: RoadId, at_start: bool) -> bool {
    let road = &roads.roads[r];
    let s = if at_start { road.segments.first() } else { road.segments.last() };
    s.is_some_and(|s| !roads.segs[*s].elevated) && !road.tunnel && !road.bridge
}
/// Past MOST, half of the step would reach into the path of the outer lane.
const STEP: f64 = 0.15; const SPREAD: f64 = 5.5; const MOST: f64 = 0.85;
pub(super) fn tapers(roads: &mut Roads) {
    for r in 0..roads.roads.len() {
        let eases = ends(roads, r);
        if eases[0].len() + eases[1].len() > 0 { roads.roads[r].kerbs = Some(Box::new(eases)) }
    }
}
fn ends(roads: &Roads, r: RoadId) -> [Vec<Ease>; 2] {
    let mut kerbs = [vec![], vec![]];
    let road = &roads.roads[r];
    let spoilt = |q: &Road| listed(&TIGHT, q.id) || listed(&KEPT, q.id) || q.idx >= 10;
    if road.idx < 2 || road.segments.is_empty() || spoilt(road) { return kerbs }
    for at_start in [true, false] {
        let n = roads.pos(lanes::node_at(roads, r, at_start));
        if !inside(n.x, n.z, 0.) || own(n) || !flat(roads, r, at_start) { continue }
        if let Some(parted) = lanes::part(roads, r, at_start) {
            let by = parted.half - road.width / 2.;
            // The outer kerb runs straight on from the street that parts.
            if by > STEP {
                kerbs[parted.right as usize].push(Ease { at_start, by, length: parted.length.min(road.length), plain: true });
            }
            continue;
        }
        let Some(j) = lanes::join(roads, r, at_start) else { continue };
        let other = &roads.roads[j.road];
        let there = j.flip == at_start;
        if j.road == r || spoilt(other) || !flat(roads, j.road, there) || lanes::part(roads, j.road, there).is_some() { continue }
        let step = (other.width - road.width) / 2.;
        if step.abs() < STEP || step.abs() / 2. > MOST { continue }
        // A short piece that changes width at both ends shares its length.
        let both = lanes::join(roads, r, !at_start)
            .is_some_and(|far| (roads.roads[far.road].width - road.width).abs() > STEP * 2.);
        let length = (step.abs() * SPREAD).min(road.length * if both { 0.5 } else { 1. });
        for side in &mut kerbs { side.push(Ease { at_start, by: step / 2., length, plain: false }) }
    }
    kerbs
}
/// How far a kerb stands outside (or inside) the plain width of its way, on the
/// left (0) or right (1).
pub fn kerb_at(r: &Road, side: usize, d: f64) -> f64 {
    let Some(kerbs) = &r.kerbs else { return 0. };
    let mut o = 0.;
    for e in &kerbs[side] {
        let t = 1. - (if e.at_start { d } else { r.length - d }) / e.length;
        if t > 0. { o += e.by * (if e.plain { t } else { t * t }).min(1.) }
    }
    o
}
/// The same for a point beside a segment.
pub fn widened(roads: &Roads, s: SegId, x: f64, z: f64) -> f64 {
    let (r, q) = (roads.road(s), &roads.segs[s]);
    if r.kerbs.is_none() { return 0. }
    kerb_at(r, ((z - q.az) * q.dx - (x - q.ax) * q.dz > 0.) as usize, q.along + closest_t(q, x, z) * q.length)
}
