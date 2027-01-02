// One entry point. The material picks a role, which picks the code.
import bevy_pbr::prepass::io::{VertexOutput, FragmentOutput};
import super::common::{start, finish};
@if(ROLE_FITTING) import bevy_pbr::render::mesh_view_bindings::view;
@if(ROLE_BUILDING) import super::building::shade_building;
@if(ROLE_GROUND) import super::ground::shade_ground;
@if(ROLE_STREET) import super::ground::shade_street;
@if(ROLE_PAINT) import super::ground::shade_paint;
@if(ROLE_WATER) import super::ground::shade_water;
@if(ROLE_LANDMARK) import super::landmark::shade_landmark;
@if(ROLE_TREE) import super::landmark::shade_tree;
@if(ROLE_FITTING) import super::fittings::shade_fitting;
@if(ROLE_FITTING) import bevy_pbr::render::pbr_functions::visibility_range_dither;
@if(ROLE_TREE || ROLE_LANDMARK) import bevy_pbr::render::mesh_functions::get_tag;

@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) front: bool) -> FragmentOutput {
    var s = start(in);
    // Only these fade with distance: a shader that discards hides nothing early.
    @if(ROLE_FITTING && VISIBILITY_RANGE_DITHER) visibility_range_dither(in.position, in.visibility_range_dither);
    @if(ROLE_TREE || ROLE_LANDMARK) { s.tag = get_tag(in.instance_index); }
    // Cloth keeps there how it hangs, see sway.wesl. It has no edges to speak of.
    @if(ROLE_BUILDING) {
        if s.kind == 67.0 || s.kind == 68.0 { s.edge = vec2(0.5); s.edge_dx = vec2(0.0); s.edge_dy = vec2(0.0); }
        shade_building(&s);
    }
    @if(ROLE_GROUND) shade_ground(&s);
    @if(ROLE_STREET) shade_street(&s);
    @if(ROLE_PAINT) shade_paint(&s);
    @if(ROLE_WATER) shade_water(&s);
    @if(ROLE_LANDMARK) shade_landmark(&s);
    @if(ROLE_FITTING) {
        s.edge = vec2(0.5);
        s.edge_dx = vec2(0.0);
        s.edge_dy = vec2(0.0);
        shade_fitting(&s);
        return finish(in, dot(s.normal, view.world_position - s.world) > 0.0, s);
    }
    @if(ROLE_LEAF) { s.rough = 0.7; s.shine = 0.4; }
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
