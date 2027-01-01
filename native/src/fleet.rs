//! The city's vehicles: cars, buses, couriers. Someone else moves them, this
//! draws them. All share one material, and everything that differs between two
//! cars of a kind lies in one buffer, so they are drawn together.
//! From src/fleet.ts, src/fleet-shadow.ts and src/driver/surface.ts.
use crate::{
    gloss::Sheen,
    city::{Weight, baked},
    drive::Town,
    material::{CityMaterial, Role},
    sky::{Eye, Mood},
};
use bevy::{
    asset::RenderAssetUsages,
    camera::visibility::NoFrustumCulling,
    image::{ImageAddressMode, ImageFilterMode, ImageSampler, ImageSamplerDescriptor},
    light::{NotShadowCaster, NotShadowReceiver},
    material::OpaqueRendererMethod,
    mesh::{Indices, MeshCompressionArgs, MeshTag, MeshVertexBufferLayoutRef, PrimitiveTopology},
    pbr::{MaterialPipeline, MaterialPipelineKey},
    prelude::*,
    reflect::TypePath,
    render::{
        render_resource::{
            AsBindGroup, BlendComponent, BlendFactor, BlendOperation, BlendState, CompareFunction,
            Extent3d, Face, RenderPipelineDescriptor, ShaderType, SpecializedMeshPipelineError,
            TextureDimension, TextureFormat,
        },
        storage::ShaderBuffer,
    },
    shader::ShaderRef,
};
use std::collections::HashMap;
use zuta_sim::fleet::{BICYCLE, BUS, DIMENSIONS, FleetCar, SCOOTER, courier};

/// Every vehicle to draw, filled anew each frame before `ShowFleet`.
#[derive(Resource, Default)]
pub struct Fleet {
    pub cars: Vec<FleetCar>,
}

/// Seconds on the clock of all traffic lights, as in `zuta_sim::signals`.
/// Until someone sets it, the lights run on the engine's own time.
#[derive(Resource, Default)]
pub struct StreetClock(pub f64);

/// Runs in `Update`. Whatever moves the traffic belongs before it.
#[derive(SystemSet, Clone, Debug, PartialEq, Eq, Hash)]
pub struct ShowFleet;

/// Vehicles drawn at most. Of more, the nearest.
pub const CAPACITY: usize = 336;
const KINDS: usize = 19;
/// The bodies of a bus. All share one size and wheelbase.
const BUSES: [usize; 3] = [BUS, 17, 18];
/// One trolleybus in each direction, with two poles.
const POLES: usize = 4;
fn body(car: &FleetCar) -> usize {
    if car.contacts.is_some() { 18 } else if car.kind == BUS { BUSES[car.id.unsigned_abs() as usize % 3] } else { car.kind }
}

/// Mirrors `Weather` in `fleet_types.wesl`.
#[derive(ShaderType, Clone, Copy, Debug, Default, PartialEq)]
struct Weather {
    rain: f32,
    night: f32,
    lamps: f32,
    pad: f32,
    sheen: Sheen,
}
/// Mirrors `Car` in `fleet_types.wesl`.
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq, bytemuck::Pod, bytemuck::Zeroable)]
struct Car {
    spin: [f32; 4],
    paint: [f32; 4],
    lamp: [f32; 4],
    place: [f32; 4],
    turn: [f32; 4],
    length: f32,
    board: f32,
    gone: f32,
    pad: f32,
}
const NOBODY: Car = Car {
    spin: [1., 0., 1., 0.], paint: [0.; 4], lamp: [-1., 0., 0., -1.], place: [0.; 4],
    turn: [0., 0., 0., 1.], length: 0., board: 0., gone: 0., pad: 0.,
};

