//! Ljuba at the wheel: his body, his arms and hands, his watch and cigarette,
//! and the material they share, `assets/shaders/driver.wesl`.
mod arm;
pub mod smoke;
mod pose;

use crate::{
    car::Bit, city::{Weight, baked}, drive::{self, Taxi, View}, gloss::Sheen, sky::{Eye, Mood}, switches::Switches, trim::Trim, work::Work,
};
use arm::{Arm, RINGS};
use bevy::{
    asset::RenderAssetUsages,
    camera::{primitives::Aabb, visibility::{NoAutoAabb, NoFrustumCulling}},
    image::{ImageAddressMode, ImageFilterMode, ImageSampler, ImageSamplerDescriptor},
    light::{NotShadowCaster, NotShadowReceiver},
    material::OpaqueRendererMethod,
    math::Vec3A,
    mesh::{Indices, MeshTag, MeshVertexBufferLayoutRef, PrimitiveTopology},
    pbr::{MaterialPipeline, MaterialPipelineKey},
    prelude::*,
    render::{
        render_resource::{AsBindGroup, Extent3d, RenderPipelineDescriptor, SpecializedMeshPipelineError, TextureDimension, TextureFormat},
        storage::ShaderBuffer,
    },
    shader::ShaderRef,
};
use pose::{Asked, Driver, Figure};
use smoke::{Plume, Puffed, Smoke};

fn smooth(x: f32, a: f32, b: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}

// The layout of `frame` in driver.wesl, in entries of four numbers.
const HANDS: usize = 4;
const THINGS: usize = 12;
const ARMS: usize = 16;
const ARM: usize = 2 + RINGS * 3;
const MOMENT: usize = ARMS + 2 * ARM;
const FRAME: usize = 2 * MOMENT + 1 + smoke::ROOM;

#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
pub struct Man {
    /// The body now and one picture ago, then the small lights and the watch.
    #[storage(0, read_only)]
    frame: Handle<ShaderBuffer>,
    /// The hand in nine poses, then the cross sections of both arms.
    #[storage(1, read_only)]
    cast: Handle<ShaderBuffer>,
    #[texture(2)]
    #[sampler(3)]
    portrait: Handle<Image>,
    #[texture(4)]
    arms: Handle<Image>,
    #[texture(5, dimension = "2d_array")]
    grain: Handle<Image>,
    #[uniform(6)]
    sheen: Sheen,
}
impl Material for Man {
    fn prepass_vertex_shader() -> ShaderRef { "shaders/driver.wesl".into() }
    fn deferred_vertex_shader() -> ShaderRef { "shaders/driver.wesl".into() }
    fn deferred_fragment_shader() -> ShaderRef { "shaders/driver.wesl".into() }
    fn opaque_render_method(&self) -> OpaqueRendererMethod { OpaqueRendererMethod::Deferred }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        _: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        // The engine also prepares a forward pipeline, which nobody draws with.
        if descriptor.vertex.shader_defs.contains(&"PREPASS_PIPELINE".into()) {
            let mut parts = vec![
                Mesh::ATTRIBUTE_POSITION.at_shader_location(0),
                Mesh::ATTRIBUTE_NORMAL.at_shader_location(1),
                Mesh::ATTRIBUTE_COLOR.at_shader_location(2),
                Mesh::ATTRIBUTE_UV_0.at_shader_location(3),
            ];
            if layout.0.contains(Mesh::ATTRIBUTE_UV_1) {
                parts.push(Mesh::ATTRIBUTE_UV_1.at_shader_location(4));
                descriptor.vertex.shader_defs.push("LIMBS".into());
            }
            descriptor.vertex.buffers = vec![layout.0.get_layout(&parts)?];
            // Towel and singlet are single sheets.
            descriptor.primitive.cull_mode = None;
        }
        Ok(())
    }
}

