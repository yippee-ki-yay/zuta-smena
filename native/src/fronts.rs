//! The small things on house fronts: sills, pipes, outdoor units, lamps. Baked
//! by `tools/bake-fronts.mts` as models and places. The blocks around the camera
//! are joined into a few meshes as it moves, and dropped again behind it.
use crate::{
    city::{self, CityMaterial, Weight},
    material::Role,
    sky::Eye,
};
use bevy::{
    asset::RenderAssetUsages,
    camera::visibility::{NoAutoAabb, RenderLayers, VisibilityRange},
    light::{NotShadowCaster, NotShadowReceiver},
    mesh::{Indices, PrimitiveTopology},
    platform::collections::HashMap,
    prelude::*,
    tasks::{AsyncComputeTaskPool, Task, block_on, poll_once},
};
use serde::Deserialize;
use std::sync::Arc;

/// Metres to the middle of a block between which the close, the middle and the
/// plain models fade out. stickers.wesl has the last two again.
const ENDS: [[f32; 2]; 3] = [[18., 22.], [27., 33.], [74., 88.]];
/// Shadows come from the plain models at every distance, so that they never
/// change, and end while those fade.
const SHADE: f32 = 81.;
/// A block is made this many metres before it can be seen.
const AHEAD: f32 = 14.;

#[derive(Deserialize)]
struct Head {
    pieces: Vec<Piece>,
    blocks: Vec<Block>,
    /// Corner and size of each picture on the sheet.
    slots: Vec<[f32; 4]>,
}
#[derive(Deserialize)]
struct Piece {
    name: String,
    cast: bool,
    /// Grows by its anchors, rather than as a whole.
    stretch: bool,
    near: Shape,
    mid: Option<Shape>,
    far: Option<Shape>,
}
#[derive(Deserialize)]
struct Shape {
    vertices: usize,
    indices: usize,
    at: usize,
}
#[derive(Deserialize)]
struct Block {
    x: f32,
    y: f32,
    z: f32,
    count: usize,
    at: usize,
}
struct Parts {
    head: Head,
    data: Vec<u8>,
}

/// What one sees, and what throws the shadow of it.
type Made = [Option<Mesh>; 2];
enum State {
    Making(Task<Made>),
    Shown(Vec<Entity>),
}
#[derive(Resource)]
pub struct Fronts {
    parts: Arc<Parts>,
    look: Handle<CityMaterial>,
    /// By block and place in `ENDS`.
    made: HashMap<(usize, usize), State>,
    at: Vec3,
}

pub fn plugin(app: &mut App) {
    app.add_systems(Startup, open.after(city::load)).add_systems(Update, follow.after(crate::drive::watch).after(crate::drive::seat).run_if(resource_exists::<Fronts>));
}

fn open(
    mut commands: Commands,
    args: Res<crate::Args>,
    plain: Res<city::Blank>,
    mut images: ResMut<Assets<Image>>,
    mut city: ResMut<Assets<CityMaterial>>,
) {
    let root = city::baked();
    // A bake from before there were any still runs.
    let Ok(bytes) = std::fs::read(root.join("fronts.zsc")) else { return };
    if args.without.contains("fronts") {
        return;
    }
    let n = 8 + u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
    let head = serde_json::from_slice(&bytes[8..n]).expect("fronts.zsc header");
    // From here on the facades leave out what now stands before them.
    for (_, m) in city.iter_mut() {
        m.settings.fitted = 1.;
    }
    let sheet = images.add(city::picture(&root.join("fronts.png"), true, bevy::image::ImageAddressMode::ClampToEdge));
    let look = city.add(CityMaterial { role: Role::Fitting, local: sheet, ..plain.0.clone() });
    commands.insert_resource(Fronts {
        parts: Arc::new(Parts { head, data: bytes[n..].to_vec() }),
        look,
        made: default(),
        at: Vec3::INFINITY,
    });
}

fn f(b: &[u8], o: usize) -> f32 {
    f32::from_le_bytes(b[o..o + 4].try_into().unwrap())
}

