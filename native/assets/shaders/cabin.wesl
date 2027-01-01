// How much of the sky gets into the taxi. The engine lights and mirrors every
// surface as if it stood in the open, which turns cloth into blue plastic.

/// Share of the sky that reaches a point of the cabin, 1 outside. `p` and `n`
/// are in the car's own frame: metres, x to the right, y up, -z forward.
fn shelter(p: vec3<f32>, n: vec3<f32>) -> f32 {
    let inside = smoothstep(0.76, 0.70, abs(p.x)) * smoothstep(1.36, 1.30, p.y)
        * smoothstep(-0.98, -0.80, p.z) * smoothstep(1.72, 1.60, p.z);
    // Light comes in through the panes, from 0.88 m up to the roof at 1.33 m.
    let high = smoothstep(0.30, 1.0, p.y);
    // Nothing comes from the roof, most of it from ahead and the sides.
    let turned = 1.0 - 0.45 * max(n.y, 0.0) * step(p.y, 1.28) + 0.15 * max(-n.z, 0.0);
    return mix(1.0, mix(0.07, 0.42, high) * turned, inside);
}
