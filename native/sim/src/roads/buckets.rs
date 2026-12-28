use std::collections::HashMap;
use std::hash::{BuildHasherDefault, Hasher};

/// Keys here are small integers. One multiplication spreads them well enough.
#[derive(Default)]
pub struct Spread(u64);
impl Hasher for Spread {
    fn finish(&self) -> u64 { self.0 }
    fn write(&mut self, bytes: &[u8]) { for b in bytes { self.write_u64(*b as u64) } }
    fn write_i64(&mut self, v: i64) { self.write_u64(v as u64) }
    fn write_u64(&mut self, v: u64) {
        let h = (self.0 ^ v).wrapping_mul(0x9E37_79B9_7F4A_7C15);
        self.0 = h ^ (h >> 32);
    }
}
pub type FastMap<V> = HashMap<i64, V, BuildHasherDefault<Spread>>;

/// A sparse uniform grid avoids an all-city scan in physics, navigation and crowd updates.
#[derive(Clone, Debug)]
pub struct Buckets<T> { cells: FastMap<Vec<T>>, pub size: f64 }

impl<T: Copy + PartialEq> Buckets<T> {
    pub fn new(size: f64) -> Self { Buckets { cells: FastMap::default(), size } }
    fn range(&self, x: f64, z: f64, u: f64, v: f64, margin: f64) -> [i64; 4] {
        let s = self.size;
        [((x.min(u) - margin) / s).floor() as i64, ((x.max(u) + margin) / s).floor() as i64,
         ((z.min(v) - margin) / s).floor() as i64, ((z.max(v) + margin) / s).floor() as i64]
    }
    pub fn insert(&mut self, item: T, x: f64, z: f64, u: f64, v: f64, margin: f64) {
        let [a, b, c, d] = self.range(x, z, u, v, margin);
        for i in a..=b { for j in c..=d { self.cells.entry(i * 131072 + j).or_default().push(item) } }
    }
    /// Takes the extent that the item was inserted with, instead of a scan of every cell.
    pub fn remove(&mut self, item: T, x: f64, z: f64, u: f64, v: f64, margin: f64) {
        let [a, b, c, d] = self.range(x, z, u, v, margin);
        for i in a..=b { for j in c..=d {
            if let Some(cell) = self.cells.get_mut(&(i * 131072 + j))
                && let Some(k) = cell.iter().position(|q| *q == item) { cell.remove(k); }
        } }
    }
    pub fn at(&self, x: f64, z: f64) -> &[T] {
        let k = (x / self.size).floor() as i64 * 131072 + (z / self.size).floor() as i64;
        self.cells.get(&k).map_or(&[], |c| c)
    }
    /// Every item near a point in the order of the cells. One that spans several cells comes
    /// up once for each.
    pub fn around(&self, x: f64, z: f64, r: f64) -> impl Iterator<Item = T> + '_ {
        let [a, b, c, d] = self.range(x, z, x, z, r);
        (a..=b).flat_map(move |i| (c..=d).flat_map(move |j|
            self.cells.get(&(i * 131072 + j)).into_iter().flatten().copied()))
    }
    /// The same without repeats, in the order first met.
    pub fn within(&self, x: f64, z: f64, r: f64) -> Vec<T> where T: Eq + std::hash::Hash {
        let mut seen = std::collections::HashSet::new();
        self.around(x, z, r).filter(|q| seen.insert(*q)).collect()
    }
}
