//! Rain in the air.
use crate::sky::{Eye, Mood};
use bevy::{
    asset::RenderAssetUsages,
    camera::visibility::{NoFrustumCulling, RenderLayers},
    light::{NotShadowCaster, NotShadowReceiver},
    mesh::{Indices, MeshVertexBufferLayoutRef, PrimitiveTopology},
    pbr::{ExtendedMaterial, MaterialExtension, MaterialExtensionKey, MaterialExtensionPipeline},
    prelude::*,
    render::render_resource::{
        AsBindGroup, RenderPipelineDescriptor, ShaderType, SpecializedMeshPipelineError,
    },
    shader::ShaderRef,
};

#[derive(ShaderType, Clone, Copy, Debug, Default)]
struct Fall {
    motion: Vec3,
    amount: f32,
}
#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
pub struct Streaks {
    #[uniform(100)]
    fall: Fall,
}
type Drops = ExtendedMaterial<StandardMaterial, Streaks>;

impl MaterialExtension for Streaks {
    fn vertex_shader() -> ShaderRef {
        "shaders/rain.wesl".into()
    }
    fn enable_prepass() -> bool {
        false
    }
    fn enable_shadows() -> bool {
        false
    }
    fn specialize(
        _: &MaterialExtensionPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        _: MaterialExtensionKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        descriptor.vertex.buffers = vec![layout.0.get_layout(&[
            Mesh::ATTRIBUTE_POSITION.at_shader_location(0),
            Mesh::ATTRIBUTE_NORMAL.at_shader_location(1),
            Mesh::ATTRIBUTE_UV_0.at_shader_location(2),
        ])?];
        descriptor.primitive.cull_mode = None;
        // The streak shader writes colours that the mesh does not store.
        descriptor.vertex.shader_defs.push("VERTEX_COLORS".into());
        if let Some(fragment) = &mut descriptor.fragment {
            fragment.shader_defs.push("VERTEX_COLORS".into());
        }
        Ok(())
    }
}

#[derive(Component)]
struct Shower;

pub fn plugin(app: &mut App) {
    app.add_plugins(MaterialPlugin::<Drops>::default())
        .add_systems(Startup, setup)
        .add_systems(Update, follow);
}

const COUNT: u32 = 9000;

fn setup(mut commands: Commands, mut meshes: ResMut<Assets<Mesh>>, mut looks: ResMut<Assets<Drops>>) {
    // Evenly spread points without clumps (Roberts, the R3 sequence), and
    // two more numbers for the speed and the share of rain a drop joins.
    let step = [0.819_172_5, 0.671_043_6, 0.549_700_5, 0.450_299_5, 0.368_871_9_f32];
    let (mut seeds, mut extra, mut uv, mut index) = (vec![], vec![], vec![], vec![]);
    for i in 0..COUNT {
        let r = step.map(|s| (0.5 + s * i as f32).fract());
        for corner in [[0., 0.], [1., 0.], [1., 1.], [0., 1.]] {
            seeds.push([r[0], r[1], r[2]]);
            extra.push([r[3], r[4], 0.]);
            uv.push(corner);
        }
        index.extend([0, 1, 2, 0, 2, 3].map(|k| i * 4 + k));
    }
    let mesh = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, seeds)
        .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, extra)
        .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, uv)
        .with_inserted_indices(Indices::U32(index));
    commands.spawn((
        Shower,
        Mesh3d(meshes.add(mesh)),
        MeshMaterial3d(looks.add(Drops {
            base: StandardMaterial {
                base_color: Color::srgba(0.86, 0.9, 1., 0.55),
                perceptual_roughness: 0.35,
                diffuse_transmission: 0.6,
                alpha_mode: AlphaMode::Blend,
                ..default()
            },
            extension: Streaks { fall: Fall::default() },
        })),
        NoFrustumCulling,
        NotShadowCaster,
        NotShadowReceiver,
        RenderLayers::layer(crate::rearview::AHEAD),
        Visibility::Hidden,
    ));
}

fn follow(
    mood: Res<Mood>,
    time: Res<Time>,
    eye: Single<&GlobalTransform, With<Eye>>,
    mut shower: Single<(&mut Visibility, &MeshMaterial3d<Drops>), With<Shower>>,
    mut looks: ResMut<Assets<Drops>>,
    mut last: Local<Option<Vec3>>,
    mut sent: Local<Option<(Vec3, f32)>>,
) {
    let at = eye.translation();
    let was = last.replace(at).unwrap_or(at);
    if mood.rain < 0.02 {
        shower.0.set_if_neq(Visibility::Hidden);
        return;
    }
    shower.0.set_if_neq(Visibility::Visible);
    let motion = ((at - was) / time.delta_secs().max(1e-3)).clamp_length_max(60.);
    if sent.is_none_or(|(m, a)| m.distance_squared(motion) > 0.04 || a != mood.rain)
        && let Some(m) = looks.get_mut(&shower.1.0)
    {
        m.into_inner().extension.fall = Fall { motion, amount: mood.rain };
        *sent = Some((motion, mood.rain));
    }
}
