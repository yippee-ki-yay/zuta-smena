//! Reads the baked city: tiles, landmarks, shared pieces and picture arrays.
pub use crate::material::CityMaterial;
use crate::{
    edges,
    marks::{self, Mark},
    material::{Role, Settings, TWIG},
};
use bevy::{
    asset::RenderAssetUsages,
    camera::{primitives::Aabb, visibility::{NoAutoAabb, VisibilityRange}},
    image::{
        CompressedImageFormats, ImageAddressMode, ImageFilterMode, ImageSampler,
        ImageSamplerDescriptor, ImageType,
    },
    light::NotShadowCaster,
    mesh::{
        Indices, MeshAttributeCompressionFlags, MeshCompressionArgs, MeshTag, PrimitiveTopology,
        VertexAttributeValues,
    },
    prelude::*,
    render::storage::ShaderBuffer,
    render::render_resource::{Extent3d, TextureDimension, TextureFormat},
};
use serde::Deserialize;
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
};

#[derive(Deserialize)]
pub struct Index {
    pub tiles: Vec<String>,
    landmarks: Vec<Site>,
    materials: Vec<Look>,
}
#[derive(Deserialize)]
struct Site {
    id: String,
}
#[derive(Deserialize, Clone)]
struct Look {
    role: String,
    #[serde(default)]
    finish: f32,
    color: Option<[f32; 3]>,
    roughness: Option<f32>,
    metalness: Option<f32>,
    emissive: Option<[f32; 3]>,
    map: Option<String>,
    #[serde(rename = "emissiveMap")]
    emissive_map: Option<String>,
    #[serde(default)]
    transparent: bool,
    opacity: Option<f32>,
    #[serde(rename = "alphaTest")]
    alpha_test: Option<f32>,
    #[serde(default)]
    double: bool,
    #[serde(rename = "vertexColors", default)]
    vertex_colors: bool,
    #[serde(default)]
    unlit: bool,
    tile: Option<String>,
}
#[derive(Deserialize)]
struct Head {
    #[serde(default)]
    origin: [f32; 3],
    #[serde(default)]
    radius: f32,
    /// Which way a landmark is lit at night.
    #[serde(default)]
    code: f32,
    #[serde(default)]
    lamps: Vec<[f32; 5]>,
    #[serde(rename = "shopLights", default)]
    shops: Vec<Shop>,
    #[serde(default)]
    trees: Vec<[f32; 12]>,
    meshes: Vec<Part>,
}
#[derive(Deserialize)]
struct Shop {
    x: f32,
    y: f32,
    z: f32,
    u: f32,
    v: f32,
    half: f32,
    warm: bool,
    strength: f32,
}
#[derive(Deserialize, Clone)]
struct Part {
    material: usize,
    vertices: usize,
    indices: usize,
    at: usize,
    #[serde(default)]
    shadow: bool,
    lod: Option<u32>,
    /// Metres beyond which the browser game hides it.
    reach: Option<f32>,
    #[serde(default)]
    min: [f32; 3],
    #[serde(default)]
    max: [f32; 3],
    species: Option<usize>,
    instances: Option<Vec<f32>>,
}