#[derive(Asset, TypePath, AsBindGroup, Clone, Debug)]
struct Paint {
    #[uniform(0)]
    weather: Weather,
    #[texture(1)]
    #[sampler(2)]
    atlas: Handle<Image>,
    #[texture(3, dimension = "2d_array")]
    #[sampler(4)]
    coats: Handle<Image>,
    #[storage(5, read_only)]
    cars: Handle<ShaderBuffer>,
}
impl Material for Paint {
    // Shadows come from the engine's own shader: a wheel's shadow is round
    // whichever way it stands, and that way they need no material at all.
    fn deferred_vertex_shader() -> ShaderRef {
        "shaders/fleet.wesl".into()
    }
    fn deferred_fragment_shader() -> ShaderRef {
        "shaders/fleet.wesl".into()
    }
    fn opaque_render_method(&self) -> OpaqueRendererMethod {
        OpaqueRendererMethod::Deferred
    }
}

/// Dark patches under the cars and the light of their lamps on the road.
#[derive(Asset, TypePath, AsBindGroup, Clone, Debug)]
struct Pools {
    #[uniform(0)]
    weather: Weather,
    #[storage(1, read_only)]
    cars: Handle<ShaderBuffer>,
}
impl Material for Pools {
    fn vertex_shader() -> ShaderRef {
        "shaders/fleet_ground.wesl".into()
    }
    fn fragment_shader() -> ShaderRef {
        "shaders/fleet_ground.wesl".into()
    }
    fn alpha_mode(&self) -> AlphaMode {
        AlphaMode::Blend
    }
    /// Before rain and glass.
    fn depth_bias(&self) -> f32 {
        -1e6
    }
    fn enable_prepass() -> bool {
        false
    }
    fn enable_shadows() -> bool {
        false
    }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        _: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        descriptor.vertex.buffers = vec![layout.0.get_layout(&[
            Mesh::ATTRIBUTE_POSITION.at_shader_location(0),
            Mesh::ATTRIBUTE_UV_0.at_shader_location(1),
        ])?];
        // The far sides of the boxes, so it works with the camera inside one.
        descriptor.primitive.cull_mode = Some(Face::Front);
        if let Some(depth) = &mut descriptor.depth_stencil {
            // Only where the street lies before the far side. Depth grows toward the eye.
            depth.depth_compare = Some(CompareFunction::LessEqual);
            depth.depth_write_enabled = Some(false);
        }
        // Alpha is what stays of the street below, colour what the lamps add.
        let part = |src_factor, dst_factor| BlendComponent { src_factor, dst_factor, operation: BlendOperation::Add };
        for target in descriptor.fragment.iter_mut().flat_map(|f| f.targets.iter_mut().flatten()) {
            target.blend = Some(BlendState {
                color: part(BlendFactor::One, BlendFactor::SrcAlpha),
                alpha: part(BlendFactor::Zero, BlendFactor::One),
            });
        }
        Ok(())
    }
}

/// Three models of one kind, plainer with distance.
struct Kind {
    levels: [(Handle<Mesh>, usize); 3],
    /// Height of the driver's eyes.
    eyes: f32,
}
struct Slot {
    entity: Entity,
    /// The vehicle's number in `FleetCar`. None while the slot is free.
    id: Option<i64>,
    kind: usize,
    level: usize,
    seen: bool,
}
#[derive(Resource)]
struct Garage {
    kinds: Vec<Kind>,
    slots: Vec<Slot>,
    by_id: HashMap<i64, usize>,
    data: Vec<Car>,
    cars: Handle<ShaderBuffer>,
    paint: Handle<Paint>,
    pools: Handle<Pools>,
}

pub fn plugin(app: &mut App) {
    app.init_resource::<Fleet>()
        .init_resource::<StreetClock>()
        .add_plugins((MaterialPlugin::<Paint>::default(), MaterialPlugin::<Pools>::default()))
        .add_systems(Startup, (setup, raise))
        .add_systems(Update, (parade.before(ShowFleet), (show, poles, weather, signals).in_set(ShowFleet), pose.after(crate::drive::watch).before(ShowFleet), wind.before(ShowFleet)));
}

