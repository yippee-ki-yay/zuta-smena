//! Reflections of the picture in itself, in place of the engine's. Those trace
//! every pixel and miss far things by chance, which left wet streets grainy
//! and took a quarter of the frame. The shader explains how these work.
//!
//! The engine's component on the camera still switches them on and holds their
//! settings, so the lighting leaves the sky's shine to this pass as before.
use bevy::{
    diagnostic::FrameCount,
    core_pipeline::{Core3d, Core3dSystems, FullscreenShader, core_3d::main_opaque_pass_3d},
    pbr::{
        Bluenoise, MeshPipelineSystems, MeshPipelineViewLayoutKey, MeshPipelineViewLayouts, MeshViewBindGroup,
        ScreenSpaceReflectionsPipelineId, ScreenSpaceReflectionsUniform, ViewKeyCache, prepare_ssr_pipelines,
        deferred::deferred_lighting,
    },
    prelude::*,
    render::{
        Render, RenderApp, RenderStartup, RenderSystems,
        camera::ExtractedCamera,
        render_asset::RenderAssets,
        render_resource::{
            BindGroupEntries, BindGroupLayoutDescriptor, BindGroupLayoutEntries, CachedRenderPipelineId, ColorTargetState,
            ColorWrites, Extent3d, FilterMode, FragmentState, Operations, PipelineCache, RenderPassColorAttachment,
            RenderPassDescriptor, RenderPipelineDescriptor, Sampler, SamplerBindingType, SamplerDescriptor, ShaderStages,
            SpecializedRenderPipeline, SpecializedRenderPipelines, TextureDescriptor, TextureDimension, TextureFormat,
            TextureSampleType, TextureUsages, TextureViewDescriptor, TextureViewDimension,
            binding_types::{sampler, texture_2d, texture_2d_array},
        },
        renderer::{RenderContext, RenderDevice, ViewQuery},
        texture::{CachedTexture, GpuImage, TextureCache},
        view::{ExtractedView, ViewTarget},
    },
};

const RAYS: TextureFormat = TextureFormat::Rgba16Float;

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
enum Pass {
    Trace,
    Gather,
    Resolve,
}
#[derive(Resource)]
struct Mirror {
    views: MeshPipelineViewLayouts,
    trace: BindGroupLayoutDescriptor,
    resolve: BindGroupLayoutDescriptor,
    smooth: Sampler,
    corners: FullscreenShader,
    shader: Handle<Shader>,
}
/// What a camera needs for the passes.
#[derive(Component)]
struct Mirrored {
    trace: CachedRenderPipelineId,
    gather: CachedRenderPipelineId,
    resolve: CachedRenderPipelineId,
    rays: CachedTexture,
    /// The running mean, a frame ago and now.
    past: CachedTexture,
    mean: CachedTexture,
}

pub fn plugin(app: &mut App) {
    app.sub_app_mut(RenderApp)
        .init_resource::<SpecializedRenderPipelines<Mirror>>()
        .add_systems(RenderStartup, setup.after(MeshPipelineSystems))
        .add_systems(Render, prepare.in_set(RenderSystems::Prepare).after(prepare_ssr_pipelines))
        .add_systems(Core3d, mirror.after(deferred_lighting).before(main_opaque_pass_3d).in_set(Core3dSystems::MainPass));
}

fn setup(
    mut commands: Commands,
    device: Res<RenderDevice>,
    views: Res<MeshPipelineViewLayouts>,
    corners: Res<FullscreenShader>,
    assets: Res<AssetServer>,
) {
    let picture = || texture_2d(TextureSampleType::Float { filterable: true });
    let smooth = sampler(SamplerBindingType::Filtering);
    commands.insert_resource(Mirror {
        views: views.clone(),
        trace: BindGroupLayoutDescriptor::new(
            "mirror trace",
            &BindGroupLayoutEntries::with_indices(
                ShaderStages::FRAGMENT,
                ((0, picture()), (1, smooth), (4, texture_2d_array(TextureSampleType::Float { filterable: false }))),
            ),
        ),
        resolve: BindGroupLayoutDescriptor::new(
            "mirror resolve",
            &BindGroupLayoutEntries::with_indices(ShaderStages::FRAGMENT, ((0, picture()), (1, smooth), (4, picture()))),
        ),
        smooth: device.create_sampler(&SamplerDescriptor {
            label: Some("mirror"),
            mag_filter: FilterMode::Linear,
            min_filter: FilterMode::Linear,
            ..default()
        }),
        corners: corners.clone(),
        shader: assets.load("shaders/mirror.wesl"),
    });
}

impl SpecializedRenderPipeline for Mirror {
    type Key = (Pass, MeshPipelineViewLayoutKey, TextureFormat);

