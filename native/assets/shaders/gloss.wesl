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

/// Where on that street a spot on the taxi is, `z` metres behind its middle. The
/// taxi's parts carry the metres driven in their tag, see `trim.rs`: a place in
/// the world would race past while the car turns.
fn passed(tag: u32, z: f32) -> f32 { return z - bitcast<f32>(tag); }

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
    // On a bent panel rows of panes look like a grid, so only mirrors show them.
    let sharp = (1.0 - smoothstep(0.4, 1.8, soft)) * (1.0 - smoothstep(0.012, 0.03, blur));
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
    // A little more than real lacquer straight on: the eye expects it of a
    // clean car. Less at a slant, where a pale sky would wash out the paint.
    return 0.055 + 0.42 * pow(1.0 - saturate(facing), 5.0);
}
/// The same street with the trees along the kerb, for the taxi itself.
fn avenue(sheen: Sheen, r: vec3<f32>, along: f32, blur: f32) -> vec3<f32> {
    var seen = around(sheen, r, along, blur);
    // Crowns from 3 to 9 m up, 7.5 m from the lane.
    let t = 7.5 / max(abs(r.x), 0.02);
    let p = vec2((along + r.z * t) / 3.4 + 31.0 * step(0.0, r.x), (0.8 + r.y * t) / 3.0);
    let soft = 0.12 + blur * t;
    let crown = drift(p) * 0.6 + drift(p * 2.3) * 0.4 - 0.16 * abs(p.y - 1.9);
    let there = smoothstep(0.34 - soft, 0.34 + soft, crown) * smoothstep(0.7, 1.1, p.y) * (1.0 - smoothstep(2.6, 3.4, p.y)) * (1.0 - smoothstep(40.0, 90.0, t));
    let leaf = mix(sheen.wall.rgb * vec3(0.42, 0.5, 0.26), sheen.low.rgb * vec3(0.16, 0.2, 0.08), 0.5);
    // Far down the street houses, trees and haze close the view.
    let roofs = 0.06 + 0.13 * drift(vec2(atan2(r.x, abs(r.z)) * 16.0 + 40.0 * step(0.0, r.z), 2.0));
    let end = smoothstep(0.80, 0.97, abs(r.z)) * (1.0 - smoothstep(roofs - 0.01 - blur, roofs + 0.01 + blur, r.y)) * smoothstep(-0.03, 0.01, r.y);
    seen = mix(seen, sheen.low.rgb * 0.13 + sheen.wall.rgb * (0.3 + 0.5 * roofs / 0.19), end * 0.85);
    seen = mix(seen, leaf * (0.6 + 0.8 * drift(p * 1.7 + 5.0)), there * 0.85);
    if r.y > 0.08 {
        // Branches reach over the lane from both sides, with the sky between
        // them: what one sees in a bonnet.
        let over = r.xz * 8.0 / r.y;
        let q = vec2(over.x, over.y + along) * 0.42;
        let reach = abs(over.x) + 3.2 * (drift(q * 0.8) - 0.5) + 1.0 * (drift(q * 2.3) - 0.5);
        let wide = 0.5 + blur * length(over) * 1.5;
        seen = mix(seen, leaf * 0.8, smoothstep(3.0 - wide, 3.0 + wide, reach) * 0.85 * (1.0 - smoothstep(18.0, 40.0, length(over))));
    } else if r.y < 0.0 {
        // Pavement beyond the kerb, lighter than the road.
        let out = 0.8 * abs(r.x) / max(-r.y, 0.01);
        let soft = 0.05 + blur * out * 2.0;
        seen = mix(seen, seen * 1.6 + sheen.wall.rgb * 0.45 * (1.0 - sheen.high.w), smoothstep(4.0 - soft, 4.0 + soft, out) * (1.0 - smoothstep(9.0, 12.0, out)));
    }
    return seen;
}
