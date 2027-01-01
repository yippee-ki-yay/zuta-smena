//! The rooms behind the glass of landmarks. The baked glass knows the place in
//! each pane only. Here the panes of one window, or of one shop front, are found
//! and get one room, so that it goes on behind the glazing bars.
use bevy::math::{Vec3, Vec4};
use std::collections::HashMap;

/// Numbers in the storage buffer for each pane, see `Pane` in `window.wesl`.
pub const SIZE: usize = 2;
/// Wider windows get a second room, in metres.
const HOME: f32 = 4.2;
const SHOP: f32 = 7.5;
const TALL: f32 = 4.7;
/// Shop fronts may reach over the first floor.
const HIGH: f32 = 7.;
/// Every site has this many codes of lighting, the rest of the number says
/// where its panes start. Mirrors `shade_landmark`.
pub const CODES: f32 = 128.;

/// Shops with a name over the door that says what they sell: place in the
/// world, how far around, and the picture in `TRADES` of `window.wesl`.
const KNOWN: [([f32; 2], f32, f32); 1] = [([792.5, 191.2], 6., 16.)];

#[derive(Clone, Copy)]
struct Pane {
    /// Left, bottom, right, top on the wall in metres, and the wall's distance.
    l: f32,
    b: f32,
    r: f32,
    t: f32,
    d: f32,
    out: Vec3,
    hash: u8,
}

fn find(link: &mut [usize], mut i: usize) -> usize {
    while link[i] != i {
        link[i] = link[link[i]];
        i = link[i];
    }
    i
}

