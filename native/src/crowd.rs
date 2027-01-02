//! People on the pavements and couriers in the saddle, up to 176 of them. The
//! processor bends 13 joints for each, the shader fits one mesh to every body.
//! From src/people/{ensemble,delivery-gear}.ts.
//!
//! Fill `Crowd` in `CrowdSet::Fill`, every frame, in the order they matter.
mod carried;
mod life;
mod parade;
mod person;
mod pose;
#[cfg(test)]
mod trial;

use crate::{city::{Weight, baked}, drive, sky::{Eye, Mood, Quality, Sun}};
use bevy::{
    asset::RenderAssetUsages,
    camera::{primitives::Aabb, visibility::{NoAutoAabb, NoFrustumCulling, RenderLayers}},
    image::{ImageAddressMode, ImageFilterMode, ImageSampler, ImageSamplerDescriptor},
    light::{NotShadowCaster, NotShadowReceiver},
    material::OpaqueRendererMethod,
    math::{Affine3A, Vec3A},
    mesh::{Indices, MeshTag, MeshVertexAttribute, MeshVertexBufferLayoutRef, PrimitiveTopology, VertexAttributeValues, VertexFormat},
    pbr::{MaterialPipeline, MaterialPipelineKey},
    platform::collections::HashMap,
    prelude::*,
    render::{
        render_resource::{
            AsBindGroup, Extent3d, Face, RenderPipelineDescriptor, SpecializedMeshPipelineError, TextureDimension, TextureFormat,
        },
        storage::ShaderBuffer,
    },
    shader::ShaderRef,
};
use pose::{Pose, smooth};
pub use pose::{BONES, Bones, CHEST, HEAD, HIPS, L_BICEP, L_THIGH, R_BICEP, R_THIGH, euler};
use serde::Deserialize;
use std::collections::VecDeque;
use zuta_sim::{figure::{Figure, Look}, look::Fabric};

/// Everyone in the streets. Whoever simulates them writes this each frame.
#[derive(Resource, Default)]
pub struct Crowd {
    pub figures: Vec<Figure>,
    /// Seconds, for breath and talking hands.
    pub clock: f64,
    /// 0 dry clothes, 1 soaked.
    pub wet: f64,
    /// The taxi's own fare, who comes before everyone else.
    pub rider: Option<Rider>,
}
/// Someone posed by hand, in a frame that may be that of a car.
pub struct Rider {
    pub id: u64,
    pub look: std::sync::Arc<Look>,
    pub at: Transform,
    pub bones: Bones,
    pub hands: [Affine3A; 2],
    pub face: Features,
    /// 1 when the frame is that of the car, whose roof keeps the sky out.
    pub aboard: f32,
    /// How far the belt is drawn across, 0 to 1.
    pub belted: f32,
    /// 1 there, 0 gone.
    pub shown: f32,
}
/// What the street's people are too far away to show.
#[derive(Clone, Copy, Default)]
pub struct Features {
    /// 0 shut, 1 wide open.
    pub mouth: f32,
    pub blink: f32,
    /// Where the eyes turn from straight ahead, to the left and up, in radians.
    pub gaze: Vec2,
    /// How far the right and left fingers are closed.
    pub grip: [f32; 2],
}
#[derive(SystemSet, Debug, Clone, PartialEq, Eq, Hash)]
pub enum CrowdSet { Fill, Draw }

const CAPACITY: usize = 176;
/// Metres to the simplest model, and to where nobody is drawn.
const FAR: f32 = 43.;
const REACH: f32 = 210.;
/// Up to this many are drawn finely besides the taxi's rider, the nearest within
/// so many metres, and each comes and goes in so many seconds.
const CLOSEST: usize = 8;
const NEAR: f32 = 9.;
const TURN: f32 = 0.24;
/// Within this the shadow is that of the better model.
const SHADED: f32 = 14.;
// The buffer of assets/shaders/crowd_data.wesl, in entries of four numbers.
const PEOPLE: usize = 48;
const JOINTS: usize = BONES * 3;
const ROW: usize = JOINTS * 2 + person::WORN;
const PATCHES: usize = PEOPLE + ROW * CAPACITY;
/// What only those drawn finely have, the taxi's rider first: two bones for the
/// hands now and a frame ago, and how the face looks.
const OWN: usize = PATCHES + CAPACITY * 9;
const OWN_ROW: usize = 15;
const TOTAL: usize = OWN + OWN_ROW * (CLOSEST + 1);
/// Metres to where the rider is drawn as finely as they can be.
const CLOSE: f32 = 17.;
const _: () = assert!(ROW == 146);
/// Shadow maps draw stand-ins on this layer, the next simpler model. The
/// lights look at it, the camera does not.
pub const STAND_INS: usize = 1;

const WAY: MeshVertexAttribute = MeshVertexAttribute::new("CrowdNormal", 0x5a53_0001, VertexFormat::Snorm8x4);
const RIG: MeshVertexAttribute = MeshVertexAttribute::new("CrowdRig", 0x5a53_0002, VertexFormat::Uint8x4);
const SWELL: MeshVertexAttribute = MeshVertexAttribute::new("CrowdSwell", 0x5a53_0003, VertexFormat::Snorm8x4);

const EDGE: MeshVertexAttribute = MeshVertexAttribute::new("CrowdEdge", 0x5a53_0007, VertexFormat::Snorm8x4);

const TILT: MeshVertexAttribute = MeshVertexAttribute::new("RiderNormal", 0x5a53_0004, VertexFormat::Snorm16x4);
const BEND: MeshVertexAttribute = MeshVertexAttribute::new("RiderBend", 0x5a53_0005, VertexFormat::Float32x4);
const MARK: MeshVertexAttribute = MeshVertexAttribute::new("RiderMark", 0x5a53_0006, VertexFormat::Snorm16x4);

