// The paint of the taxi: the engine's own material, and the street in it.
import bevy_pbr::prepass::io::{VertexOutput, FragmentOutput};
import bevy_pbr::deferred::functions::deferred_output;
import bevy_pbr::render::{pbr_fragment::pbr_input_from_standard_material, mesh_functions::get_world_from_local};
import super::gloss::{Sheen, around, lacquer};

@group(constants::MATERIAL_BIND_GROUP) @binding(100) var<uniform> sheen: Sheen;

@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) front: bool) -> FragmentOutput {
    var pbr = pbr_input_from_standard_material(in, front);
    let world = get_world_from_local(in.instance_index);
    let axes = mat3x3(normalize(world[0].xyz), normalize(world[1].xyz), normalize(world[2].xyz));
    let r = reflect(-pbr.V, pbr.N) * axes;
    let share = lacquer(dot(pbr.N, pbr.V)) * pbr.material.clearcoat;
    // What the lacquer mirrors does not reach the paint under it.
    let paint = pbr.material.base_color.rgb;
    let grey = dot(paint, vec3(0.21, 0.72, 0.07));
    pbr.material.base_color = vec4(max(mix(vec3(grey), paint, 1.12), vec3(0.0)) * (1.0 - share), 1.0);
    pbr.material.emissive += vec4(around(sheen, r, dot(in.world_position.xyz, axes[2]), 0.01) * share, 0.0);
    return deferred_output(in, pbr);
}
