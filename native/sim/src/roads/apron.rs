//! Extra tarmac at the mouths of Slavija's radial streets. The same union as
//! the tile compiler, for kerb height, surface grip and placement.
use std::sync::LazyLock;
struct Apron { path: Vec<[f64; 2]>, min_x: f64, max_x: f64, min_z: f64, max_z: f64 }
static APRONS: LazyLock<Vec<Apron>> = LazyLock::new(|| {
    let polygons: Vec<Vec<[f64; 2]>> =
        serde_json::from_str(include_str!("../../data/slavija-aprons.json")).expect("data/slavija-aprons.json");
    polygons.into_iter().map(|path| {
        let ends = |k: usize| path.iter().fold((f64::INFINITY, f64::NEG_INFINITY), |(a, b), q| (a.min(q[k]), b.max(q[k])));
        let ((min_x, max_x), (min_z, max_z)) = (ends(0), ends(1));
        Apron { min_x, max_x, min_z, max_z, path }
    }).collect()
});
pub fn apron(x: f64, z: f64, pad: f64) -> bool {
    if x < 432. - pad || x > 564. + pad || z < 768. - pad || z > 902. + pad { return false }
    for Apron { path, min_x, max_x, min_z, max_z } in APRONS.iter() {
        if x < min_x - pad || x > max_x + pad || z < min_z - pad || z > max_z + pad { continue }
        let mut inside = false;
        let mut j = path.len() - 1;
        for i in 0..path.len() {
            let (a, c) = (path[i], path[j]);
            j = i;
            if (a[1] > z) != (c[1] > z) && x < a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) { inside = !inside }
            if pad != 0. {
                let (dx, dz) = (c[0] - a[0], c[1] - a[1]);
                let u = (((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)).min(1.).max(0.);
                if (x - a[0] - u * dx).powi(2) + (z - a[1] - u * dz).powi(2) < pad * pad { return true }
            }
        }
        if inside { return true }
    }
    false
}
