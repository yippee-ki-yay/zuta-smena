// The corners of everything in the city's material, in the picture and in the
// shadows alike. The engine's own stage, and the wind in what it can move.
import bevy_pbr::prepass::io::{Vertex, VertexOutput, decompress_vertex};
import bevy_pbr::render::mesh_functions::{get_world_from_local, mesh_normal_local_to_world, get_tag, get_visibility_range_dither_level};
import bevy_pbr::render::view_transformations::position_world_to_clip;
@if(ROLE_TREE) import super::wind::{sway, spray, Plant};
@if(ROLE_BUILDING || ROLE_FITTING) import super::wind::hung;
@if(ROLE_LEAF) import super::wind::adrift;

/// Mirrors `Breeze` in src/wind.rs.
struct Breeze {
    /// The clock, what always blows, what gusts add, and 1 if shadows move too.
    now: vec4<f32>,
    /// The same one frame ago.
    before: vec4<f32>,
    /// Where it blows to, x and z, and the share of loose leaves in the air.
    way: vec4<f32>,
    taxi: vec4<f32>,
    /// The camera. A lamp's shadows do not know it by themselves.
    eye: vec4<f32>,
    /// Trees that lose a leaf now and then: foot and height, then width.
    crowns: array<vec4<f32>, 24>,
}
@group(constants::MATERIAL_BIND_GROUP) @binding(10) var<storage, read> breeze: Breeze;

/// 1 near the camera, 0 from `b` metres. Shadows come to rest sooner.
fn close(d: f32, a: f32, b: f32) -> f32 {
    let near = 1.0 - smoothstep(a, b, d);
    @if(DEFERRED_PREPASS) return near;
    @if(!DEFERRED_PREPASS) return near * breeze.now.w * (1.0 - smoothstep(40.0, 75.0, d));
}

@if(ROLE_LEAF)
/// Where a corner of a loose leaf is after `t`, and which way the leaf faces.
fn fallen(corner: vec3<f32>, k: f32, t: f32, ago: f32, force: vec2<f32>, normal: ptr<function, vec3<f32>>) -> vec3<f32> {
    // Eight different falls in turn. All of them start over with the clock.
    let times = 40.0 + 8.0 * floor(fract(k * 0.37) * 3.0);
    let x = t * times + k * 0.618;
    let slot = 2u * (u32(k) % 12u);
    let crown = breeze.crowns[slot];
    let leaf = adrift(k, floor(x) % 8.0, fract(x) - ago * times, crown.w, breeze.crowns[slot + 1u].x, breeze.way.xy, force);
    let middle = crown.xyz + leaf.at;
    // None in the taxi, and none before the lens.
    let clear = smoothstep(2.2, 2.8, distance(middle, breeze.taxi.xyz)) * smoothstep(0.7, 1.4, distance(middle, breeze.eye.xyz));
    let size = leaf.size * clear * clamp((breeze.way.z - k / 36.0) * 9.0, 0.0, 1.0) * step(0.1, crown.w);
    let a = leaf.roll * 6.2832;
    let b = leaf.spin * 6.2832;
    let turn = mat3x3(vec3(cos(b), 0.0, sin(b)), vec3(0.0, 1.0, 0.0), vec3(-sin(b), 0.0, cos(b)))
        * mat3x3(vec3(1.0, 0.0, 0.0), vec3(0.0, cos(a), sin(a)), vec3(0.0, -sin(a), cos(a)));
    *normal = turn * *normal;
    return middle + turn * corner * size;
}

