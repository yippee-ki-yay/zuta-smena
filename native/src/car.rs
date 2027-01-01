//! The Yugo and the other cars, part by part. Every part keeps its pivot, so
//! wheels, needles and doors turn where they should.
use crate::city::baked;
use crate::gloss::Lacquer;
use bevy::{
    asset::RenderAssetUsages,
    light::NotShadowCaster,
    mesh::{Indices, PrimitiveTopology},
    material::OpaqueRendererMethod,
    prelude::*,
    render::render_resource::Face,
};
use serde::Deserialize;

#[derive(Deserialize)]
struct File {
    meshes: Vec<Piece>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Piece {
    name: String,
    material: String,
    vertices: usize,
    indices: usize,
    at: usize,
    pos: [f32; 3],
    turn: [f32; 4],
    color: [f32; 3],
    roughness: f32,
    metalness: f32,
    emissive: [f32; 3],
    clearcoat: f32,
    clearcoat_roughness: f32,
    opacity: f32,
    transparent: bool,
}

/// Parts inside the body, whose shadows nobody sees. They are half the car.
const INSIDE: [&str; 11] = [
    "Seatcloth", "Cabin", "DoorCabin", "Steering", "Speed", "Tach", "Dials", "Mirrors", "Lens", "Ambient", "HornPad",
];

/// A named piece of a car, with the pose it was built in.
#[derive(Component)]
pub struct Bit {
    pub name: String,
    pub rest: Transform,
}

/// Build a car. The root faces -Z and stands on the ground at y 0.
pub fn spawn(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    paints: &mut Assets<Lacquer>,
    id: &str,
) -> Entity {
    let bytes = std::fs::read(baked().join(format!("cars/{id}.zcr"))).expect("car file");
    let n = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
    let file: File = serde_json::from_slice(&bytes[8..8 + n]).unwrap();
    let data = &bytes[8 + n..];
    let root = commands.spawn((Transform::default(), Visibility::default())).id();
    for piece in file.meshes {
        let to = piece.at + piece.vertices * 48;
        let floats: Vec<f32> = data[piece.at..to]
            .chunks_exact(4)
            .map(|b| f32::from_le_bytes(b.try_into().unwrap()))
            .collect();
        let index: Vec<u32> = data[to..to + piece.indices * 4]
            .chunks_exact(4)
            .map(|b| u32::from_le_bytes(b.try_into().unwrap()))
            .collect();
        let v = || floats.chunks_exact(12);
        let mesh = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
            .with_inserted_attribute(
                Mesh::ATTRIBUTE_POSITION,
                v().map(|f| [f[0], f[1], f[2]]).collect::<Vec<_>>(),
            )
            .with_inserted_attribute(
                Mesh::ATTRIBUTE_NORMAL,
                v().map(|f| [f[3], f[4], f[5]]).collect::<Vec<_>>(),
            )
            .with_inserted_attribute(
                Mesh::ATTRIBUTE_COLOR,
                v().map(|f| [f[6], f[7], f[8], f[9]]).collect::<Vec<_>>(),
            )
            .with_inserted_attribute(
                Mesh::ATTRIBUTE_UV_0,
                v().map(|f| [f[10], f[11]]).collect::<Vec<_>>(),
            )
            .with_inserted_indices(Indices::U32(index));
        let [r, g, b] = piece.color;
        let e = piece.emissive;
        let mut look = StandardMaterial {
            base_color: Color::linear_rgba(r, g, b, piece.opacity),
            emissive: LinearRgba::rgb(e[0], e[1], e[2]),
            perceptual_roughness: piece.roughness,
            metallic: piece.metalness,
            clearcoat: piece.clearcoat,
            clearcoat_perceptual_roughness: piece.clearcoat_roughness,
            opaque_render_method: OpaqueRendererMethod::Deferred,
            cull_mode: None,
            double_sided: true,
            ..default()
        };
        if piece.transparent {
            // Clear glass: it darkens the view a little and mirrors in full.
            // Seen from the seats it is not drawn at all.
            look.alpha_mode = AlphaMode::Premultiplied;
            look.base_color = Color::linear_rgba(0., 0., 0., 0.16);
            (look.metallic, look.perceptual_roughness) = (0., 0.06);
            (look.cull_mode, look.double_sided) = (Some(Face::Back), false);
        }
        let part = piece.name.as_str();
        if part.contains("Lacquer") {
            look.clearcoat = 1.;
            look.clearcoat_perceptual_roughness = 0.04;
            // Just past what the screen reflections cover, so the clear coat
            // mirrors the sky.
            look.perceptual_roughness = 0.6;
        } else if part.contains("Chrome") || part.contains("Mirrors") {
            look.metallic = 1.;
            look.perceptual_roughness = 0.09;
        }
        debug!("{id} {part}: {}", piece.material);
        let rest = Transform {
            translation: Vec3::from(piece.pos),
            rotation: Quat::from_array(piece.turn),
            ..default()
        };
        let mut bit = commands.spawn((
            Mesh3d(meshes.add(mesh)),
            rest,
            Bit { name: piece.name.clone(), rest },
            ChildOf(root),
        ));
        if part.contains("Lacquer") {
            bit.insert(MeshMaterial3d(paints.add(Lacquer { base: look, extension: default() })));
        } else if part != "Driver" && part != "Knees" {
            // Those two are dressed in `driver.rs`.
            bit.insert(MeshMaterial3d(materials.add(look)));
        }
        if piece.transparent || INSIDE.contains(&part) {
            bit.insert(NotShadowCaster);
        }
    }
    root
}