pub struct Lamp {
    pub at: Vec3,
    pub warm: bool,
    pub reach: f32,
}
pub struct Window {
    pub at: Vec3,
    /// Unit vector out of the shop, over the pavement.
    pub out: Vec3,
    pub half: f32,
    pub warm: bool,
    pub strength: f32,
}
pub struct Tree {
    pub at: Vec3,
    pub height: f32,
    pub width: f32,
    pub species: usize,
    pub turn: f32,
    pub hue: Vec3,
    pub lean: f32,
    pub to: f32,
}
#[derive(Resource, Default)]
pub struct Lights {
    pub lamps: Vec<Lamp>,
    pub windows: Vec<Window>,
}
#[derive(Resource, Default)]
pub struct Trees(pub Vec<Tree>);
/// The city's material with nothing of its own, for those who add more.
#[derive(Resource)]
pub struct Blank(pub CityMaterial);
/// How many triangles a piece has, and what it belongs to. For the picture log.
#[derive(Component)]
pub struct Weight(pub &'static str, pub usize);

/// Where the baked files are: beside the app when shipped, in the project otherwise.
pub fn baked() -> PathBuf {
    // Inside the Mac app, or next to the program on Windows and Linux.
    let program = std::env::current_exe().unwrap_or_default();
    let beside = program.parent().unwrap_or(Path::new("."));
    [beside.join("../Resources/baked"), beside.join("baked")]
        .into_iter()
        .find(|p| p.exists())
        .unwrap_or_else(|| Path::new(env!("CARGO_MANIFEST_DIR")).join("baked"))
}

fn split(bytes: &[u8]) -> (Head, &[u8]) {
    let n = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
    let head = serde_json::from_slice(&bytes[8..8 + n]).expect("baked file header");
    (head, &bytes[8 + n..])
}

/// Corners and index of the model of a tree. The first of each species is the one
/// seen from close by.
fn tree(part: &Part, data: &[u8], first: bool) -> (Vec<u8>, Vec<u32>) {
    let from = part.at + part.vertices * 28;
    let index: Vec<_> = data[from..from + part.indices * 4].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
    if first && crate::grove::split(part.species.unwrap()) {
        crate::grove::finer(&data[part.at..from], &index)
    } else {
        (data[part.at..from].to_vec(), index)
    }
}
/// Every model of every species as the game draws it: species, which model, corners, index.
#[cfg(test)]
pub fn all_trees() -> Vec<(usize, usize, Vec<u8>, Vec<u32>)> {
    let bytes = std::fs::read(baked().join("trees.zsc")).expect("Run native/tools/bake.mts first");
    let (head, data) = split(&bytes);
    let mut seen = [0; 16];
    head.meshes.iter().map(|part| {
        let kind = part.species.unwrap();
        let lod = seen[kind];
        seen[kind] += 1;
        let (raw, index) = tree(part, data, lod == 0);
        (kind, lod, raw, index)
    }).collect()
}

/// Side of the blocks that large meshes are cut into, in metres. The camera and
/// the shadow maps then only draw the blocks they can see.
const BLOCK: f32 = 48.;

/// The marks of every mesh of a file. Glass has its own use of the places for
/// them, and far models have no edges to speak of.
fn marked(id: &str, parts: &[Part], data: &[u8], looks: &[Look]) -> Vec<Vec<Mark>> {
    let wall = |p: &Part| matches!(looks[p.material].role.as_str(), "building" | "finish");
    let near = |p: &&Part| wall(p) && p.lod != Some(1);
    let pieces: Vec<_> = parts
        .iter()
        .filter(near)
        .map(|p| {
            let (from, look) = (p.at + p.vertices * 28, &looks[p.material]);
            marks::Piece {
                raw: &data[p.at..from],
                index: data[from..from + p.indices * 4].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect(),
                finish: if look.role == "building" { -1. } else { look.finish },
            }
        })
        .collect();
    // Shared pieces all lie at the same place, and have nothing to do with each other.
    let shared = parts.iter().any(|p| p.instances.is_some());
    let mut found = pieces.chunks(if shared { 1 } else { pieces.len().max(1) }).flat_map(|p| marks::of(id, p));
    parts
        .iter()
        .map(|p| {
            let mut all = if near(&p) {
                found.next().unwrap()
            } else if wall(p) && looks[p.material].finish != 1. {
                vec![marks::NONE; p.vertices]
            } else {
                vec![]
            };
            if looks[p.material].role == "building" {
                let from = p.at + p.vertices * 28;
                let index: Vec<_> = data[from..from + p.indices * 4].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
                crate::wind::hang(&data[p.at..from], &index, &mut all);
            }
            all
        })
        .collect()
}

/// One mesh, or several when it is big enough to be worth cutting up.
fn cut(part: &Part, data: &[u8], colours: bool, flip: bool, panes: &[f32], marks: &[Mark]) -> Vec<Mesh> {
    let from = part.at + part.vertices * 28;
    let index: Vec<u32> = data[from..from + part.indices * 4]
        .chunks_exact(4)
        .map(|b| u32::from_le_bytes(b.try_into().unwrap()))
        .collect::<Vec<_>>()
        .chunks_exact(3)
        .filter(|t| marks.get(t[0] as usize).is_none_or(|m| m.made != marks::GONE))
        .flatten()
        .copied()
        .collect();
    let f = |v: u32, o: usize| {
        let at = part.at + v as usize * 28 + o;
        f32::from_le_bytes(data[at..at + 4].try_into().unwrap())
    };
    if part.instances.is_some() || part.species.is_some() || index.len() < 3000 {
        return vec![mesh(part, data, &index, colours, flip, panes, marks, &[])];
    }
    let mut blocks: std::collections::BTreeMap<(i32, i32), Vec<u32>> = default();
    for t in index.chunks_exact(3) {
        let mid = |o| (t.iter().map(|v| f(*v, o)).sum::<f32>() / 3. / BLOCK).floor() as i32;
        blocks.entry((mid(0), mid(8))).or_default().extend(t);
    }
    blocks.values().map(|index| mesh(part, data, index, colours, flip, panes, marks, &[])).collect()
}

/// Build a mesh from the listed corners, with only the vertices they use.
fn mesh(part: &Part, data: &[u8], corners: &[u32], colours: bool, flip: bool, panes: &[f32], marks: &[Mark], twigs: &[[i16; 4]]) -> Mesh {
    let (mut p, mut q, mut c, mut t, mut k, mut w) = (vec![], vec![], vec![], vec![], vec![], vec![]);
    let f = |b: &[u8], o: usize| f32::from_le_bytes(b[o..o + 4].try_into().unwrap());
    let mut renamed = vec![u32::MAX; part.vertices];
    let mut index = Vec::with_capacity(corners.len());
    for &old in corners {
        if renamed[old as usize] == u32::MAX {
            renamed[old as usize] = p.len() as u32;
            let v = &data[part.at + old as usize * 28..][..28];
            p.push([f(v, 0), f(v, 4), f(v, 8)]);
            q.push([v[12] as i8 as f32 / 127., v[13] as i8 as f32 / 127., v[14] as i8 as f32 / 127.]);
            let old = old as usize;
            let Mark { at, made } = marks.get(old).copied().unwrap_or(Mark { at: [0., v[19] as f32 / 255.], made: 0 });
            k.push([v[15] as f32 + made as f32 / 64., panes.get(old).copied().unwrap_or(at[0])]);
            c.push([v[16] as f32 / 255., v[17] as f32 / 255., v[18] as f32 / 255., at[1]]);
            let y = f(v, 24);
            w.extend(twigs.get(old));
            t.push([f(v, 20), if flip { 1. - y } else { y }]);
        }
        index.push(renamed[old as usize]);
    }
    let span = |v: &mut dyn Iterator<Item = f32>| {
        let (a, b) = v.fold((f32::MAX, f32::MIN), |(a, b), x| (a.min(x), b.max(x)));
        b - a
    };
    let wide = (0..3).any(|i| span(&mut p.iter().map(|v: &[f32; 3]| v[i])) > WIDE);
    let repeats = (0..2).any(|i| span(&mut t.iter().map(|v: &[f32; 2]| v[i])) > WIDE);
    let mut m = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, p)
        .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, q)
        .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, t)
        .with_inserted_attribute(Mesh::ATTRIBUTE_UV_1, k)
        .with_inserted_indices(Indices::U32(index));
    if colours {
        m.insert_attribute(Mesh::ATTRIBUTE_COLOR, c);
    }
    if !w.is_empty() {
        m.insert_attribute(TWIG, VertexAttributeValues::Snorm16x4(w));
    }
    pack(&mut m, wide, repeats);
    m
}

