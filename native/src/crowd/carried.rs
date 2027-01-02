//! Umbrellas and shopping bags, each hung on the pose that
//! `life.rs` finished. One material, and one draw for each shape and distance.
use super::{Crowd, CrowdSet, FAR, STAND_INS, life::{self, Item, Lives, What}};
use crate::city::{Weight, baked};
use bevy::{
    asset::RenderAssetUsages,
    camera::visibility::RenderLayers,
    light::{NotShadowCaster, NotShadowReceiver},
    material::OpaqueRendererMethod,
    mesh::{Indices, MeshTag, MeshVertexBufferLayoutRef, PrimitiveTopology},
    pbr::{MaterialPipeline, MaterialPipelineKey},
    platform::collections::HashMap,
    prelude::*,
    render::{
        render_resource::{AsBindGroup, RenderPipelineDescriptor, SpecializedMeshPipelineError},
        storage::ShaderBuffer,
    },
    shader::ShaderRef,
};
use serde::Deserialize;
use zuta_sim::look::linear;

#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
struct Things {
    #[storage(0, read_only)]
    things: Handle<ShaderBuffer>,
}
impl Material for Things {
    fn prepass_vertex_shader() -> ShaderRef { "shaders/carried.wesl".into() }
    fn deferred_vertex_shader() -> ShaderRef { "shaders/carried.wesl".into() }
    fn deferred_fragment_shader() -> ShaderRef { "shaders/carried.wesl".into() }
    fn opaque_render_method(&self) -> OpaqueRendererMethod { OpaqueRendererMethod::Deferred }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        _: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        if descriptor.vertex.shader_defs.contains(&"PREPASS_PIPELINE".into()) {
            descriptor.vertex.buffers = vec![layout.0.get_layout(&[
                Mesh::ATTRIBUTE_POSITION.at_shader_location(0),
                Mesh::ATTRIBUTE_NORMAL.at_shader_location(1),
                Mesh::ATTRIBUTE_COLOR.at_shader_location(2),
                Mesh::ATTRIBUTE_UV_0.at_shader_location(3),
            ])?];
        }
        descriptor.primitive.cull_mode = None;
        Ok(())
    }
}

/// At most this many at once: the nearest have them.
const SLOTS: usize = 160;
/// So many are drawn finely at a time, and of these so many umbrellas.
const FINE: usize = 12;
const RIBS: usize = 6;
#[derive(Deserialize)]
struct Body { name: String, vertices: usize, indices: usize, at: usize }
struct Hung { slot: usize, body: Entity, shade: Entity, was: f32, frame: u64, level: usize, /** How thick ribs are, from 0 to 1. */ ribs: f32 }
#[derive(Resource)]
struct Rack {
    shapes: HashMap<What, Vec<(Handle<Mesh>, usize)>>,
    buffer: Handle<ShaderBuffer>,
    cloth: Handle<Things>,
    hung: HashMap<(u64, What), Hung>,
    free: std::collections::VecDeque<usize>,
    frame: u64,
}

pub fn plugin(app: &mut App) {
    app.init_resource::<Lives>()
        .add_plugins(MaterialPlugin::<Things>::default())
        .add_systems(Startup, setup)
        .add_systems(Update, draw.in_set(CrowdSet::Draw).after(super::draw));
}