#[derive(Default)]
struct Heap {
    p: Vec<[f32; 3]>,
    n: Vec<[f32; 3]>,
    k: Vec<[f32; 2]>,
    c: Vec<[f32; 4]>,
    t: Vec<[f32; 2]>,
    i: Vec<u32>,
}
impl Heap {
    fn mesh(self) -> Option<Mesh> {
        if self.i.is_empty() {
            return None;
        }
        let mut m = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
            .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, self.p)
            .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, self.n)
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, self.t)
            .with_inserted_attribute(Mesh::ATTRIBUTE_UV_1, self.k)
            .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, self.c)
            .with_inserted_indices(Indices::U32(self.i));
        city::pack(&mut m, false, false);
        Some(m)
    }
}

/// Join all pieces of a block. Only the plain level brings shadows.
fn join(parts: &Parts, block: usize, level: usize) -> Made {
    let (b, data) = (&parts.head.blocks[block], &parts.data[..]);
    let middle = Vec3::new(b.x, b.y, b.z);
    let mut heaps: [Heap; 2] = default();
    for place in data[b.at..b.at + b.count * 36].chunks_exact(36) {
        let piece = &parts.head.pieces[u16::from_le_bytes([place[32], place[33]]) as usize];
        let seen = match level {
            0 => Some(&piece.near),
            1 => piece.mid.as_ref().or(Some(&piece.near)),
            _ => piece.far.as_ref(),
        };
        let at = Vec3::new(f(place, 0), f(place, 4), f(place, 8)) - middle;
        let turn = Mat3::from_rotation_y(f(place, 12));
        let faces = (f(place, 12) / std::f32::consts::TAU).rem_euclid(1.);
        let size = Vec3::new(f(place, 16), f(place, 20), f(place, 24));
        let ink = [place[28], place[29], place[30]].map(|v| v as f32 / 255.);
        let slot = parts.head.slots[u16::from_le_bytes([place[34], place[35]]) as usize];
        let (washing, flowers) = (piece.name.starts_with("wash"), piece.name.starts_with("flowers"));
        let thrown = piece.far.as_ref().filter(|_| level == 2 && piece.cast);
        for (heap, shape) in heaps.iter_mut().zip([seen, thrown]) {
            let Some(shape) = shape else { continue };
            let first = heap.p.len() as u32;
            for v in data[shape.at..shape.at + shape.vertices * 32].chunks_exact(32) {
                let soft = {
                    // How far below its line or above its box the wind finds it, see `hung` in wind.wesl.
                    // The line sags between two arms at 1 m, as `clothesline` in src/balcony.ts has it.
                    let (x, y, z) = (f(v, 0), f(v, 4), f(v, 8));
                    if washing && z > 0.4 && x.abs() < 0.975 { crate::wind::pegged(0.116 * x * x - y) * size.y } else if flowers && y > 0.175 { 0.165 - y } else { 0. }
                };
                let (mut p, mut n) = (Vec3::new(f(v, 0), f(v, 4), f(v, 8)), Vec3::from([12, 13, 14].map(|k| v[k] as i8 as f32)));
                if piece.stretch {
                    p += Vec3::from([28, 29, 30].map(|k| v[k] as i8 as f32 / 100.)) * size;
                } else {
                    p *= size;
                    n /= size;
                }
                heap.p.push((at + turn * p).into());
                heap.n.push((turn * n).normalize_or(Vec3::Y).into());
                heap.k.push([v[15] as f32, soft]);
                let own = [v[16], v[17], v[18]].map(|v| v as f32 / 255.);
                let tint = if v[19] > 0 { ink } else { [1.; 3] };
                heap.c.push([own[0] * tint[0], own[1] * tint[1], own[2] * tint[2], faces]);
                let (x, y) = (f(v, 20), f(v, 24));
                heap.t.push(if v[15] == 25 { [slot[0] + x * slot[2], slot[1] + y * slot[3]] } else { [x, y] });
            }
            let from = shape.at + shape.vertices * 32;
            heap.i.extend(data[from..from + shape.indices * 4].chunks_exact(4).map(|b| first + u32::from_le_bytes(b.try_into().unwrap())));
        }
    }
    heaps.map(Heap::mesh)
}

