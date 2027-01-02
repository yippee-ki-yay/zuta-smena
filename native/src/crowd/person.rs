//! Who somebody is, beyond what the web game knows: age, face, haircut, and
//! what their clothes are made of. All from their seed, so nobody changes.
//! It follows the wardrobe in a person's row of the buffer.
use super::{Bones, pose::arm_x, CHEST, HIPS, L_BICEP, L_THIGH, R_BICEP, R_THIGH};
use bevy::math::{Affine3A, Mat3A, Vec3, Vec3A};
use zuta_sim::{figure::Look, look::{FABRICS, Fabric, linear}};

type Four = [f32; 4];
/// Entries of the wardrobe with those added here, as in crowd_data.wesl.
pub const WORN: usize = 68;
// New garments. The simplest body has its own shoes and hair.
pub const HOOD_UP: usize = 50;
const KERCHIEF: usize = 51;
const SMART: usize = 52;
const SMART_SOLE: usize = 53;
const PLAIN_SHOE: usize = 54;
const PLAIN_SOLE: usize = 55;
const PLAIN_HAIR: usize = 56;
const PLAIN_LONG: usize = 57;
// Traits.
pub const HAIRDO: usize = 58;
pub const AGE: usize = 59;
const FACE: usize = 60;
pub const IRIS: usize = 62;
const TOP_CLOTH: usize = 63;
const LEG_CLOTH: usize = 64;
pub const LEFT: usize = 65;
pub const RIGHT: usize = 66;
/// How wet the rain has got them, of what it could.
pub const WEATHER: usize = 67;
/// Garments from here on are haircuts.
pub const CUTS: usize = 64;
const BALD: u32 = 31;
// The haircuts of tools/street.mts.
const LONG: u32 = 0;
const BOB: u32 = 1;
const CURLS: u32 = 2;
const PIXIE: u32 = 3;
const BUN: u32 = 4;
const TAIL: u32 = 5;
const FRINGE: u32 = 6;
const SIDE: u32 = 8;
const CROP: u32 = 9;
const SWEPT: u32 = 10;
const WAVY: u32 = 11;
const RING: u32 = 12;
const THIN: u32 = 13;
const MOP: u32 = 14;

/// Always the same luck for the same seed and question.
fn luck(seed: f64, ask: u32) -> f32 {
    let mut h = (seed.to_bits() ^ (seed.to_bits() >> 32)) as u32 ^ ask.wrapping_mul(0x9e37_79b9);
    for k in [0x85eb_ca6b_u32, 0xc2b2_ae35] { h = (h ^ (h >> 15)).wrapping_mul(k) }
    ((h ^ (h >> 16)) >> 8) as f32 / 16_777_216.
}
fn mix(a: f32, b: f32, t: f32) -> f32 { a + (b - a) * t }
fn dye(hex: u32, scale: f32) -> Four {
    let [r, g, b] = linear(hex).map(|c| c as f32 * scale);
    [r, g, b, 1.]
}
fn grey([r, g, b, _]: Four) -> f32 { r * 0.3 + g * 0.55 + b * 0.15 }
/// A colour with less or more of its own.
fn pale(c: Four, k: f32) -> Four {
    let l = grey(c);
    [mix(l, c[0], k), mix(l, c[1], k), mix(l, c[2], k), c[3]]
}
fn pick<const N: usize, T: Copy>(list: [T; N], r: f32) -> T { list[((r * N as f32) as usize).min(N - 1)] }

/// Grandmothers' scarves, over the head.
pub fn scarfed(look: &Look) -> bool {
    look.female && look.colors[Fabric::Hat as usize * 4 + 3] <= 0. && years(look) > 0.6 && luck(look.seed, 6) < 0.34
}
/// The web game gives the old white hair.
fn white(hair: &[f32]) -> bool { hair[0].max(hair[1]).max(hair[2]) - hair[0].min(hair[1]).min(hair[2]) < 0.06 && grey([hair[0], hair[1], hair[2], 1.]) > 0.12 }
/// From 0 young to 1 old.
fn years(look: &Look) -> f32 {
    let ask = |k| luck(look.seed, k);
    if white(&look.colors[Fabric::Hair as usize * 4..]) { 0.72 + 0.28 * ask(1) } else if ask(1) < 0.16 { 0. } else { 0.08 + 0.62 * ask(2) * ask(2) }
}
/// Whether they can pull a hood up when it rains, and do.
pub fn hooded(look: &Look) -> bool { !scarfed(look) && luck(look.seed, 40) < 0.8 && (look.colors[Fabric::Hoodie as usize * 4 + 3] > 0. || coated(look)) }
/// Some padded jackets are rain jackets here.
fn coated(look: &Look) -> bool { look.colors[Fabric::Style as usize * 4 + 2] == 1. && luck(look.seed, 41) < 0.38 }

