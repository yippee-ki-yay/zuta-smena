//! The city's own material. It fills the deferred buffer, and the engine
//! lights it together with everything else.
use bevy::{
    mesh::{MeshVertexAttribute, MeshVertexBufferLayoutRef, VertexFormat},
    material::OpaqueRendererMethod,
    pbr::{MaterialPipeline, MaterialPipelineKey},
    prelude::*,
    reflect::TypePath,
    render::render_resource::{
        AsBindGroup, RenderPipelineDescriptor, ShaderType, SpecializedMeshPipelineError,
    },
    render::storage::ShaderBuffer,
    shader::ShaderRef,
};

/// How far a corner of a tree is from the twig that holds it, and the number of
/// its spray, see `grove.rs`.
pub const TWIG: MeshVertexAttribute = MeshVertexAttribute::new("Twig", 0x7716_0001, VertexFormat::Snorm16x4);

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Role {
    Building,
    Ground,
    Street,
    Paint,
    Water,
    Landmark,
    Tree,
    /// The small things of `fronts.rs`.
    Fitting,
    /// Loose leaves in the air, see `wind.rs`.
    Leaf,
}

impl Role {
    pub fn flag(self) -> &'static str {
        match self {
            Role::Building => "ROLE_BUILDING",
            Role::Ground => "ROLE_GROUND",
            Role::Street => "ROLE_STREET",
            Role::Paint => "ROLE_PAINT",
            Role::Water => "ROLE_WATER",
            Role::Landmark => "ROLE_LANDMARK",
            Role::Tree => "ROLE_TREE",
            Role::Fitting => "ROLE_FITTING",
            Role::Leaf => "ROLE_LEAF",
        }
    }
}

/// Mirrors `Settings` in `common.wesl`.
#[derive(ShaderType, Clone, Copy, Debug, Default)]
pub struct Settings {
    pub origin: Vec2,
    pub rain: f32,
    pub night: f32,
    pub glow: f32,
    pub bare: f32,
    /// Seconds by which the traffic lights are ahead of the engine's time.
    pub clock: f32,
    /// 1 at the light quality level: fewer pictures for a wall.
    pub plain: f32,
    /// 1 when `fronts.rs` has real things for those painted on facades.
    pub fitted: f32,
    /// Unit vector toward the sun.
    pub sun: Vec3,
    /// What the window panes mirror.
    pub sheen: crate::gloss::Sheen,
}

#[derive(Asset, TypePath, AsBindGroup, Clone, Debug)]
#[bind_group_data(Role)]
pub struct CityMaterial {
    #[uniform(0)]
    pub settings: Settings,
    #[texture(1, dimension = "2d_array")]
    #[sampler(2)]
    pub surfaces: Handle<Image>,
    #[texture(3, dimension = "2d_array")]
    pub facades: Handle<Image>,
    #[texture(4, dimension = "2d_array")]
    pub scans: Handle<Image>,
    #[texture(5, dimension = "2d_array")]
    pub repairs: Handle<Image>,
    #[texture(6)]
    #[sampler(7)]
    pub local: Handle<Image>,
    #[texture(8, dimension = "2d_array")]
    pub finishes: Handle<Image>,
    /// Every landmark and its panes, see common.wesl.
    #[storage(9, read_only)]
    pub sites: Handle<ShaderBuffer>,
    /// The wind of this frame and the last, see `wind.rs`. Written in place, so
    /// that no material is made anew for it.
    #[storage(10, read_only, visibility(vertex))]
    pub breeze: Handle<ShaderBuffer>,
    pub role: Role,
}

impl From<&CityMaterial> for Role {
    fn from(m: &CityMaterial) -> Self {
        m.role
    }
}

impl Material for CityMaterial {
    /// The picture and every shadow share these, so that both move alike.
    fn prepass_vertex_shader() -> ShaderRef {
        "shaders/sway.wesl".into()
    }
    fn deferred_vertex_shader() -> ShaderRef {
        "shaders/sway.wesl".into()
    }
    fn prepass_fragment_shader() -> ShaderRef {
        "shaders/cutout.wesl".into()
    }
    fn deferred_fragment_shader() -> ShaderRef {
        "shaders/city.wesl".into()
    }
    fn opaque_render_method(&self) -> OpaqueRendererMethod {
        OpaqueRendererMethod::Deferred
    }
    fn alpha_mode(&self) -> AlphaMode {
        if self.role == Role::Tree {
            AlphaMode::Mask(0.5)
        } else {
            AlphaMode::Opaque
        }
    }
    fn specialize(
        _: &MaterialPipeline,
        descriptor: &mut RenderPipelineDescriptor,
        layout: &MeshVertexBufferLayoutRef,
        key: MaterialPipelineKey<Self>,
    ) -> Result<(), SpecializedMeshPipelineError> {
        let role = key.bind_group_data;
        descriptor.vertex.shader_defs.push(role.flag().into());
        if role == Role::Tree {
            let twigs = layout.0.get_layout(&[TWIG.at_shader_location(10)])?;
            descriptor.vertex.buffers[0].attributes.extend(twigs.attributes);
        }
        if let Some(fragment) = &mut descriptor.fragment {
            fragment.shader_defs.push(role.flag().into());
        }
        if role != Role::Landmark {
            descriptor.primitive.cull_mode = None;
        }
        if role == Role::Paint
            && let Some(depth) = &mut descriptor.depth_stencil
        {
            // Depth grows toward the eye, so this lifts paint off the road.
            depth.bias.constant = 8;
            depth.bias.slope_scale = 2.0;
        }
        Ok(())
    }
}