fn follow(
    mut commands: Commands,
    args: Res<crate::Args>,
    mut fronts: ResMut<Fronts>,
    mut meshes: ResMut<Assets<Mesh>>,
    eye: Single<&Transform, With<Eye>>,
) {
    let fronts = &mut *fronts;
    let at = eye.translation;
    // After a jump, and for a picture, everything is there at once.
    let jump = fronts.at.distance(at) > 40. || args.shot.is_some();
    if fronts.at.distance(at) > 2. {
        fronts.at = at;
        for (i, b) in fronts.parts.head.blocks.iter().enumerate() {
            let d = at.distance(Vec3::new(b.x, b.y, b.z));
            for (level, [_, reach]) in ENDS.into_iter().enumerate() {
                if d < reach + AHEAD {
                    fronts.made.entry((i, level)).or_insert_with(|| {
                        let parts = fronts.parts.clone();
                        State::Making(AsyncComputeTaskPool::get().spawn(async move { join(&parts, i, level) }))
                    });
                } else if d > reach + AHEAD + 8.
                    && let Some(State::Shown(all)) = fronts.made.remove(&(i, level))
                {
                    all.into_iter().for_each(|e| commands.entity(e).despawn());
                }
            }
        }
    }
    // Two a frame are sent to the graphics chip, no more.
    let mut left = if jump { usize::MAX } else { 2 };
    for (&(i, level), state) in &mut fronts.made {
        let State::Making(task) = state else { continue };
        if left == 0 {
            break;
        }
        let Some(made) = (if jump { Some(block_on(task)) } else { block_on(poll_once(task)) }) else { continue };
        left -= 1;
        let b = &fronts.parts.head.blocks[i];
        let start = if level == 0 { 0. ..0. } else { ENDS[level - 1][0]..ENDS[level - 1][1] };
        let all = made.into_iter().enumerate().filter_map(|(shade, mesh)| {
            let mesh = mesh?;
            let name = if shade == 1 { "front shade" } else { ["front close", "front middle", "front plain"][level] };
            let room = crate::wind::room(&mesh, Vec3::splat(0.3));
            let weight = Weight(name, mesh.indices().map_or(0, Indices::len) / 3);
            let mut e = commands.spawn((
                Mesh3d(meshes.add(mesh)),
                MeshMaterial3d(fronts.look.clone()),
                Transform::from_xyz(b.x, b.y, b.z),
                weight,
                (room, NoAutoAabb),
            ));
            if shade == 1 {
                // Only lights look at these.
                e.insert((
                    RenderLayers::layer(crate::crowd::STAND_INS),
                    NotShadowReceiver,
                    VisibilityRange::abrupt(0., SHADE),
                ));
            } else {
                let end = ENDS[level][0]..ENDS[level][1];
                e.insert((NotShadowCaster, VisibilityRange { start_margin: start.clone(), end_margin: end, use_aabb: false }));
            }
            Some(e.id())
        });
        *state = State::Shown(all.collect());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_block_joins_into_sound_meshes() {
        let bytes = std::fs::read(city::baked().join("fronts.zsc")).unwrap();
        let n = 8 + u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
        let parts = Parts { head: serde_json::from_slice(&bytes[8..n]).unwrap(), data: bytes[n..].to_vec() };
        let (began, mut slowest, mut some) = (std::time::Instant::now(), 0., 0);
        for i in 0..parts.head.blocks.len() {
            for level in 0..ENDS.len() {
                let start = began.elapsed().as_secs_f32();
                for mesh in join(&parts, i, level).into_iter().flatten() {
                    let corners = mesh.count_vertices() as u32;
                    assert!(mesh.indices().unwrap().iter().all(|i| (i as u32) < corners));
                    some += 1;
                }
                slowest = f32::max(slowest, began.elapsed().as_secs_f32() - start);
            }
        }
        println!("{some} meshes in {:.1} s, the slowest block {:.1} ms", began.elapsed().as_secs_f32(), slowest * 1000.);
        assert!(some > 0);
    }
}
