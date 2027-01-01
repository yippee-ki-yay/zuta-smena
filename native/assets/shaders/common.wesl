// Shared by every city shader: bindings, the working surface, texture helpers.
import bevy_pbr::prepass::io::{VertexOutput, FragmentOutput};
import bevy_pbr::deferred::functions::deferred_output;
import bevy_pbr::render::mesh_view_bindings::view;
import bevy_pbr::render::pbr_types::pbr_input_new;
import bevy_pbr::render::mesh_bindings::mesh;
import bevy_render::globals::Globals;
import super::gloss::Sheen;

struct Settings {
    /// World x and z of the tile's north west corner.
    origin: vec2<f32>,
    rain: f32,
    night: f32,
    /// Strength of everything that glows, in display units.
    glow: f32,
    /// 1 on tiles with building plots by the rivers.
    bare: f32,
    /// Seconds by which the traffic lights are ahead of the engine's time.
    clock: f32,
    /// 1 at the light quality level: fewer pictures for a wall.
    plain: f32,
    /// 1 when real things stand where facades have painted ones, see stickers.wesl.
    fitted: f32,
    /// Unit vector toward the sun.
    sun: vec3<f32>,
    /// What the window panes mirror.
    sheen: Sheen,
}

@group(0) @binding(1) var<uniform> globals: Globals;
@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<uniform> settings: Settings;
/// Tangent normal XY in RG, roughness in B. Layers 0-15, 16 ironwork, 17-23 facade relief with a mask in A.
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var city_surface: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(2) var repeat_sampler: sampler;
/// 15 colour sheets: hist, apartments, offices, shops, services, retail, food, entries, novi1-3, quarter1-4.
@group(constants::MATERIAL_BIND_GROUP) @binding(3) var facade_color: texture_2d_array<f32>;
/// Colour scans, see the SCAN constants.
@group(constants::MATERIAL_BIND_GROUP) @binding(4) var scans: texture_2d_array<f32>;
/// One layer: tar repairs in R, their normal in GB.
@group(constants::MATERIAL_BIND_GROUP) @binding(5) var repairs: texture_2d_array<f32>;
/// The tile's own picture: shop signs for buildings, the control mask for ground.
@group(constants::MATERIAL_BIND_GROUP) @binding(6) var local_map: texture_2d<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(7) var clamp_sampler: sampler;
/// 20 landmark finishes, then the weather pictures, see masonry.wesl.
@group(constants::MATERIAL_BIND_GROUP) @binding(8) var finishes: texture_2d_array<f32>;
/// Two entries for each landmark: foot and light scheme, then the pavement as a
/// plane with the age in w, see src/edges.rs. All of them share one material, so
/// they are drawn together. Behind them, from a multiple of 3, three for each
/// pane, see src/rooms.rs.
@group(constants::MATERIAL_BIND_GROUP) @binding(9) var<storage, read> sites: array<vec4<f32>>;

const SCAN_ASPHALT: i32 = 0;   // clean_asphalt_diff, "asphalt" in the GLSL
const SCAN_CRACKED: i32 = 1;   // asphalt_04_diff, "cracked"
const SCAN_STONE: i32 = 2;     // concrete_wall_004_diff, "stone"
const SCAN_CONCRETE: i32 = 3;  // concrete_pavement_02_diff, "concrete"
const SCAN_GRASS: i32 = 4;     // leafy_grass_diff, "grass"
const SCAN_TILES: i32 = 5;     // clay_roof_tiles_02_diff, "tiles"

/// What a shader fills in. `start` sets it from the mesh, `finish` lights it.
struct Surface {
    /// Linear albedo. Starts as the vertex colour (`diffuseColor.rgb`).
    color: vec3<f32>,
    /// Vertex alpha, 0 to 1.
    alpha: f32,
    /// `totalEmissiveRadiance`, same units as the GLSL.
    emissive: vec3<f32>,
    /// `roughnessFactor`, starts at 1.
    rough: f32,
    /// `metalnessFactor`, starts at 0.
    metal: f32,
    /// Tangent normal XY (`slope`), applied along the directions of `uv`.
    slope: vec2<f32>,
    /// `surfaceUV`: the coordinates that `slope` follows. Starts as tex.
    uv: vec2<f32>,
    /// Water on top, 0 to 1 (`film`).
    film: f32,
    /// Share of the usual reflection, 1 for all but leaves.
    shine: f32,
    /// True: take the normal from the triangle plane (`graded`).
    graded: bool,
    /// Whole number from the mesh (`c`).
    kind: f32,
    /// Landmark glass: number of its pane from 1, see `rooms.rs`. 0 has none.
    pane: f32,
    /// Mesh uv (`tex`) and its screen derivatives.
    tex: vec2<f32>,
    tex_dx: vec2<f32>,
    tex_dy: vec2<f32>,
    /// World position (`worldP`) and its derivatives.
    world: vec3<f32>,
    world_dx: vec3<f32>,
    world_dy: vec3<f32>,
    /// Geometric normal in world space, not flipped for back faces (`worldN`).
    normal: vec3<f32>,
    /// Place on a rectangle and what it is made of, see masonry.wesl.
    edge: vec2<f32>,
    edge_dx: vec2<f32>,
    edge_dy: vec2<f32>,
    made: f32,
    /// Under cover, in a shop, bent round: see src/marks.rs.
    dry: bool,
    inside: bool,
    bent: bool,
    /// The piece's own number: tint of a tree, site and finish of a landmark.
    tag: u32,
}