/// The whole wardrobe of someone. `own` is the taxi's rider, whose clothes and
/// hair are a matter of their story and stay as they are.
pub fn dress(look: &Look, own: bool, courier: bool, hood: bool) -> [Four; WORN] {
    use Fabric as F;
    let mut w = [[0f32; 4]; WORN];
    for (to, from) in w.iter_mut().zip(look.colors.chunks_exact(4)).take(FABRICS) { to.copy_from_slice(from) }
    let (seed, female) = (look.seed, look.female);
    let ask = |k: u32| luck(seed, k);
    let at = |f: Fabric| f as usize;

    let mut hair = w[at(F::Hair)];
    let (white, age) = (white(&hair), years(look));
    let (teen, old) = (age == 0., age > 0.6);
    let silver = if white || own { 0. } else if age > 0.34 { ((age - 0.3) * 2.2 * ask(3)).min(0.8) * if female { 0.35 } else { 1. } } else { 0. };
    if !own { hair = pale(hair, 0.86) }
    let style = w[at(F::Style)];

    // ---- hair ----
    let hat = w[at(F::Hat)][3] > 0.;
    let bald = w[at(F::Shape)][3] == 1.;
    let r = ask(4);
    let long = w[at(F::LongHair)];
    let mut cut = if own {
            // Nearest to what their fine body wears, for when they are farther off.
            if female { if long[3] > 0. { LONG } else if w[at(F::TiedHair)][3] > 0. { BUN } else { PIXIE } }
            else if bald { BALD } else if long[3] > 0. { SWEPT } else { SIDE }
        }
        else if courier { if bald { BALD } else if female { BOB } else { CROP } }
        else if female {
            if old { if r < 0.55 { PIXIE } else if r < 0.8 { BOB } else { BUN } }
            else if w[at(F::TiedHair)][3] > 0. { if r < 0.42 { BUN } else { TAIL } }
            else if hat { if r < 0.6 { LONG } else { BOB } }
            else if r < 0.34 { LONG } else if r < 0.52 { BOB } else if r < 0.72 { CURLS } else if r < 0.94 { FRINGE } else { PIXIE }
        }
        else if bald { if age > 0.4 || r < 0.35 { RING } else { BALD } }
        else if hat { if r < 0.5 { CROP } else { SIDE } }
        else if age > 0.38 && ask(5) < 0.45 { THIN }
        else if w[at(F::LongHair)][3] > 0. { if r < 0.42 { SWEPT } else if r < 0.72 { WAVY } else if teen { MOP } else { SIDE } }
        else if r < 0.42 { SIDE } else if r < 0.78 { CROP } else if r < 0.9 { WAVY } else { SWEPT };
    if courier { w[at(F::Shape)][3] = if bald { 1. } else { 2. } }
    let mut press = 0.;
    let mut far = hair;
    if !own && !courier {
        if scarfed(look) {
            w[KERCHIEF] = dye(pick([0x7d2f2c, 0x3b4a63, 0x6f6a5a, 0x4c3a30, 0x8a8577, 0x2f4a43, 0x5c2f4a], ask(7)), 0.9);
            (cut, press, far) = (BALD, 1., w[KERCHIEF]);
            w[at(F::Scarf)][3] = 0.;
        }
        if coated(look) {
            w[at(F::Style)][2] = 4.;
            w[at(F::Build)][2] = 0.011;
            if w[at(F::Hoodie)][3] <= 0. { w[at(F::Hoodie)] = w[at(F::Top)] }
            w[at(F::Collar)][3] = 0.;
            w[at(F::Scarf)][3] = 0.;
        }
        if hood && hooded(look) {
            w[HOOD_UP] = w[at(F::Hoodie)];
            far = w[HOOD_UP];
            for f in [F::Hoodie, F::Hat, F::Fold, F::Brim, F::Scarf, F::Collar] { w[at(f)][3] = 0. }
            (cut, press) = (if cut == BALD || cut == RING { cut } else if female { PIXIE } else { CROP }, 1.);
        }
        // A cuff covers the watch.
        if w[at(F::Sleeve)][3] > 0. { w[at(F::Band)][3] = 0. }
        if w[at(F::Glasses)][3] > 0. && (old || ask(8) < 0.55) { w[at(F::Lens)][3] = 0. }
        if female {
            w[at(F::Lips)] = if !teen && ask(9) < 0.42 { dye(pick([0x8e2a35, 0x9c3f4a, 0x7c3040, 0xa8555a], ask(10)), 1.) } else { dye(0x9a5a4c, 1.) };
        }
        // Most skins here are paler than paint from a tube.
        for f in [F::Skin, F::Nose] { w[at(f)] = pale(w[at(f)], 0.64) }
        // Faces as broad as those in the taxi, seen from farther off.
        w[at(F::Shape)][0] *= 1.045;
    }
    w[at(F::Hair)] = hair;
    for f in [F::LongHair, F::TiedHair, F::Beard] { if !own { let a = w[at(f)][3]; w[at(f)] = [hair[0], hair[1], hair[2], a] } }
    // A bride's veil passes for white hair from there.
    let shown = if own && long[3] > 0. { long } else { hair };
    w[HAIRDO] = [shown[0], shown[1], shown[2], cut as f32];
    w[PLAIN_HAIR] = [far[0], far[1], far[2], 1.];
    w[PLAIN_LONG] = [shown[0], shown[1], shown[2], ([LONG, BOB, CURLS, FRINGE].contains(&cut) && !courier || own && female && w[at(F::LongHair)][3] > 0.) as u8 as f32];
    let beard = if own || ask(11) < 0.5 { 1. } else if ask(12) < 0.45 { 2. } else { 3. };
    w[AGE] = [if own { age.min(0.35) } else { age }, beard, silver, female as u8 as f32];

    // ---- face ----
    let way = |k: u32| ask(k) * 2. - 1.;
    let k = if own { 0. } else { 1. };
    let child = teen as u8 as f32;
    w[FACE] = [way(20) - 0.7 * child, way(21) + if female { -0.25 } else { 0.1 }, way(22) - 0.6 * child, way(23) + 0.5 * child].map(|v| v * k);
    w[FACE + 1] = [way(24), way(25) + 0.5 * child, way(26) + if female { 0.3 } else { -0.2 }, way(27) * 0.8 + if female || teen { -0.4 } else { 0.4 * w[at(F::Build)][0] }].map(|v| v * k);
    const TONES: [u32; 6] = [0x4a2c1e, 0x52523c, 0x42596a, 0x5b3a26, 0x3c2419, 0x54666e];
    w[IRIS] = dye(TONES[(seed.abs() * 0.618_034).fract().mul_add(6., 0.) as usize % 6], 1.);
    w[IRIS][3] = 0.;

    // ---- cloth: layer of tools/cloth.mts, roughness, metal, relief ----
    let style = [style[0], style[1], w[at(F::Style)][2], style[3]];
    w[TOP_CLOTH] = if courier { [8., 0.5, 0., 0.3] } else { match style[2] as i32 {
        1 => [8., 0.44, 0., 0.3],
        2 => [4., 0.42, 0., 0.42],
        3 => [7., 0.95, 0., 0.42],
        4 => [8., 0.36, 0., 0.34],
        _ if style[0] == 3. => [3., 0.8, 0., 0.2],
        _ if style[1] == 2. => [2., 0.6, 0., 0.14],
        _ if w[at(F::Hoodie)][3] > 0. || w[HOOD_UP][3] > 0. || w[at(F::Sleeve)][3] <= 0. || style[3] > 0. => [2., 0.9, 0., 0.24],
        _ if ask(30) < 0.5 => [9., 0.93, 0., 0.55],
        _ => [2., 0.88, 0., 0.36],
    } };
    w[LEG_CLOTH] = match style[1] as i32 { 1 => [10., 0.86, 0., 0.36], 2 => [2., 0.62, 0., 0.12], _ if style[3] > 0. => [2., 0.8, 0., 0.1], _ => [3., 0.85, 0., 0.25] };

    // ---- shoes ----
    let (shoe, sole) = (w[at(F::Shoe)], w[at(F::Sole)]);
    (w[PLAIN_SHOE], w[PLAIN_SOLE]) = (shoe, sole);
    if sole[0] < 0.05 && shoe[3] > 0. && !own {
        (w[SMART], w[SMART_SOLE]) = (shoe, sole);
        (w[at(F::Shoe)][3], w[at(F::Sole)][3]) = (0., 0.);
    }
    w[LEFT][3] = 1.;
    w[RIGHT][3] = press;
    w
}

