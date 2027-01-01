//! What the taxi's mirrors see. One small camera looks back from between them,
//! a plain one: no history, no reflections, no shade in corners, a simpler sun.
//! It works only while a mirror is seen from close by, and then every few
//! frames. `rearview.wesl` finds in its picture what each mirror shows, and
//! makes a street up where there is no picture.
use crate::{Args, air::Air, car::Bit, drive::Yugo, fleet::ShowFleet, gloss::Sheen, sky::{Eye, Mood, Quality, Sun}, trim::Trim};
use bevy::{
    camera::{CameraOutputMode, Exposure, Hdr, RenderTarget, primitives::Aabb, visibility::{CascadesVisibleEntities, NoFrustumCulling, RenderLayers, VisibilitySystems, VisibleEntities}},
    core_pipeline::{
        Core3d, Core3dSystems, FullscreenShader, core_3d::main_transparent_pass_3d,
        prepass::{DeferredPrepass, DepthPrepass, MotionVectorPrepass, NormalPrepass, ViewPrepassTextures},
        tonemapping::{DebandDither, Tonemapping},
    },
    ecs::schedule::ScheduleLabel,
    math::Vec3A,
    pbr::ShadowView,
    light::{CascadeShadowConfigBuilder, Cascades, ShadowFilteringMethod, SimulationLightSystems, cluster::{ClusterConfig, ClusterZConfig}},
    prelude::*,
    render::{
        Render, RenderApp, RenderStartup, RenderSystems,
        camera::CameraRenderGraph,
        extract_component::{ExtractComponent, ExtractComponentPlugin},
        render_asset::RenderAssets,
        render_resource::{
            BindGroupEntries, BindGroupLayoutDescriptor, BindGroupLayoutEntries, CachedRenderPipelineId, ColorTargetState, ColorWrites,
            FragmentState, Operations, PipelineCache, RenderPassColorAttachment, RenderPassDescriptor, RenderPipelineDescriptor, ShaderStages,
            ShaderType, TextureFormat, TextureSampleType, UniformBuffer, binding_types::{texture_2d, texture_depth_2d, uniform_buffer},
        },
        renderer::{RenderContext, RenderDevice, RenderQueue, ViewQuery},
        texture::GpuImage,
        view::ViewTarget,
    },
};

/// As fine as the street itself at full size: 1.1 thousandths of a radian.
const SIZE: UVec2 = UVec2::new(640, 192);
/// Nothing further back is drawn.
const FAR: f32 = 420.;
/// Render layer of what the mirrors need not show: rain in the air, signs of the game.
pub const AHEAD: usize = 6;
/// Render layer of the lights that only the mirrors see.
const BEHIND: usize = 7;
/// Between the mirrors, as far ahead of them as the driver sits behind them: a
/// mirror shows things as large as they look from there.
const PLACE: Vec3 = Vec3::new(-0.42, 1.06, -1.05);
/// Half the taxi, which is not in the picture.
const BODY: [f32; 3] = [0.95, 1.65, 1.76];

/// A pane of glass in the taxi's frame.
struct Glass {
    at: Vec3,
    out: Vec3,
    half: Vec2,
    /// How the driver has set it. `rearview.wesl` has the same.
    tilt: Vec3,
}
/// This taxi has two: on the driver's door and in the middle.
const GLASS: [Glass; 2] = [
    Glass { at: Vec3::new(-0.854, 0.945, -0.455), out: Vec3::new(0.276, 0., 0.961), half: Vec2::new(0.068, 0.041), tilt: Vec3::new(0., 0.185, 0.) },
    Glass { at: Vec3::new(-0.004, 1.204, -0.293), out: Vec3::new(-0.211, -0.105, 0.972), half: Vec2::new(0.097, 0.028), tilt: Vec3::new(-0.11, 0.05, 0.) },
];

/// Mirrors `Rear` in `rearview.wesl`.
#[derive(ShaderType, Clone, Copy, Debug, Default, PartialEq)]
pub struct Rear {
    /// The camera's place in the taxi, and how much its picture counts against the made-up street.
    place: Vec4,
    /// How it stood in the world when it drew. The taxi turns on under the picture.
    turn: Vec4,
    /// Half the picture a metre off, and the near plane.
    wide: Vec4,
}
/// The picture. The engine's colours before the grading, and the depth in alpha.
pub fn picture() -> Image { Image::new_target_texture(SIZE.x, SIZE.y, TextureFormat::Rgba16Float, None) }

