// The dark patches under people and their shoes.
import super::crowd_data::{crowd, PATCHES};
import bevy_pbr::render::view_transformations::position_world_to_clip;

struct Varyings {
    @builtin(position) clip: vec4<f32>,
    @location(0) at: vec2<f32>,
    @location(1) @interpolate(flat) strength: f32,
}
/// A corner carries its place on the square and the number of the patch.
@vertex
fn vertex(@location(0) corner: vec3<f32>) -> Varyings {
    let entry = PATCHES + u32(corner.z + 0.5) * 3u;
    let middle = crowd[entry];
    var out: Varyings;
    out.at = corner.xy;
    out.strength = middle.w;
    out.clip = vec4(2.0, 2.0, 2.0, 1.0);
    if middle.w > 0.0 {
        out.clip = position_world_to_clip(middle.xyz + crowd[entry + 1u].xyz * corner.x + crowd[entry + 2u].xyz * corner.y);
    }
    return out;
}
@fragment
fn fragment(in: Varyings) -> @location(0) vec4<f32> {
    let t = saturate(1.0 - dot(in.at, in.at));
    return vec4(0.0, 0.0, 0.0, t * t * in.strength);
}