fn setup(mut commands: Commands, mut meshes: ResMut<Assets<Mesh>>, mut buffers: ResMut<Assets<ShaderBuffer>>, mut things: ResMut<Assets<Things>>) {
    let bytes = std::fs::read(baked().join("crowd/carried.zsc")).expect("Run native/tools/bake-crowd.mts first");
    let n = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
    let list: Vec<Body> = serde_json::from_slice(&bytes[8..8 + n]).unwrap();
    let data = &bytes[8 + n..];
    let mut shapes = HashMap::<What, Vec<_>>::default();
    for b in &list {
        let floats: Vec<f32> = data[b.at..b.at + b.vertices * 48].chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect();
        let from = b.at + b.vertices * 48;
        let index = data[from..from + b.indices * 4].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
        let v = || floats.chunks_exact(12);
        // Opening and swinging stay within the open shape and a little more.
        let mesh = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
            .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, v().map(|f| [f[0], f[1], f[2]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, v().map(|f| [f[3], f[4], f[5]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, v().map(|f| [f[6], f[7], f[8], f[9]]).collect::<Vec<_>>())
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, v().map(|f| [f[10], f[11]]).collect::<Vec<_>>())
            .with_inserted_indices(Indices::U32(index));
        let what = match &*b.name { "umbrella" => What::Umbrella, _ => What::Bag };
        shapes.entry(what).or_default().push((meshes.add(mesh), b.indices / 3));
    }
    let buffer = buffers.add(ShaderBuffer::new(vec![[0f32; 4]; 1 + SLOTS * 3], RenderAssetUsages::RENDER_WORLD));
    let cloth = things.add(Things { things: buffer.clone() });
    commands.insert_resource(Rack { shapes, buffer, cloth, hung: default(), free: (0..SLOTS).collect(), frame: 0 });
}

/// Mostly black and dark, as they are sold; some with a bright one.
const CLOTHS: [(u32, u32, u8); 20] = [
    (0x17181b, 0x2a2a2a, 0), (0x1c1b1b, 0x6b4a30, 0), (0x1a1d24, 0x1d1d1f, 0), (0x23262b, 0x3a2a20, 0), (0x1d2634, 0x1d1d1f, 0), (0x2b2320, 0x2a2a2a, 0),
    (0x1b1c1f, 0x2a2a2a, 0), (0x191a1e, 0x3a2a20, 0), (0x202126, 0x1d1d1f, 0), (0x1f2a42, 0x6b4a30, 0), (0x243a5e, 0xd8d4c8, 2),
    (0x5e1f2a, 0x2a2a2a, 0), (0x2c4438, 0x6b4a30, 0), (0x55585c, 0x1d1d1f, 0), (0x8e2b28, 0x1d1d1f, 0), (0xb9ab90, 0x6a3b2a, 2),
    (0x2a5f78, 0xe4e0d6, 1), (0xb98a2c, 0x2a2a2a, 0), (0x6a4560, 0x2a2a2a, 0), (0xa33a34, 0xe8e2d6, 1),
];

#[allow(clippy::too_many_arguments, clippy::type_complexity)]
fn draw(
    mut commands: Commands,
    crowd: Res<Crowd>,
    lives: Res<Lives>,
    mut rack: ResMut<Rack>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    mut parts: Query<(&mut Transform, &mut Mesh3d, &mut Visibility, Option<&mut Weight>), (With<MeshMaterial3d<Things>>, Without<crate::sky::Eye>)>,
) {
    let Rack { shapes, buffer, cloth, hung, free, frame } = &mut *rack;
    if lives.items.is_empty() && hung.is_empty() { return }
    *frame += 1;
    let mut data = vec![[0f32; 4]; 1 + SLOTS * 3];
    data[0][0] = crowd.wet as f32;
    let mut items: Vec<&Item> = lives.items.iter().filter(|i| i.away < 150.).collect();
    items.sort_by(|a, b| a.away.total_cmp(&b.away));
    let (mut fine, mut ribs) = (0, 0);
    for i in items.into_iter().take(SLOTS) {
        let brolly = matches!(i.what, What::Umbrella | What::Lost);
        let list = &shapes[&if brolly { What::Umbrella } else { i.what }];
        let key = (i.who, i.what);
        // What falls out of a hand stays the same thing.
        if i.what == What::Lost && !hung.contains_key(&key) && let Some(h) = hung.remove(&(i.who, What::Umbrella)) { hung.insert(key, h); }
        // Each keeps its level for another metre, so that nothing flickers
        // between two. Ribs grow thin before they go.
        let (was, thick) = hung.get(&key).map_or((9, None), |h| (h.level, Some(h.ribs)));
        let within = |level: usize, d: f32| i.away < d + if was <= level { 1. } else { 0. };
        let limit = match i.what { What::Bag => 9., _ => 8. };
        let near = fine < FINE && (!brolly || ribs < RIBS) && within(0, limit);
        let want = (near && brolly) as u8 as f32;
        let thick = thick.map_or(want, |t| t + (want - t).clamp(-4. * lives.dt, 4. * lives.dt));
        let level = if near || thick > 0. { 0 } else if !brolly || within(1, 26.) { 1 } else { 2 };
        fine += (level == 0) as usize;
        ribs += (level == 0 && brolly) as usize;
        let (mesh, count) = &list[level];
        let coarse = &list[list.len() - 1].0;
        let place = Transform::from_matrix(Mat4::from(i.at));
        if !hung.contains_key(&key) {
            let Some(slot) = free.pop_front() else { continue };
            let look = (MeshMaterial3d(cloth.clone()), MeshTag::new(slot as u32), place);
            let body = commands.spawn((Mesh3d(mesh.clone()), look.clone(), NotShadowCaster, Weight("people", *count))).id();
            let shade = commands.spawn((Mesh3d(coarse.clone()), look, RenderLayers::layer(STAND_INS), NotShadowReceiver, Visibility::Hidden)).id();
            hung.insert(key, Hung { slot, body, shade, was: i.open, frame: 0, level, ribs: thick });
        }
        let h = hung.get_mut(&key).unwrap();
        (h.frame, h.level, h.ribs) = (*frame, level, thick);
        if let Ok((mut t, mut m, _, weight)) = parts.get_mut(h.body) {
            *t = place;
            if m.0 != *mesh { m.0 = mesh.clone() }
            if let Some(mut w) = weight { w.1 = *count }
        }
        if let Ok((mut t, _, mut seen, _)) = parts.get_mut(h.shade) {
            *t = place;
            seen.set_if_neq(if i.away < match i.what { What::Bag => 28., _ => FAR } { Visibility::Visible } else { Visibility::Hidden });
        }
        let (mut color, mut second, mut pattern) = (i.color, [0.3; 3], 0.);
        if brolly {
            let (a, b, p) = CLOTHS[(life::chance(i.seed, 70.) * CLOTHS.len() as f32) as usize % CLOTHS.len()];
            (color, second, pattern) = (linear(a).map(|c| c as f32), linear(b).map(|c| c as f32), p as f32);
        }
        let goods = (i.what == What::Bag && life::chance(i.seed, 71.) < 0.45) as u8 as f32;
        let e = 1 + h.slot * 3;
        data[e] = [i.open, h.was, goods, pattern];
        data[e + 1] = Vec3::from(color).extend(thick).to_array();
        data[e + 2] = Vec3::from(second).extend(0.).to_array();
        h.was = i.open;
    }
    let now = *frame;
    hung.retain(|_, h| {
        let kept = h.frame == now;
        if !kept { commands.entity(h.body).despawn(); commands.entity(h.shade).despawn(); free.push_back(h.slot) }
        kept
    });
    if let Some(mut b) = buffers.get_mut(&*buffer) { *b = ShaderBuffer::new(data, RenderAssetUsages::RENDER_WORLD) }
}