/// The camera, and what its last pass needs.
#[derive(Component, Clone, ExtractComponent)]
#[extract_app(RenderApp)]
struct Back {
    picture: Handle<Image>,
    sky: Sky,
}
/// Mirrors `Sky` in `rearview_lay.wesl`.
#[derive(ShaderType, Clone, Copy, Default)]
struct Sky {
    sheen: Sheen,
    /// The camera in the world.
    turn: Vec4,
    wide: Vec4,
    eye: Vec4,
}
/// The sun as the mirrors see it.
#[derive(Component)]
struct BackSun;
/// A light for one camera alone. The engine has one set of layers for both who
/// casts a shadow and who sees the light, so the drawing side gets its own.
#[derive(Component, Clone, ExtractComponent)]
#[extract_app(RenderApp)]
struct Only(usize);
/// What the camera does between two pictures: nothing. Switching it off would
/// have the engine sort the whole street anew for the next.
#[derive(ScheduleLabel, Debug, Clone, PartialEq, Eq, Hash)]
struct Rest;

#[derive(Resource, Default)]
pub struct Mirrors {
    /// For measuring.
    pub off: bool,
    camera: Option<Entity>,
    glass: Option<Handle<Trim>>,
    frame: u32,
    /// Seconds since a mirror was last in view.
    idle: f32,
    /// 0 made up, 1 real.
    real: f32,
    /// Pictures drawn so far.
    drawn: u32,
    /// Where the taxi faced at the last one.
    faced: Vec3,
}

pub fn plugin(app: &mut App) {
    app.init_resource::<Mirrors>()
        .add_plugins((ExtractComponentPlugin::<Back>::default(), ExtractComponentPlugin::<Only>::default()))
        .add_systems(Update, (setup.run_if(not(resource_exists::<Ready>)), look, follow).chain().after(ShowFleet).after(crate::sky::follow_mood))
        .add_systems(PostUpdate, part.after(SimulationLightSystems::UpdateDirectionalLightCascades).before(SimulationLightSystems::UpdateLightFrusta))
        .add_systems(PostUpdate, thin.after(VisibilitySystems::CheckVisibility).before(SimulationLightSystems::AssignLightsToClusters))
        .add_systems(Last, count);
    app.sub_app_mut(RenderApp)
        .add_schedule(Schedule::new(Rest))
        .add_systems(RenderStartup, pipe)
        .add_systems(Render, (shine.in_set(RenderSystems::PrepareAssets), open.in_set(RenderSystems::PrepareViews), send.in_set(RenderSystems::PrepareResources)))
        .add_systems(Core3d, lay.after(main_transparent_pass_3d).in_set(Core3dSystems::MainPass));
}

#[derive(Resource)]
struct Ready;
fn setup(
    mut commands: Commands, args: Res<Args>, mut mirrors: ResMut<Mirrors>, trims: Res<Assets<Trim>>,
    taxi: Single<Entity, With<Yugo>>, eye: Single<Entity, With<Eye>>, sun: Single<Entity, With<Sun>>, bits: Query<(&Bit, &MeshMaterial3d<Trim>)>,
) {
    commands.insert_resource(Ready);
    commands.entity(*eye).insert(RenderLayers::from_layers(&[0, AHEAD]));
    let Some((_, glass)) = bits.iter().find(|(b, _)| b.name == "Mirrors") else { return };
    let Some(look) = trims.get(&glass.0).filter(|_| !args.without.contains("mirror")) else { return };
    commands.entity(*sun).insert(Only(AHEAD));
    commands.spawn((
        BackSun, Only(BEHIND),
        DirectionalLight { illuminance: 0., ..default() },
        CascadeShadowConfigBuilder { num_cascades: 1, minimum_distance: 2., maximum_distance: 110., ..default() }.build(),
        Transform::default(),
    ));
    let camera = commands.spawn((
        Back { picture: look.extension.behind.clone(), sky: default() },
        ChildOf(*taxi),
        Camera3d::default(),
        Camera { order: -2, is_active: false, output_mode: CameraOutputMode::Skip, clear_color: ClearColorConfig::None, ..default() },
        RenderTarget::None { size: SIZE },
        RenderLayers::from_layers(&[0, BEHIND]),
        (Hdr, Msaa::Off, Tonemapping::None, DebandDither::Disabled, ShadowFilteringMethod::Hardware2x2),
        // The same as for the street in front, so that every shader is shared.
        (DepthPrepass, NormalPrepass, MotionVectorPrepass, DeferredPrepass),
        ClusterConfig::FixedZ { total: 512, z_slices: 16, z_config: ClusterZConfig { first_slice_depth: 8., ..default() }, dynamic_resizing: true },
        (Exposure::default(), DistanceFog::default()),
    )).id();
    (mirrors.camera, mirrors.glass) = (Some(camera), Some(glass.0.clone()));
}