/// Who a material is for. What has holes, or is seen from both sides, is drawn
/// apart from the rest of a fine body: the graphics chip sorts out hidden pixels
/// early only where a shader can not throw them away. A ghost is someone of the
/// street about to change into their fine body or back.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub enum Cut { Street, Ghost, Solid, Loose }
impl From<&People> for Cut { fn from(p: &People) -> Self { p.cut } }

#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
#[bind_group_data(Cut)]
pub struct People {
    /// Fine bodies have more corners and a shader to themselves.
    cut: Cut,
    #[storage(0, read_only)]
    crowd: Handle<ShaderBuffer>,
    #[texture(1, dimension = "2d_array")]
    #[sampler(2)]
    cloths: Handle<Image>,
}
impl Material for People {
    fn prepass_vertex_shader() -> ShaderRef { "shaders/crowd.wesl".into() }
    fn deferred_vertex_shader() -> ShaderRef { "shaders/crowd.wesl".into() }
    fn deferred_fragment_shader() -> ShaderRef { "shaders/crowd.wesl".into() }
    fn opaque_render_method(&self) -> OpaqueRendererMethod { OpaqueRendererMethod::Deferred }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        key: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        // The engine also prepares a forward pipeline, which nobody draws with.
        if descriptor.vertex.shader_defs.contains(&"PREPASS_PIPELINE".into()) {
            if matches!(key.bind_group_data, Cut::Solid | Cut::Loose) {
                descriptor.vertex.buffers = vec![layout.0.get_layout(&[
                    Mesh::ATTRIBUTE_POSITION.at_shader_location(0),
                    TILT.at_shader_location(1),
                    RIG.at_shader_location(2),
                    SWELL.at_shader_location(3),
                    BEND.at_shader_location(4),
                    MARK.at_shader_location(5),
                ])?];
                descriptor.vertex.shader = RIDER.get().unwrap().clone();
                let loose = key.bind_group_data == Cut::Loose;
                if let Some(f) = &mut descriptor.fragment {
                    f.shader = RIDER.get().unwrap().clone();
                    if loose { f.shader_defs.push("LOOSE".into()) }
                }
                descriptor.primitive.cull_mode = if loose { None } else { Some(Face::Back) };
                return Ok(());
            }
            descriptor.vertex.buffers = vec![layout.0.get_layout(&[
                Mesh::ATTRIBUTE_POSITION.at_shader_location(0),
                WAY.at_shader_location(1),
                RIG.at_shader_location(2),
                SWELL.at_shader_location(3),
                EDGE.at_shader_location(4),
            ])?];
            if key.bind_group_data == Cut::Ghost && let Some(f) = &mut descriptor.fragment { f.shader_defs.push("LOOSE".into()) }
            descriptor.primitive.cull_mode = Some(Face::Back);
        }
        Ok(())
    }
}

/// The pipeline is put together where nothing can be loaded.
static RIDER: std::sync::OnceLock<Handle<bevy::shader::Shader>> = std::sync::OnceLock::new();

/// The dark patches under feet, which no lamp here would cast.
#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
struct Patches {
    #[storage(0, read_only)]
    crowd: Handle<ShaderBuffer>,
}
impl Material for Patches {
    fn vertex_shader() -> ShaderRef { "shaders/crowd_patch.wesl".into() }
    fn fragment_shader() -> ShaderRef { "shaders/crowd_patch.wesl".into() }
    fn alpha_mode(&self) -> AlphaMode { AlphaMode::Blend }
    fn enable_prepass() -> bool { false }
    fn enable_shadows() -> bool { false }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        _: &MeshVertexBufferLayoutRef,
        _: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        descriptor.primitive.cull_mode = None;
        if let Some(depth) = &mut descriptor.depth_stencil {
            // Depth grows toward the eye: over the paving, under the shoe.
            depth.bias.constant = 4;
            depth.bias.slope_scale = 1.;
        }
        Ok(())
    }
}

#[derive(Deserialize)]
struct File { people: Vec<Body>, streets: Vec<Body>, riders: Vec<Body>, finishes: Vec<[f32; 4]>, gear: Vec<Body> }
#[derive(Deserialize)]
struct Body { vertices: usize, indices: usize, at: usize }