@vertex
fn vertex(packed: Vertex, @if(ROLE_TREE) @location(10) twig: vec4<f32>) -> VertexOutput {
    var out: VertexOutput;
    let v = decompress_vertex(packed, packed.instance_index);
    let world_from_local = get_world_from_local(packed.instance_index);
    var at = (world_from_local * vec4(v.position, 1.0)).xyz;
    var was = at;
    @if(NORMAL_PREPASS_OR_DEFERRED_PREPASS)
    var normal = mesh_normal_local_to_world(v.normal, packed.instance_index);

    @if(ROLE_TREE) {
        let foot = world_from_local[3].xyz;
        let d = distance(breeze.eye.xyz, foot);
        let near = close(d, 105.0, 150.0);
        if near > 0.0 {
            let frame = mat3x3(world_from_local[0].xyz, world_from_local[1].xyz, world_from_local[2].xyz);
            let p = frame * v.position;
            // src/grove.rs has the 0.7. Width and height may differ, the longer one counts.
            let arm = frame * (twig.xyz * 0.7);
            let leafy = 1.0 - smoothstep(30.0, 90.0, d);
            let plant = Plant(length(world_from_local[1].xyz), length(world_from_local[0].xyz), foot.xz, get_tag(packed.instance_index) >> 30u);
            let leaves = spray(twig.w);
            let reach = leaves.y * max(plant.tall, plant.wide);
            let now = sway(p, arm, leaves.x, reach, plant, breeze.way.xy, breeze.now.x, breeze.now.yz * near, leafy);
            at += now.by;
            @if(NORMAL_PREPASS_OR_DEFERRED_PREPASS) { normal = normalize(normal + cross(now.turn, normal)); }
            @if(MOTION_VECTOR_PREPASS) {
                was += sway(p, arm, leaves.x, reach, plant, breeze.way.xy, breeze.before.x, breeze.before.yz * near, leafy).by;
            }
        }
    }
    @if(ROLE_BUILDING || ROLE_FITTING) {
        // Cloth has its drop where walls have the place of an edge, and the way it
        // faces in the alpha: see `hang` in src/wind.rs.
        let kind = floor(v.uv_b.x + 0.004);
        let drop = v.uv_b.y;
        var moves = abs(drop) > 0.002;
        @if(ROLE_BUILDING) { moves = moves && (kind == 67.0 || kind == 68.0); }
        if moves {
            let near = close(distance(breeze.eye.xyz, at), 70.0, 110.0);
            let a = v.color.a * 6.2832;
            let face = vec2(sin(a), cos(a));
            let now = hung(drop, face, at.xz, breeze.way.xy, breeze.now.x, breeze.now.yz * near);
            at += now.xyz;
            @if(NORMAL_PREPASS_OR_DEFERRED_PREPASS) {
                let level = dot(normal.xz, face);
                normal = normalize(normal + now.w * vec3(-face.x * normal.y, level, -face.y * normal.y));
            }
            @if(MOTION_VECTOR_PREPASS) { was += hung(drop, face, was.xz, breeze.way.xy, breeze.before.x, breeze.before.yz * near).xyz; }
        }
    }
    @if(ROLE_LEAF) {
        // The clock may have started over since.
        let ago = fract(breeze.now.x - breeze.before.x + 1.0);
        @if(MOTION_VECTOR_PREPASS) { was = fallen(v.position, v.uv_b.x, breeze.now.x, ago, breeze.before.yz, &normal); }
        @if(NORMAL_PREPASS_OR_DEFERRED_PREPASS) {
            normal = v.normal;
            at = fallen(v.position, v.uv_b.x, breeze.now.x, 0.0, breeze.now.yz, &normal);
        }
    }

    out.world_position = vec4(at, 1.0);
    out.position = position_world_to_clip(at);
    @if(UNCLIPPED_DEPTH_ORTHO_EMULATION) {
        out.unclipped_depth = out.position.z;
        out.position.z = min(out.position.z, 1.0);
    }
    @if(VERTEX_UVS_A) out.uv = v.uv;
    @if(VERTEX_UVS_B) out.uv_b = v.uv_b;
    @if(NORMAL_PREPASS_OR_DEFERRED_PREPASS) out.world_normal = normal;
    @if(VERTEX_COLORS) out.color = v.color;
    @if(MOTION_VECTOR_PREPASS) out.previous_world_position = vec4(was, 1.0);
    @if(VERTEX_OUTPUT_INSTANCE_INDEX) out.instance_index = packed.instance_index;
    @if(VISIBILITY_RANGE_DITHER) out.visibility_range_dither = get_visibility_range_dither_level(packed.instance_index, world_from_local[3]);
    return out;
}