/// The way a mirror throws the look of `eye` at the spot `p`.
fn thrown(g: &Glass, eye: Vec3, p: Vec3) -> Vec3 { ((p - eye).normalize().reflect(g.out.normalize()) + g.tilt).normalize() }
/// Point the camera at all that the mirrors show to `eye`, with room for the
/// taxi to turn by `swing` until the next picture.
fn frame(eye: Vec3, swing: f32, seen: impl Iterator<Item = &'static Glass> + Clone) -> (Quat, Vec2, f32) {
    let points = seen.flat_map(move |g| (0..8).map(move |k| {
        let side = |bit: i32| if k & bit == 0 { -1. } else { 1. };
        let across = Vec3::Y.cross(g.out).normalize();
        let p = g.at + across * g.half.x * side(1) + g.out.normalize().cross(across) * g.half.y * side(2);
        // Near and far things lie apart, as the mirrors are not where the camera is.
        p + thrown(g, eye, p) * if k & 4 == 0 { 5. } else { 400. } - PLACE
    }));
    let span = |turn: Quat| points.clone().fold((Vec2::MAX, Vec2::MIN), |(lo, hi), p| {
        let p = turn.inverse() * p;
        let at = Vec2::new(p.x, p.y) / (-p.z).max(0.2);
        (lo.min(at), hi.max(at))
    });
    let back = Quat::from_rotation_y(std::f32::consts::PI);
    let (lo, hi) = span(back);
    let mid = ((lo + hi) / 2.).clamp(Vec2::splat(-1.2), Vec2::splat(1.2));
    let turn = Transform::default().looking_to(back * Vec3::new(mid.x, mid.y, -1.), Vec3::Y).rotation;
    let (lo, hi) = span(turn);
    let need = lo.abs().max(hi.abs()) * 1.08 + Vec2::X * swing;
    let high = need.y.max(need.x * SIZE.y as f32 / SIZE.x as f32).clamp(0.05, 0.4);
    // The taxi itself ends before the picture begins.
    let way = turn * Vec3::NEG_Z;
    let [x, y, z] = BODY;
    let near = (0..8).map(|k| {
        let side = |bit: i32| if k & bit == 0 { -1. } else { 1. };
        (Vec3::new(x * side(1), y * (k >> 1 & 1) as f32, z * side(4)) - PLACE).dot(way)
    }).fold(0.5, f32::max);
    (turn, Vec2::new(high * SIZE.x as f32 / SIZE.y as f32, high), near + 0.03)
}