fn start(in: VertexOutput) -> Surface {
    var s: Surface;
    s.color = in.color.rgb;
    s.alpha = in.color.a;
    s.emissive = vec3(0.0);
    s.rough = 1.0;
    s.metal = 0.0;
    s.slope = vec2(0.0);
    s.film = 0.0;
    s.shine = 1.0;
    s.graded = false;
    s.kind = floor(in.uv_b.x + 0.004);
    s.pane = floor(in.uv_b.y + 0.5);
    s.tex = in.uv;
    s.tex_dx = dpdx(in.uv);
    s.tex_dy = dpdy(in.uv);
    s.world = in.world_position.xyz;
    s.world_dx = dpdx(in.world_position.xyz);
    s.world_dy = dpdy(in.world_position.xyz);
    s.normal = normalize(in.world_normal);
    s.uv = s.tex;
    s.edge = vec2(in.uv_b.y, in.color.a);
    s.edge_dx = dpdx(s.edge);
    s.edge_dy = dpdy(s.edge);
    let marks = u32(max((in.uv_b.x - s.kind) * 64.0 + 0.5, 0.0));
    s.made = f32(marks & 3u);
    s.dry = (marks & 12u) != 0u;
    s.inside = (marks & 8u) != 0u;
    s.bent = (marks & 16u) != 0u;
    return s;
}

/// The gbuffer of a finished surface.
fn finish(in: VertexOutput, front: bool, s: Surface) -> FragmentOutput {
    var pbr = pbr_input_new();
    let to_eye = view.world_position - s.world;
    var side = select(-1.0, 1.0, front);
    var n = s.normal * side;
    if s.graded {
        // Road paint can be wound either way: its plane is the street's.
        let plane = cross(s.world_dy, s.world_dx);
        if dot(plane, plane) > 1e-19 { n = normalize(plane); }
        if dot(n, to_eye) < 0.0 { n = -n; }
        side = 1.0;
    }
    let geometric = n;
    // Tangent frame from the same coordinates as the material, so mirrored
    // shop fronts and tiled slopes come out right.
    let a = dpdx(s.uv);
    let b = dpdy(s.uv);
    let x = cross(s.world_dy, n);
    let y = cross(n, s.world_dx);
    let u = x * a.x + y * b.x;
    let v = x * a.y + y * b.y;
    let scale = side * inverseSqrt(max(1e-18, max(dot(u, u), dot(v, v)))) * sign(dot(cross(s.world_dx, s.world_dy), n) + 1e-20);
    let z = sqrt(max(1.0 - dot(s.slope, s.slope), 0.07));
    n = normalize(n * z + scale * (s.slope.x * u + s.slope.y * v));

    // Crown normals point away from the eye on many leaves. Past the edge a
    // surface would mirror the whole sky.
    let facing = dot(n, normalize(to_eye));
    if facing < 0.06 { n = normalize(n + normalize(to_eye) * (0.06 - facing)); }

    pbr.flags = mesh[in.instance_index].flags;
    pbr.frag_coord = in.position;
    pbr.world_position = in.world_position;
    pbr.world_normal = geometric;
    pbr.N = n;
    pbr.V = normalize(to_eye);
    pbr.material.base_color = vec4(max(s.color, vec3(0.0)), 1.0);
    pbr.material.emissive = vec4(s.emissive * settings.glow, 0.0);
    pbr.material.perceptual_roughness = clamp(s.rough, 0.05, 1.0);
    pbr.material.metallic = saturate(s.metal);
    // 0.5 is the usual 4 percent; a film of water reflects 2.
    pbr.material.reflectance = vec3(mix(0.5, 0.357, saturate(s.film)) * s.shine);
    return deferred_output(in, pbr);
}

fn seconds() -> f32 { return globals.time; }

fn unpack_surface(rgb: vec3<f32>) -> vec3<f32> {
    return vec3((rgb.rg * 255.0 - 128.0) / 127.0, rgb.b);
}
/// `finishAt(layer, st)`. dx and dy are the derivatives of st.
fn finish_at(layer: i32, st: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>) -> vec3<f32> {
    return unpack_surface(textureSampleGrad(city_surface, repeat_sampler, st, layer, dx, dy).rgb);
}
/// `texture2D(asphalt, st).rgb` and the other scans.
fn scan(layer: i32, st: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>) -> vec3<f32> {
    return textureSampleGrad(scans, repeat_sampler, st, layer, dx, dy).rgb;
}
/// GLSL fract and mod keep the sign of the divisor; WGSL % does not.
fn modulo(a: f32, b: f32) -> f32 { return a - b * floor(a / b); }

fn room_seed(id: vec2<f32>) -> vec3<f32> {
    var a = fract(id.xyx * vec3(0.1031, 0.1030, 0.0973));
    a += dot(a, a.yxz + 33.33);
    return fract((a.xxy + a.yzz) * a.zyx);
}
