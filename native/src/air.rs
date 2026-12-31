//! Everything between the eye and the street: clouds, shafts of sun through
//! the trees, haze around the lamps and the beams of the taxi. One pass at half
//! the size of the picture, see `air.wesl`. And the grading that comes last.
use crate::{drive::Beam, sky::{Eye, Mood, Quality}};
use bevy::{
    asset::RenderAssetUsages,
    core_pipeline::{Core3d, Core3dSystems, FullscreenShader, core_3d::{main_opaque_pass_3d, main_transparent_pass_3d}},
    image::{ImageAddressMode, ImageFilterMode, ImageSampler, ImageSamplerDescriptor},
    pbr::{MeshPipelineSystems, MeshPipelineViewLayoutKey, MeshPipelineViewLayouts, MeshViewBindGroup, ViewKeyCache},
    prelude::*,
    render::{
        Render, RenderApp, RenderStartup, RenderSystems,
        camera::ExtractedCamera,
        extract_component::{ExtractComponent, ExtractComponentPlugin},
        extract_resource::{ExtractResource, ExtractResourcePlugin},
        render_asset::RenderAssets,
        render_resource::{
            BindGroupEntries, BindGroupLayoutDescriptor, BindGroupLayoutEntries, CachedRenderPipelineId, ColorTargetState, ColorWrites, Extent3d,
            FragmentState, Operations, PipelineCache, RenderPassColorAttachment, RenderPassDescriptor, RenderPipelineDescriptor,
            SamplerBindingType, ShaderStages, ShaderType, SpecializedRenderPipeline, SpecializedRenderPipelines, TextureDescriptor,
            TextureDimension, TextureFormat, TextureSampleType, TextureUsages, UniformBuffer,
            binding_types::{sampler, texture_2d, texture_3d, uniform_buffer},
        },
        renderer::{RenderContext, RenderDevice, RenderQueue, ViewQuery},
        texture::{CachedTexture, GpuImage, TextureCache},
        view::{ColorGrading, ColorGradingGlobal, ExtractedView, ViewTarget},
    },
};

pub const LAMPS: usize = 24;
/// Mirrors `Air` in `air.wesl`. Colours are as they appear in the picture.
#[derive(Resource, ExtractResource, ShaderType, Clone)]
#[extract_app(RenderApp)]
pub struct Air {
    /// Toward the light that shapes the clouds.
    pub sun: Vec4,
    /// Haze in the sun, and how thick it is. No shafts without shadows of the sun.
    pub shaft: Vec4,
    /// Clouds in the sun, and how much of the sky they cover.
    pub lit: Vec4,
    /// Clouds in the shade, and how far the wind has taken them.
    pub shade: Vec4,
    /// The glow of a city on the night sky, and how much of it.
    pub veil: Vec4,
    /// The headlights: place and strength, direction.
    pub beam: Vec4,
    pub ahead: Vec4,
    /// Contrast, grey that it leaves alone, colour left in deep shade.
    pub curve: Vec4,
    /// Lamps in the list, steps through the haze, steps through the clouds.
    pub count: Vec4,
    /// Place and reach, then colour.
    pub lamps: [Vec4; LAMPS * 2],
}
impl Default for Air {
    fn default() -> Self {
        let o = Vec4::ZERO;
        Air { sun: Vec4::Y, shaft: o, lit: o, shade: o, veil: o, beam: o, ahead: o, curve: o, count: o, lamps: [o; LAMPS * 2] }
    }
}
/// What a lamp of so many candela leaves in the picture for each metre of haze.
pub fn haze(mood: &Mood) -> f32 {
    let thick = 0.0009 + 0.0006 * mood.rain;
    thick / (4. * std::f32::consts::PI) / (1.2 * mood.ev.exp2())
}
#[derive(Resource, ExtractResource, Clone)]
#[extract_app(RenderApp)]
struct Billows(Handle<Image>);

pub struct AirPlugin;
impl Plugin for AirPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Air>()
            .add_plugins((ExtractComponentPlugin::<Outdoors>::default(), ExtractResourcePlugin::<Air>::default(), ExtractResourcePlugin::<Billows>::default()))
            .add_systems(Startup, billow)
            .add_systems(Update, (tint, blow).chain().after(crate::sky::follow_mood));
        app.sub_app_mut(RenderApp)
            .init_resource::<SpecializedRenderPipelines<Pipes>>()
            .add_systems(RenderStartup, setup.after(MeshPipelineSystems))
            .add_systems(Render, prepare.in_set(RenderSystems::Prepare));
    }
    /// The clouds go over the sky of the engine and under glass and rain. The
    /// engine adds the system that draws its sky at the end and keeps that
    /// system to itself, so look it up by its name.
    fn finish(&self, app: &mut App) {
        let render = app.sub_app_mut(RenderApp);
        let sky = render.get_schedule(Core3d).and_then(|s| {
            s.graph().systems.iter().flat_map(|(_, system, _)| system.default_system_sets()).find(|set| format!("{set:?}").contains("render_sky"))
        });
        let mut draw = draw.after(main_opaque_pass_3d).before(main_transparent_pass_3d).in_set(Core3dSystems::MainPass);
        match sky {
            Some(sky) => draw = draw.after(sky),
            None => warn!("the sky of the engine is missing, clouds may hide behind it"),
        }
        render.add_systems(Core3d, draw);
    }
}