/// The models, 18 bytes a corner: see `readModels` in src/fleet.ts.
fn models(meshes: &mut Assets<Mesh>) -> Vec<Kind> {
    let bytes = std::fs::read(baked().join("fleet/models.bin")).expect("Bake the vehicles first: tools/bake-fleet.mts");
    let count = |at: usize| u32::from_le_bytes(bytes[at..at + 4].try_into().unwrap()) as usize;
    let mut at = 0;
    let mut level = || {
        let (vertices, indices) = (count(at), count(at + 4));
        let (from, to) = (at + 8, at + 8 + vertices * 18);
        at = to + indices * 2;
        let (mut p, mut n, mut c, mut uv) = (vec![], vec![], vec![], vec![]);
        let mut header = 0f32;
        for v in bytes[from..to].chunks_exact(18) {
            let short = |o: usize| i16::from_le_bytes([v[o], v[o + 1]]) as f32;
            p.push([0, 2, 4].map(|o| short(o) / 2000.));
            n.push(Vec3::new(v[6] as i8 as f32, v[7] as i8 as f32, v[8] as i8 as f32).normalize_or(Vec3::Y).to_array());
            // Alpha holds the kind of surface, and 128 more for what turns
            // with the wheels. The colour stays in sRGB, which eight bits suit.
            c.push([v[9], v[10], v[11], v[12] | (v[13] & 1) << 7].map(|b| b as f32 / 255.));
            uv.push([short(14) / 4096., short(16) / 4096.]);
            if v[12] == 19 {
                header = header.max(p.last().unwrap()[1]);
            }
        }
        let index = bytes[to..at].chunks_exact(2).map(|b| u16::from_le_bytes([b[0], b[1]])).collect();
        // Both worlds, or the engine forgets how to unpack it: see `pack` in city.rs.
        let mut m = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::all())
            .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, p)
            .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, n)
            .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, c)
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, uv)
            .with_inserted_indices(Indices::U16(index));
        // 20 bytes a corner.
        if let Err(why) = m.compress_mesh(&MeshCompressionArgs::regular()) {
            warn!("Vehicle kept at full size: {why:?}");
        }
        ((meshes.add(m), indices / 3), header)
    };
    (0..KINDS)
        .map(|_| {
            let [a, b, c] = [level(), level(), level()];
            Kind { levels: [a.0, b.0, c.0], eyes: a.1 - 0.177 }
        })
        .collect()
}

/// A picture with its mips, from the baked files.
pub fn picture(name: &str, mode: ImageAddressMode, anisotropy_clamp: u16) -> Image {
    let bytes = std::fs::read(baked().join(name)).expect(name);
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
        address_mode_u: mode,
        address_mode_v: mode,
        mag_filter: ImageFilterMode::Linear,
        min_filter: ImageFilterMode::Linear,
        mipmap_filter: ImageFilterMode::Linear,
        anisotropy_clamp,
        ..default()
    });
    image
}

fn setup(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut images: ResMut<Assets<Image>>,
    mut paints: ResMut<Assets<Paint>>,
    mut grounds: ResMut<Assets<Pools>>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
) {
    let kinds = models(&mut meshes);
    let data = vec![NOBODY; CAPACITY];
    let cars = buffers.add(ShaderBuffer::from(data.clone()));
    let paint = paints.add(Paint {
        weather: default(),
        atlas: images.add(picture("fleet/atlas.zst1", ImageAddressMode::ClampToEdge, 4)),
        coats: images.add(picture("fleet/finish.zst1", ImageAddressMode::Repeat, 2)),
        cars: cars.clone(),
    });
    let pools = grounds.add(Pools { weather: default(), cars: cars.clone() });
    let slots = (0..CAPACITY)
        .map(|i| Slot {
            entity: commands
                .spawn((
                    Mesh3d(kinds[0].levels[2].0.clone()),
                    MeshMaterial3d(paint.clone()),
                    MeshTag::new(i as u32),
                    Weight("vehicle", kinds[0].levels[2].1),
                    Transform::default(),
                    Visibility::Hidden,
                    NotShadowCaster,
                ))
                .id(),
            id: None, kind: 0, level: 2, seen: false,
        })
        .collect();
    // One box for each slot. The shader puts it around its car.
    let (mut corners, mut slot, mut index) = (vec![], vec![], vec![]);
    for i in 0..CAPACITY as u32 {
        for k in 0..8u32 {
            corners.push([k & 1, k >> 1 & 1, k >> 2].map(|b| b as f32));
            slot.push([i as f32, 0.]);
        }
        index.extend([
            0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
            2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6u32,
        ].map(|k| i * 8 + k));
    }
    let boxes = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, corners)
        .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, slot)
        .with_inserted_indices(Indices::U32(index));
    commands.spawn((
        Mesh3d(meshes.add(boxes)),
        MeshMaterial3d(pools.clone()),
        NoFrustumCulling,
        NotShadowCaster,
        NotShadowReceiver,
    ));
    commands.insert_resource(Garage { kinds, slots, by_id: HashMap::new(), data, cars, paint, pools });
}

