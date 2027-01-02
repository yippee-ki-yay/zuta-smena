// Falling rain. Every streak is one quad that wraps around the camera, so
// a few thousand of them fill the view wherever the taxi goes.
import bevy_pbr::render::forward_io::VertexOutput;
import bevy_pbr::render::mesh_view_bindings::{view, globals};

struct Rain {
    /// How the camera moves, so streaks lean the way they do from a car.
    motion: vec3<f32>,
    amount: f32,
}
@group(constants::MATERIAL_BIND_GROUP) @binding(100) var<uniform> rain: Rain;

const BOX: vec3<f32> = vec3(30.0, 16.0, 30.0);

struct In {
    @builtin(instance_index) instance_index: u32,
    @location(0) seed: vec3<f32>,
    @location(1) normal: vec3<f32>,
    @location(2) uv: vec2<f32>,
}

@vertex
fn vertex(in: In) -> VertexOutput {
    var out: VertexOutput;
    let speed = 8.2 + 2.4 * in.normal.x;
    // With the wind of src/wind.rs, as the clouds go.
    let fall = vec3(-1.2, -speed, -0.48);
    let eye = view.world_position;
    // Wrap each drop into the box around the eye.
    let free = in.seed * BOX + fall * globals.time;
    var at = eye + (fract((free - eye) / BOX) - 0.5) * BOX;
    let seen = fall - rain.motion;
    let along = normalize(seen);
    let to_eye = normalize(eye - at);
    let across = normalize(cross(along, to_eye));
    // A drop smears over one sixtieth of a second.
    let length = clamp(length(seen) * 0.017, 0.10, 0.6);
    let far = distance(eye, at);
    // Never thinner than a pixel, or most drops fall between the pixels.
    let width = max(0.0022, far * 0.0011);
    let thin = max(0.0022 / width, 0.22);
    let hidden = step(rain.amount, in.normal.y) + step(far, 0.9);
    at += along * length * (in.uv.y - 0.5) + across * width * (in.uv.x - 0.5) * (1.0 - min(hidden, 1.0));
    out.world_position = vec4(at, 1.0);
    out.position = view.clip_from_world * out.world_position;
    // Light comes through a drop from behind as well as from the front.
    out.world_normal = normalize(to_eye + vec3(0.0, 0.8, 0.0));
    @if(VERTEX_UVS_A)
    out.uv = in.uv;
    @if(VERTEX_COLORS)
    out.color = vec4(1.0, 1.0, 1.0, thin * (1.0 - smoothstep(9.0, 15.0, far)));
    @if(VERTEX_OUTPUT_INSTANCE_INDEX)
    out.instance_index = in.instance_index;
    return out;
}
