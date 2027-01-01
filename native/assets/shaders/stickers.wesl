// The photographs of facades show outdoor units and, by the shader, window bars.
// Near the camera fronts.rs puts up real ones, and the painted ones must go. Each
// unit gives way to a bare piece of wall from the same picture.
import bevy_pbr::render::mesh_view_bindings::view;
import super::common::{settings, room_seed};

/// First of a kit's units in the lists below.
const FIRST = array<u32, 32>(0u, 3u, 3u, 5u, 8u, 10u, 13u, 15u, 17u, 17u, 17u, 17u, 17u, 19u, 21u, 22u, 24u, 26u, 26u, 28u, 28u, 28u, 28u, 29u, 30u, 30u, 30u, 30u, 30u, 30u, 30u, 30u);
/// Left edge, width, bottom and top in shares of the kit's picture.
const UNIT = array<vec4<f32>, 30>(
    vec4<f32>(0.0977, 0.1445, 0.0000, 0.1602), vec4<f32>(0.8438, 0.1445, 0.0000, 0.1602), vec4<f32>(0.4961, 0.1484, 0.5000, 0.6484),
    vec4<f32>(0.1641, 0.1328, 0.0000, 0.1445), vec4<f32>(0.8203, 0.1445, 0.5000, 0.6406), vec4<f32>(0.8867, 0.1211, 0.0000, 0.1602),
    vec4<f32>(0.2227, 0.1250, 0.2969, 0.4531), vec4<f32>(0.6484, 0.1211, 0.5820, 0.7422), vec4<f32>(0.5664, 0.1250, 0.0879, 0.1953),
    vec4<f32>(0.5664, 0.1250, 0.0508, 0.0918), vec4<f32>(0.1797, 0.1445, 0.0000, 0.1445), vec4<f32>(0.3477, 0.1445, 0.5000, 0.6445),
    vec4<f32>(0.6758, 0.1445, 0.5000, 0.6406), vec4<f32>(0.2422, 0.1133, 0.1172, 0.2656), vec4<f32>(0.6484, 0.1250, 0.6719, 0.8242),
    vec4<f32>(0.5078, 0.1406, 0.0000, 0.1445), vec4<f32>(0.7734, 0.1484, 0.5000, 0.6367), vec4<f32>(0.3281, 0.1289, 0.0000, 0.1211),
    vec4<f32>(0.6641, 0.1328, 0.5000, 0.6172), vec4<f32>(0.3281, 0.1289, 0.0000, 0.1172), vec4<f32>(0.8906, 0.1094, 0.5000, 0.6211),
    vec4<f32>(0.3320, 0.1562, 0.0000, 0.1016), vec4<f32>(0.8594, 0.1367, 0.0859, 0.2500), vec4<f32>(0.0000, 0.1211, 0.5000, 0.6328),
    vec4<f32>(0.2148, 0.1367, 0.0234, 0.1523), vec4<f32>(0.6523, 0.1367, 0.5156, 0.6484), vec4<f32>(0.2109, 0.1445, 0.0078, 0.1562),
    vec4<f32>(0.6680, 0.1367, 0.5039, 0.6562), vec4<f32>(0.0000, 0.1328, 0.5273, 0.6875), vec4<f32>(0.6680, 0.1367, 0.5000, 0.6172)
);
/// From there to the bare piece. Where the last is -1 the wall is mirrored: the
/// unit hangs over the edge of a window, and its other edge looks the same.
const BARE = array<vec3<f32>, 30>(
    vec3<f32>(0.1016, 0.5000, 1.0000), vec3<f32>(-0.7773, 0.5000, 1.0000), vec3<f32>(-0.2539, 0.0039, 1.0000), vec3<f32>(0.2109, 0.5156, 1.0000),
    vec3<f32>(-0.3750, 0.0000, 1.0000), vec3<f32>(-0.5508, 0.0156, 1.0000), vec3<f32>(0.3297, 0.0000, -1.0000), vec3<f32>(-0.0195, 0.2109, 1.0000),
    vec3<f32>(0.0000, 0.1055, 1.0000), vec3<f32>(-0.1172, 0.0000, 1.0000), vec3<f32>(0.5078, 0.0039, 1.0000), vec3<f32>(-0.0117, 0.1992, 1.0000),
    vec3<f32>(-0.5195, 0.0117, 1.0000), vec3<f32>(0.2852, -0.1172, 1.0000), vec3<f32>(-0.1172, -0.6602, 1.0000), vec3<f32>(-0.1445, 0.0078, 1.0000),
    vec3<f32>(-0.1094, -0.5000, 1.0000), vec3<f32>(-0.0508, 0.5000, 1.0000), vec3<f32>(-0.0508, -0.5000, 1.0000), vec3<f32>(0.1406, 0.0000, 1.0000),
    vec3<f32>(-0.4414, -0.5000, 1.0000), vec3<f32>(-0.3320, 0.0000, 1.0000), vec3<f32>(-0.0039, 0.5078, 1.0000), vec3<f32>(0.1016, 0.0117, 1.0000),
    vec3<f32>(0.5781, 0.0000, 1.0000), vec3<f32>(-0.0469, -0.4883, 1.0000), vec3<f32>(0.3008, 0.4961, 1.0000), vec3<f32>(-0.1484, 0.0000, 1.0000),
    vec3<f32>(0.3320, 0.0000, 1.0000), vec3<f32>(-0.0625, 0.1172, 1.0000)
);

/// Metres from the eye to the middle of the block of 16 m that holds this place.
/// The things of a block come and go by that, see src/fronts.rs.
fn block_distance(world: vec3<f32>) -> f32 {
    return distance(view.world_position, (floor(world / 16.0) + 0.5) * 16.0);
}

/// Where on its picture a kit looks for this pixel.
fn unstuck(at: vec2<f32>, family: i32, bay: vec2<f32>, world: vec3<f32>) -> vec2<f32> {
    // One after the other, while the real ones fade out.
    if settings.fitted < 0.5 || block_distance(world) > 74.0 + 14.0 * room_seed(bay + 17.0).x { return at; }
    for (var i = FIRST[family]; i < FIRST[family + 1]; i++) {
        let unit = UNIT[i];
        if fract(at.x - unit.x) < unit.y && at.y > unit.z && at.y < unit.w {
            let bare = BARE[i];
            return vec2<f32>(fract(at.x * bare.z + bare.x), at.y + bare.y);
        }
    }
    return at;
}

/// How much of the painted window bars shows.
fn painted_iron(world: vec3<f32>) -> f32 {
    return max(1.0 - settings.fitted, saturate((block_distance(world) - 27.0) / 6.0));
}
