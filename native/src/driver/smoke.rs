//! Smoke in the cabin: the thread that rises from the cigarette, the breath
//! he blows toward the window, and the ash he flicks out of it. The thread and
//! its timing are those of src/driver/smoke.ts, the breath flies as in
//! src/driver/exhale.ts. `smoke.wesl` draws all of it in two small draws, the
//! breath as one cloud instead of the web game's fifty overlapping discs.
use super::{FRAME, smooth};
use crate::{gloss::Sheen, sky::Mood};
use bevy::{
    asset::RenderAssetUsages,
    image::{ImageAddressMode, ImageFilterMode, ImageSampler, ImageSamplerDescriptor},
    mesh::{Indices, MeshVertexBufferLayoutRef, PrimitiveTopology},
    pbr::{MaterialPipeline, MaterialPipelineKey},
    prelude::*,
    render::{
        render_resource::{AsBindGroup, CompareFunction, Extent3d, Face, RenderPipelineDescriptor, SpecializedMeshPipelineError, TextureDimension, TextureFormat},
        storage::ShaderBuffer,
    },
    shader::ShaderRef,
};

const POINTS: usize = 38;
const LIFE: f32 = 1.27;
const STEP: f32 = LIFE / (POINTS - 1) as f32;
const KNOTS: usize = 10;
/// How long a breath can be seen. Strengths of the past lie this far apart.
const FADES: f32 = 1.9;
const BEAT: f32 = 1. / 30.;
const PAST: usize = 58;
const FLAKES: usize = 11;
/// What `smoke.wesl` reads behind the driver's own numbers.
pub const ROOM: usize = 8 + POINTS + 2 * KNOTS;

#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
#[bind_group_data(Draw)]
pub struct Smoke {
    /// The same buffer as the driver's, so nothing more is sent.
    #[storage(0, read_only)]
    pub frame: Handle<ShaderBuffer>,
    #[uniform(1)]
    pub sheen: Sheen,
    #[texture(2, dimension = "3d")]
    #[sampler(3)]
    pub curls: Handle<Image>,
    pub cloud: bool,
}
#[derive(Clone, Copy, PartialEq, Eq, Hash)]
#[repr(C)]
pub struct Draw { cloud: bool }
impl From<&Smoke> for Draw { fn from(s: &Smoke) -> Self { Draw { cloud: s.cloud } } }

impl Material for Smoke {
    fn vertex_shader() -> ShaderRef { "shaders/smoke.wesl".into() }
    fn fragment_shader() -> ShaderRef { "shaders/smoke.wesl".into() }
    fn alpha_mode(&self) -> AlphaMode { AlphaMode::Premultiplied }
    fn enable_prepass() -> bool { false }
    fn enable_shadows() -> bool { false }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        key: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        descriptor.vertex.buffers = vec![layout.0.get_layout(&[Mesh::ATTRIBUTE_POSITION.at_shader_location(0), Mesh::ATTRIBUTE_NORMAL.at_shader_location(1)])?];
        descriptor.primitive.cull_mode = None;
        if key.bind_group_data.cloud {
            // The far walls of a box round the cloud: the eye may be inside it.
            // The shader itself stops at whatever stands in the smoke.
            descriptor.primitive.cull_mode = Some(Face::Front);
            if let Some(depth) = &mut descriptor.depth_stencil { depth.depth_compare = Some(CompareFunction::Always) }
            descriptor.vertex.shader_defs.push("CLOUD".into());
            if let Some(f) = &mut descriptor.fragment { f.shader_defs.push("CLOUD".into()) }
        }
        Ok(())
    }
}