/// A pole on the roof of a trolleybus.
#[derive(Component)]
struct Pole(usize);
/// Each pole, its spring housing and contact shoe share one revolved mesh, a metre long.
fn raise(mut commands: Commands, mut meshes: ResMut<Assets<Mesh>>, mut paints: ResMut<Assets<StandardMaterial>>) {
    let outline = [(0.14, 0.), (0.14, 0.028), (0.067, 0.044), (0.067, 0.17), (0.035, 0.18), (0.032, 0.963), (0.064, 0.97), (0.064, 1.)].map(|(r, y)| Vec2::new(r, y));
    let mut shape = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD);
    let (mut points, mut normals) = (vec![], vec![]);
    let at = |p: Vec2, k: usize| { let (s, c) = (k as f32 * std::f32::consts::TAU / 6.).sin_cos(); Vec3::new(p.x * c, p.y, p.x * s) };
    for w in outline.windows(2) {
        for k in 0..6 {
            let [a, b, c, d] = [at(w[0], k), at(w[1], k), at(w[1], k + 1), at(w[0], k + 1)];
            let n = (b - a).cross(d - a).normalize();
            points.extend([a, b, c, a, c, d]);
            normals.extend([n; 6]);
        }
    }
    shape.insert_attribute(Mesh::ATTRIBUTE_POSITION, points);
    shape.insert_attribute(Mesh::ATTRIBUTE_NORMAL, normals);
    let (shape, paint) = (meshes.add(shape), paints.add(StandardMaterial { base_color: Color::srgb_u8(0x41, 0x47, 0x4f), perceptual_roughness: 0.65, ..default() }));
    for i in 0..POLES {
        commands.spawn((Pole(i), Mesh3d(shape.clone()), MeshMaterial3d(paint.clone()), Visibility::Hidden));
    }
}
/// From the pivots on the roof to where the shoes touch the wires.
fn poles(fleet: Res<Fleet>, eye: Single<&GlobalTransform, With<Eye>>, mut drawn: Query<(&Pole, &mut Transform, &mut Visibility), Without<Eye>>) {
    let at = eye.translation();
    let rods: Vec<Transform> = fleet.cars.iter().filter_map(|c| Some((c, c.contacts?))).flat_map(|(car, shoes)| {
        let spot = Vec3::new(car.x as f32, car.y as f32, car.z as f32);
        let turn = Quat::from_euler(EulerRot::YXZ, -car.heading as f32, car.pitch as f32, car.roll as f32);
        [(-0.31, shoes[0]), (0.31, shoes[1])].into_iter().filter_map(move |(x, shoe)| {
            let pivot = spot + turn * Vec3::new(x, 3.2, 0.);
            let axis = Vec3::from_array(shoe.map(|v| v as f32)) - pivot;
            let length = axis.length();
            (spot.distance_squared(at) < 160. * 160. && (0.5..=9.).contains(&length)).then(|| Transform {
                translation: pivot, rotation: Quat::from_rotation_arc(Vec3::Y, axis / length), scale: Vec3::new(1., length, 1.),
            })
        })
    }).collect();
    for (pole, mut place, mut shown) in &mut drawn {
        let rod = rods.get(pole.0);
        if let Some(rod) = rod { *place = *rod }
        shown.set_if_neq(if rod.is_some() { Visibility::Inherited } else { Visibility::Hidden });
    }
}

/// Does traffic drive with its lamps on?
fn lamps_on(mood: &Mood) -> bool {
    mood.night > 0.3 || mood.rain > 0.3
}

