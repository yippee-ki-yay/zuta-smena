//! Trees close by. The web game builds a crown from some seventy sprays, each
//! as wide as a car. Here every spray becomes a handful of small ones, each at
//! its own tilt and depth, so that leaves have the size of leaves and the sky
//! shows between them, and a twig carries it.
use bevy::prelude::*;

/// The crowns made of round sprays. Curtains, fans and hedges stay as they are.
const ROUND: [usize; 9] = [0, 1, 8, 9, 10, 11, 12, 13, 15];
/// Small sprays for each large one, and their size next to it.
const SPLIT: u32 = 7;
const SMALL: f32 = 0.4;
/// A corner in a baked file.
const CORNER: usize = 28;

pub fn split(species: usize) -> bool {
    ROUND.contains(&species)
}

struct Corner { at: Vec3, normal: Vec3, kind: u8, color: [u8; 4], uv: Vec2 }
impl Corner {
    fn read(b: &[u8]) -> Self {
        let f = |o: usize| f32::from_le_bytes(b[o..o + 4].try_into().unwrap());
        let n = |o: usize| b[o] as i8 as f32 / 127.;
        Self { at: vec3(f(0), f(4), f(8)), normal: vec3(n(12), n(13), n(14)), kind: b[15], color: b[16..20].try_into().unwrap(), uv: vec2(f(20), f(24)) }
    }
    fn write(&self, out: &mut Vec<u8>) {
        let n = (self.normal.normalize_or(Vec3::Y) * 127.).round();
        for v in self.at.to_array() { out.extend(v.to_le_bytes()) }
        out.extend([n.x as i8 as u8, n.y as i8 as u8, n.z as i8 as u8, self.kind]);
        out.extend(self.color);
        for v in self.uv.to_array() { out.extend(v.to_le_bytes()) }
    }
}

/// Corners and index of the finer crown, in the layout of the baked files.
pub fn finer(corners: &[u8], index: &[u32]) -> (Vec<u8>, Vec<u32>) {
    let old: Vec<_> = corners.chunks_exact(CORNER).map(Corner::read).collect();
    let (mut out, mut list) = (vec![], vec![]);
    let mut seed = 0x9E37_79B9u32;
    let mut luck = move || {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        seed as f32 / u32::MAX as f32
    };
    let bark = old.iter().filter(|c| c.kind == 1).fold(Rect::EMPTY, |r, c| r.union_point(c.uv));
    let quad = |out: &mut Vec<u8>, list: &mut Vec<u32>, four: [Corner; 4]| {
        let k = (out.len() / CORNER) as u32;
        four.iter().for_each(|c| c.write(out));
        list.extend([0, 1, 2, 0, 2, 3].map(|i| k + i));
    };
    let mut i = 0;
    while i < index.len() {
        let k = index[i];
        // Six numbers in this order are a spray, see `spray` in trees-mesh.ts.
        let spray = index.get(i..i + 6).is_some_and(|q| *q == [k, k + 1, k + 2, k, k + 2, k + 3]) && old[k as usize].kind != 1;
        if !spray {
            for &v in &index[i..i + 3] {
                list.push((out.len() / CORNER) as u32);
                old[v as usize].write(&mut out);
            }
            i += 3;
            continue;
        }
        i += 6;
        let [a, b, c, d] = std::array::from_fn(|j| &old[k as usize + j]);
        let middle = (a.at + c.at) / 2.;
        let (u, v) = ((b.at - a.at) / 2., (d.at - a.at) / 2.);
        let out_of = {
            let n = u.cross(v).normalize_or(Vec3::Y);
            if n.dot(a.normal + c.normal) < 0. { -n } else { n }
        };
        let size = u.length();
        // Some boughs reach out, others are drawn in: bays of sky between them.
        let bough = 0.75 + 0.6 * luck();
        let push = (luck() - 0.45) * 0.9;
        let turned = luck() * std::f32::consts::TAU;
        for j in 0..SPLIT {
            // Spread like the seeds of a sunflower.
            let far = ((j as f32 + 0.4) / SPLIT as f32).sqrt() * bough;
            let (s, t) = (turned + j as f32 * 2.399_963).sin_cos();
            let (s, t) = (s * far, t * far);
            let deep = luck();
            let at = middle + u * s + v * t + out_of * size * (0.3 + push - 0.85 * deep - 0.25 * far * far);
            // Leaves hang off the twig every way, but mostly face outward.
            let lean = Quat::from_scaled_axis((u * (luck() - 0.5) + v * (luck() - 0.5)) / size * 2.3);
            let roll = Quat::from_axis_angle(out_of, (luck() - 0.5) * 2.6);
            let grown = SMALL * (0.75 + 0.6 * luck());
            let (x, y) = (lean * roll * u * grown, lean * roll * v * grown);
            let mirror = if luck() < 0.5 { [b, a, d, c] } else { [a, b, c, d] };
            let normal = |p: f32, q: f32| {
                let (p, q) = ((p * 0.5 + 0.5).clamp(0., 1.), (q * 0.5 + 0.5).clamp(0., 1.));
                a.normal.lerp(b.normal, p).lerp(d.normal.lerp(c.normal, p), q)
            };
            // What lies deeper in the crown gets less of the sky.
            let shade = 1.12 - 0.42 * deep;
            let under = 1. - 0.1 * (1. - t);
            quad(&mut out, &mut list, std::array::from_fn(|n| {
                let (p, q) = ([-1., 1., 1., -1.][n], [-1., -1., 1., 1.][n]);
                let color = c.color.map(|v| (v as f32 * shade * under).min(255.) as u8);
                Corner { at: at + x * p + y * q, normal: normal(s + p * SMALL, t + q * SMALL), kind: a.kind, color: [color[0], color[1], color[2], c.color[3]], uv: mirror[n].uv }
            }));
        }
        // The twig, from the heart of the crown.
        if !bark.is_empty() {
            let root = middle * vec3(0.3, 1., 0.3) - Vec3::Y * size * 0.9;
            let across = (middle - root).cross(Vec3::Y).normalize_or(Vec3::X);
            let place = [(root, -0.0034, bark.min.x, bark.min.y), (root, 0.0034, bark.max.x, bark.min.y), (middle, 0.001, bark.max.x, bark.max.y), (middle, -0.001, bark.min.x, bark.max.y)];
            quad(&mut out, &mut list, place.map(|(p, w, s, t)| Corner { at: p + across * w, normal: across.cross(middle - root) + Vec3::Y * 0.2, kind: 1, color: [165, 165, 165, 255], uv: vec2(s, t) }));
        }
    }
    (out, list)
}