/// How far the wind may take a part of a tree, in shares of its width and height,
/// for the boxes that say whether it is in view.
pub const TREE_ROOM: Vec3 = Vec3::new(0.3, 0.09, 0.3);

/// Metres, or repeats of a picture, that a mesh may span and still be packed.
/// Packed values have 65536 steps across the mesh, here 1.2 mm.
const WIDE: f32 = 80.;

/// Store a mesh in 24 bytes a corner rather than 56.
pub fn pack(m: &mut Mesh, wide: bool, repeats: bool) {
    let mut how = MeshCompressionArgs::regular();
    how.compress_attributes.set(MeshAttributeCompressionFlags::COMPRESS_POSITION, !wide);
    how.compress_attributes.set(MeshAttributeCompressionFlags::COMPRESS_UV0, !repeats);
    if let Err(why) = m.compress_mesh(&how) {
        warn!("Mesh kept at full size: {why:?}");
    }
    // The engine forgets the bounds of a packed mesh when it moves one to the
    // graphics chip, and needs them to unpack it. It copies this one instead,
    // and `let_go` drops the original.
    if !wide {
        m.asset_usage = RenderAssetUsages::all();
    }
}

/// Drop the processor's copy of every packed mesh the graphics chip has got.
/// The news of a mesh arrives here the frame after it was copied.
pub fn let_go(mut news: MessageReader<AssetEvent<Mesh>>, mut meshes: ResMut<Assets<Mesh>>) {
    for event in news.read() {
        if let AssetEvent::Added { id } = event
            && let Some(mesh) = meshes.get_mut_untracked(*id)
            && mesh.final_aabb.is_some()
            && mesh.asset_usage == RenderAssetUsages::all()
        {
            let _ = mesh.take_gpu_data();
        }
    }
}