// ---- the weather ----

fn tint(mood: Res<Mood>, quality: Res<Quality>, mut air: ResMut<Air>, mut eyes: Query<&mut ColorGrading, With<Eye>>) {
    if !mood.is_changed() && !quality.is_changed() { return }
    let v = Vec3::new;
    // Lit and shaded clouds, haze in the sun, the city's glow.
    let (lit, shade, shaft, veil) = if mood.night > 0.99 && mood.ev < 4. {
        (v(0.016, 0.018, 0.028), v(0.030, 0.024, 0.024), v(0., 0., 0.), v(0.0075, 0.0115, 0.026))
    } else if mood.night > 0.9 {
        (v(1.05, 0.40, 0.25), v(0.21, 0.175, 0.25), v(0., 0., 0.), Vec3::ZERO)
    } else if mood.night > 0.2 {
        (v(1.75, 0.98, 0.52), v(0.42, 0.40, 0.50), v(1.5, 0.78, 0.36), Vec3::ZERO)
    } else {
        (v(1.5, 1.42, 1.3), v(0.42, 0.50, 0.63), v(1., 0.9, 0.72), Vec3::ZERO)
    };
    let wet = mood.rain;
    let grey = |c: Vec3, k: f32| c.lerp(Vec3::splat(c.dot(v(0.21, 0.72, 0.07))), k * wet);
    let round = mood.azimuth.to_radians();
    // After sunset the high clouds still see the sun.
    let up = mood.sun.max(5.).to_radians();
    air.sun = v(round.sin() * up.cos(), up.sin(), -round.cos() * up.cos()).extend(0.);
    let thick = if mood.sun > 0. { if mood.sun < 20. { 0.002 } else { 0.0013 } } else { 0. };
    air.shaft = (shaft * (1. - 0.8 * wet)).extend(thick);
    air.lit = (grey(lit, 0.7) * (1. - 0.6 * wet)).extend(0.36 + 0.56 * wet);
    let wind = air.shade.w;
    air.shade = (grey(shade, 0.6) * (1. - 0.18 * wet)).extend(wind);
    air.veil = veil.extend(if mood.ev < 4. { 1. } else { 0. });
    (air.count.y, air.count.z) = [(7., 10.), (12., 16.), (24., 32.)][*quality as usize];

    let (exposure, temperature, saturation, contrast) = match mood.night {
        n if n > 0.99 && mood.ev < 4. => (0.1, 0., 1.06, 1.12),
        n if n > 0.9 => (0.1, 0., 1.08, 1.1),
        n if n > 0.2 => (0., 0.015, 1.1, 1.28),
        _ => (0.25, 0.012, 1.1, 1.26),
    };
    // Shade under a blue sky looks blue to a camera and grey to the eye.
    air.curve = Vec4::new(contrast, 0.2, match mood.night { n if n > 0.9 => 0.95, n if n > 0.2 => 0.5, _ => 0.65 }, 0.);
    for mut g in &mut eyes {
        g.global = ColorGradingGlobal { exposure, temperature, post_saturation: saturation, ..default() };
    }
}

fn blow(time: Res<Time>, mood: Res<Mood>, mut air: ResMut<Air>, beams: Query<(&GlobalTransform, &SpotLight), With<Beam>>) {
    air.shade.w += time.delta_secs() * (5. + 6. * mood.rain);
    let (mut at, mut ahead, mut candela) = (Vec3::ZERO, Vec3::ZERO, 0.);
    for (place, light) in &beams {
        at += place.translation() * 0.5;
        ahead += *place.forward() * 0.5;
        candela += light.intensity / (4. * std::f32::consts::PI);
    }
    air.beam = at.extend(0.14 * candela * haze(&mood));
    air.ahead = ahead.normalize_or(Vec3::NEG_Z).extend(0.);
}