/// Wisps that repeat in all directions: folded sheets in red, a soft drift in green.
pub fn curls() -> Image {
    const N: usize = 48;
    let chance = |c: IVec3, n: i32, salt: u32| {
        let c = c.rem_euclid(IVec3::splat(n)).as_uvec3();
        let mut h = (c.x + c.y * 57 + c.z * 3251 + salt * 7919).wrapping_mul(0x9E37_79B1);
        h = (h ^ (h >> 15)).wrapping_mul(0x85EB_CA6B);
        ((h ^ (h >> 13)) >> 8) as f32 / (1 << 24) as f32
    };
    let noise = |p: Vec3, n: i32, salt: u32| {
        let p = p * n as f32;
        let (c, f) = (p.floor().as_ivec3(), p - p.floor());
        let f = f * f * (Vec3::splat(3.) - 2. * f);
        (0..8).map(|k| {
            let o = IVec3::new(k & 1, k >> 1 & 1, k >> 2);
            let w = o.as_vec3() * f + (1. - o.as_vec3()) * (1. - f);
            w.element_product() * chance(c + o, n, salt)
        }).sum::<f32>()
    };
    let data = (0..N * N * N).flat_map(|i| {
        let p = Vec3::new((i % N) as f32, (i / N % N) as f32, (i / N / N) as f32) / N as f32;
        let bend = Vec3::new(noise(p, 3, 1), noise(p, 3, 2), noise(p, 3, 3)) - 0.5;
        let q = p + bend * 0.32;
        // Where two values meet, a thin sheet: smoke lies in folds, not in lumps.
        let sheet = |n, salt| (1. - 5.5 * (noise(q, n, salt) - 0.5).abs()).max(0.);
        let red = 0.62 * sheet(4, 4) + 0.38 * sheet(8, 5);
        let green = 0.65 * noise(p, 4, 6) + 0.35 * noise(p, 8, 7);
        [(red.min(1.) * 255.) as u8, (green * 255.) as u8, 0, 255]
    }).collect();
    let size = Extent3d { width: N as u32, height: N as u32, depth_or_array_layers: N as u32 };
    let mut image = Image::new(size, TextureDimension::D3, data, TextureFormat::Rgba8Unorm, RenderAssetUsages::RENDER_WORLD);
    let (repeat, linear) = (ImageAddressMode::Repeat, ImageFilterMode::Linear);
    image.sampler = ImageSampler::Descriptor(ImageSamplerDescriptor {
        address_mode_u: repeat, address_mode_v: repeat, address_mode_w: repeat, mag_filter: linear, min_filter: linear, ..default()
    });
    image
}

fn shape(corners: Vec<[f32; 3]>, index: Vec<u32>) -> Mesh {
    // The place stays at nothing: the engine sorts by it, see `Plume::write`.
    Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, vec![[0f32; 3]; corners.len()])
        .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, corners)
        .with_inserted_indices(Indices::U32(index))
}
/// A band of two corners for each point, then the flakes of ash, 100 and up.
pub fn thread() -> Mesh {
    let mut corners: Vec<[f32; 3]> = (0..POINTS).flat_map(|i| [-1., 1.].map(|x| [i as f32, x, 0.])).collect();
    let mut index: Vec<u32> = (0..POINTS as u32 - 1).flat_map(|i| [0, 1, 2, 1, 3, 2].map(|k| i * 2 + k)).collect();
    for i in 0..FLAKES {
        let first = corners.len() as u32;
        corners.extend((0..5).map(|j| [(100 + i) as f32, j as f32, 1.]));
        index.extend([0, 1, 4, 1, 3, 4, 1, 2, 3].map(|k| first + k));
    }
    shape(corners, index)
}
pub fn cloud() -> Mesh {
    let corners = (0..8).map(|k| [(k & 1) as f32, (k >> 1 & 1) as f32, (k >> 2) as f32]).collect();
    let faces = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]];
    shape(corners, faces.iter().flat_map(|f| [f[0], f[1], f[2], f[0], f[2], f[3]]).collect())
}