    fn specialize(&self, (pass, view, format): Self::Key) -> RenderPipelineDescriptor {
        let shared = self.views.get_view_layout(view);
        let (label, own, entry, flag) = match pass {
            Pass::Trace => ("mirror trace", &self.trace, "trace", "TRACE"),
            Pass::Gather => ("mirror gather", &self.resolve, "gather", "GATHER"),
            Pass::Resolve => ("mirror resolve", &self.resolve, "resolve", "RESOLVE"),
        };
        // The same switches as the engine's own pass, as they shape the view's bindings.
        let mut flags = vec![flag.into()];
        flags.extend(
            [
                "DEPTH_PREPASS", "DEFERRED_PREPASS", "MOTION_VECTOR_PREPASS", "SCREEN_SPACE_REFLECTIONS", "MULTIPLE_LIGHT_PROBES_IN_ARRAY",
                "BLUE_NOISE_TEXTURE", "DFG_LUT", "AREA_LIGHT_LUTS", "USE_DEPTH_SAMPLERS", "VIEW_PROJECTION_PERSPECTIVE",
            ]
            .map(Into::into),
        );
        for (part, flag) in [
            (MeshPipelineViewLayoutKey::ENVIRONMENT_MAP, "ENVIRONMENT_MAP"),
            (MeshPipelineViewLayoutKey::ATMOSPHERE, "ATMOSPHERE"),
        ] {
            if view.contains(part) {
                flags.push(flag.into());
            }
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

#[allow(clippy::type_complexity)]
fn prepare(
    mut commands: Commands,
    cache: Res<PipelineCache>,
    keys: Res<ViewKeyCache>,
    mirror: Res<Mirror>,
    device: Res<RenderDevice>,
    frame: Res<FrameCount>,
    mut pipelines: ResMut<SpecializedRenderPipelines<Mirror>>,
    mut textures: ResMut<TextureCache>,
    cameras: Query<(Entity, &ExtractedView, &ExtractedCamera), With<ScreenSpaceReflectionsUniform>>,
) {
    for (camera, view, extracted) in &cameras {
        // The engine's pass runs only with this.
        commands.entity(camera).remove::<ScreenSpaceReflectionsPipelineId>();
        let (Some(key), Some(size)) = (keys.get(&view.retained_view_entity), extracted.physical_target_size) else { continue };
        let key: MeshPipelineViewLayoutKey = (*key).into();
        let half = size.map(|v| v.div_ceil(2).max(1));
        let mut texture = |label| {
            textures.get(
                &device,
                TextureDescriptor {
                    label: Some(label),
                    size: Extent3d { width: half.x, height: half.y, depth_or_array_layers: 1 },
                    mip_level_count: 1,
                    sample_count: 1,
                    dimension: TextureDimension::D2,
                    format: RAYS,
                    usage: TextureUsages::TEXTURE_BINDING | TextureUsages::RENDER_ATTACHMENT,
                    view_formats: &[],
                },
            )
        };
        let (rays, mut past, mut mean) = (texture("mirror rays"), texture("mirror mean, even"), texture("mirror mean, odd"));
        if !frame.0.is_multiple_of(2) {
            std::mem::swap(&mut past, &mut mean);
        }
        commands.entity(camera).insert(Mirrored {
            trace: pipelines.specialize(&cache, &mirror, (Pass::Trace, key, RAYS)),
            gather: pipelines.specialize(&cache, &mirror, (Pass::Gather, key, RAYS)),
            resolve: pipelines.specialize(&cache, &mirror, (Pass::Resolve, key, view.target_format)),
            rays,
            past,
            mean,
        });
    }
}

fn mirror(
    view: ViewQuery<(&ViewTarget, &MeshViewBindGroup, &Mirrored), With<ScreenSpaceReflectionsUniform>>,
    cache: Res<PipelineCache>,
    mirror: Res<Mirror>,
    noise: Res<Bluenoise>,
    images: Res<RenderAssets<GpuImage>>,
    mut ctx: RenderContext,
) {
    let (target, shared, own) = view.into_inner();
    let (Some(trace), Some(gather), Some(resolve), Some(noise)) =
        (cache.get_render_pipeline(own.trace), cache.get_render_pipeline(own.gather), cache.get_render_pipeline(own.resolve), images.get(&noise.texture))
    else {
        return;
    };
    let noise = noise.texture.create_view(&TextureViewDescriptor { dimension: Some(TextureViewDimension::D2Array), ..default() });
    let picture = target.post_process_write();
    let device = ctx.render_device().clone();
    for (label, pipeline, layout, source, extra, output) in [
        ("mirror trace", trace, &mirror.trace, picture.source, &noise, &own.rays.default_view),
        ("mirror gather", gather, &mirror.resolve, &own.rays.default_view, &own.past.default_view, &own.mean.default_view),
        ("mirror resolve", resolve, &mirror.resolve, picture.source, &own.mean.default_view, picture.destination),
    ] {
        let group = device.create_bind_group(
            label,
            &cache.get_bind_group_layout(layout),
            &BindGroupEntries::with_indices(((0, source), (1, &mirror.smooth), (4, extra))),
        );
        let mut pass = ctx.begin_tracked_render_pass(RenderPassDescriptor {
            label: Some(label),
            color_attachments: &[Some(RenderPassColorAttachment {
                view: output,
                depth_slice: None,
                resolve_target: None,
                ops: Operations::default(),
            })],
            ..default()
        });
        pass.set_render_pipeline(pipeline);
        pass.set_bind_group(0, &shared.main, &shared.main_offsets);
        pass.set_bind_group(1, &shared.binding_array, &[]);
        pass.set_bind_group(2, &group, &[]);
        pass.draw(0..3, 0..1);
    }
}