/// How the driver holds the controls, for the parts that turn in his hands.
#[derive(Resource, Default)]
pub struct Grip {
    pub column: f32, pub horn: f32, pub lever: Quat, pub handbrake: f32, pub volume: f32,
    /// How far he looks out of his window, and how far that is down, 0 to 1.
    pub glance: f32, pub window: f32,
    /// He knocks the ash off in this very picture.
    pub shed: bool,
    /// How he draws and how he blows out, 0 to 1.
    pub lungs: [f32; 2],
}

#[derive(Component)]
struct Limbs;
/// The thread of smoke, or the breath he blows.
#[derive(Component)]
struct Haze { cloud: bool }
#[derive(Resource)]
struct Seated {
    man: Driver,
    plume: Plume,
    smoke: [(Handle<Mesh>, Handle<Smoke>); 2],
    look: Handle<Man>,
    frame: Handle<ShaderBuffer>,
    /// The arms close by and from the street, with their triangles.
    shapes: [(Handle<Mesh>, usize); 2],
    data: Vec<[f32; 4]>,
    sway: [Spring; 3],
    clock: f32,
    ash: f32,
    radio: bool,
    fresh: bool,
    /// Held still for a picture.
    posed: Option<Asked>,
}

/// A weight on a spring that never swings past its rest.
#[derive(Default, Clone, Copy)]
struct Spring { at: f32, speed: f32 }
impl Spring {
    fn step(&mut self, dt: f32, to: f32, omega: f32) -> f32 {
        let (d, e) = (self.at - to, (-omega * dt).exp());
        let k = self.speed + omega * d;
        (self.at, self.speed) = (to + (d + k * dt) * e, (self.speed - omega * k * dt) * e);
        self.at
    }
}

pub fn plugin(app: &mut App) {
    app.init_resource::<Grip>()
        .add_plugins((MaterialPlugin::<Man>::default(), MaterialPlugin::<Smoke>::default()))
        .add_systems(Startup, setup)
        .add_systems(Update, (dress, live.after(drive::drive).before(drive::animate), follow.after(crate::sky::follow_mood), pane.after(live)));
}

/// A picture with its mips, as `bake-driver.mts` writes it.
fn picture(name: &str) -> Image {
    let bytes = std::fs::read(baked().join("driver").join(name)).unwrap_or_else(|e| panic!("{name}: {e}. Run native/tools/bake-art.mts"));
    let n: Vec<u32> = bytes[..24].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
    let mut image = Image::new_uninit(
        Extent3d { width: n[1], height: n[2], depth_or_array_layers: n[3] },
        TextureDimension::D2,
        if n[5] == 1 { TextureFormat::Rgba8UnormSrgb } else { TextureFormat::Rgba8Unorm },
        RenderAssetUsages::RENDER_WORLD,
    );
    image.texture_descriptor.mip_level_count = n[4];
    image.data = Some(bytes[24..].to_vec());
    image.sampler = ImageSampler::Descriptor(ImageSamplerDescriptor {
        address_mode_u: ImageAddressMode::Repeat,
        address_mode_v: ImageAddressMode::Repeat,
        mag_filter: ImageFilterMode::Linear,
        min_filter: ImageFilterMode::Linear,
        mipmap_filter: ImageFilterMode::Linear,
        anisotropy_clamp: 8,
        ..default()
    });
    image
}

/// The file of the hands: a head, corners of 14 numbers, triangles, poses.
struct Hands { corners: Vec<f32>, near: Vec<u32>, far: Vec<u32>, cast: Vec<[u32; 4]>, grips: pose::Grips }
fn hands() -> Hands {
    let bytes = std::fs::read(baked().join("driver/hands.zsh")).expect("Run native/tools/bake-art.mts first");
    let word: Vec<u32> = bytes.chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
    let n = |k: usize| word[k] as usize;
    let (corners, near, far, hand) = (9 + n(1) * 14, n(2), n(3), n(4));
    let cast: Vec<[u32; 4]> = word[corners + near + far..].chunks_exact(4).map(|c| c.try_into().unwrap()).collect();
    let mut grips = [[Vec3::ZERO; 4]; 9];
    for (pose, row) in grips.iter_mut().enumerate() {
        for (k, p) in row.iter_mut().enumerate() {
            let c = cast[pose * hand + n(5 + k)];
            *p = Vec3::new(f32::from_bits(c[0]), f32::from_bits(c[1]), f32::from_bits(c[2]));
        }
    }
    Hands {
        corners: word[9..corners].iter().map(|w| f32::from_bits(*w)).collect(),
        near: word[corners..corners + near].to_vec(),
        far: word[corners + near..corners + near + far].to_vec(),
        cast,
        grips,
    }
}