/// The smoke as it drifts, in the car's frame.
pub struct Plume {
    points: [Vec3; POINTS],
    last: Vec3,
    lit: bool,
    pile: f32,
    clock: f32,
    strength: f32,
    fade: f32,
    /// How hard he blew, a beat ago, two beats ago, and so on.
    past: [f32; PAST],
    beat: f32,
    mouth: Vec3,
    wind: f32,
    window: f32,
    ash: Vec3,
    draft: f32,
    snapped: f32,
}
impl Default for Plume {
    fn default() -> Self {
        Self {
            points: [Vec3::ZERO; POINTS], last: Vec3::ZERO, lit: false, pile: 0., clock: 0., strength: 1., fade: 1., past: [0.; PAST], beat: 0.,
            mouth: Vec3::ZERO, wind: 0., window: 0., ash: Vec3::ZERO, draft: 0., snapped: -9.,
        }
    }
}
/// What the smoke needs to know of the driver.
pub struct Puffed { pub tip: Vec3, pub mouth: Vec3, pub inhale: f32, pub breath: f32, pub window: f32, pub shed: bool, pub speed: f32 }
impl Plume {
    pub fn update(&mut self, dt: f32, s: &Puffed) {
        if dt <= 0. { return }
        self.clock += dt;
        self.rise(dt, s.tip, s.speed);
        self.fade = 1. - 0.78 * s.inhale;
        self.beat += dt;
        while self.beat >= BEAT {
            self.beat -= BEAT;
            self.past.copy_within(..PAST - 1, 1);
            self.past[0] = s.breath;
        }
        (self.mouth, self.wind) = (s.mouth, (s.speed.abs() / 23.).min(1.));
        self.window += (s.window - self.window) * (1. - (-4. * dt).exp());
        if s.shed { (self.ash, self.draft, self.snapped) = (s.tip, s.speed.clamp(-8., 34.), self.clock) }
    }
    /// The thread: each new piece leaves the moving hand and drifts in the air
    /// that is already there.
    fn rise(&mut self, dt: f32, tip: Vec3, speed: f32) {
        if !self.lit || self.last.distance_squared(tip) > 0.017 {
            for (i, p) in self.points.iter_mut().enumerate() { *p = tip + Vec3::new(-0.026, 0.129, -0.018) * (i as f32 * STEP) }
            (self.lit, self.pile, self.last, self.strength) = (true, 0., tip, 0.01);
        }
        let mut t = dt;
        while t > 1e-6 {
            let d = (STEP - self.pile).min(t);
            t -= d;
            self.pile += d;
            for (i, p) in self.points.iter_mut().enumerate().skip(1) {
                let u = i as f32 / (POINTS - 1) as f32;
                let wave = self.clock - 1.4 * u;
                *p += d * Vec3::new(
                    -0.027 + (0.014 + 0.057 * u) * (wave * 4.1 + (p.y * 81.).sin()).sin() + 0.022 * (wave * 8.).sin(),
                    0.126 + 0.019 * (wave * 3.2).cos() + 0.023 * u,
                    -0.012 + 0.027 * (wave * 3.51).sin() + 0.0005 * speed,
                );
            }
            if self.pile >= STEP - 1e-6 {
                self.points.copy_within(1..POINTS - 1, 2);
                self.points[1] = self.last.lerp(tip, 1. - t / dt);
                self.pile -= STEP;
            }
        }
        let rate = self.last.distance(tip) / dt;
        let goal = 1. / (1. + rate * rate * 20.);
        self.strength += (goal - self.strength) * (1. - (-dt * if goal < self.strength { 39. } else { 5. }).exp());
        (self.points[0], self.last) = (tip, tip);
    }
    /// Where a breath is after so many seconds, and how wide it has become: a
    /// quick narrow jet, slowed by the air it takes along, then drawn to the window.
    fn blown(&self, age: f32) -> Vec4 {
        let (u, drag) = (age / 1.58, 1. - (-3.83 * age).exp());
        let flow = drag * 0.95;
        let x = -0.171 * (1. - (-2.08 * age).exp()) - 0.066 * age - 0.085 * self.window * u * u;
        // Once outside, the wind has it.
        let out = smooth(self.mouth.x + x, -0.66, -0.78);
        let at = self.mouth + Vec3::new(x, -0.182 * flow + 0.142 * age, -0.297 * flow + (0.075 + 1.1 * out) * age * self.wind);
        at.extend(0.009 + 0.052 * drag + 0.072 * u)
    }
    pub fn thick(&self) -> bool { self.past.iter().any(|s| *s > 0.002) }
    pub fn falling(&self) -> bool { self.clock - self.snapped < 0.88 }

