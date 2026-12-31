// What car paint mirrors. A search through the picture finds only what is on
// the screen, and the sky of the engine knows neither houses nor clouds. This
// makes up a street around the car: rows of houses with a skyline, clouds,
// lamps that slide over the bonnet as the car passes them.
struct Sheen {
    /// The sky overhead, and night.
    high: vec4<f32>,
    /// The sky at the horizon, and rain.
    low: vec4<f32>,
    /// Houses, and how much of the sky the clouds cover.
    wall: vec4<f32>,
    /// Street lamps, and nothing.
    lamp: vec4<f32>,
}

fn chance(p: vec2<f32>) -> f32 { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.547); }
fn drift(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let k = f * f * (3.0 - 2.0 * f);
    return mix(mix(chance(i), chance(i + vec2(1.0, 0.0)), k.x), mix(chance(i + vec2(0.0, 1.0)), chance(i + vec2(1.0)), k.x), k.y);
}

/// Colour seen along `r`, in the directions of the car: x to the side, z along
/// the street. `along` is where the car is on that street, in metres.
fn around(sheen: Sheen, r: vec3<f32>, along: f32, blur: f32) -> vec3<f32> {
    let night = sheen.high.w;
    let up = max(r.y, 0.0);
    var sky = mix(sheen.low.rgb, sheen.high.rgb, sqrt(up));
    let p = r.xz / (up + 0.22) * 1.5 + vec2(0.0, along * 0.012);
    let puff = smoothstep(1.0 - sheen.wall.w, 1.35 - sheen.wall.w, 0.65 * drift(p) + 0.35 * drift(p * 2.7));
    sky = mix(sky, sheen.low.rgb * 1.12, puff * 0.75);

    // Houses 18 m wide, 13 m from the lane.
    let t = 13.0 / max(abs(r.x), 0.02);
    let high = 0.8 + r.y * t;
    let on = along + r.z * t;
    let plot = floor(on / 18.0) + 57.0 * step(0.0, r.x);
    let height = 13.0 + 11.0 * chance(vec2(plot, 3.0));
    let soft = 0.5 + blur * t;
    let open = max(smoothstep(height - soft, height + soft, high), smoothstep(70.0, 190.0, abs(r.z) * t));
    let sharp = 1.0 - smoothstep(0.4, 1.8, soft);
    let room = vec2(floor(on / 3.1), floor(high / 3.3) + plot);
    let pane = smoothstep(0.38, 0.46, fract(on / 3.1)) * smoothstep(0.34, 0.42, fract(high / 3.3));
    var house = sheen.wall.rgb * (0.75 + 0.5 * chance(vec2(plot, 9.0)));
    house = mix(house, sheen.high.rgb * 0.45, pane * sharp * 0.8);
    house += vec3(1.0, 0.6, 0.3) * night * 0.6 * mix(0.09, pane * step(0.68, chance(room)), sharp);
    // Shops at street level.
    house += vec3(1.0, 0.8, 0.55) * night * 0.3 * (1.0 - smoothstep(2.6, 3.6, high)) * step(0.0, r.y);
    var seen = mix(house, sky, open);
    let road = sheen.low.rgb * mix(0.13, 0.34, sheen.low.w) * (1.0 - 0.55 * smoothstep(0.0, 0.5, -r.y));
    seen = mix(road, seen, smoothstep(-0.02 - blur, 0.02 + blur, r.y));

    if sheen.lamp.r > 0.0 && r.y > 0.0 {
        // Lamps 26 m apart, 6 m to each side and 7 m above the bonnet.
        let far = 6.0 / max(abs(r.x), 0.02);
        let gap = (fract((along + r.z * far) / 26.0) - 0.5) * 26.0;
        let off = vec2(gap, r.y * far - 7.0);
        let size = 0.3 + 0.35 * blur * far;
        seen += sheen.lamp.rgb * exp(-dot(off, off) / (size * size)) * (0.09 / (0.09 + 0.12 * blur * blur * far * far)) * (1.0 - smoothstep(30.0, 70.0, far));
    }
    return seen;
}
/// The share that a coat of lacquer mirrors.
fn lacquer(facing: f32) -> f32 {
    // More than real lacquer: the eye expects it of a clean car.
    return 0.065 + 0.8 * pow(1.0 - saturate(facing), 4.0);
}