/// The place someone keeps for as long as they are in the picture.
struct Seat { slot: usize, frame: u64, bones: [[f32; 4]; JOINTS] }
type Shape = (Handle<Mesh>, usize);
/// A fine mesh, sorted by garment and kind so that only what is worn is touched.
struct Cloth(Vec<Piece>);
struct Piece { part: usize, kind: i32, corners: Vec<[u8; 52]>, index: Vec<u32> }
impl Cloth {
    fn new(corners: &[[u8; 52]], index: &[u32]) -> Self {
        let mut pieces: Vec<Piece> = vec![];
        let mut renamed = vec![u32::MAX; corners.len()];
        for t in index.chunks_exact(3) {
            let v = &corners[t[0] as usize];
            let (part, kind) = (v[23] as usize, (i16::from_le_bytes([v[18], v[19]]) as f32 / 32767. * 16.).round() as i32);
            let k = pieces.iter().position(|p| (p.part, p.kind) == (part, kind)).unwrap_or_else(|| {
                pieces.push(Piece { part, kind, corners: vec![], index: vec![] });
                pieces.len() - 1
            });
            let p = &mut pieces[k];
            for &c in t {
                let to = &mut renamed[c as usize];
                // A corner shared by two pieces is in both of them.
                if p.corners.get(*to as usize) != Some(&corners[c as usize]) {
                    *to = p.corners.len() as u32;
                    p.corners.push(corners[c as usize]);
                }
                p.index.push(*to);
            }
        }
        Self(pieces)
    }
    /// Cut a mesh with only what somebody wears: the solid or the loose half.
    fn cut(&self, worn: &[[f32; 4]; person::WORN], loose: bool) -> Mesh {
        // The kinds of tools/rider.mts.
        const STRAND: i32 = 3;
        const BELT: i32 = 4;
        const VEIL: i32 = 5;
        const CAP: i32 = 6;
        const HULL: i32 = 9;
        let long = worn[Fabric::LongHair as usize];
        let veiled = long[3] > 0. && long[..3].iter().all(|c| *c > 0.8);
        let wears = |&&Piece { part, kind, .. }: &&Piece| {
            let hole = (STRAND..=CAP).contains(&kind) || kind == HULL || part == Fabric::Glasses as usize || part == Fabric::Lens as usize;
            let there = match kind {
                BELT => true,
                VEIL => veiled,
                STRAND if part == Fabric::LongHair as usize && veiled => false,
                _ if part >= person::CUTS => worn[person::HAIRDO][3] as usize == part - person::CUTS,
                // What a hand picks up now and then has to be there.
                _ => worn[part][3] > 0. || [Fabric::Phone, Fabric::Screen, Fabric::Cup].iter().any(|f| *f as usize == part),
            };
            hole == loose && there
        };
        let (mut corners, mut index) = (Vec::new(), Vec::new());
        for p in self.0.iter().filter(wears) {
            let from = corners.len() as u32;
            corners.extend_from_slice(&p.corners);
            // Under a hood only the hair at the forehead is left.
            let hidden = |t: &[u32]| t.iter().all(|k| { let c = &p.corners[*k as usize]; f32::from_le_bytes([c[8], c[9], c[10], c[11]]) > -0.03 });
            let hood = p.part >= person::CUTS && worn[person::HOOD_UP][3] > 0.;
            index.extend(p.index.chunks_exact(3).filter(|t| !hood || !hidden(t)).flatten().map(|k| k + from));
        }
        sew(&corners, index)
    }
}
fn sew(corners: &[[u8; 52]], index: Vec<u32>) -> Mesh {
    let float = |v: &[u8; 52], o: usize| f32::from_le_bytes([v[o], v[o + 1], v[o + 2], v[o + 3]]);
    let wide = |o: usize| VertexAttributeValues::Snorm16x4(corners.iter().map(|v| [0, 2, 4, 6].map(|k| i16::from_le_bytes([v[o + k], v[o + k + 1]]))).collect());
    Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, corners.iter().map(|v| [0, 4, 8].map(|o| float(v, o))).collect::<Vec<_>>())
        .with_inserted_attribute(TILT, wide(12))
        .with_inserted_attribute(RIG, VertexAttributeValues::Uint8x4(corners.iter().map(|v| [0, 1, 2, 3].map(|k| v[20 + k])).collect()))
        .with_inserted_attribute(SWELL, VertexAttributeValues::Snorm8x4(corners.iter().map(|v| [0, 1, 2, 3].map(|k| v[24 + k] as i8)).collect()))
        .with_inserted_attribute(BEND, corners.iter().map(|v| [28, 32, 36, 40].map(|o| float(v, o))).collect::<Vec<_>>())
        .with_inserted_attribute(MARK, wide(44))
        .with_inserted_indices(Indices::U32(index))
}
/// Someone of the street who is drawn finely for now.
#[derive(Clone, Copy, Default)]
struct Guest { id: u64, shown: f32, wanted: bool, seen: u64, hands: [[f32; 4]; 6] }
#[derive(Resource)]
struct Stage {
    buffer: Handle<ShaderBuffer>,
    finishes: Vec<[f32; 4]>,
    /// By sex, then distance.
    shapes: Vec<Shape>,
    bodies: Vec<Entity>,
    /// The rider's fine body by sex, as baked. Two meshes are cut from it for
    /// each rider, with only what they wear: one solid, one of hair and net.
    fine: Vec<Cloth>,
    /// The same for people of the street, with fewer corners.
    close: Vec<Cloth>,
    guests: [Guest; CLOSEST],
    hosts: Vec<[Entity; 2]>,
    dressed: u64,
    star: [Entity; 2],
    cuts: [Handle<People>; 2],
    looks: [Handle<People>; 2],
    /// The rider's hands a frame ago, and whose they were.
    hands: (u64, u64, [[f32; 4]; 6]),
    stand_ins: Vec<Entity>,
    seats: HashMap<u64, Seat>,
    /// The place that has been empty for longest comes first. One given away in
    /// the frame it was left would smear from the old body to the new.
    free: VecDeque<usize>,
    /// Near pack and helmet by brand, the same far off, cranks, pedals.
    gear: Vec<Shape>,
    print: Handle<StandardMaterial>,
    worn: HashMap<(u64, u8), (Entity, u64)>,
    frame: u64,
}

pub fn plugin(app: &mut App) {
    app.init_resource::<Crowd>()
        .add_plugins((MaterialPlugin::<People>::default(), MaterialPlugin::<Patches>::default()))
        .configure_sets(Update, (CrowdSet::Fill, CrowdSet::Draw).chain().after(drive::drive))
        .add_systems(Startup, setup)
        .add_systems(Update, (reach_stand_ins, draw.after(drive::watch)).chain().in_set(CrowdSet::Draw));
    parade::plugin(app);
    carried::plugin(app);
}

/// A picture with its mips, as `bake-crowd.mts` writes it.
fn picture(name: &str, dimension: ImageAddressMode, anisotropy: u16) -> Image {
    let bytes = std::fs::read(baked().join("crowd").join(name)).unwrap_or_else(|e| panic!("{name}: {e}. Run native/tools/bake-crowd.mts"));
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
        address_mode_u: dimension,
        address_mode_v: dimension,
        mag_filter: ImageFilterMode::Linear,
        min_filter: ImageFilterMode::Linear,
        mipmap_filter: ImageFilterMode::Linear,
        anisotropy_clamp: anisotropy,
        ..default()
    });
    image
}