/// Switch the camera on and off, and aim it.
#[allow(clippy::type_complexity)]
fn look(
    (time, args, quality): (Res<Time>, Res<Args>, Res<Quality>),
    mut mirrors: ResMut<Mirrors>,
    eye: Single<(&Transform, &Projection), With<Eye>>,
    taxi: Single<&Transform, (With<Yugo>, Without<Eye>)>,
    mut camera: Query<(&mut Camera, &mut CameraRenderGraph, &mut Transform, &mut Projection, &mut Back), (Without<Eye>, Without<Yugo>)>,
    mut trims: ResMut<Assets<Trim>>,
) {
    let m = &mut *mirrors;
    let Some((mut camera, mut graph, mut place, mut lens, mut back)) = m.camera.and_then(|e| camera.get_mut(e).ok()) else { return };
    let (at, way) = (taxi.rotation.inverse() * (eye.0.translation - taxi.translation), taxi.rotation.inverse() * *eye.0.forward());
    let high = if let Projection::Perspective(p) = eye.1 { (p.fov / 2.).tan() * p.aspect_ratio.max(1.).hypot(1.) } else { 1. };
    let edge = high.atan() + 0.15;
    let seen = |g: &&Glass| {
        let to = g.at - at;
        to.dot(g.out) < -0.03 && to.length() < 2.8 && to.angle_between(way) < edge
    };
    let close = GLASS.iter().filter(seen).map(|g| g.at.distance(at)).fold(f32::MAX, f32::min);
    m.idle = if close < 2.8 { 0. } else { m.idle + time.delta_secs() };
    // The first seconds make its shaders ready, whatever is in view.
    let (picture, warm) = (args.shot.is_some(), time.elapsed_secs() < 6.);
    let on = *quality != Quality::Light && !m.off && (m.idle < 1. || warm && !picture);
    // Back in view it starts with a fresh picture, which counts at once if the shaders are there.
    let fresh = on && !camera.is_active && m.drawn > 60;
    if camera.is_active != on { camera.is_active = on }
    m.frame += 1;
    // Each picture costs as much whenever it comes, so rather fewer of them.
    let pace = if args.probe.is_some() { 1 } else if *quality == Quality::Ultra { 2 } else { 3 };
    let fade = (time.delta_secs() * 3.).min(1.);
    let real = if on && (!warm || picture) { ((2.8 - close) / 0.6).clamp(0., 1.) } else { 0. };
    if on && close < 2.8 {
        m.real = if picture || fresh || m.real == real { real } else { m.real + (real - m.real).clamp(-fade, fade) };
    } else if !on { m.real = 0. }
    let draw = on && (m.frame >= pace || m.real == 0.);
    let next = if draw { CameraRenderGraph::new(Core3d) } else { CameraRenderGraph::new(Rest) };
    if graph.0 != next.0 { *graph = next }
    if draw {
        m.frame = 0;
        m.drawn += 1;
        let swing = if fresh { 0. } else { m.faced.distance(*taxi.forward()).min(0.08) };
        m.faced = *taxi.forward();
        let (turn, wide, near) = if close < 2.8 { frame(at, swing, GLASS.iter().filter(seen)) } else { frame(Vec3::new(-0.344, 1.105, 0.232), 0., GLASS.iter()) };
        *place = Transform::from_translation(PLACE).with_rotation(turn);
        *lens = Projection::Perspective(PerspectiveProjection { fov: 2. * wide.y.atan(), aspect_ratio: wide.x / wide.y, near, far: FAR, ..default() });
        back.sky.turn = (taxi.rotation * turn).into();
        back.sky.wide = wide.extend(near).extend(0.);
        back.sky.eye = taxi.transform_point(PLACE).extend(0.);
    }
    let Some(glass) = &m.glass else { return };
    let was = trims.get(glass).map(|t| t.extension.rear);
    let Some(mut now) = was else { return };
    now.place = PLACE.extend(m.real);
    if draw { (now.turn, now.wide) = (back.sky.turn, back.sky.wide) }
    if was != Some(now) && let Some(mut t) = trims.get_mut(glass) { t.extension.rear = now }
}

/// The light and air of the camera in front, and a sun of its own.
#[allow(clippy::type_complexity)]
fn follow(
    mood: Res<Mood>, mirrors: Res<Mirrors>,
    eye: Single<(Ref<Exposure>, Ref<DistanceFog>, Option<Ref<EnvironmentMapLight>>), With<Eye>>,
    mut camera: Query<(&Camera, &mut Exposure, &mut DistanceFog, &mut Back, Option<&EnvironmentMapLight>), Without<Eye>>,
    sun: Single<(Ref<DirectionalLight>, &Transform), (With<Sun>, Without<BackSun>)>,
    mut own: Query<(&mut DirectionalLight, &mut Transform), With<BackSun>>,
    mut commands: Commands,
) {
    let Some((camera, mut exposure, mut fog, mut back, sky)) = mirrors.camera.and_then(|e| camera.get_mut(e).ok()) else { return };
    if eye.0.is_changed() { *exposure = *eye.0 }
    if eye.1.is_changed() { *fog = (*eye.1).clone() }
    if let Some(light) = &eye.2 && (light.is_changed() || sky.is_none()) {
        commands.entity(mirrors.camera.unwrap()).insert((**light).clone());
    }
    if mood.is_changed() { back.sky.sheen = Sheen::of(&mood) }
    let Ok((mut light, mut place)) = own.single_mut() else { return };
    let shadows = camera.is_active && mood.sun > 0.;
    if light.shadow_maps_enabled != shadows { light.shadow_maps_enabled = shadows }
    if !mood.is_changed() && !sun.0.is_changed() { return }
    // The street in front sees the sun through the engine's air. This is what
    // is left of it, by how much air it comes through.
    let thick = 1. / (mood.sun.max(0.1).to_radians().sin() + 0.50572 * (mood.sun.max(0.1) + 6.08).powf(-1.6364));
    let left = (Vec3::new(0.061, 0.141, 0.271) * -thick).exp() * sun.0.color.to_linear().to_vec3();
    light.color = Color::linear_rgb(left.x, left.y, left.z);
    light.illuminance = if mood.sun > 0. { sun.0.illuminance } else { 0. };
    *place = *sun.1;
}