/// Billows for the clouds: large ones in red, their frayed edges in green.
/// Repeats every 64 steps.
fn billow(mut commands: Commands, mut images: ResMut<Assets<Image>>) {
    const N: usize = 64;
    let point = |cell: IVec3, n: i32, salt: u32| {
        let c = cell.rem_euclid(IVec3::splat(n)).as_uvec3();
        let mut h = (c.x + c.y * 57 + c.z * 3251 + salt * 7919).wrapping_mul(0x9E37_79B1);
        std::array::from_fn::<f32, 3, _>(|_| {
            h = (h ^ (h >> 15)).wrapping_mul(0x85EB_CA6B);
            (h >> 8) as f32 / (1 << 24) as f32
        })
    };
    // One minus the way to the nearest of points strewn over a grid.
    let puffs = |p: Vec3, n: i32, salt: u32| {
        let at = p * n as f32;
        let cell = at.floor().as_ivec3();
        let mut near = 9f32;
        for k in 0..27 {
            let c = cell + IVec3::new(k % 3 - 1, k / 3 % 3 - 1, k / 9 - 1);
            near = near.min(at.distance_squared(c.as_vec3() + Vec3::from(point(c, n, salt))));
        }
        1. - near.sqrt().min(1.)
    };
    let layer = |z: usize| (0..N * N).flat_map(|i| {
        let p = Vec3::new((i % N) as f32, (i / N) as f32, z as f32) / N as f32;
        let large = 0.55 * puffs(p, 4, 1) + 0.3 * puffs(p, 9, 2) + 0.15 * puffs(p, 18, 3);
        let small = 0.6 * puffs(p, 8, 4) + 0.4 * puffs(p, 16, 5);
        [(large * 255.) as u8, (small * 255.) as u8, 0, 255]
    }).collect::<Vec<u8>>();
    let data = std::thread::scope(|s| {
        let parts: Vec<_> = (0..4).map(|k| s.spawn(move || (N / 4 * k..N / 4 * (k + 1)).flat_map(layer).collect::<Vec<_>>())).collect();
        parts.into_iter().flat_map(|p| p.join().expect("clouds")).collect::<Vec<_>>()
    });
    let mut image = Image::new(
        Extent3d { width: N as u32, height: N as u32, depth_or_array_layers: N as u32 }, TextureDimension::D3, data, TextureFormat::Rgba8Unorm, RenderAssetUsages::RENDER_WORLD,
    );
    let (repeat, linear) = (ImageAddressMode::Repeat, ImageFilterMode::Linear);
    image.sampler = ImageSampler::Descriptor(ImageSamplerDescriptor {
        address_mode_u: repeat, address_mode_v: repeat, address_mode_w: repeat, mag_filter: linear, min_filter: linear, ..default()
    });
    commands.insert_resource(Billows(images.add(image)));
}

// ---- the passes ----

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
enum Pass { March, Lay }
#[derive(Resource)]
struct Pipes {
    views: MeshPipelineViewLayouts,
    march: BindGroupLayoutDescriptor,
    lay: BindGroupLayoutDescriptor,
    corners: FullscreenShader,
    shader: Handle<Shader>,
}
#[derive(Component)]
struct Hazy { march: CachedRenderPipelineId, lay: CachedRenderPipelineId, veil: CachedTexture }
#[derive(Resource, Default)]
struct Sent(UniformBuffer<Air>);