/// For every corner the number of its pane, from 1, or 0. Adds `SIZE` records
/// for each pane to `book`. `data` holds the corners as `bake.mts` writes them.
pub fn survey(data: &[u8], vertices: usize, index: &[u32], origin: Vec3, book: &mut Vec<Vec4>) -> Vec<f32> {
    let float = |v: usize, o: usize| f32::from_le_bytes(data[v * 28 + o..][..4].try_into().unwrap());
    let mut link: Vec<usize> = (0..vertices).collect();
    for t in index.chunks_exact(3) {
        let a = find(&mut link, t[0] as usize);
        for v in &t[1..] {
            let b = find(&mut link, *v as usize);
            link[b] = a;
        }
    }
    let mut panes: Vec<Pane> = vec![];
    let mut number: HashMap<usize, usize> = HashMap::new();
    let mut of = vec![0.; vertices];
    let first = book.len() / SIZE;
    for v in 0..vertices {
        // Alpha 0: glass without single panes.
        if data[v * 28 + 19] == 0 { continue }
        let out = Vec3::from([12, 13, 14].map(|o| data[v * 28 + o] as i8 as f32 / 127.)).normalize_or_zero();
        let flat = out.with_y(0.).normalize_or_zero();
        let p = Vec3::new(float(v, 0), float(v, 4), float(v, 8));
        let (u, d) = (p.x * flat.z - p.z * flat.x, p.dot(flat));
        let root = find(&mut link, v);
        let k = *number.entry(root).or_insert_with(|| {
            panes.push(Pane { l: u, b: p.y, r: u, t: p.y, d, out: flat, hash: data[v * 28 + 19] });
            panes.len() - 1
        });
        let pane = &mut panes[k];
        (pane.l, pane.r, pane.b, pane.t) = (pane.l.min(u), pane.r.max(u), pane.b.min(p.y), pane.t.max(p.y));
        of[v] = (first + k + 1) as f32;
    }

    // Panes side by side, then those above one another, as in a tall shop front
    // with lights over the door.
    let mut whole = panes.clone();
    let mut link: Vec<usize> = (0..panes.len()).collect();
    let side = |p: &Pane| ((p.out.x * 24.).round() as i32, (p.out.z * 24.).round() as i32);
    let mut order: Vec<usize> = (0..panes.len()).collect();
    order.sort_by(|a, b| side(&panes[*a]).cmp(&side(&panes[*b])).then(panes[*a].l.total_cmp(&panes[*b].l)));
    for upward in [false, true] {
        for (n, &i) in order.iter().enumerate() {
            let p = panes[i];
            for &j in &order[n + 1..] {
                let q = panes[j];
                if side(&q) != side(&p) || q.l > p.r + 0.45 { break }
                if (q.d - p.d).abs() > 0.4 { continue }
                let over = p.t.min(q.t) - p.b.max(q.b);
                let along = p.r.min(q.r) - p.l.max(q.l);
                let low = p.b < 1.6;
                let joined = if upward {
                    along > 0.5 * (p.r - p.l).min(q.r - q.l) && over > -0.32 && over < 0.1
                } else {
                    over > 0.5 * (p.t - p.b).min(q.t - q.b) && along < 0.1 && -along < if low { 0.45 } else { 0.3 }
                };
                let (a, b) = (find(&mut link, i), find(&mut link, j));
                if !joined || a == b { continue }
                let (x, y) = (whole[a], whole[b]);
                let sum = Pane { l: x.l.min(y.l), r: x.r.max(y.r), b: x.b.min(y.b), t: x.t.max(y.t), ..x };
                if sum.r - sum.l > if low { SHOP } else { HOME } || sum.t - sum.b > if low { HIGH } else { TALL } { continue }
                whole[a] = sum;
                link[b] = a;
            }
        }
    }
    // At street level: nothing else below it in the same wall.
    let mut columns: HashMap<(i32, i32, i32), f32> = HashMap::new();
    let cells = |p: &Pane| (p.l / 1.5).floor() as i32..=(p.r / 1.5).floor() as i32;
    for p in &panes {
        for c in cells(p) {
            let low = columns.entry((side(p).0, side(p).1, c)).or_insert(f32::MAX);
            *low = low.min(p.b);
        }
    }
    for (k, p) in panes.iter().enumerate() {
        let w = whole[find(&mut link, k)];
        let low = cells(&w).all(|c| columns.get(&(side(&w).0, side(&w).1, c)).is_none_or(|b| *b > w.b - 0.6)) && w.b < 5.;
        let (wide, high) = (w.r - w.l, w.t - w.b);
        // A home, a shop, or a hall behind a glazed door.
        let mut kind = if !low || high < 1.75 { 0. } else if wide > 1.55 { 1. } else { 2. };
        let mid = (w.l + w.r) / 2.;
        let at = origin + Vec3::new(w.out.z, 0., -w.out.x) * mid + w.out * w.d;
        for (place, around, trade) in KNOWN {
            if kind == 1. && (at.x - place[0]).hypot(at.z - place[1]) < around { kind = 3. + trade }
        }
        // One room, one hash, whichever pane one looks through.
        let hash = (w.hash as f32 + 0.5) / 256.;
        book.push(Vec4::new(p.l - w.l, p.b - w.b, p.r - p.l, p.t - p.b));
        book.push(Vec4::new(wide, high, kind + hash, w.b));
    }
    of
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Two casements 8 cm apart, and a window of its own a metre on.
    #[test]
    fn casements_share_a_room() {
        let (mut data, mut index) = (vec![], vec![]);
        for (k, left) in [0f32, 0.78, 2.5].into_iter().enumerate() {
            for (x, y) in [(0f32, 0f32), (0.7, 0.), (0.7, 1.5), (0., 1.5)] {
                for v in [left + x, 6. + y, 2.] { data.extend(v.to_le_bytes()) }
                data.extend([0, 0, 127, 9, 10, 10, 10, 40 + k as u8]);
                for v in [x / 0.7, y / 1.5] { data.extend(v.to_le_bytes()) }
            }
            let n = k as u32 * 4;
            index.extend([n, n + 1, n + 2, n, n + 2, n + 3]);
        }
        let mut book = vec![];
        let of = survey(&data, 12, &index, Vec3::ZERO, &mut book);
        assert_eq!((of[0], of[4], of[8]), (1., 2., 3.));
        assert!((book[1].x - 1.48).abs() < 1e-3 && book[1] == book[3]);
        assert!((book[2].x - 0.78).abs() < 1e-3);
        assert!((book[5].x - 0.7).abs() < 1e-3 && book[5].z != book[3].z);
    }
}
