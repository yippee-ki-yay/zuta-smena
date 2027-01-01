// The last step of the picture for the taxi's mirrors: its colours with a sky
// behind them, and the depth, by which `rearview.wesl` finds its way.
import super::gloss::Sheen;
import super::rearview::heaven;

struct Sky {
    sheen: Sheen,
    /// The camera in the world.
    turn: vec4<f32>,
    /// Half the picture a metre off, and the near plane.
    wide: vec4<f32>,
    /// Where it stands.
    eye: vec4<f32>,
}
/// Mirrors `Air` in `air.rs`. Only the haze of it counts here.
struct Air {
    sun: vec4<f32>,
    shaft: vec4<f32>,
    clouds: array<vec4<f32>, 6>,
    count: vec4<f32>,
    lamps: array<vec4<f32>, 48>,
}
@group(0) @binding(0) var drawn: texture_2d<f32>;
@group(0) @binding(1) var depths: texture_depth_2d;
@group(0) @binding(2) var<uniform> sky: Sky;
@group(0) @binding(3) var<uniform> air: Air;

/// What the haze adds on the way to something `far` off along `dir`, and what
/// it leaves of that. As `air.wesl` has it, without the shafts between shadows.
fn haze(dir: vec3<f32>, far: f32) -> vec4<f32> {
    let reach = min(far, 150.0);
    let c = dot(dir, air.sun.xyz);
    let forward = 0.51 / pow(max(1.49 - 1.4 * c, 1e-3), 1.5);
    var light = air.shaft.rgb * air.shaft.w * 0.6 * reach * (0.32 + 0.3 * forward);
    for (var i = 0u; i < min(u32(air.count.x), 24u); i++) {
        let lamp = air.lamps[i * 2u];
        let v = lamp.xyz - sky.eye.xyz;
        let b = dot(v, dir);
        let h = sqrt(max(dot(v, v) - b * b, 0.09));
        if h > lamp.w { continue; }
        let sum = (atan((far - b) / h) + atan(b / h)) / h;
        let under = v - dir * clamp(b, 0.0, far);
        let cone = 0.1 + 0.9 * smoothstep(0.0, 0.75, under.y / max(length(under), 0.05));
        light += air.lamps[i * 2u + 1u].rgb * sum * cone * (1.0 - smoothstep(0.55, 1.0, h / lamp.w));
    }
    return vec4(light, exp(-air.shaft.w * 0.5 * reach));
}

@fragment
fn fragment(@builtin(position) spot: vec4<f32>) -> @location(0) vec4<f32> {
    let at = vec2<i32>(spot.xy);
    let depth = textureLoad(depths, at, 0);
    let place = spot.xy / vec2<f32>(textureDimensions(drawn)) * vec2(2.0, -2.0) + vec2(-1.0, 1.0);
    let ray = normalize(vec3(place * sky.wide.xy, -1.0));
    let r = ray + 2.0 * cross(sky.turn.xyz, cross(sky.turn.xyz, ray) + sky.turn.w * ray);
    var seen = heaven(sky.sheen, r);
    if depth > 0.0 { seen = textureLoad(drawn, at, 0).rgb; }
    let over = haze(r, min(sky.wide.z / max(depth, 1e-5) / -ray.z, 400.0));
    return vec4(clamp(seen * over.a + over.rgb, vec3(0.0), vec3(60.0)), depth);
}
