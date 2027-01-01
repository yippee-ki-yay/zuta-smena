//! The Yugo and the other cars, part by part. Every part keeps its pivot, so
//! wheels, needles and doors turn where they should.
use crate::city::baked;
use crate::trim::{self, Blade, Cloth, Trim};
use bevy::{
    asset::RenderAssetUsages,
    camera::visibility::NoFrustumCulling,
    light::NotShadowCaster,
    mesh::{Indices, PrimitiveTopology},
    material::OpaqueRendererMethod,
    prelude::*,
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
    trims: &mut Assets<Trim>,
    cloth: &Cloth,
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
        let part = piece.name.as_str();
        let blade = Blade::of(part, &floats);
        // The wipers are bent anew in every frame that they move.
        let keep = if blade.is_some() { RenderAssetUsages::default() } else { RenderAssetUsages::RENDER_WORLD };
        let mesh = Mesh::new(PrimitiveTopology::TriangleList, keep)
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
        let kind = trim::kind(part);
        let mesh = if kind.is_some() { placed(mesh, v().map(|f| [f[0], f[1], f[2], f[10]])) } else { mesh };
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
            look.alpha_mode = AlphaMode::Premultiplied;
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
        if let Some(kind) = kind {
            let mut finish = cloth.cut(look, kind, rest.translation, id != "yugo");
            if part == "Speed" || part == "Tach" { finish.extension.facts.glow = Vec4::new(0.9, 0.13, 0.04, 0.) }
            bit.insert(MeshMaterial3d(trims.add(finish)));
        } else {
            bit.insert(MeshMaterial3d(materials.add(look)));
        }
        if let Some(blade) = blade { bit.insert((blade, NoFrustumCulling)); }
        if piece.transparent || INSIDE.contains(&part) {
            bit.insert(NotShadowCaster);
        }
    }
    if id == "yugo" { dials(commands, meshes, trims, cloth, root) }
    root
}

/// The place on the model goes along in the texture coordinates, and the
/// number of its stuff on a bought car.
fn placed(mesh: Mesh, at: impl Iterator<Item = [f32; 4]>) -> Mesh {
    let (mut one, mut two) = (vec![], vec![]);
    for [x, y, z, stuff] in at {
        one.push([x, y]);
        two.push([z, stuff]);
    }
    mesh.with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, one).with_inserted_attribute(Mesh::ATTRIBUTE_UV_1, two)
}

/// Dial faces behind the needles, and the display over them, where
/// src/driver/instruments.ts has them.
fn dials(commands: &mut Commands, meshes: &mut Assets<Mesh>, trims: &mut Assets<Trim>, cloth: &Cloth, root: Entity) {
    let face = Mesh::from(Circle::new(0.0581).mesh().resolution(64));
    let wide = Mesh::from(Rectangle::new(0.159, 0.0358));
    for (name, x, y, z, mesh) in [
        ("SpeedFace", -0.420, 0.754, -0.4228, &face),
        ("TachFace", -0.273, 0.754, -0.4228, &face),
        ("Display", -0.346, 0.834, -0.4149, &wide),
    ] {
        let at: Vec<_> = mesh.attribute(Mesh::ATTRIBUTE_POSITION).unwrap().as_float3().unwrap().iter().map(|p| [p[0], p[1], p[2], 0.]).collect();
        let rest = Transform::from_xyz(x, y, z);
        let look = StandardMaterial { opaque_render_method: OpaqueRendererMethod::Deferred, ..default() };
        let mut finish = cloth.cut(look, trim::kind(name).unwrap(), rest.translation, false);
        finish.extension.facts.gauge.x = (name == "TachFace") as u32 as f32;
        commands.spawn((
            Mesh3d(meshes.add(placed(mesh.clone(), at.into_iter()))),
            rest,
            Bit { name: name.into(), rest },
            MeshMaterial3d(trims.add(finish)),
            NotShadowCaster,
            ChildOf(root),
        ));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_baked_car_loads_with_a_finish_on_each_part() {
        let Ok(files) = std::fs::read_dir(baked().join("cars")) else { return };
        let mut ids: Vec<_> = files.flatten().filter_map(|f| f.file_name().to_str()?.strip_suffix(".zcr").map(str::to_owned)).collect();
        ids.sort();
        for id in ids {
            let mut world = World::new();
            let (mut meshes, mut materials, mut trims, mut images) = (Assets::default(), Assets::default(), Assets::default(), Assets::default());
            let cloth = Cloth::load(&mut images);
            let root = spawn(&mut world.commands(), &mut meshes, &mut materials, &mut trims, &cloth, &id);
            world.flush();
            let parts: Vec<_> = world.query::<(&Bit, Has<MeshMaterial3d<Trim>>)>().iter(&world).map(|(b, t)| (b.name.clone(), t)).collect();
            assert!(parts.len() > 30 && world.get_entity(root).is_ok(), "{id}: {} parts", parts.len());
            assert!(parts.iter().all(|(name, trim)| *trim || name == "Driver"), "{id}");
            for lamp in ["Headlamps", "Stop", "Reverse", "TaxiLamp"] {
                assert!(parts.iter().any(|(name, _)| name == lamp), "{id} has {lamp}");
            }
        }
    }
}