/// How far elbow, knee and hip are bent on the left and right, 0 straight to 1
/// at a right angle: folds gather there.
pub fn bent(bones: &Bones) -> [[f32; 3]; 2] {
    let bent = |a: usize, b: usize| (1. - bones[a].matrix3.y_axis.normalize_or_zero().dot(bones[b].matrix3.y_axis.normalize_or_zero())).clamp(0., 1.);
    [(L_BICEP, L_THIGH), (R_BICEP, R_THIGH)].map(|(arm, leg)| [bent(arm, arm + 1).max(0.3 * bent(CHEST, arm)), bent(leg, leg + 1), bent(HIPS, leg)])
}

/// The middle of a shaft in the closed fist of a close body, from the axis of
/// the arm inwards, as the fingers of tools/rider.mts roll up round it.
pub fn grip(female: bool) -> Vec3 {
    if female { Vec3::new(arm_x(true) - 0.0216, 0.784, -0.057) } else { Vec3::new(arm_x(false) - 0.0245, 0.776, -0.057) }
}
/// How far fingers close on a shaft, of what they can.
pub const ROUND: f32 = 0.67;

/// Hands of someone drawn finely: as they hang from the forearm or, in a
/// courier's gloves, closed round the bar. The left one first.
pub fn hands(bones: &Bones, female: bool, bar: bool) -> [Affine3A; 2] {
    [(-1f32, L_BICEP + 1), (1., R_BICEP + 1)].map(|(s, k)| {
        let arm = bones[k];
        if !bar { return arm }
        // Fingers forward and down, palm on the bar, thumb inwards.
        let turn = Mat3A::from_cols(Vec3A::new(0., 0.94, -0.35) * s, Vec3A::new(0., 0.35, 0.94), Vec3A::X * s);
        let hollow = grip(female) * Vec3::new(s, 1., 1.);
        let at = arm.transform_point3(Vec3::new(s * arm_x(female), 0.779, -0.066));
        Affine3A { matrix3: turn, translation: Vec3A::from(at) - turn * Vec3A::from(hollow) }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use zuta_sim::look::look;

    #[test]
    fn a_street_of_different_people() {
        let all: Vec<_> = (0..400).map(|s| { let l = look(s as f64 * 37. + 5.); (l.female, dress(&l, false, false, false)) }).collect();
        let mut cuts = [0; 32];
        for (female, w) in &all {
            let cut = w[HAIRDO][3] as usize;
            cuts[cut] += 1;
            assert!(cut == BALD as usize || (cut < 8) == *female);
            assert!(w.iter().flatten().all(|v| v.is_finite()));
        }
        // Every cut is worn by somebody, none by everybody.
        for k in [LONG, BOB, CURLS, PIXIE, BUN, TAIL, FRINGE, SIDE, CROP, SWEPT, WAVY, RING, THIN, MOP] { assert!((2..90).contains(&cuts[k as usize]), "{k}: {}", cuts[k as usize]) }
        let share = |f: &dyn Fn(&[Four; WORN]) -> bool| all.iter().filter(|a| f(&a.1)).count() as f32 / 400.;
        assert!((0.08..0.25).contains(&share(&|w| w[AGE][0] == 0.)) && (0.1..0.4).contains(&share(&|w| w[AGE][0] > 0.6)));
        // No two alike in face, age and hair.
        for (i, a) in all.iter().enumerate() { for b in &all[..i] { assert!(a.1[FACE] != b.1[FACE] || a.1[HAIRDO] != b.1[HAIRDO]) } }
    }
    #[test]
    fn a_fare_is_not_bald_from_afar() {
        for s in 0..400 {
            let l = look(s as f64 * 37. + 5.);
            let w = dress(&l, true, false, false);
            assert_eq!(w[HAIRDO][3] == BALD as f32, l.colors[Fabric::Shape as usize * 4 + 3] == 1.);
        }
    }
    #[test]
    fn the_same_person_again() {
        let l = look(77.);
        assert_eq!(dress(&l, false, false, false), dress(&l, false, false, false));
    }
}
