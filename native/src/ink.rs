//! Small pictures drawn in code: the pins over the stops, turn arrows, stars.
use bevy::{
    asset::RenderAssetUsages,
    prelude::*,
    render::render_resource::{Extent3d, TextureDimension, TextureFormat},
};

pub const INK: [u8; 3] = [17, 25, 37];
pub const SUN: [u8; 3] = [255, 202, 54];
pub const MINT: [u8; 3] = [112, 237, 190];

/// Shapes laid over each other, each a distance to its edge and a colour.
#[derive(Default)]
pub struct Sheet(Vec<(Box<dyn Fn(Vec2) -> f32>, [u8; 3])>);
impl Sheet {
    pub fn shape(mut self, color: [u8; 3], edge: impl Fn(Vec2) -> f32 + 'static) -> Self { self.0.push((Box::new(edge), color)); self }
    pub fn disc(self, color: [u8; 3], x: f32, y: f32, r: f32) -> Self { self.shape(color, move |p| p.distance(vec2(x, y)) - r) }
    /// A line through these points with round ends.
    pub fn stroke(self, color: [u8; 3], width: f32, points: &[[f32; 2]]) -> Self {
        let points: Vec<Vec2> = points.iter().map(|p| Vec2::from(*p)).collect();
        self.shape(color, move |p| points.windows(2).map(|w| {
            let (a, d) = (w[0], w[1] - w[0]);
            p.distance(a + d * ((p - a).dot(d) / d.length_squared()).clamp(0., 1.))
        }).fold(f32::INFINITY, f32::min) - width / 2.)
    }
    pub fn plate(self, color: [u8; 3], x: f32, y: f32, w: f32, h: f32, r: f32) -> Self {
        self.shape(color, move |p| {
            let q = (p - vec2(x + w / 2., y + h / 2.)).abs() - vec2(w / 2. - r, h / 2. - r);
            q.max(Vec2::ZERO).length() + q.x.max(q.y).min(0.) - r
        })
    }
    /// Straight edges, corners in order.
    pub fn polygon(self, color: [u8; 3], corners: &[[f32; 2]]) -> Self {
        let c: Vec<Vec2> = corners.iter().map(|p| Vec2::from(*p)).collect();
        self.shape(color, move |p| {
            let (mut d, mut inside) = (f32::INFINITY, false);
            for (i, a) in c.iter().enumerate() {
                let (a, b) = (*a, c[(i + 1) % c.len()]);
                let e = b - a;
                d = d.min(p.distance(a + e * ((p - a).dot(e) / e.length_squared()).clamp(0., 1.)));
                if (a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x { inside = !inside }
            }
            if inside { -d } else { d }
        })
    }
    /// `size` is what the coordinates count to, `scale` the pixels for each of them.
    pub fn print(self, size: UVec2, scale: f32) -> Image {
        let to = (size.as_vec2() * scale).as_uvec2();
        let mut data = Vec::with_capacity((to.x * to.y * 4) as usize);
        for y in 0..to.y {
            for x in 0..to.x {
                let p = (vec2(x as f32, y as f32) + 0.5) / scale;
                let (mut c, mut a) = (Vec3::ZERO, 0f32);
                for (edge, color) in &self.0 {
                    let k = (0.5 - edge(p) * scale).clamp(0., 1.);
                    let over = k + a * (1. - k);
                    if k > 0. { c = (Vec3::from(color.map(|v| v as f32)) * k + c * a * (1. - k)) / over }
                    a = over;
                }
                data.extend([c.x as u8, c.y as u8, c.z as u8, (a * 255.) as u8]);
            }
        }
        Image::new(Extent3d { width: to.x, height: to.y, depth_or_array_layers: 1 }, TextureDimension::D2, data, TextureFormat::Rgba8UnormSrgb, RenderAssetUsages::RENDER_WORLD)
    }
}