/// No shadows of either sun for the camera that does not see it.
fn part(mirrors: Res<Mirrors>, mut lights: Query<(&mut Cascades, Has<BackSun>)>) {
    let Some(camera) = mirrors.camera else { return };
    for (mut all, own) in &mut lights {
        if all.cascades.iter().any(|(view, _)| (*view == camera) != own) { all.cascades.retain(|view, _| (*view == camera) == own) }
    }
}

/// Leave out what would be too small to see in a mirror, what is too far, and
/// what ends before the picture begins, the taxi first of all. The engine only
/// looks at the four sides.
fn thin(mirrors: Res<Mirrors>, mut seen: Query<(&Camera, &GlobalTransform, &Back, &mut VisibleEntities)>, pieces: Query<(&GlobalTransform, &Aabb), Without<NoFrustumCulling>>) {
    let Some((camera, at, back, mut seen)) = mirrors.camera.and_then(|e| seen.get_mut(e).ok()) else { return };
    if !camera.is_active { return }
    let (at, way, near) = (at.translation_vec3a(), Vec3A::from(*at.forward()), back.sky.wide.z);
    for list in seen.entities.values_mut() {
        list.retain(|e| {
            let Ok((place, extent)) = pieces.get(*e) else { return true };
            let to = place.affine().transform_point3a(extent.center) - at;
            let (far, size) = (to.length(), place.radius_vec3a(extent.half_extents));
            far - size < FAR && size > far * 0.0035 && to.dot(way) + extent.relative_radius(&way, &place.affine().matrix3) > near
        });
    }
}

/// What the camera draws, for the log of a picture.
fn count(
    args: Res<Args>, mirrors: Res<Mirrors>, mut frame: Local<u32>, seen: Query<(&VisibleEntities, &Back)>, suns: Query<&CascadesVisibleEntities, With<BackSun>>, weights: Query<&crate::city::Weight>, bits: Query<&Bit>,
) {
    *frame += 1;
    if args.shot.is_none() || *frame != args.frames { return }
    let Some(camera) = mirrors.camera else { return };
    let sum = |list: &mut dyn Iterator<Item = &Entity>| {
        let (mut n, mut all) = (0, std::collections::BTreeMap::<&str, usize>::new());
        for w in list.filter_map(|e| weights.get(*e).ok()) { n += 1; *all.entry(w.0).or_default() += w.1 }
        format!("{n} pieces, {} thousand triangles {:?}", all.values().sum::<usize>() / 1000, all.iter().map(|(k, v)| (*k, v / 1000)).collect::<Vec<_>>())
    };
    if let Ok((v, back)) = seen.get(camera) {
        info!("mirrors: {:?}, {}", back.sky.wide, sum(&mut v.entities.values().flatten()));
        for b in bits.iter_many(v.entities.values().flatten()).flatten() { warn!("part of the taxi in its mirrors: {}", b.name) }
    }
    for s in &suns { info!("shadows in the mirrors: {}", sum(&mut s.entities.values().flatten().flat_map(|v| v.entities.iter()))) }
}

// ---- the last pass ----

/// The drawing side's own idea of who sees which sun.
fn shine(mut lights: Query<(&Only, &mut RenderLayers)>) {
    for (only, mut layers) in &mut lights { layers.set_if_neq(RenderLayers::layer(only.0)); }
}
/// The engine hands a light's layers on to its shadow pictures, and would leave
/// the whole street out of them, as that is on the first layer, and the simpler
/// models that throw the shadows of people.
fn open(mut views: Query<&mut RenderLayers, With<ShadowView>>) {
    for mut layers in &mut views { layers.set_if_neq(RenderLayers::from_layers(&[0, crate::crowd::STAND_INS])); }
}