fn setup(mut commands: Commands, views: Res<MeshPipelineViewLayouts>, corners: Res<FullscreenShader>, assets: Res<AssetServer>) {
    let real = TextureSampleType::Float { filterable: true };
    let smooth = SamplerBindingType::Filtering;
    commands.init_resource::<Sent>();
    commands.insert_resource(Pipes {
        views: views.clone(),
        march: BindGroupLayoutDescriptor::new("air march", &BindGroupLayoutEntries::with_indices(
            ShaderStages::FRAGMENT, ((1, sampler(smooth)), (2, uniform_buffer::<Air>(false)), (3, texture_3d(real))),
        )),
        lay: BindGroupLayoutDescriptor::new("air lay", &BindGroupLayoutEntries::with_indices(ShaderStages::FRAGMENT, ((0, texture_2d(real)), (2, uniform_buffer::<Air>(false)), (4, texture_2d(real))))),
        corners: corners.clone(),
        shader: assets.load("shaders/air.wesl"),
    });
}
impl SpecializedRenderPipeline for Pipes {
    type Key = (Pass, MeshPipelineViewLayoutKey, TextureFormat);
    fn specialize(&self, (pass, view, format): Self::Key) -> RenderPipelineDescriptor {
        let shared = self.views.get_view_layout(view);
        let (label, own, entry, flag) = match pass {
            Pass::March => ("air march", &self.march, "march", "MARCH"),
            Pass::Lay => ("air lay", &self.lay, "lay", "LAY"),
        };
        // The engine's own switches, as they shape the view's bindings. See `mirror.rs`.
        let mut flags: Vec<_> = [
            flag, "DEPTH_PREPASS", "DEFERRED_PREPASS", "MOTION_VECTOR_PREPASS", "SCREEN_SPACE_REFLECTIONS", "MULTIPLE_LIGHT_PROBES_IN_ARRAY",
            "BLUE_NOISE_TEXTURE", "DFG_LUT", "AREA_LIGHT_LUTS", "USE_DEPTH_SAMPLERS", "VIEW_PROJECTION_PERSPECTIVE",
        ].map(Into::into).into();
        for (part, flag) in [(MeshPipelineViewLayoutKey::ENVIRONMENT_MAP, "ENVIRONMENT_MAP"), (MeshPipelineViewLayoutKey::ATMOSPHERE, "ATMOSPHERE")] {
            if view.contains(part) { flags.push(flag.into()) }
        }
        RenderPipelineDescriptor {
            label: Some(label.into()),
            layout: vec![shared.main_layout, shared.binding_array_layout, own.clone()],
            vertex: self.corners.to_vertex_state(),
            fragment: Some(FragmentState {
                shader: self.shader.clone(),
                shader_defs: flags,
                entry_point: Some(entry.into()),
                targets: vec![Some(ColorTargetState { format, blend: None, write_mask: ColorWrites::ALL })],
                ..default()
            }),
            ..default()
        }
    }
}
#[allow(clippy::too_many_arguments)]
fn prepare(
    mut commands: Commands, cache: Res<PipelineCache>, keys: Res<ViewKeyCache>, pipes: Res<Pipes>, device: Res<RenderDevice>, queue: Res<RenderQueue>,
    air: Res<Air>, mut sent: ResMut<Sent>, mut pipelines: ResMut<SpecializedRenderPipelines<Pipes>>, mut textures: ResMut<TextureCache>,
    cameras: Query<(Entity, &ExtractedView, &ExtractedCamera), With<Outdoors>>,
) {
    sent.0.set(air.clone());
    sent.0.write_buffer(&device, &queue);
    for (camera, view, extracted) in &cameras {
        let (Some(key), Some(size)) = (keys.get(&view.retained_view_entity), extracted.physical_target_size) else { continue };
        let key: MeshPipelineViewLayoutKey = (*key).into();
        let half = size.map(|v| v.div_ceil(2).max(1));
        let veil = textures.get(&device, TextureDescriptor {
            label: Some("air"),
            size: Extent3d { width: half.x, height: half.y, depth_or_array_layers: 1 },
            mip_level_count: 1, sample_count: 1, dimension: TextureDimension::D2, format: TextureFormat::Rgba16Float,
            usage: TextureUsages::TEXTURE_BINDING | TextureUsages::RENDER_ATTACHMENT, view_formats: &[],
        });
        commands.entity(camera).insert(Hazy {
            march: pipelines.specialize(&cache, &pipes, (Pass::March, key, TextureFormat::Rgba16Float)),
            lay: pipelines.specialize(&cache, &pipes, (Pass::Lay, key, view.target_format)),
            veil,
        });
    }
}
/// Marks the camera that sees the street.
#[derive(Component, Clone, ExtractComponent)]
#[extract_app(RenderApp)]
pub struct Outdoors;

fn draw(
    view: ViewQuery<(&ViewTarget, &MeshViewBindGroup, &Hazy), With<Outdoors>>, cache: Res<PipelineCache>, pipes: Res<Pipes>, sent: Res<Sent>,
    billows: Option<Res<Billows>>, images: Res<RenderAssets<GpuImage>>, mut ctx: RenderContext,
) {
    let (target, shared, own) = view.into_inner();
    let (Some(march), Some(lay), Some(noise), Some(air)) = (
        cache.get_render_pipeline(own.march), cache.get_render_pipeline(own.lay), billows.and_then(|b| images.get(&b.0)), sent.0.binding(),
    ) else { return };
    let device = ctx.render_device().clone();
    let picture = target.post_process_write();
    let first = device.create_bind_group("air march", &cache.get_bind_group_layout(&pipes.march), &BindGroupEntries::with_indices(((1, &noise.sampler), (2, air.clone()), (3, &noise.texture_view))));
    let second = device.create_bind_group("air lay", &cache.get_bind_group_layout(&pipes.lay), &BindGroupEntries::with_indices(((0, picture.source), (2, air), (4, &own.veil.default_view))));
    for (label, pipeline, group, output) in [("air march", march, &first, &own.veil.default_view), ("air lay", lay, &second, picture.destination)] {
        let mut pass = ctx.begin_tracked_render_pass(RenderPassDescriptor {
            label: Some(label),
            color_attachments: &[Some(RenderPassColorAttachment { view: output, depth_slice: None, resolve_target: None, ops: Operations::default() })],
            ..default()
        });
        pass.set_render_pipeline(pipeline);
        pass.set_bind_group(0, &shared.main, &shared.main_offsets);
        pass.set_bind_group(1, &shared.binding_array, &[]);
        pass.set_bind_group(2, group, &[]);
        pass.draw(0..3, 0..1);
    }
}