fn sampler(mode: ImageAddressMode, anisotropy: u16) -> ImageSampler {
    ImageSampler::Descriptor(ImageSamplerDescriptor {
        address_mode_u: mode,
        address_mode_v: mode,
        mag_filter: ImageFilterMode::Linear,
        min_filter: ImageFilterMode::Linear,
        mipmap_filter: ImageFilterMode::Linear,
        anisotropy_clamp: anisotropy,
        ..default()
    })
}

/// A picture array with its mips, written by `bake-art.mts`.
fn array(name: &str) -> Image {
    let bytes = std::fs::read(baked().join("textures").join(name)).expect(name);
    let n: Vec<u32> = bytes[..24]
        .chunks_exact(4)
        .map(|b| u32::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let mut image = Image::new_uninit(
        Extent3d { width: n[1], height: n[2], depth_or_array_layers: n[3] },
        TextureDimension::D2,
        if n[5] == 1 { TextureFormat::Rgba8UnormSrgb } else { TextureFormat::Rgba8Unorm },
        RenderAssetUsages::RENDER_WORLD,
    );
    image.texture_descriptor.mip_level_count = n[4];
    image.data = Some(bytes[24..].to_vec());
    image.sampler = sampler(ImageAddressMode::Repeat, 8);
    if name.starts_with("repairs") {
        image.texture_view_descriptor = Some(bevy::render::render_resource::TextureViewDescriptor {
            dimension: Some(bevy::render::render_resource::TextureViewDimension::D2Array),
            ..default()
        });
    }
    image
}
pub fn picture(path: &Path, srgb: bool, mode: ImageAddressMode) -> Image {
    let bytes = std::fs::read(path).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    let ext = path.extension().unwrap().to_str().unwrap();
    let mut image = Image::from_buffer(
        &bytes,
        ImageType::Extension(ext),
        CompressedImageFormats::NONE,
        srgb,
        sampler(mode, 8),
        RenderAssetUsages::RENDER_WORLD,
    )
    .unwrap();
    shrink(&mut image, srgb);
    image
}

/// Give a picture its smaller copies, so far signs do not shimmer.
fn shrink(image: &mut Image, srgb: bool) {
    let format = image.texture_descriptor.format;
    if format != TextureFormat::Rgba8Unorm && format != TextureFormat::Rgba8UnormSrgb {
        return;
    }
    let mut all = image.data.take().unwrap();
    let (mut w, mut h, mut from, mut levels) =
        (image.width() as usize, image.height() as usize, 0, 1);
    // Squares stand in for the sRGB curve; the difference does not show.
    while w.max(h) > 1 {
        let (nw, nh) = ((w / 2).max(1), (h / 2).max(1));
        for y in 0..nh {
            for x in 0..nw {
                let four = [(0, 0), (1, 0), (0, 1), (1, 1)]
                    .map(|(i, j)| from + ((y * 2 + j).min(h - 1) * w + (x * 2 + i).min(w - 1)) * 4);
                for k in 0..4 {
                    let v = four.map(|p| all[p + k] as f32);
                    let mean = if srgb && k < 3 {
                        (v.iter().map(|v| v * v).sum::<f32>() / 4.).sqrt()
                    } else {
                        v.iter().sum::<f32>() / 4.
                    };
                    all.push(mean.round() as u8);
                }
            }
        }
        from += w * h * 4;
        (w, h, levels) = (nw, nh, levels + 1);
    }
    image.data = Some(all);
    image.texture_descriptor.mip_level_count = levels;
}

enum Paint {
    City(Handle<CityMaterial>),
    /// A landmark finish, 0 to 19. All share one material.
    Finish(u32),
    Plain(Handle<StandardMaterial>),
}

pub fn load(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut images: ResMut<Assets<Image>>,
    mut city: ResMut<Assets<CityMaterial>>,
    mut plain: ResMut<Assets<StandardMaterial>>,
    mut buffers: ResMut<Assets<ShaderBuffer>>,
    wind: Res<crate::wind::Wind>,
) {
    let began = std::time::Instant::now();
    let root = baked();
    let index: Index = serde_json::from_slice(
        &std::fs::read(root.join("city.json")).expect("Bake the city first: see native/README.md"),
    )
    .unwrap();

    // Every file is read and unpacked on its own thread.
    struct Loaded {
        head: Head,
        meshes: Vec<Vec<Mesh>>,
        /// Panes of landmark glass, see `rooms.rs`.
        book: Vec<Vec4>,
        site: bool,
        age: u32,
    }
    let mut files: Vec<(PathBuf, bool)> =
        index.tiles.iter().map(|t| (root.join(format!("tiles/{t}.zsc")), false)).collect();
    files.push((root.join("shared.zsc"), false));
    files.extend(
        index.landmarks.iter().map(|l| (root.join(format!("landmarks/{}.zsc", l.id)), true)),
    );
    // The largest first, or the last thread would be left alone with one.
    files.sort_by_cached_key(|f| std::cmp::Reverse(f.0.metadata().map_or(0, |m| m.len())));
    let next = std::sync::atomic::AtomicUsize::new(0);
    let threads = std::thread::available_parallelism().map_or(6, |n| n.get().clamp(6, 10));
    let looks = &index.materials;
    let (loaded, arrays) = std::thread::scope(|s| {
        let names = ["surfaces", "facades", "scans", "repairs", "finishes", "leaves"];
        let arrays: Vec<_> =
            names.map(|n| s.spawn(move || array(&format!("{n}.zst1")))).into_iter().collect();
        let workers: Vec<_> = (0..threads)
            .map(|_| {
                s.spawn(|| {
                    let mut mine = vec![];
                    while let Some((path, site)) =
                        files.get(next.fetch_add(1, std::sync::atomic::Ordering::Relaxed))
                    {
                        let bytes = std::fs::read(path).unwrap();
                        let (head, data) = split(&bytes);
                        let mut book = vec![];
                        let id = path.file_stem().unwrap().to_str().unwrap();
                        let marks = marked(id, &head.meshes, data, looks);
                        let meshes = head
                            .meshes
                            .iter()
                            .zip(marks)
                            .map(|(p, marks)| {
                                let look = &looks[p.material];
                                let panes = if look.role == "finish" && look.finish == 1. {
                                    let from = p.at + p.vertices * 28;
                                    let index: Vec<_> = data[from..from + p.indices * 4].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
                                    crate::rooms::survey(&data[p.at..from], p.vertices, &index, head.origin.into(), &mut book)
                                } else {
                                    vec![]
                                };
                                cut(p, data, look.role != "plain" || look.vertex_colors, look.role == "plain", &panes, &marks)
                            })
                            .collect();
                        let age = edges::age(id);
                        mine.push(Loaded { head, meshes, book, site: *site, age });
                    }
                    mine
                })
            })
            .collect();
        (
            workers.into_iter().flat_map(|w| w.join().unwrap()).collect::<Vec<_>>(),
            arrays.into_iter().map(|a| a.join().unwrap()).collect::<Vec<_>>(),
        )
    });
    let mut arrays = arrays.into_iter().map(|a| images.add(a)).collect::<Vec<_>>().into_iter();
    let mut white = Image::new_fill(
        Extent3d { width: 1, height: 1, depth_or_array_layers: 1 },
        TextureDimension::D2,
        &[255; 4],
        TextureFormat::Rgba8Unorm,
        RenderAssetUsages::RENDER_WORLD,
    );
    white.sampler = sampler(ImageAddressMode::ClampToEdge, 1);
    let blank = CityMaterial {
        settings: Settings { glow: 1., ..default() },
        surfaces: arrays.next().unwrap(),
        facades: arrays.next().unwrap(),
        scans: arrays.next().unwrap(),
        repairs: arrays.next().unwrap(),
        finishes: arrays.next().unwrap(),
        local: images.add(white),
        sites: buffers.reserve_handle(),
        breeze: wind.buffer(&mut buffers),
        role: Role::Street,
    };
    let leaves = arrays.next().unwrap();

    let mut pictures: HashMap<String, Handle<Image>> = HashMap::new();
    let mut open = |name: &String, images: &mut Assets<Image>| {
        pictures
            .entry(name.clone())
            .or_insert_with(|| {
                let path = match name.strip_prefix("./") {
                    Some(rest) => root.join("public").join(rest).with_extension("png"),
                    None => root.join("textures").join(name),
                };
                images.add(picture(&path, true, ImageAddressMode::ClampToEdge))
            })
            .clone()
    };
    let paints: Vec<Paint> = looks
        .iter()
        .map(|look| {
            let role = match look.role.as_str() {
                "building" => Role::Building,
                "ground" => Role::Ground,
                "street" => Role::Street,
                "paint" => Role::Paint,
                "water" => Role::Water,
                "finish" => Role::Landmark,
                "tree" => Role::Tree,
                _ => {
                    let [r, g, b] = look.color.unwrap_or([1.; 3]);
                    let e = look.emissive.unwrap_or([0.; 3]);
                    return Paint::Plain(plain.add(StandardMaterial {
                        base_color: Color::linear_rgba(r, g, b, look.opacity.unwrap_or(1.)),
                        base_color_texture: look.map.as_ref().map(|m| open(m, &mut images)),
                        emissive: LinearRgba::rgb(e[0], e[1], e[2]),
                        emissive_texture: look.emissive_map.as_ref().map(|m| open(m, &mut images)),
                        perceptual_roughness: look.roughness.unwrap_or(1.),
                        metallic: look.metalness.unwrap_or(0.),
                        alpha_mode: match (look.transparent, look.alpha_test) {
                            (true, _) => AlphaMode::Blend,
                            (_, Some(t)) => AlphaMode::Mask(t),
                            _ => AlphaMode::Opaque,
                        },
                        cull_mode: None,
                        double_sided: look.double,
                        unlit: look.unlit,
                        ..default()
                    }));
                }
            };
            if role == Role::Landmark {
                return Paint::Finish(look.finish as u32);
            }
            let mut m = CityMaterial { role, ..blank.clone() };
            if role == Role::Tree {
                m.local = leaves.clone();
            }
            if let Some(key) = &look.tile {
                let (x, z) = key.split_once('_').unwrap();
                m.settings.origin = Vec2::new(x.parse::<f32>().unwrap(), z.parse::<f32>().unwrap()) * 512.;
                let (file, srgb) = if role == Role::Ground { ("mask", false) } else { ("signs", true) };
                let path = root.join(format!("tiles/{key}.{file}.png"));
                if path.exists() {
                    m.local = images.add(picture(&path, srgb, ImageAddressMode::ClampToEdge));
                }
            }
            Paint::City(city.add(m))
        })
        .collect();

    let (mut lights, mut trees) = (Lights::default(), Trees::default());
    let landmark = city.add(CityMaterial { role: Role::Landmark, ..blank.clone() });
    let mut sites: Vec<Vec4> = vec![];
    let mut books: Vec<Vec4> = vec![];
    // Two entries for each file, then the panes.
    let files = (2 * loaded.len()).next_multiple_of(crate::rooms::SIZE);
    let mut plots: Vec<Option<Rect>> = vec![];
    let mut triangles = 0;
    for file in loaded {
        let o = Vec3::from(file.head.origin);
        for l in &file.head.lamps {
            lights.lamps.push(Lamp { at: o + Vec3::new(l[0], l[1], l[2]), warm: l[3] > 0.5, reach: l[4] });
        }
        for w in &file.head.shops {
            lights.windows.push(Window {
                at: o + Vec3::new(w.x, w.y, w.z),
                out: Vec3::new(w.v, 0., -w.u),
                half: w.half,
                warm: w.warm,
                strength: w.strength,
            });
        }
        for t in &file.head.trees {
            trees.0.push(Tree {
                at: o + Vec3::new(t[0], t[1], t[2]),
                height: t[3],
                width: t[4],
                species: t[5] as usize,
                turn: t[6],
                hue: Vec3::new(t[7], t[8], t[9]),
                lean: t[10],
                to: t[11],
            });
        }
        let near = file.head.meshes.iter().any(|p| p.lod == Some(0));
        // Landmarks are lit and weathered by their own place and scheme.
        let number = plots.len() as u32;
        // The panes of all sites stand behind the sites themselves.
        sites.push(o.extend(file.head.code + crate::rooms::CODES * ((files + books.len()) / crate::rooms::SIZE) as f32));
        books.extend(file.book);
        // The pavement is filled in by edges.rs.
        sites.push(Vec4::new(0., 0., 0., file.age as f32));
        plots.push((file.site && near).then(|| {
            file.head.meshes.iter().fold(Rect::EMPTY, |r, p| {
                r.union(Rect::from_corners(Vec2::new(o.x + p.min[0], o.z + p.min[2]), Vec2::new(o.x + p.max[0], o.z + p.max[2])))
            })
        }));
        for (part, m) in file.head.meshes.iter().zip(file.meshes) {
            let mut places = vec![];
            match &part.instances {
                Some(all) => places.extend(all.chunks_exact(16).map(|m| {
                    let local = Mat4::from_cols_slice(m);
                    Transform::from_matrix(Mat4::from_translation(o) * local)
                })),
                None => places.push(Transform::from_translation(o)),
            }
            triangles += part.indices / 3 * places.len();
            let shapes: Vec<_> = m.into_iter()
                .map(|m| (m.indices().map_or(0, Indices::len) / 3, crate::wind::room(&m, Vec3::splat(0.3)), Mesh3d(meshes.add(m))))
                .collect();
            for ((weight, room, shape), place) in shapes.iter().flat_map(|s| places.iter().map(move |p| (s, *p))) {
                let name = match &paints[part.material] {
                    _ if file.site && part.lod == Some(1) => "landmark far",
                    _ if file.site => "landmark near",
                    Paint::City(h) => city.get(h).unwrap().role.flag(),
                    _ => "plain",
                };
                let mut e = commands.spawn((shape.clone(), place, Weight(name, *weight)));
                match &paints[part.material] {
                    Paint::Finish(finish) => {
                        e.insert((MeshMaterial3d(landmark.clone()), MeshTag::new(number | finish << 16)))
                    }
                    Paint::City(h) => e.insert(MeshMaterial3d(h.clone())),
                    Paint::Plain(h) => e.insert(MeshMaterial3d(h.clone())),
                };
                // Washing and awnings swing out of their box.
                if looks[part.material].role == "building" {
                    e.insert((*room, NoAutoAabb));
                }
                if !part.shadow {
                    e.insert(NotShadowCaster);
                }
                // The browser game measures to the edge of a 512 m tile, this to
                // the middle of a block of 48 m, so it looks further.
                if let Some(reach) = part.reach {
                    let far = reach * 1.6;
                    e.insert(VisibilityRange { start_margin: 0. ..0., end_margin: far..far + 12., use_aabb: true });
                }
                if file.site && near {
                    // The whole site swaps to its far model at once.
                    let far = file.head.radius.max(150.) * 1.25;
                    let fade = 12.;
                    e.insert(if part.lod == Some(0) {
                        VisibilityRange { start_margin: 0. ..0., end_margin: far..far + fade, use_aabb: false }
                    } else {
                        VisibilityRange { start_margin: far..far + fade, end_margin: 1e5..1e5, use_aabb: false }
                    });
                }
            }
        }
    }
    sites.resize(files, Vec4::ZERO);
    sites.extend(books);
    // The number of a pane has to fit beside the code.
    assert!(sites.len() < crate::rooms::SIZE << 17, "too many panes");
    commands.insert_resource(edges::Plots { sites, plots, buffer: blank.sites.clone() });
    info!(
        "City ready in {:.2} s: {} tiles, {:.2} million triangles, {} lamps, {} shop windows, {} trees",
        began.elapsed().as_secs_f32(),
        index.tiles.len(),
        triangles as f32 / 1e6,
        lights.lamps.len(),
        lights.windows.len(),
        trees.0.len()
    );
    // Tree models are one unit high; every tree brings its own size and tint.
    const SPREAD: [f32; 16] =
        [0.62, 1., 0.25, 0.44, 0.96, 0.54, 0.46, 1., 1., 0.62, 0.68, 0.6, 0.7, 0.76, 0.36, 0.86];
    const HEDGE: usize = 7;
    let bytes = std::fs::read(root.join("trees.zsc")).unwrap();
    let (head, data) = split(&bytes);
    let mut kinds: HashMap<usize, Vec<(Mesh3d, usize, usize, Aabb)>> = HashMap::new();
    for part in &head.meshes {
        let kind = part.species.unwrap();
        let models = kinds.entry(kind).or_default();
        let (raw, index) = tree(part, data, models.is_empty());
        let fine = Part { at: 0, vertices: raw.len() / 28, indices: index.len(), ..part.clone() };
        let shape = mesh(&fine, &raw, &index, true, false, &[], &[], &crate::grove::twigs(&raw, &index, kind));
        let room = crate::wind::room(&shape, TREE_ROOM);
        models.push((Mesh3d(meshes.add(shape)), part.material, index.len() / 3, room));
    }
    for t in &trees.0 {
        let w = t.width / SPREAD[t.species];
        let mut turn = Quat::from_rotation_y(t.turn);
        if t.lean != 0. {
            turn = Quat::from_axis_angle(Vec3::new(t.to.cos(), 0., t.to.sin()), -t.lean) * turn;
        }
        let tint = (t.hue * 511.).clamp(Vec3::ZERO, Vec3::splat(1023.)).as_uvec3();
        // Three models, plainer with distance.
        let reach = [0., 60., 158., 1400.];
        for (lod, (shape, look, weight, room)) in kinds[&t.species].iter().enumerate() {
            let Paint::City(look) = &paints[*look] else { continue };
            let mut e = commands.spawn((
            VisibilityRange::abrupt(reach[lod], reach[lod + 1]),
            shape.clone(),
            Weight("tree", *weight),
            MeshMaterial3d(look.clone()),
            MeshTag::new(tint.x | tint.y << 10 | tint.z << 20 | crate::grove::nature(t.species) << 30),
            (*room, NoAutoAabb),
            Transform {
                translation: t.at,
                rotation: turn,
                scale: Vec3::new(w, t.height, if t.species == HEDGE { 0.95 } else { w }),
            },
            ));
            if lod == 2 {
                e.insert(NotShadowCaster);
            }
        }
    }
    commands.insert_resource(Blank(blank));
    commands.insert_resource(lights);
    commands.insert_resource(trees);
}