/// Metres of a tree one unit high that a whole number stands for. sway.wesl has it too.
const SPAN: f32 = 0.7;
/// Willows hang, birches and spruces droop, the rest stand up. 1 hedges and bushes,
/// 2 willows, 3 what is slender and gives more; wind.wesl has the same.
pub fn nature(species: usize) -> u32 {
    match species {
        7 | 8 => 1,
        4 => 2,
        2 | 3 | 14 => 3,
        _ => 0,
    }
}

/// For the wind: how far each corner is from the twig of its spray, and the
/// spray's own number, below zero when it hangs. Bark and hulls have none.
pub fn twigs(corners: &[u8], index: &[u32], species: usize) -> Vec<[i16; 4]> {
    let all: Vec<_> = corners.chunks_exact(CORNER).map(Corner::read).collect();
    let mut out = vec![[0; 4]; all.len()];
    // Where up the picture the twig comes in, and how far a corner may swing. The
    // large sprays of far trees would sweep like sails.
    let (up, hangs, most) = match species {
        4 => (1., true, 1.),
        3 | 6 => (1., true, 0.2),
        2 | 7 | 8 | 14 => (0., false, 0.2),
        _ => (0.35, false, 0.2),
    };
    let (mut i, mut seed) = (0, 0u32);
    while i < index.len() {
        let k = index[i];
        let spray = index.get(i..i + 6).is_some_and(|q| *q == [k, k + 1, k + 2, k, k + 2, k + 3]) && all[k as usize].kind != 1;
        if !spray {
            i += 3;
            continue;
        }
        i += 6;
        let four = &all[k as usize..k as usize + 4];
        // Spread so that neighbours differ.
        seed = seed.wrapping_add(0x9E37_79B9);
        let own = 0.02 + 0.96 * (seed >> 8) as f32 / (1 << 24) as f32;
        let twig = ((four[0].at + four[1].at) / 2.).lerp((four[2].at + four[3].at) / 2., up);
        let far = four.iter().map(|c| c.at.distance(twig)).fold(0., f32::max);
        let less = (most / far.max(1e-3)).min(1.) / SPAN;
        for (c, out) in four.iter().zip(&mut out[k as usize..]) {
            let arm = (c.at - twig) * less;
            *out = arm.extend(if hangs { -own } else { own }).to_array().map(|v| (v.clamp(-1., 1.) * 32767.).round() as i16);
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_spray_has_its_twig_and_bark_has_none() {
        let mut raw = vec![];
        for (x, y) in [(-0.1, 0.5), (0.1, 0.5), (0.1, 0.7), (-0.1, 0.7)] {
            Corner { at: vec3(x, y, 0.1), normal: Vec3::Z, kind: 0, color: [255; 4], uv: vec2(x, y) }.write(&mut raw);
        }
        for x in 0..3 {
            Corner { at: vec3(x as f32, 0., 0.), normal: Vec3::Y, kind: 1, color: [255; 4], uv: Vec2::ZERO }.write(&mut raw);
        }
        let index = [0, 1, 2, 0, 2, 3, 4, 5, 6];
        for species in 0..16 {
            let all = twigs(&raw, &index, species);
            assert!(all[4..].iter().all(|t| *t == [0; 4]));
            let hinge = |k: usize| Corner::read(&raw[k * CORNER..]).at - Vec3::from([0, 1, 2].map(|n| all[k][n] as f32 / 32767.)) * SPAN;
            let small = all[..4].iter().all(|t| t[3] == all[0][3] && t[3] != 0);
            assert!(small, "one number for the whole spray");
            // No arm is longer than it may be here, so all four know the same twig.
            if species != 3 && species != 6 && ![2, 7, 8, 14].contains(&species) {
                assert!((1..4).all(|k| hinge(k).distance(hinge(0)) < 1e-4), "{species}");
            }
        }
    }
    #[test]
    fn a_spray_becomes_small_ones_and_bark_stays() {
        let mut raw = vec![];
        for (x, y) in [(-1., -1.), (1., -1.), (1., 1.), (-1., 1.)] {
            Corner { at: vec3(x, y, 2.), normal: Vec3::Z, kind: 0, color: [255; 4], uv: vec2(x, y) }.write(&mut raw);
        }
        for x in 0..3 {
            Corner { at: vec3(x as f32, 0., 0.), normal: Vec3::Y, kind: 1, color: [255; 4], uv: vec2(x as f32, x as f32) }.write(&mut raw);
        }
        let (out, list) = finer(&raw, &[0, 1, 2, 0, 2, 3, 4, 5, 6]);
        let sprays = SPLIT as usize + 1;
        assert_eq!((out.len() / CORNER, list.len()), (sprays * 4 + 3, sprays * 6 + 3));
        for c in out.chunks_exact(CORNER).map(Corner::read) {
            assert!(c.at.is_finite() && c.at.length() < 4.);
        }
    }
}