    /// Fill the shader's numbers. `eye` is about where the camera is in the car's frame.
    /// Gives the place that the engine is to sort this by.
    pub fn write(&self, data: &mut [[f32; 4]], eye: Vec3, cabin: bool, mood: &Mood, dash: f32, heat: f32) -> Vec3 {
        let out = &mut data[FRAME - ROOM..];
        // In front of the panes from the seat, behind them from the street.
        let panes = Vec3::new(0., 1.1, 0.45);
        let sort = if cabin { eye } else { panes + (panes - eye).normalize_or_zero() * 0.3 };
        let sun = if mood.sun <= 0. { Vec3::ZERO } else if mood.sun < 20. { Vec3::new(2.6, 1.6, 0.85) } else { Vec3::new(1.7, 1.55, 1.3) } * (1. - 0.9 * mood.rain);
        let shown = self.strength * self.fade;
        let falling = if self.falling() { self.clock - self.snapped } else { -1. };
        out[0] = sort.extend(cabin as u32 as f32).to_array();
        // How much he moves past the street, and the night.
        out[1] = [(self.wind * 12.).min(1.), mood.night, 0., self.clock];
        out[2] = sun.extend(dash).to_array();
        out[3] = self.ash.extend(self.draft).to_array();
        out[4] = [falling, self.snapped % 64., heat, self.window];
        out[5] = self.points[0].extend(0.).to_array();
        for (i, p) in self.points.iter().enumerate() {
            // Thin where the hand tore it apart.
            let span = self.points[(i + 1).min(POINTS - 1)].distance(self.points[i.max(1) - 1]);
            out[8 + i] = p.extend(shown * ((0.026 - span) * 76.).clamp(0., 1.)).to_array();
        }
        let (mut low, mut high) = (Vec3::MAX, Vec3::MIN);
        for k in 0..KNOTS {
            // Closer together where the jet is fast.
            let u = k as f32 / (KNOTS - 1) as f32;
            let age = FADES * u * (0.35 + 0.65 * u);
            let p = self.blown(age);
            let back = (age - self.beat).max(0.) / BEAT;
            let (i, f) = (back as usize, back.fract());
            let blew = self.past[i.min(PAST - 1)] * (1. - f) + self.past[(i + 1).min(PAST - 1)] * f;
            // It thins as it widens, but less than it would if none of it were seen twice.
            let thick = blew * (1. - age / FADES).max(0.).powf(1.25) * (0.03 / (0.02 + p.w)).powf(0.95);
            out[8 + POINTS + 2 * k] = p.to_array();
            out[9 + POINTS + 2 * k] = [thick, age, 0., 0.];
            (low, high) = (low.min(p.truncate() - p.w * 1.25), high.max(p.truncate() + p.w * 1.25));
        }
        (out[6], out[7]) = (low.extend(0.).to_array(), high.extend(0.).to_array());
        sort
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn smoke_rises_from_the_tip_and_a_breath_leaves_by_the_window() {
        let mut p = Plume::default();
        let (tip, mouth) = (Vec3::new(-0.5, 0.82, -0.35), Vec3::new(-0.347, 1.047, 0.021));
        let mut s = Puffed { tip, mouth, inhale: 0., breath: 0., window: 1., shed: false, speed: 3. };
        for _ in 0..180 { p.update(1. / 60., &s) }
        assert!(p.points[0] == tip && (0.1..0.25).contains(&(p.points[POINTS - 1].y - tip.y)));
        assert!(!p.thick() && p.strength > 0.95);
        s.breath = 1.;
        for _ in 0..60 { p.update(1. / 60., &s) }
        assert!(p.thick() && p.blown(0.).truncate() == mouth);
        assert!(p.blown(FADES).x < -0.7, "{}", p.blown(FADES));
        s.breath = 0.;
        for _ in 0..130 { p.update(1. / 60., &s) }
        assert!(!p.thick());
        let mut data = vec![[0f32; 4]; FRAME];
        p.write(&mut data, Vec3::new(-0.344, 1.105, 0.232), true, &Mood::named("day"), 0., 1.);
        assert!(data.iter().flatten().all(|v| v.is_finite()));
    }
}