fn weather(mood: Res<Mood>, garage: Res<Garage>, mut paints: ResMut<Assets<Paint>>, mut grounds: ResMut<Assets<Pools>>) {
    if !mood.is_changed() {
        return;
    }
    let now = Weather { rain: mood.rain, night: mood.night, lamps: lamps_on(&mood) as u8 as f32, pad: 0., sheen: Sheen::of(&mood) };
    if let Some(mut m) = paints.get_mut(&garage.paint) {
        m.weather = now;
    }
    if let Some(mut m) = grounds.get_mut(&garage.pools) {
        m.weather = now;
    }
}

/// Keep every light of the city on the traffic's clock. The shaders count
/// engine time, which runs as fast, so they only hear of it when the two part.
fn signals(clock: Res<StreetClock>, time: Res<Time>, mut city: ResMut<Assets<CityMaterial>>, mut last: Local<f64>) {
    if !clock.is_changed() || clock.is_added() {
        return;
    }
    let ahead = (clock.0 - time.elapsed_secs_wrapped() as f64).rem_euclid(32.);
    if ((ahead - *last + 16.).rem_euclid(32.) - 16.).abs() < 0.1 {
        return;
    }
    *last = ahead;
    let streets: Vec<_> = city.iter().filter(|(_, m)| m.role == Role::Street).map(|(id, _)| id).collect();
    for id in streets {
        if let Some(mut m) = city.get_mut(id) {
            m.settings.clock = ahead as f32;
        }
    }
}

/// Where the next plainer model takes over, in square metres of distance.
fn level(car: &FleetCar, d2: f64, was: Option<usize>) -> usize {
    // Rows of cars standing in the blok car parks pass on coarser models.
    let scale = if (car.id as f64) < -1.99e9 { 0.18 } else if car.kind == BUS { 2.4 } else { 1. };
    // A little further before going back, or a car at the edge would flicker.
    let edge = |far: f64, l: usize| d2 < far * scale * if was.is_some_and(|w| w <= l) { 1.1 } else { 1. };
    if edge(484., 0) { 0 } else if edge(4356., 1) { 1 } else { 2 }
}

/// Metres that a vehicle has driven, for the street that its paint mirrors: a
/// place in the world would race past while it turns. Each starts somewhere
/// else, so that no two in a row mirror the same houses. They start over after
/// 2574 m like the taxi's in `trim.rs`, at least 1287 m after it came.
fn gone(car: &FleetCar) -> f32 {
    let start = (car.id.rem_euclid(1287) * 397 % 1287) as f64;
    (start + car.spin * DIMENSIONS[car.kind].radius).rem_euclid(2574.) as f32
}

fn linear(hex: u32) -> [f32; 3] {
    let c = Color::srgb_u8((hex >> 16) as u8, (hex >> 8) as u8, hex as u8).to_linear();
    [c.red, c.green, c.blue]
}