fn setup(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut images: ResMut<Assets<Image>>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    mut men: ResMut<Assets<Man>>,
    mut smokes: ResMut<Assets<Smoke>>,
) {
    let h = hands();
    let corner = || h.corners.chunks_exact(14);
    let mut shape = |index: &[u32]| {
        let mesh = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
            .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, corner().map(|c| [c[0], c[1], c[2]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, corner().map(|c| [c[3], c[4], c[5]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, corner().map(|c| [c[6], c[7], c[8], c[9]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, corner().map(|c| [c[10], c[11]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_1, corner().map(|c| [c[12], c[13]]).collect::<Vec<_>>())
            .with_inserted_indices(Indices::U32(index.to_vec()));
        (meshes.add(mesh), index.len() / 3)
    };
    let shapes = [shape(&h.near), shape(&h.far)];
    let data = vec![[0f32; 4]; FRAME];
    let frame = buffers.add(ShaderBuffer::new(data.clone(), RenderAssetUsages::RENDER_WORLD));
    let look = men.add(Man {
        frame: frame.clone(),
        cast: buffers.add(ShaderBuffer::new(h.cast, RenderAssetUsages::RENDER_WORLD)),
        portrait: images.add(picture("portrait.zst1")),
        arms: images.add(picture("arms.zst1")),
        grain: images.add(picture("grain.zst1")),
        sheen: default(),
    });
    let curls = images.add(smoke::curls());
    let smoke = [(smoke::thread(), false), (smoke::cloud(), true)]
        .map(|(mesh, cloud)| (meshes.add(mesh), smokes.add(Smoke { frame: frame.clone(), sheen: default(), curls: curls.clone(), cloud })));
    commands.insert_resource(Seated {
        plume: default(), smoke,
        man: Driver::new(h.grips), look, frame, shapes, data, sway: default(), clock: 0., ash: 0., radio: false, fresh: true, posed: None,
    });
}

/// As in driver.wesl. The smoke comes out just in front of the lips.
const LIPS: Vec3 = Vec3::new(-0.344, 1.048, 0.024);
const NECK: Vec3 = Vec3::new(-0.344, 0.964, 0.151);
const MOUTH: Vec3 = Vec3::new(-0.347, 1.047, 0.021);

/// His body and trousers come with the car, in `car.rs`. The arms are added here.
fn dress(mut commands: Commands, seated: Res<Seated>, bits: Query<(Entity, &Bit, &ChildOf), Added<Bit>>) {
    for (e, bit, car) in &bits {
        if bit.name != "Driver" && bit.name != "Knees" { continue }
        commands.entity(e).insert((MeshMaterial3d(seated.look.clone()), MeshTag::new(0)));
        if bit.name != "Driver" { continue }
        commands.spawn((
            Limbs,
            Mesh3d(seated.shapes[0].0.clone()),
            MeshMaterial3d(seated.look.clone()),
            MeshTag::new(0),
            Weight("driver", seated.shapes[0].1),
            // Wherever the hands can go.
            Aabb { center: Vec3A::new(-0.3, 0.75, -0.05), half_extents: Vec3A::new(0.5, 0.45, 0.6) },
            NoAutoAabb,
            NotShadowCaster,
            ChildOf(car.parent()),
        ));
        for (k, (mesh, look)) in seated.smoke.iter().enumerate() {
            commands.spawn((
                Haze { cloud: k == 1 },
                Mesh3d(mesh.clone()),
                MeshMaterial3d(look.clone()),
                Visibility::Hidden,
                NoFrustumCulling,
                NotShadowCaster,
                NotShadowReceiver,
                ChildOf(car.parent()),
            ));
        }
    }
}
fn follow(mood: Res<Mood>, mut men: ResMut<Assets<Man>>, mut smokes: ResMut<Assets<Smoke>>) {
    if mood.is_changed() {
        for (_, m) in smokes.iter_mut() { m.sheen = Sheen::of(&mood) }
        for (_, m) in men.iter_mut() { m.sheen = Sheen::of(&mood) }
    }
}

/// The pane of his door slides down by 41 cm. `pane.wesl` cuts it there.
fn pane(grip: Res<Grip>, mut last: Local<f32>, panes: Query<(&Bit, &MeshMaterial3d<Trim>)>, mut trims: ResMut<Assets<Trim>>) {
    if *last == grip.window { return }
    for (_, look) in panes.iter().filter(|(bit, _)| bit.name == "Glass") {
        if let Some(mut look) = trims.get_mut(&look.0) {
            look.extension.facts.gauge.x = 0.415 * grip.window;
            *last = grip.window;
        }
    }
}

/// `ZS_HANDS=shift:0.4` shows him so many seconds into something: turn, shift,
/// horn, brake, radio, smoke, the same at rest (idle), left, right, hazards,
/// lights or flash. A number holds the steering wheel there.
fn rehearse(man: &mut Driver, plume: &mut Plume, switches: &mut Switches, cabin: bool) -> Option<Asked> {
    let words = std::env::var("ZS_HANDS").ok()?;
    let (what, after) = words.split_once(':').unwrap_or((&words, "0"));
    let after = after.parse::<f32>().unwrap_or(0.);
    let idle = what == "idle";
    let mut ask = Asked { dt: 1. / 60., gear: 1, speed: if idle { 0. } else { 3. }, cabin, ..default() };
    let wheel = what.parse::<f32>().unwrap_or(0.);
    // He reaches for a smoke after 6.6 quiet seconds.
    let settle = if idle || what == "smoke" { 6.6 } else { 1.5 };
    for i in 0..((settle + after) * 60.).round() as usize {
        let t = i as f32 / 60. - settle;
        ask.wheel = if what == "turn" { 2.6 * (t.max(0.) * 1.57).sin() } else { wheel };
        if t >= 0. {
            let first = t < 1. / 61.;
            ask.gear = if what == "shift" { 2 } else { 1 };
            (ask.horn, ask.handbrake) = (what == "horn", what == "brake");
            match what {
                "radio" if first => man.radio(0.6),
                "left" if first => switches.gear.select(-1),
                "right" if first => switches.gear.select(1),
                "hazards" if first => switches.gear.select(2),
                "lights" if first => switches.gear.headlights(true),
                "flash" => switches.pull(ask.dt, first),
                _ => {}
            }
        }
        ask.high = switches.high();
        let figure = man.update(&ask, &mut switches.gear);
        blow(man, plume, &ask, &figure, MOUTH);
    }
    switches.still = true;
    Some(Asked { dt: 0., ..ask })
}
/// Hand the smoke what it needs.
fn blow(man: &Driver, plume: &mut Plume, ask: &Asked, figure: &Figure, mouth: Vec3) {
    let (at, turn) = figure.cigarette;
    let s = &man.smoking;
    plume.update(ask.dt, &Puffed { tip: at + turn * Vec3::Y * 0.0725, mouth, inhale: s.inhale(), breath: s.breath(), window: s.window, shed: s.shed, speed: ask.speed });
}

#[allow(clippy::too_many_arguments)]
fn live(
    time: Res<Time>,
    taxi: Res<Taxi>,
    view: Res<View>,
    mood: Res<Mood>,
    work: Res<Work>,
    seated: ResMut<Seated>,
    mut grip: ResMut<Grip>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    mut switches: ResMut<Switches>,
    eye: Single<&Transform, With<Eye>>,
    mut limbs: Query<(&mut Mesh3d, &mut Weight), With<Limbs>>,
    mut hazes: Query<(&Haze, &mut Transform, &mut Visibility), Without<Eye>>,
) {
    let (m, s, dt) = (seated.into_inner(), &taxi.state, time.delta_secs().min(0.095));
    let steer = s.steer as f32;
    let mut ask = Asked {
        dt, steer, speed: s.speed as f32, gear: s.gear as i32,
        // Small corrections stay visible, full lock stays within reach.
        wheel: -4. * steer - 0.39 * (18. * steer).tanh(),
        horn: work.horn, handbrake: taxi.handbrake(), braking: s.braking, shifting: s.shifting, cabin: view.cabin, high: switches.high(),
        busy: work.shift.locked() || work.shift.wrecked() || s.stalled || !s.impacts.is_empty(),
    };
    if m.fresh { m.posed = rehearse(&mut m.man, &mut m.plume, &mut switches, ask.cabin) }
    if let Some(posed) = m.posed { ask = posed }
    if work.radio != m.radio {
        m.radio = work.radio;
        m.man.radio(if m.radio { 0.6 } else { 0. });
    }
    let figure = m.man.update(&ask, &mut switches.gear);
    let look = m.man.smoking.glance(ask.speed);
    *grip = Grip { column: m.man.column, horn: m.man.horn(), lever: m.man.lever, handbrake: m.man.handbrake, volume: m.man.volume, glance: look, window: m.man.smoking.window, shed: m.man.smoking.shed, lungs: [m.man.smoking.inhale(), m.man.smoking.breath()] };

    // The body gives way to the car: out of a bend, back under power.
    m.clock += dt;
    let moving = if s.grounded { smooth(s.speed.hypot(s.side_speed) as f32, 0.12, 1.77) } else { 0. };
    let heave = s.travel.iter().sum::<f64>() as f32 * 0.25;
    let goals = [-0.042 * moving * (s.lateral_g as f32).clamp(-1., 1.), (heave * -0.12).clamp(-0.01, 0.01), 0.04 * moving * (s.longitudinal_g as f32).clamp(-1., 1.)];
    let mut lean = Vec3::ZERO;
    for (k, spring) in m.sway.iter_mut().enumerate() { lean[k] = spring.step(dt, goals[k], [9., 16., 10.][k]) }
    let (inhale, out) = (m.man.smoking.inhale(), m.man.smoking.breath());
    // Four seconds a breath.
    let breath = 0.5 - 0.5 * (m.clock * std::f32::consts::TAU / 4.1).cos() + 0.9 * inhale;
    // He keeps his head nearly level and looks a little into the bend.
    let idle = Vec3::new((m.clock * 0.43).sin(), (m.clock * 0.31 + 1.).sin(), (m.clock * 0.23 + 2.).sin()) * Vec3::new(0.008, 0.016, 0.006);
    let free = 1. - m.man.smoking.inhale();
    let yaw = (m.man.column * 0.07).clamp(-0.16, 0.16);
    let sway = Quat::from_euler(EulerRot::YXZ, (yaw + idle.y) * free, (lean.z * 2.2 + idle.x) * free, (lean.x * 3.2 + idle.z) * free);
    // At rest he watches the ash fall.
    let sway = sway.slerp(Quat::from_euler(EulerRot::YXZ, 0.192, -0.053, -0.011), look * m.man.smoking.flick());
    let nod = Quat::from_euler(EulerRot::XYZ, 0.041 * inhale - 0.026 * out, 0.042 * out, -0.009 * inhale + 0.014 * out);
    // Where his lips are now, as `seated` in driver.wesl moves them.
    let lips = LIPS + nod * (MOUTH - LIPS);
    blow(&m.man, &mut m.plume, &ask, &figure, NECK + sway * (lips - NECK) + lean * free);

    m.data.copy_within(..MOMENT, MOMENT);
    moment(&mut m.data, &figure, lean * free, breath, sway, nod);
    if std::mem::take(&mut m.fresh) { m.data.copy_within(..MOMENT, MOMENT) }
    m.ash = if m.man.smoking.shed { 1. } else { (m.ash - dt * 0.054).max(0.) };
    let t = m.clock;
    let heat = 0.915 + 0.18 * (3.19 * t).sin() + 0.093 * (13.25 * t).sin() + 0.084 * (5.12 * t + 2.).sin() + inhale * (2.22 + 0.21 * (9.2 * t).cos());
    let deep = mood.night > 0.99 && mood.ev < 4.;
    let (clock, glow) = if deep { (22., 1.) } else if mood.night > 0.9 { (20.25, 0.6) } else if mood.night > 0.2 { (18.75, 0.15) } else { (14.5, 0.) };
    m.data[2 * MOMENT] = [clock * 3600. + t.floor(), glow, heat, m.ash];
    // The camera is where it was a picture ago, good enough to sort by.
    let seen = if view.cabin { Vec3::from(drive::COCKPIT) } else { drive::facing(s).inverse() * (eye.translation - Vec3::new(s.x as f32, s.y as f32, s.z as f32)) };
    let dash = if switches.lit(&mood) { 0.3 + 0.7 * mood.night } else { 0. };
    let place = m.plume.write(&mut m.data, seen, view.cabin, &mood, dash, heat);
    let close = seen.distance(figure.cigarette.0) < 5.;
    for (haze, mut at, mut shown) in &mut hazes {
        at.translation = place;
        let there = if haze.cloud { m.plume.thick() && seen.length() < 14. } else { close };
        shown.set_if_neq(if there { Visibility::Inherited } else { Visibility::Hidden });
    }
    if let Some(mut buffer) = buffers.get_mut(&m.frame) {
        *buffer = ShaderBuffer::new(m.data.clone(), RenderAssetUsages::RENDER_WORLD);
    }
    let head = Vec3::new(s.x as f32, s.y as f32 + 1., s.z as f32);
    let shape = &m.shapes[(!view.cabin && eye.translation.distance(head) > 2.6) as usize];
    for (mut mesh, mut weight) in &mut limbs {
        if mesh.0 != shape.0 { (mesh.0, weight.1) = (shape.0.clone(), shape.1) }
    }
}

fn moment(d: &mut [[f32; 4]], f: &Figure, lean: Vec3, breath: f32, sway: Quat, nod: Quat) {
    (d[0], d[1], d[2]) = (lean.extend(breath).to_array(), sway.to_array(), nod.to_array());
    for (k, hand) in f.hands.iter().enumerate() {
        let row = HANDS + k * 4;
        (d[row], d[row + 1]) = (hand.at.extend(hand.sign).to_array(), hand.turn.to_array());
        d[row + 2].copy_from_slice(&hand.mix[..4]);
        d[row + 3].copy_from_slice(&hand.mix[4..]);
    }
    for (k, (at, turn)) in [f.arms[0].watch(), f.cigarette].into_iter().enumerate() {
        (d[THINGS + k * 2], d[THINGS + k * 2 + 1]) = (at.extend(0.).to_array(), turn.to_array());
    }
    for (k, Arm { rings, pivot, radius, bend, .. }) in f.arms.iter().enumerate() {
        let row = ARMS + k * ARM;
        (d[row], d[row + 1]) = (pivot.extend(*radius).to_array(), [bend[0], bend[1], 0., 0.]);
        for (j, r) in rings.iter().enumerate() {
            let row = row + 2 + j * 3;
            (d[row], d[row + 1], d[row + 2]) = (r.centre.extend(arm::STATIONS[j]).to_array(), r.side.extend(0.).to_array(), r.up.extend(0.).to_array());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn he_smokes_only_when_nobody_needs_him() {
        let (mut man, mut e) = (Driver::new(hands().grips), crate::switches::Switchgear::default());
        let mut wait = |man: &mut Driver, busy, seconds: f32| {
            for _ in 0..(seconds * 60.) as usize { man.update(&Asked { dt: 1. / 60., gear: 1, cabin: true, busy, ..default() }, &mut e); }
            (man.smoking.inhale() + man.smoking.breath() + man.smoking.flick(), man.smoking.window, man.smoking.glance(0.))
        };
        // A rider is getting in, for longer than he would otherwise wait.
        assert_eq!(wait(&mut man, true, 20.), (0., 0., 0.));
        // Then one wants to pay while he has his hand out of the window.
        let (at_it, window, glance) = wait(&mut man, false, 0.85 + 3.);
        assert!(at_it > 1. && window == 1. && glance > 0.9, "{at_it} {window} {glance}");
        assert_eq!(wait(&mut man, true, 1.5), (0., 0., 0.));
    }

    /// The same half minute as `tools/golden-driver.mts`.
    #[test]
    fn hands_move_as_in_the_web_game() {
        let want: Vec<Vec<f32>> = serde_json::from_str(include_str!("driver/golden.json")).unwrap();
        let mut man = Driver::new(hands().grips);
        let mut e = crate::switches::Switchgear::default();
        let mut taps = [(20.5, 0), (24.2, 1), (25.5, 1), (26.5, 2), (28.4, 3), (29., 4)].into_iter().peekable();
        for i in 0..1860 {
            let t = i as f32 / 60.;
            if i == 679 { man.radio(0.6) }
            if let Some((_, tap)) = taps.next_if(|tap| t >= tap.0) {
                match tap { 0 => e.select(-1), 1 => e.select(2), 2 => e.headlights(true), 3 => e.press(crate::switches::Button::Turn), _ => e.select(1) }
            }
            let f = man.update(&Asked {
                dt: 1. / 60., speed: 3.,
                wheel: if (1. ..5.).contains(&t) { 2.6 * ((t - 1.) * std::f32::consts::FRAC_PI_2).sin() } else { 0. },
                gear: if t < 6. { 1 } else if t < 7.2 { 2 } else { 3 },
                horn: t > 8.6 && t < 9. || t > 26.6 && t < 26.8, handbrake: t > 10. && t < 10.5, cabin: t > 14. && t < 16.6 || t > 20.,
                steer: if t > 21.4 && t < 23. { -0.2 } else { 0. }, high: t > 28.4 && t < 28.6,
                ..default()
            }, &mut e);
            if i % 15 != 14 { continue }
            let mut got = vec![man.column];
            for (h, a) in f.hands.iter().zip(&f.arms) {
                got.extend(h.at.to_array().into_iter().chain(h.turn.to_array()).chain(h.mix).chain(a.elbow.to_array()).chain(a.rings[6].centre.to_array()));
            }
            let (at, turn) = f.arms[0].watch();
            got.extend(at.to_array().into_iter().chain(turn.to_array()).chain(f.cigarette.0.to_array()));
            got.extend([e.stalk.x, e.stalk.y, e.dipper, e.hazard, e.reach, e.signal as f32, e.lit as u32 as f32, man.smoking.window, man.smoking.breath()]);
            let same = |k: usize| (got[k] - want[i / 15][k]).abs() < 0.004;
            // A rotation and its negative are the same.
            let turned = |k: usize| (0..4).map(|j| got[k + j] * want[i / 15][k + j]).sum::<f32>().abs() > 0.9999;
            for k in 0..got.len() {
                let ok = match k { 4..=7 => turned(4), 25..=28 => turned(25), 46..=49 => turned(46), _ => same(k) };
                assert!(ok, "number {k} after {t:.2} s: {} instead of {}", got[k], want[i / 15][k]);
            }
        }
    }
}