#[derive(Resource)]
struct Lay {
    layout: BindGroupLayoutDescriptor,
    pipeline: CachedRenderPipelineId,
}
#[derive(Resource, Default)]
struct Sent(UniformBuffer<Sky>, UniformBuffer<Air>);

fn pipe(mut commands: Commands, cache: Res<PipelineCache>, corners: Res<FullscreenShader>, assets: Res<AssetServer>) {
    let layout = BindGroupLayoutDescriptor::new("rear view", &BindGroupLayoutEntries::sequential(
        ShaderStages::FRAGMENT, (texture_2d(TextureSampleType::Float { filterable: false }), texture_depth_2d(), uniform_buffer::<Sky>(false), uniform_buffer::<Air>(false)),
    ));
    let pipeline = cache.queue_render_pipeline(RenderPipelineDescriptor {
        label: Some("rear view".into()),
        layout: vec![layout.clone()],
        vertex: corners.to_vertex_state(),
        fragment: Some(FragmentState {
            shader: assets.load("shaders/rearview_lay.wesl"),
            targets: vec![Some(ColorTargetState { format: TextureFormat::Rgba16Float, blend: None, write_mask: ColorWrites::ALL })],
            ..default()
        }),
        ..default()
    });
    commands.init_resource::<Sent>();
    commands.insert_resource(Lay { layout, pipeline });
}
fn send(mut sent: ResMut<Sent>, device: Res<RenderDevice>, queue: Res<RenderQueue>, back: Query<&Back>, air: Res<Air>) {
    let Ok(back) = back.single() else { return };
    sent.0.set(back.sky);
    sent.0.write_buffer(&device, &queue);
    sent.1.set(air.clone());
    sent.1.write_buffer(&device, &queue);
}
fn lay(
    view: ViewQuery<(&ViewTarget, &ViewPrepassTextures, &Back)>, cache: Res<PipelineCache>, own: Res<Lay>, sent: Res<Sent>, images: Res<RenderAssets<GpuImage>>, mut ctx: RenderContext,
) {
    let (target, before, back) = view.into_inner();
    let (Some(pipeline), Some(depth), Some(sky), Some(air), Some(picture)) =
        (cache.get_render_pipeline(own.pipeline), before.depth_only_view(), sent.0.binding(), sent.1.binding(), images.get(&back.picture)) else { return };
    let group = ctx.render_device().create_bind_group("rear view", &cache.get_bind_group_layout(&own.layout), &BindGroupEntries::sequential((target.main_texture_view(), depth, sky, air)));
    let mut pass = ctx.begin_tracked_render_pass(RenderPassDescriptor {
        label: Some("rear view"),
        color_attachments: &[Some(RenderPassColorAttachment { view: &picture.texture_view, depth_slice: None, resolve_target: None, ops: Operations::default() })],
        ..default()
    });
    pass.set_render_pipeline(pipeline);
    pass.set_bind_group(0, &group, &[]);
    pass.draw(0..3, 0..1);
}

#[cfg(test)]
mod tests {
    use super::*;
    const DRIVER: Vec3 = Vec3::new(-0.344, 1.105, 0.232);
    #[test]
    fn the_camera_takes_in_all_that_the_mirrors_show_and_none_of_the_taxi() {
        let (turn, wide, near) = frame(DRIVER, 0., GLASS.iter());
        for g in &GLASS {
            for far in [5., 20., 400.] {
                let p = turn.inverse() * (g.at + thrown(g, DRIVER, g.at) * far - PLACE);
                assert!(p.z < 0. && (p.x / p.z).abs() < wide.x && (p.y / p.z).abs() < wide.y, "{p:?} in {wide:?}");
            }
        }
        // Narrow enough to be sharp, and past the rear bumper.
        assert!(wide.x < 0.5 && near > 2.75 && near < 3.2, "{wide:?} {near}");
        // A mirror swaps left and right only as seen by the driver: what is to
        // the left behind stays on the left.
        let left = turn.inverse() * (Vec3::new(-4., 1., 30.) - PLACE);
        assert!(left.x > 0., "the camera faces back, so the taxi's left is on its right: {left:?}");
    }
    #[test]
    fn a_mirror_throws_the_look_to_the_back() {
        for g in &GLASS {
            let r = thrown(g, DRIVER, g.at);
            assert!(r.z > 0.95 && r.y.abs() < 0.05, "{r:?}");
        }
    }
}