/// Bring the pool of drawn vehicles in line with `Fleet`. A vehicle keeps its
/// slot for as long as it is there, so the engine knows how far it moved.
#[allow(clippy::type_complexity)]
fn show(
    mut commands: Commands,
    fleet: Res<Fleet>,
    garage: ResMut<Garage>,
    eye: Single<&GlobalTransform, With<Eye>>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    mut drawn: Query<(&mut Transform, &mut Visibility, &mut Mesh3d, &mut Weight), Without<Eye>>,
    mut order: Local<Vec<(f64, usize)>>,
    mut fresh: Local<Vec<usize>>,
) {
    let garage = garage.into_inner();
    let at = eye.translation().as_dvec3();
    order.clear();
    order.extend(fleet.cars.iter().enumerate().filter(|(_, c)| c.kind < KINDS).map(|(i, c)| {
        ((c.x - at.x).powi(2) + (c.z - at.z).powi(2), i)
    }));
    if order.len() > CAPACITY {
        order.select_nth_unstable_by(CAPACITY, |a, b| a.0.total_cmp(&b.0));
        order.truncate(CAPACITY);
    }
    for slot in &mut garage.slots {
        slot.seen = false;
    }
    // Those already drawn first, then newcomers into what is left.
    fresh.clear();
    for (n, (_, i)) in order.iter().enumerate() {
        match garage.by_id.get(&fleet.cars[*i].id) {
            Some(s) if !garage.slots[*s].seen => garage.slots[*s].seen = true,
            _ => fresh.push(n),
        }
    }
    let mut changed = false;
    for (i, slot) in garage.slots.iter_mut().enumerate() {
        if let Some(id) = slot.id.filter(|_| !slot.seen) {
            garage.by_id.remove(&id);
            slot.id = None;
            garage.data[i] = NOBODY;
            changed = true;
            if let Ok((_, mut shown, ..)) = drawn.get_mut(slot.entity) {
                shown.set_if_neq(Visibility::Hidden);
            }
        }
    }
    let mut free = 0;
    for n in fresh.iter() {
        let car = &fleet.cars[order[*n].1];
        if garage.by_id.contains_key(&car.id) {
            continue; // Two with one number: draw one.
        }
        while garage.slots[free].id.is_some() {
            free += 1;
        }
        garage.slots[free].id = Some(car.id);
        garage.by_id.insert(car.id, free);
    }
    for (d2, i) in order.iter() {
        let car = &fleet.cars[*i];
        let s = garage.by_id[&car.id];
        let slot = &mut garage.slots[s];
        let Ok((mut place, mut shown, mut shape, mut weight)) = drawn.get_mut(slot.entity) else { continue };
        let new = *shown == Visibility::Hidden;
        let level = level(car, *d2, (!new).then_some(slot.level));
        let kind = body(car);
        if new || slot.kind != kind || slot.level != level {
            let (mesh, triangles) = &garage.kinds[kind].levels[level];
            shape.0 = mesh.clone();
            weight.1 = *triangles;
            // Far cars have no shadow of their own, the patch below has to do.
            if (level == 2) != (slot.level == 2) {
                let mut e = commands.entity(slot.entity);
                if level == 2 { e.insert(NotShadowCaster); } else { e.remove::<NotShadowCaster>(); }
            }
            (slot.kind, slot.level) = (kind, level);
        }
        shown.set_if_neq(Visibility::Inherited);
        let spot = Vec3::new(car.x as f32, car.y as f32, car.z as f32);
        let turn = |roll: f64| Quat::from_euler(EulerRot::YXZ, -car.heading as f32, car.pitch as f32, roll as f32);
        place.set_if_neq(Transform { translation: spot, rotation: turn(car.roll), scale: Vec3::ONE });

        let size = &DIMENSIONS[car.kind];
        let spin = (car.spin % std::f64::consts::TAU) as f32;
        let was = &garage.data[s];
        let (cos, sin) = (spin.cos(), spin.sin());
        let before = if new { [cos, sin] } else { [was.spin[0], was.spin[1]] };
        let [r, g, b] = linear(if car.kind == 3 { 0xf3f2ee } else { car.color });
        // The web game's sum of 32 bit whole numbers.
        let plate = ((car.id as i32).wrapping_mul(211).wrapping_add(73) & 127) as f32;
        let lamps = if car.parked { -1. } else { car.braking as u8 as f32 + 2. * car.warning as u8 as f32 };
        let patch = match car.kind {
            _ if car.fall.is_some() => -1.,
            BICYCLE => 1.,
            SCOOTER => 2.,
            _ => 0.,
        };
        let now = Car {
            spin: [cos, sin, before[0], before[1]],
            paint: [r, g, b, garage.kinds[kind].eyes],
            lamp: [lamps, plate, if car.blinking { car.indicator as f32 } else { 0. }, patch],
            place: [spot.x, spot.y, spot.z, size.width as f32],
            // A leaning bicycle keeps both patches on the road.
            turn: turn(if courier(car.kind) { 0. } else { car.roll }).to_array(),
            length: size.length as f32,
            board: car.bus_board.unwrap_or(0) as f32,
            gone: gone(car),
            pad: 0.,
        };
        if *was != now {
            garage.data[s] = now;
            changed = true;
        }
    }
    if changed && let Some(mut buffer) = buffers.get_mut(&garage.cars) {
        buffer.clear();
        buffer.extend_from_slice(&garage.data);
    }
}

