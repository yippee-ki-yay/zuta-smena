// How much of the sky gets into the taxi. The engine lights and mirrors every
// surface as if it stood in the open, which turns cloth into blue plastic.

/// 1 inside the taxi, 0 outside. `p` is in the car's own frame: metres, x to
/// the right, y up, -z forward.
fn indoors(p: vec3<f32>) -> f32 {
    return (1.0 - smoothstep(0.725, 0.745, abs(p.x))) * (1.0 - smoothstep(1.345, 1.375, p.y))
        * smoothstep(-0.90, -0.74, p.z) * (1.0 - smoothstep(1.58, 1.66, p.z)) * smoothstep(0.20, 0.26, p.y);
}
/// Share of the sky that reaches a point of the cabin, 1 outside. `n` is the
/// direction that the surface faces, in the same frame.
fn shelter(p: vec3<f32>, n: vec3<f32>) -> f32 {
    // Light comes in through the panes, from 0.88 m up to the roof at 1.33 m.
    let high = smoothstep(0.30, 1.0, p.y);
    // Nothing comes from the roof, most of it from ahead and the sides.
    let turned = 1.0 - 0.45 * max(n.y, 0.0) * step(p.y, 1.28) + 0.15 * max(-n.z, 0.0);
    return mix(1.0, mix(0.05, 0.36, high) * turned, indoors(p));
}
/// Light in the cabin that comes from no window: what seats, trim and the
/// street outside throw back at each other, and at night the dials and the
/// small lamp over the heater. `low` is the sky at the horizon as in gloss.wesl,
/// `lamps` is how brightly the dashboard is lit. Times the colour of a
/// surface it is its glow in the picture.
fn hearth(p: vec3<f32>, n: vec3<f32>, low: vec3<f32>, lamps: f32) -> vec3<f32> {
    let inside = indoors(p);
    let grey = dot(low, vec3(0.21, 0.72, 0.07));
    let bounce = mix(vec3(grey), low, 0.5) * vec3(1.06, 1.0, 0.9) * mix(0.03, 0.11, smoothstep(0.3, 1.1, p.y)) * (1.0 - 0.3 * n.y);
    return inside * (bounce + lamps * (pool(p, n, vec3(-0.013, 0.678, -0.244), 0.24) * 0.5 + pool(p, n, vec3(-0.345, 0.76, -0.36), 0.16) * 0.55) * vec3(1.0, 0.58, 0.29));
}
/// Light of a small lamp at `at`, half gone after `reach` metres.
fn pool(p: vec3<f32>, n: vec3<f32>, at: vec3<f32>, reach: f32) -> f32 {
    let v = at - p;
    let d2 = dot(v, v);
    return (0.15 + 0.85 * smoothstep(-0.46, 1.0, dot(n, v) * inverseSqrt(d2 + 1e-4))) / (1.0 + d2 * d2 / (reach * reach * reach * reach) * 3.0 + d2 / (reach * reach));
}
