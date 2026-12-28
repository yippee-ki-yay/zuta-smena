// Depth and shadow passes of cut-out leaves.
import bevy_pbr::prepass::io::VertexOutput;
@if(ROLE_TREE) import super::common::{local_map, repeat_sampler};
@if(PREPASS_FRAGMENT) import bevy_pbr::prepass::io::FragmentOutput;

@if(PREPASS_FRAGMENT)
@fragment
fn fragment(in: VertexOutput) -> FragmentOutput {
    var out: FragmentOutput;
    @if(ROLE_TREE) {
        if in.uv.x > -0.5 && textureSample(local_map, repeat_sampler, in.uv).a < 0.45 { discard; }
    }
    return out;
}
@if(!PREPASS_FRAGMENT)
@fragment
fn fragment(in: VertexOutput) {
    @if(ROLE_TREE) {
        if in.uv.x > -0.5 && textureSample(local_map, repeat_sampler, in.uv).a < 0.45 { discard; }
    }
}