/// For close pictures: `ZS_EYE=x,y,z,x,y,z` holds the camera at the first point,
/// so many metres above the ground, and looks at the second. `ZS_EYE=car,...`
/// counts from the taxi: right, up and back.
fn pose(town: Res<Town>, taxi: Res<crate::drive::Taxi>, mut eye: Single<&mut Transform, With<Eye>>) {
    let Ok(words) = std::env::var("ZS_EYE") else { return };
    let n: Vec<f32> = words.split(',').filter_map(|w| w.parse().ok()).collect();
    let [x, y, z, a, b, c] = n[..] else { return };
    if words.starts_with("car") {
        let s = &taxi.state;
        let body = Transform::from_xyz(s.x as f32, s.y as f32, s.z as f32).with_rotation(crate::drive::facing(s));
        **eye = Transform::from_translation(body * Vec3::new(x, y, z)).looking_at(body * Vec3::new(a, b, c), Vec3::Y);
        return;
    }
    let above = |x: f32, y: f32, z: f32| Vec3::new(x, town.roads.land.at(x as f64, z as f64) as f32 + y, z);
    **eye = Transform::from_translation(above(x, y, z)).looking_at(above(a, b, c), Vec3::Y);
}

/// `ZS_CLOCK=13` starts the traffic lights at so many seconds.
fn wind(time: Res<Time>, mut clock: ResMut<StreetClock>, mut from: Local<Option<Option<f64>>>) {
    let from = from.get_or_insert_with(|| std::env::var("ZS_CLOCK").ok().and_then(|v| v.parse().ok()));
    if let Some(from) = from {
        clock.0 = *from + time.elapsed_secs_f64();
    }
}

const COATS: [u32; 10] =
    [0xb7bdc2, 0x23292f, 0x8f1d22, 0x2b4a78, 0xe7e6e0, 0x596066, 0x7a7f45, 0xc2a13a, 0x1d5a50, 0x6f2f22];