fn setup(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut images: ResMut<Assets<Image>>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    mut people: ResMut<Assets<People>>,
    mut patches: ResMut<Assets<Patches>>,
    mut plain: ResMut<Assets<StandardMaterial>>,
    assets: Res<AssetServer>,
) {
    let _ = RIDER.set(assets.load("shaders/crowd_rider.wesl"));
    let bytes = std::fs::read(baked().join("crowd/people.zsp")).expect("Run native/tools/bake-crowd.mts first");
    let n = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
    let file: File = serde_json::from_slice(&bytes[8..8 + n]).unwrap();
    let data = &bytes[8 + n..];
    let float = |b: &[u8]| f32::from_le_bytes(b.try_into().unwrap());
    let empty = || Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD);
    let index = |b: &Body, stride: usize| {
        let from = b.at + b.vertices * stride;
        Indices::U32(data[from..from + b.indices * 4].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect())
    };
    let shapes = file.people.iter().map(|b| {
        let corners = || data[b.at..b.at + b.vertices * 28].chunks_exact(28);
        let signed = |o: usize| VertexAttributeValues::Snorm8x4(corners().map(|v| [0, 1, 2, 3].map(|k| v[o + k] as i8)).collect());
        let mesh = empty()
            .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, corners().map(|v| [0, 4, 8].map(|o| float(&v[o..o + 4]))).collect::<Vec<_>>())
            .with_inserted_attribute(WAY, signed(12))
            .with_inserted_attribute(RIG, VertexAttributeValues::Uint8x4(corners().map(|v| [0, 1, 2, 3].map(|k| v[16 + k])).collect()))
            .with_inserted_attribute(SWELL, signed(20))
            .with_inserted_attribute(EDGE, signed(24))
            .with_inserted_indices(index(b, 28));
        (meshes.add(mesh), b.indices / 3)
    }).collect::<Vec<_>>();
    let [fine, close] = [&file.riders, &file.streets].map(|bodies| bodies.iter().map(|b| {
        let Indices::U32(list) = index(b, 52) else { unreachable!() };
        let corners: Vec<[u8; 52]> = data[b.at..b.at + b.vertices * 52].chunks_exact(52).map(|v| v.try_into().unwrap()).collect();
        Cloth::new(&corners, &list)
    }).collect::<Vec<_>>());
    let gear = file.gear.iter().map(|b| {
        let floats: Vec<f32> = data[b.at..b.at + b.vertices * 48].chunks_exact(4).map(float).collect();
        let v = || floats.chunks_exact(12);
        let mesh = empty()
            .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, v().map(|f| [f[0], f[1], f[2]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, v().map(|f| [f[3], f[4], f[5]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, v().map(|f| [f[6], f[7], f[8], f[9]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, v().map(|f| [f[10], f[11]]).collect::<Vec<_>>())
            .with_inserted_indices(index(b, 48));
        (meshes.add(mesh), b.indices / 3)
    }).collect();

    let buffer = buffers.add(ShaderBuffer::new(vec![[0f32; 4]; TOTAL], RenderAssetUsages::RENDER_WORLD));
    let cloths = images.add(picture("cloth.zst1", ImageAddressMode::Repeat, 1));
    let looks = [Cut::Street, Cut::Ghost].map(|cut| people.add(People { cut, crowd: buffer.clone(), cloths: cloths.clone() }));
    let look = looks[0].clone();
    let cuts = [Cut::Solid, Cut::Loose].map(|cut| people.add(People { cut, crowd: buffer.clone(), cloths: cloths.clone() }));
    // Until the first rider comes, a triangle of no size has the graphics chip
    // get their shaders ready.
    let speck = meshes.add(sew(&fine[0].0[0].corners[..1], vec![0, 0, 0]));
    let mut host = || cuts.clone().map(|cut| commands.spawn((
        Mesh3d(speck.clone()),
        MeshMaterial3d(cut),
        MeshTag::new(0),
        Transform::default(),
        Visibility::Visible,
        NoFrustumCulling,
        NotShadowCaster,
        Weight("people", 0),
    )).id());
    let star = host();
    let hosts: Vec<_> = (0..CLOSEST).map(|_| host()).collect();
    // Those of the street are left out of views they are not in, as the mirrors'.
    let around = || (Aabb { center: Vec3A::new(0., 0.95, 0.), half_extents: Vec3A::new(1., 1.2, 1.2) }, NoAutoAabb);
    for e in hosts.iter().flatten() { commands.entity(*e).remove::<NoFrustumCulling>().insert(around()); }
    let ghost = looks[1].clone();
    let mut pool = |stand_in: bool| (0..CAPACITY).map(|slot| {
        let mut e = commands.spawn((
            Mesh3d(shapes[0].0.clone()),
            MeshMaterial3d(if slot == 0 && !stand_in { ghost.clone() } else { look.clone() }),
            MeshTag::new(slot as u32),
            Transform::default(),
            Visibility::Hidden,
            // A full stride, arms flung out and the lean over a handlebar.
            around(),
        ));
        if stand_in { e.insert((RenderLayers::layer(STAND_INS), NotShadowReceiver)) }
            else { e.insert((NotShadowCaster, Weight("people", 0))) };
        e.id()
    }).collect::<Vec<_>>();
    let (bodies, stand_ins) = (pool(false), pool(true));

    // Every patch in one mesh. A corner knows only its place and its number.
    let count = CAPACITY as u32 * 3;
    let corners = (0..count).flat_map(|i| [[-1., -1.], [1., -1.], [1., 1.], [-1., 1.]].map(|[x, z]| [x, z, i as f32])).collect::<Vec<[f32; 3]>>();
    let squares = (0..count).flat_map(|i| [0, 2, 1, 0, 3, 2].map(|k| i * 4 + k)).collect();
    commands.spawn((
        Mesh3d(meshes.add(empty().with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, corners).with_inserted_indices(Indices::U32(squares)))),
        MeshMaterial3d(patches.add(Patches { crowd: buffer.clone() })),
        NoFrustumCulling,
        NotShadowCaster,
        NotShadowReceiver,
    ));
    let print = plain.add(StandardMaterial {
        base_color_texture: Some(images.add(picture("print.zst1", ImageAddressMode::ClampToEdge, 4))),
        perceptual_roughness: 0.67,
        metallic: 0.07,
        opaque_render_method: OpaqueRendererMethod::Deferred,
        ..default()
    });
    commands.insert_resource(Stage {
        buffer,
        finishes: file.finishes,
        shapes,
        bodies,
        fine,
        close,
        guests: default(),
        hosts,
        dressed: 0,
        star,
        cuts,
        looks,
        hands: default(),
        stand_ins,
        seats: default(),
        free: (0..CAPACITY).collect(),
        gear,
        print,
        worn: default(),
        frame: 0,
    });
}

/// Lights that cast shadows also look at the stand-ins.
#[allow(clippy::type_complexity)]
fn reach_stand_ins(mut commands: Commands, lights: Query<Entity, (Or<(With<Sun>, With<drive::Beam>)>, Without<RenderLayers>)>) {
    for light in &lights {
        commands.entity(light).insert(RenderLayers::from_layers(&[0, STAND_INS]));
    }
}

type Part<'a> = (&'a mut Transform, &'a mut Mesh3d, &'a mut Visibility, Option<&'a mut Weight>);

fn draw(
    mut commands: Commands,
    crowd: Res<Crowd>,
    mut stage: ResMut<Stage>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    (mut meshes, mut wearing): (ResMut<Assets<Mesh>>, Query<&mut MeshMaterial3d<People>>),
    eye: Single<&Transform, With<Eye>>,
    mut parts: Query<Part, Without<Eye>>,
    mut tags: Query<&mut MeshTag>,
    (mood, sun, time, quality): (Res<Mood>, Single<&GlobalTransform, With<Sun>>, Res<Time>, Res<Quality>),
    (mut lives, taxi, town): (ResMut<life::Lives>, Option<Res<drive::Taxi>>, Option<Res<drive::Town>>),
) {
    let stage = &mut *stage;
    stage.frame += 1;
    let now = stage.frame;
    let (eye, ahead) = (eye.translation, *eye.forward());
    let mut data = vec![[0f32; 4]; TOTAL];
    // The glint in an eye is as bright as the sky it comes from.
    data[0] = [crowd.wet as f32, if mood.ev < 4. { 0.2 } else { 1. - 0.55 * mood.night }, (now % 64) as f32, mood.night];
    // Low sun and lamps are yellow enough without the skin.
    data[PEOPLE - 1][0] = (1. - mood.sun / 30.).clamp(0., 1.);
    data[1..=stage.finishes.len()].copy_from_slice(&stage.finishes);
    let around = life::Around {
        clock: crowd.clock, rain: crowd.wet as f32,
        taxi: taxi.map(|t| Vec3::new(t.state.x as f32, t.state.y as f32, t.state.z as f32)),
    };
    lives.begin(crowd.clock);
    let mut patch = PATCHES;
    let mut close = false;

    // Couriers come first when there are too many.
    let away = |a: &Figure| Vec2::new(a.x as f32 - eye.x, a.z as f32 - eye.z).length();
    let (couriers, walkers): (Vec<_>, Vec<_>) = crowd.figures.iter().partition(|a| a.delivery.is_some());
    let shown: Vec<_> = couriers.into_iter()
        .chain(walkers.into_iter().filter(|a| away(a) < REACH))
        .take(CAPACITY - crowd.rider.is_some() as usize)
        .collect();
    // Whoever has gone gives their place away first.
    let known: bevy::platform::collections::HashSet<u64> = shown.iter().map(|a| a.id).chain(crowd.rider.iter().map(|r| r.id)).collect();
    stage.seats.retain(|id, seat| {
        let stays = known.contains(id);
        if !stays { stage.free.push_back(seat.slot) }
        stays
    });
    let mut taken = [false; CAPACITY];

    // Who is close enough for a fine body, and who keeps theirs a little longer.
    let room = match *quality { Quality::Light => 2, Quality::High => 6, Quality::Ultra => CLOSEST };
    let has = |g: &[Guest; CLOSEST], id: u64| g.iter().any(|g| g.id == id);
    // Those behind are seen in the mirrors alone, where the simpler body will do.
    let before = |a: &Figure| Vec3::new(a.x as f32 - eye.x, 0., a.z as f32 - eye.z).dot(ahead) > -1.;
    // One who has it goes a good way before they lose it, but among too many the
    // nearest have it.
    let mut nearest: Vec<_> = shown.iter().filter(|a| before(a))
        .map(|a| (away(a), has(&stage.guests, a.id), a.id))
        .filter(|(d, has, _)| *d < if *has { NEAR + 1.5 } else { NEAR })
        .map(|(d, has, id)| (d - if has { 0.3 } else { 0. }, id))
        .collect();
    nearest.sort_by(|a, b| a.0.total_cmp(&b.0));
    nearest.truncate(room);
    let (step, mut dressing) = (time.delta_secs() / TURN, 1);
    for g in &mut stage.guests {
        g.wanted = nearest.iter().any(|(_, id)| *id == g.id);
        // At once in the first frames, which nobody sees.
        g.shown = (g.shown + if now < 4 { 1. } else { step } * if g.wanted { 1. } else { -1. }).clamp(0., 1.);
        if g.id != 0 && (!known.contains(&g.id) || !g.wanted && g.shown <= 0.) { *g = default() }
    }

    // The fare is posed already and stands in their own frame.
    let own = crowd.rider.as_ref().map(|r| (r.id, &*r.look, Pose { bones: r.bones, ..default() }, r.at, None));
    let rest = shown.into_iter().map(|a| {
        let how = lives.pose(a, &around);
        (a.id, &*a.look, how, stand(a, &how), Some(a))
    });
    // All of them first: then everybody knows how the others stand.
    let rest: Vec<_> = rest.collect();
    for (id, look, how, place, a) in own.into_iter().chain(rest) {
        // Two with one number would share a body: the first has it.
        let fresh = !stage.seats.contains_key(&id);
        if fresh {
            let Some(slot) = stage.free.pop_front() else { continue };
            stage.seats.insert(id, Seat { slot, frame: 0, bones: [[0.; 4]; JOINTS] });
        }
        let seat = stage.seats.get_mut(&id).unwrap();
        if seat.frame == now { continue }
        let d = Vec2::new(place.translation.x - eye.x, place.translation.z - eye.z).length();

        // ---- the row of the buffer ----
        let row = PEOPLE + seat.slot * ROW;
        let mut bones = [[0f32; 4]; JOINTS];
        for (k, b) in how.bones.iter().enumerate() {
            let m = b.matrix3.transpose();
            for (j, (r, t)) in [m.x_axis, m.y_axis, m.z_axis].into_iter().zip(b.translation.to_array()).enumerate() {
                bones[k * 3 + j] = Vec3::from(r).extend(t).to_array();
            }
        }
        data[row..row + JOINTS].copy_from_slice(&bones);
        data[row + JOINTS..row + JOINTS * 2].copy_from_slice(if seat.frame + 1 == now { &seat.bones } else { &bones });
        (seat.bones, seat.frame) = (bones, now);
        let life = a.and_then(|a| lives.of(a.id));
        let mut worn = person::dress(look, a.is_none(), a.is_some_and(|a| a.delivery.is_some()), life.is_some_and(|l| l.hood));
        worn[person::WEATHER] = [life.map_or(1., |l| l.damp), how.face.blink, how.face.gaze.x, how.face.gaze.y];
        let wardrobe = &mut data[row + JOINTS * 2..row + ROW];
        wardrobe.copy_from_slice(&worn);
        for (k, bent) in [person::LEFT, person::RIGHT].into_iter().zip(person::bent(&how.bones)) { wardrobe[k][..3].copy_from_slice(&bent) }
        if a.is_some_and(|a| a.delivery.is_none()) {
            let h = how.holding;
            wardrobe[Fabric::Act as usize] = [how.face.mouth, h.right, h.left, h.screen];
            wardrobe[Fabric::Phone as usize][3] = h.phone as u8 as f32;
            wardrobe[Fabric::Screen as usize][3] = (h.screen > 0.) as u8 as f32;
            wardrobe[Fabric::Cup as usize][3] = h.cup as u8 as f32;
        }
        if let Some(a) = a {
            let finely = stage.guests.iter().find(|g| g.id == id).map_or(0., |g| g.shown);
            // A bag that swings is drawn apart.
            if lives.carry(a, &how, place.compute_affine(), d, finely, town.as_deref().map(|t| &t.walls as _)) { wardrobe[Fabric::Shopper as usize][3] = 0. }
        }

        let rider = crowd.rider.as_ref().filter(|r| r.id == id);
        if let Some(r) = rider { wardrobe[Fabric::Act as usize] = [r.face.mouth, 0.3, 0.3, 0.] }

        // ---- the body ----
        let slot = seat.slot;
        taken[slot] = true;
        let level = if d < FAR { 0 } else { 1 };
        let first = if look.female { 2 } else { 0 };
        // The taxi's rider has a finer body close by, and keeps it a little longer.
        let fine = rider.filter(|_| d < if stage.hands.1 + 1 == now { CLOSE + 1.5 } else { CLOSE });
        if let Some(r) = fine {
            close = true;
            let hands = rows(&r.hands);
            let was = if stage.hands.0 == id && stage.hands.1 + 1 == now { stage.hands.2 } else { hands };
            stage.hands = (id, now, hands);
            let own = &mut data[OWN..];
            own[..6].copy_from_slice(&hands);
            own[6..12].copy_from_slice(&was);
            own[12] = [r.face.mouth, r.face.blink, r.face.gaze.x, r.face.gaze.y];
            own[13] = [r.face.grip[0], r.face.grip[1], r.aboard, r.belted];
            own[14][0] = r.shown;
            let other = stage.dressed != id;
            stage.dressed = id;
            for (k, e) in stage.star.into_iter().enumerate() {
                let Ok((_, mut mesh, mut seen, weight)) = parts.get_mut(e) else { continue };
                if other {
                    let cut = stage.fine[look.female as usize].cut(&worn, k == 1);
                    if let Some(mut w) = weight { w.1 = cut.indices().map_or(0, |i| i.len() / 3) }
                    mesh.0 = meshes.add(cut);
                }
                seen.set_if_neq(Visibility::Visible);
                if let Ok(mut tag) = tags.get_mut(e) { tag.set_if_neq(MeshTag::new(slot as u32)); }
            }
            // Only someone who fades away has holes all over.
            if let Ok(mut m) = wearing.get_mut(stage.star[0]) {
                let want = &stage.cuts[(r.shown < 1.) as usize];
                if m.0 != *want { m.0 = want.clone() }
            }
        }
        // Also while it is hidden, or its first frame would smear from afar.
        if rider.is_some() { for e in stage.star { if let Ok((mut t, ..)) = parts.get_mut(e) { *t = place } } }
        // ---- somebody of the street who is close ----
        let mut guest = 0.;
        if let Some(a) = a {
            let g = stage.guests.iter().position(|g| g.id == id).or_else(|| {
                // One new body a frame, or a full pavement would make it stutter.
                if dressing == 0 && now > 4 || !nearest.iter().any(|n| n.1 == id) { return None }
                let k = stage.guests.iter().position(|g| g.id == 0)?;
                dressing = 0;
                stage.guests[k] = Guest { id, wanted: true, shown: if now < 4 { 1. } else { 0.01 }, ..default() };
                for (n, e) in stage.hosts[k].into_iter().enumerate() {
                    let Ok((_, mut mesh, _, weight)) = parts.get_mut(e) else { continue };
                    let cut = stage.close[look.female as usize].cut(&worn, n == 1);
                    if let Some(mut w) = weight { w.1 = cut.indices().map_or(0, |i| i.len() / 3) }
                    mesh.0 = meshes.add(cut);
                }
                Some(k)
            });
            if let Some(k) = g {
                let g = &mut stage.guests[k];
                // The last few pixels all at once: alone they would look like specks.
                guest = ((g.shown - 0.5) * 1.3 + 0.5).clamp(0., 1.);
                data[row + JOINTS * 2 + person::IRIS][3] = (k + 1) as f32;
                data[row + JOINTS * 2 + person::LEFT][3] = 1. - guest;
                let act = data[row + JOINTS * 2 + Fabric::Act as usize];
                let bar = a.delivery.is_some_and(|r| r.thrown.is_none());
                let hands = rows(&person::hands(&how.bones, look.female, bar));
                let own = &mut data[OWN + OWN_ROW * (k + 1)..];
                own[..6].copy_from_slice(&hands);
                own[6..12].copy_from_slice(if g.seen + 1 == now { &g.hands } else { &hands });
                (g.hands, g.seen) = (hands, now);
                // A fist goes no tighter than the shaft in it.
                let round = how.holding.round;
                let close = |curl: f32, round: f32| if bar { person::ROUND } else { ((curl - 0.3) / 1.2).clamp(-0.18, 1. - (1. - person::ROUND) * round) };
                // Few hold their eyes wide open, and old lids hang.
                let hang = 0.07 + 0.16 * worn[person::AGE][0] + 0.1 * (look.seed.abs() * 0.381).fract() as f32;
                let face = how.face;
                own[12] = [face.mouth * 0.6, hang + (1. - hang) * face.blink, face.gaze.x, face.gaze.y];
                own[13] = [close(act[1], round[1]), close(act[2], round[0]), 0., 0.];
                own[14][0] = guest;
                for (n, e) in stage.hosts[k].into_iter().enumerate() {
                    let Ok((mut t, _, mut seen, _)) = parts.get_mut(e) else { continue };
                    *t = place;
                    seen.set_if_neq(Visibility::Visible);
                    if let Ok(mut tag) = tags.get_mut(e) { tag.set_if_neq(MeshTag::new(slot as u32)); }
                    if n == 0 && let Ok(mut m) = wearing.get_mut(e) {
                        let want = &stage.cuts[(guest < 1.) as usize];
                        if m.0 != *want { m.0 = want.clone() }
                    }
                }
            }
        }
        if let Ok(mut m) = wearing.get_mut(stage.bodies[slot]) {
            let want = &stage.looks[(guest > 0.) as usize];
            if m.0 != *want { m.0 = want.clone() }
        }
        if let Ok((mut t, mut mesh, mut seen, weight)) = parts.get_mut(stage.bodies[slot]) {
            *t = place;
            let shape = &stage.shapes[first + level];
            if mesh.0 != shape.0 { mesh.0 = shape.0.clone() }
            seen.set_if_neq(if fine.is_some() || guest >= 1. { Visibility::Hidden } else { Visibility::Visible });
            if let Some(mut w) = weight { w.1 = shape.1 }
        }
        if let Ok((mut t, mut mesh, mut seen, _)) = parts.get_mut(stage.stand_ins[slot]) {
            if level == 0 {
                *t = place;
                // The coarse body would stick out of the fine one here and there
                // and scratch its cloth with shadow: it keeps behind it.
                if fine.is_some() || guest > 0. { t.translation += sun.forward() * if fine.is_some() { 0.035 } else { 0.045 } }
                let shape = &stage.shapes[first + if d < SHADED { 0 } else { 1 }];
                if mesh.0 != shape.0 { mesh.0 = shape.0.clone() }
                seen.set_if_neq(Visibility::Visible);
            } else {
                seen.set_if_neq(Visibility::Hidden);
            }
        }

        let Some(a) = a else { continue };
        if a.delivery.is_some() {
            dress(&mut commands, stage, &mut parts, a, &how, place, d);
        } else if d < 98. && a.fall.is_none() && a.dodge.is_none() {
            footprints(&mut data, &mut patch, a, &how, d);
        }
    }
    lives.part();
    for (slot, _) in taken.iter().enumerate().filter(|(_, t)| !**t) {
        for e in [stage.bodies[slot], stage.stand_ins[slot]] {
            if let Ok((_, _, mut seen, _)) = parts.get_mut(e) { seen.set_if_neq(Visibility::Hidden); }
        }
    }
    for (g, e) in stage.guests.iter().zip(&stage.hosts) {
        if g.id == 0 && now > 2 { for e in e { if let Ok((_, _, mut seen, _)) = parts.get_mut(*e) { seen.set_if_neq(Visibility::Hidden); } } }
    }
    if !close && stage.dressed > 0 { for e in stage.star { if let Ok((_, _, mut seen, _)) = parts.get_mut(e) { seen.set_if_neq(Visibility::Hidden); } } }
    stage.worn.retain(|_, (e, frame)| {
        let kept = *frame == now;
        if !kept { commands.entity(*e).despawn() }
        kept
    });
    if let Some(mut buffer) = buffers.get_mut(&stage.buffer) {
        *buffer = ShaderBuffer::new(data, RenderAssetUsages::RENDER_WORLD);
    }
}

/// Two bones as the shaders read them, three rows each.
fn rows(bones: &[Affine3A; 2]) -> [[f32; 4]; 6] {
    let mut out = [[0f32; 4]; 6];
    for (k, b) in bones.iter().enumerate() {
        let m = b.matrix3.transpose();
        for (j, (row, t)) in [m.x_axis, m.y_axis, m.z_axis].into_iter().zip(b.translation.to_array()).enumerate() { out[k * 3 + j] = Vec3::from(row).extend(t).to_array() }
    }
    out
}
/// Where the feet stand, and how the whole body is turned about them.
fn stand(a: &Figure, how: &Pose) -> Transform {
    let look = &*a.look;
    let (scale, heading) = (look.scale as f32, how.yaw);
    let mut at = how.at;
    let mut pitch = a.delivery.map(|r| r.pitch).or(a.fall.map(|f| f.pitch)).unwrap_or(0.) as f32;
    if a.dodge.is_some() && a.fall.is_none() {
        pitch = how.pitch;
        at += Vec3::new(how.shift * heading.sin(), how.rise, -how.shift * heading.cos()) * scale;
    }
    Transform {
        translation: at,
        rotation: euler(pitch, -heading, a.delivery.map_or(0., |r| r.roll) as f32),
        scale: Vec3::new(scale * look.width as f32, scale, scale),
    }
}

/// One wide patch under the body and, close by, one under each posed foot. A
/// lifted shoe leaves a fainter, wider one.
fn footprints(data: &mut [[f32; 4]], patch: &mut usize, a: &Figure, how: &Pose, d: f32) {
    let (scale, width) = (a.look.scale as f32, a.look.width as f32);
    let (sn, cs) = how.yaw.sin_cos();
    let slope = a.slope as f32;
    let close = 1. - smooth(24. * 24., 35. * 35., d * d);
    let mut put = |at: Vec3, w: f32, l: f32, strength: f32| {
        let turn = euler(slope, -how.yaw, 0.);
        data[*patch] = at.extend(strength).to_array();
        data[*patch + 1] = (turn * Vec3::X * w * 0.5).extend(0.).to_array();
        data[*patch + 2] = (turn * Vec3::Z * l * 0.5).extend(0.).to_array();
        *patch += 3;
    };
    let feet = Vec3::new(how.at.x, a.y as f32, how.at.z);
    put(feet + Vec3::Y * 0.022, 0.96, 1.09, 0.38 - 0.155 * close);
    if close > 0. {
        for (side, foot) in [(-1., pose::L_FOOT), (1., pose::R_FOOT)] {
            let p = how.bones[foot].transform_point3(Vec3::new(side * if a.look.female { 0.088 } else { 0.082 }, 0.011, -0.064));
            let (x, z) = (p.x * scale * width, p.z * scale);
            let lift = ((p.y * scale + how.at.y - feet.y + z * slope - 0.014) * 5.).clamp(0., 1.);
            let at = feet + Vec3::new(x * cs - z * sn, 0.017 - z * slope, z * cs + x * sn);
            put(at, 0.31 + 0.20 * lift, 0.55 + 0.14 * lift, close * (0.67 - 0.58 * lift));
        }
    }
}

/// Pack, helmet, cranks and pedals of a courier.
fn dress(commands: &mut Commands, stage: &mut Stage, parts: &mut Query<Part, Without<Eye>>, a: &Figure, how: &Pose, place: Transform, d: f32) {
    let Some(r) = a.delivery else { return };
    let base = place.compute_affine();
    let brand = if r.motor { 2 } else { 0 } + if d > 32. { 4 } else { 0 };
    let mut wear = |part: u8, shape: usize, at: Affine3A| {
        let place = Transform::from_matrix(Mat4::from(at));
        let (mesh, weight) = &stage.gear[shape];
        let worn = stage.worn.entry((a.id, part)).or_insert_with(|| (commands.spawn((
            Mesh3d(mesh.clone()), MeshMaterial3d(stage.print.clone()), Weight("people", *weight), place, Visibility::Visible,
        )).id(), 0));
        worn.1 = stage.frame;
        if let Ok((mut t, mut m, _, _)) = parts.get_mut(worn.0) {
            *t = place;
            if m.0 != *mesh { m.0 = mesh.clone() }
        }
    };
    // The pack comes off in a fall and tumbles on its own.
    if r.thrown.is_none() { wear(0, brand, base * how.bones[pose::CHEST]) }
    wear(1, brand + 1, base * how.bones[pose::HEAD]);
    if !r.motor && d < 47. {
        // The cranks stay on the bicycle, also when that lies on the ground.
        let frame = r.machine.map_or(base, |[x, y, z, heading, pitch, roll]| Affine3A::from_rotation_translation(
            euler(pitch as f32, -heading as f32, roll as f32), Vec3::new(x as f32, y as f32, z as f32)));
        let (sin, cos) = (r.pedal as f32).sin_cos();
        let at = |x, y, z| frame * Affine3A::from_translation(Vec3::new(x, y, z));
        wear(2, 8, at(0., pose::CRANK_Y, pose::CRANK_Z) * Affine3A::from_rotation_x(-r.pedal as f32));
        for (part, s) in [(3, -1.), (4, 1.)] {
            wear(part, 9, at(s * 0.133, pose::CRANK_Y + s * pose::CRANK * cos, pose::CRANK_Z - s * pose::CRANK * sin));
        }
    }
}
