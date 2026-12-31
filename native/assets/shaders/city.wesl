// One entry point. The material picks a role, which picks the code.
import bevy_pbr::prepass::io::{VertexOutput, FragmentOutput};
import super::common::{start, finish};
@if(ROLE_BUILDING) import super::building::shade_building;
@if(ROLE_GROUND) import super::ground::shade_ground;
@if(ROLE_STREET) import super::ground::shade_street;
@if(ROLE_PAINT) import super::ground::shade_paint;
@if(ROLE_WATER) import super::ground::shade_water;
@if(ROLE_LANDMARK) import super::landmark::shade_landmark;
@if(ROLE_TREE) import super::landmark::shade_tree;
@if(ROLE_TREE || ROLE_LANDMARK) import bevy_pbr::render::mesh_functions::get_tag;

@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) front: bool) -> FragmentOutput {
    var s = start(in);
    @if(ROLE_TREE || ROLE_LANDMARK) { s.tag = get_tag(in.instance_index); }
    @if(ROLE_BUILDING) shade_building(&s);
    @if(ROLE_GROUND) shade_ground(&s);
    @if(ROLE_STREET) shade_street(&s);
    @if(ROLE_PAINT) shade_paint(&s);
    @if(ROLE_WATER) shade_water(&s);
    @if(ROLE_LANDMARK) shade_landmark(&s);
    @if(ROLE_TREE) {
        // Each tree carries its own tint, 511 steps to one.
        if s.kind != 1.0 {
        let tag = s.tag;
        s.color *= vec3(f32(tag & 1023u), f32((tag >> 10u) & 1023u), f32((tag >> 20u) & 1023u)) / 511.0;
        }
        shade_tree(&s);
    }
    // Leaves keep the normal that points out of the crown on both sides.
    @if(ROLE_TREE) return finish(in, true, s);
    @if(!ROLE_TREE) return finish(in, front, s);
}