/// Cars to look at before there is any traffic. `ZS_FLEET=row` lines up every
/// kind on Terazije at 792,204, `ZS_FLEET=street` puts 230 on the streets around.
/// `ZS_FLEET_DRIVE=1` lets the latter roll along at 8 m/s, `ZS_FLEET_TURN=0.75`
/// turns each in the row by so many degrees.
fn parade(
    time: Res<Time>,
    args: Res<crate::Args>,
    town: Res<Town>,
    mut fleet: ResMut<Fleet>,
    mut done: Local<bool>,
) {
    let roads = &town.roads;
    if !*done {
        *done = true;
        let Ok(what) = std::env::var("ZS_FLEET") else { return };
        // The row stays where it is, so that the taxi can stand anywhere along it.
        let at = if what == "row" { Vec3::new(792.042, 204.236, -50.163) } else { args.at };
        let (x, z, h) = (at.x as f64, at.y as f64, (at.z as f64).to_radians());
        let mut add = |kind: usize, x: f64, z: f64, y: f64, heading: f64| {
            let n = fleet.cars.len();
            let (fx, fz) = (heading.sin(), -heading.cos());
            let y = |a: f64| roads.ground(x + fx * a, z + fz * a, y).y;
            let half = DIMENSIONS[kind].length * 0.3;
            fleet.cars.push(FleetCar {
                id: n as i64 + 1, kind, x, y: (y(half) + y(-half)) / 2., z, heading,
                pitch: ((y(half) - y(-half)) / (2. * half)).atan(),
                color: match kind { BUS => 0xb22a2c, _ => COATS[(n * 7 + 3) % 10] },
                speed: 8., ..default()
            });
        };
        if what == "row" {
            // Two files, one on each side of the taxi's path.
            let mut ahead = [7.5, 7.5];
            let more = std::env::var("ZS_FLEET_TURN").ok().and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.).to_radians();
            for kind in 0..KINDS {
                let side = (ahead[1] < ahead[0]) as usize;
                let half = DIMENSIONS[kind].length / 2.;
                let (along, across) = (ahead[side] + half, side as f64 * 3.6 - 7.);
                ahead[side] += 2. * half + 1.6;
                let (x, z) = (x + h.sin() * along + h.cos() * across, z - h.cos() * along + h.sin() * across);
                add(kind, x, z, roads.land.at(x, z), h + more + if side == 1 { 0. } else { std::f64::consts::PI });
            }
            for (i, car) in fleet.cars.iter_mut().enumerate() {
                car.parked = matches!(i, 2 | 9);
                car.braking = matches!(i, 1 | 8 | 13);
                car.indicator = if i == 12 { 1 } else { -1 };
                car.blinking = matches!(i, 0 | 12);
                if car.parked || car.braking {
                    car.speed = 0.;
                }
                if i == SCOOTER {
                    (car.fall, car.roll) = (Some(Box::default()), 1.45);
                    (car.speed, car.y) = (0., car.y + 0.12);
                }
            }
        } else if what == "street" {
            let mut spots: Vec<(f64, f64)> = vec![(x, z)];
            'all: for ring in 1..60 {
                for step in 0..ring * 6 {
                    let a = step as f64 / (ring * 6) as f64 * std::f64::consts::TAU;
                    let r = ring as f64 * 6.;
                    let Some(p) = roads.place(x + a.sin() * r, z - a.cos() * r, Some(a), false, None) else { continue };
                    if spots.iter().any(|s| (s.0 - p.x).hypot(s.1 - p.z) < 8.5) {
                        continue;
                    }
                    spots.push((p.x, p.z));
                    let n = spots.len();
                    add([0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 4][n * 5 % 17], p.x, p.z, p.y, p.heading);
                    if n > 230 {
                        break 'all;
                    }
                }
            }
            info!("{} test cars on the streets", fleet.cars.len());
            let rolling = std::env::var("ZS_FLEET_DRIVE").is_ok();
            for (i, car) in fleet.cars.iter_mut().enumerate() {
                car.parked = i % 5 == 4;
                car.braking = i % 4 == 1;
                car.speed = if rolling && !car.parked { 8. } else { 0. };
            }
        }
        return;
    }
    if fleet.cars.is_empty() || std::env::var_os("ZS_FLEET").is_none() {
        return;
    }
    let (dt, moves) = (time.delta_secs_f64(), std::env::var_os("ZS_FLEET_DRIVE").is_some());
    for car in fleet.cars.iter_mut().filter(|c| c.speed > 0. && !c.parked) {
        car.spin += car.speed * dt / DIMENSIONS[car.kind].radius;
        if moves {
            car.x += car.heading.sin() * car.speed * dt;
            car.z -= car.heading.cos() * car.speed * dt;
            car.y = roads.ground(car.x, car.z, car.y).y;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn the_street_in_the_paint_moves_with_the_wheels_alone() {
        let car = |id: i64, spin: f64, heading: f64| FleetCar { id, spin, heading, ..default() };
        // Turning on the spot, or standing elsewhere, changes nothing.
        assert_eq!(gone(&car(7, 3., 0.)), gone(&FleetCar { x: 900., z: -400., ..car(7, 3., 0.013) }));
        let radius = DIMENSIONS[0].radius;
        assert!((gone(&car(7, 3. + 2. / radius, 0.)) - gone(&car(7, 3., 0.)) - 2.).abs() < 1e-3);
        for id in -3000..3000 {
            let fresh = gone(&car(id, 0., 0.));
            assert!((0. ..1287.).contains(&fresh));
            // Neighbours do not mirror the same house.
            assert!((fresh - gone(&car(id + 1, 0., 0.))).abs() > 18. || (id + 1).rem_euclid(1287) == 0, "{id}");
        }
        // It starts over as the taxi's does.
        let far = (2580. - gone(&car(7, 0., 0.)) as f64) / radius;
        assert!((gone(&car(7, far, 0.)) - 6.).abs() < 1e-2);
        // The ids of parked cars run far below nought.
        assert!((0. ..1287.).contains(&gone(&car(i64::MIN + 5, 0., 0.))));
    }
}
