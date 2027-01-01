// What the mirrors of the taxi show: the street behind, as the small camera of
// rearview.rs has drawn it. Where that has no picture, a street made up.
import super::gloss::{Sheen, drift, chance};

/// The camera.
struct Rear {
    /// Where it stands in the car, and how much its picture counts.
    place: vec4<f32>,
    /// How it stood in the world when it drew.
    turn: vec4<f32>,
    /// Half the picture a metre off, and the near plane.
    wide: vec4<f32>,
}
fn unturn(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> { return v + 2.0 * cross(-q.xyz, cross(-q.xyz, v) + q.w * v); }

/// Where a spot seen by the camera lies in the picture, 0 in the middle, 1 at the rim.
fn spot(rear: Rear, c: vec3<f32>) -> vec2<f32> { return c.xy / max(-c.z, 0.1) / rear.wide.xy; }
/// How far from the camera the thing in the picture there is.
fn depth(rear: Rear, picture: texture_2d<f32>, size: vec2<f32>, at: vec2<f32>) -> f32 {
    let near = textureLoad(picture, vec2<i32>(clamp((at * vec2(0.5, -0.5) + 0.5) * size, vec2(0.0), size - 1.0)), 0).a;
    return min(rear.wide.z / max(near, 1e-5), 1000.0);
}
/// What the camera saw along `r` from `p`, and how surely. The mirror looks from
/// another place than the camera, so things near by lie apart in the picture.
/// Walk along the ray, in even steps across the picture, up to what it meets.
/// The picture may be some frames old: `car` is how the car stands now, so the
/// street keeps its direction while the car turns. It still moves with the car
/// between two pictures, or whoever drives along behind would shake.
fn real(rear: Rear, picture: texture_2d<f32>, evenly: sampler, car: mat3x3<f32>, p: vec3<f32>, r: vec3<f32>) -> vec4<f32> {
    let o = unturn(rear.turn, car * (p - rear.place.xyz));
    let d = unturn(rear.turn, car * r);
    if rear.place.w <= 0.0 || d.z > -0.1 { return vec4(0.0); }
    let size = vec2<f32>(textureDimensions(picture));
    // Places on the ray go by one over their depth.
    let first = 1.0 / rear.wide.z;
    let steps = 14.0;
    var was = vec2(first, 0.0);
    var found = 0.001;
    for (var k = 0.0; k <= steps; k += 1.0) {
        let i = mix(first, 0.001, k / steps);
        let c = o + d * ((1.0 / i + o.z) / -d.z);
        let there = depth(rear, picture, size, spot(rear, c));
        // Below 0 once the ray is behind what is there. Far behind, it went past.
        let over = 1.0 / there - i;
        if over >= 0.0 && (over < 2.2 * first / steps || k == steps) {
            found = select(i, mix(was.x, i, -was.y / max(over - was.y, 1e-6)), was.y < 0.0);
            break;
        }
        was = vec2(i, over);
    }
    // Once more from there, for what stands upright.
    for (var k = 0; k < 2; k++) {
        let there = 1.0 / depth(rear, picture, size, spot(rear, o + d * ((1.0 / found + o.z) / -d.z)));
        if abs(there - found) < first / steps { found = there; }
    }
    let at = spot(rear, o + d * ((1.0 / found + o.z) / -d.z));
    let inset = 0.5 / size;
    let edge = 1.0 - smoothstep(0.94, 1.0, max(abs(at.x), abs(at.y)));
    return vec4(textureSampleLevel(picture, evenly, clamp(at * vec2(0.5, -0.5) + 0.5, inset, 1.0 - inset), 0.0).rgb, edge * rear.place.w);
}

/// Distance from a box with round corners.
fn block(q: vec2<f32>, at: vec2<f32>, half: vec2<f32>, round: f32) -> f32 {
    let d = abs(q - at) - half + round;
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - round;
}
/// How much of a shape covers the spot, its edge `soft` metres wide.
fn full(d: f32, soft: f32) -> f32 { return 1.0 - smoothstep(-soft, soft, d); }

/// The sky along `r`.
fn heaven(sheen: Sheen, r: vec3<f32>) -> vec3<f32> {
    let up = max(r.y, 0.0);
    let on = atan2(r.x, r.z);
    let puff = smoothstep(1.0 - sheen.wall.w, 1.35 - sheen.wall.w, drift(vec2(on * 9.0, up * 22.0) + 40.0) * 0.6 + 0.4 * drift(vec2(on * 24.0, up * 50.0) + 90.0));
    return mix(mix(sheen.low.rgb * 0.85, sheen.high.rgb, sqrt(min(up * 2.2, 1.0))), sheen.low.rgb * 0.9, puff * 0.7);
}

/// The made-up street without its traffic: sky, houses, trees, road. Seen along
/// `r` from `p`; a pixel of the mirror is some 3 thousandths of a radian wide.
fn street(sheen: Sheen, p: vec3<f32>, r: vec3<f32>, along: f32) -> vec3<f32> {
    let night = sheen.high.w;
    let day = 1.0 - night;
    let right = step(0.0, r.x);
    let haze = mix(sheen.low.rgb * 0.42 + sheen.high.rgb * 0.14, sheen.low.rgb * 0.5, night);
    var seen = heaven(sheen, r);
    // Roofs where the street ends.
    let row = r.x * 55.0 + 9.0;
    let roofs = 0.012 + 0.013 * mix(chance(vec2(floor(row), 7.0)), chance(vec2(floor(row) + 1.0, 7.0)), smoothstep(0.88, 1.0, fract(row)));
    seen = mix(seen, haze * vec3(0.60, 0.62, 0.62), full(r.y - roofs, 0.002));

    // Houses, 14 m to the right and 20 m to the left.
    let wall = (mix(20.0, 14.0, right) + p.x * (1.0 - 2.0 * right)) / max(abs(r.x), 0.003);
    let high = p.y + r.y * wall;
    let on = r.z * wall + along;
    let plot = floor(on / 18.0) + 57.0 * right;
    let thick = 1.0 - exp(-wall / 420.0);
    let tall = 13.0 + 10.0 * chance(vec2(plot, 3.0));
    var house = (sheen.wall.rgb * 0.9 + sheen.low.rgb * 0.10 * right) * (0.65 + 0.6 * chance(vec2(plot, 9.0)));
    let pane = smoothstep(0.34, 0.46, fract(on / 3.1)) * smoothstep(0.30, 0.42, fract(high / 3.3));
    let fine = 1.0 - smoothstep(0.5, 2.2, wall * wall * 0.0002);
    house *= 1.0 - 0.55 * day * mix(0.35, pane, fine);
    house += vec3(1.0, 0.6, 0.3) * night * 0.5 * mix(0.09, pane * step(0.68, chance(vec2(floor(on / 3.1), floor(high / 3.3) + plot))), fine);
    house = mix(house * (0.8 + 0.2 * smoothstep(0.0, 12.0, high)), house * 0.55 + vec3(0.5, 0.38, 0.24) * night * 0.5, full(high - 3.4, 0.3));
    seen = mix(seen, mix(house, haze, thick * 0.85), full(high - tall, 0.3 + 0.004 * wall) * (1.0 - smoothstep(220.0, 420.0, wall)));

    // Trees along the kerb, the far ones first, each as it stands in the way.
    let side = 2.0 * right - 1.0;
    let step_on = fract(along / 11.0);
    for (var k = 9; k >= 0; k--) {
        let z = 15.0 + (f32(k) + step_on) * 11.0;
        let id = f32(k) - floor(along / 11.0);
        let own = chance(vec2(id, right));
        let q = vec2((p.x + r.x * z) * side - mix(12.0, 7.4, right), p.y + r.y * z);
        if q.y < 0.0 { continue; }
        let ragged = drift(q * 1.1 + id * 7.0) * 0.65 + drift(q * 2.9 + id * 3.0) * 0.35 - 0.5;
        let size = 3.6 + own;
        let crown = (length(vec2(q.x, (q.y - 5.9 - own) * 0.95)) + 2.6 * ragged - size) * 0.7;
        let trunk = max(abs(q.x) - 0.2, q.y - 5.0);
        // Light from above and through the leaves, dark below.
        let leaf = (sheen.low.rgb * vec3(0.050, 0.068, 0.016) + sheen.wall.rgb * vec3(0.10, 0.15, 0.03)) * (0.35 + 0.9 * smoothstep(2.5, 6.5, q.y) + 1.1 * ragged);
        let bark = sheen.low.rgb * 0.10 + sheen.wall.rgb * 0.2;
        seen = mix(seen, mix(bark, haze, z / 320.0), full(trunk, 0.02 + 0.002 * z));
        seen = mix(seen, mix(max(leaf, vec3(0.0)), haze, z / 420.0), full(crown, 0.12 + 0.003 * z));
    }

    if r.y < 0.0 {
        // The lane ends 1.8 m to each side, dashes 3 m long with 6 m between.
        let t = p.y / -r.y;
        let x = p.x + r.x * t;
        let z = r.z * t + along;
        let soft = 0.006 * t + 0.02;
        let far = smoothstep(20.0, 60.0, t);
        let wet = sheen.low.w;
        var road = sheen.low.rgb * mix(0.07, 0.13, wet) * (0.85 + 0.3 * mix(drift(vec2(x * 1.6, z * 0.5)), 0.5, far));
        // Wet asphalt takes on what stands over it.
        road = mix(road, seen * 0.6, wet * 0.25);
        // Shade of the trees on the right, and spots of sun in it.
        road *= 1.0 - 0.45 * day * (1.0 - wet) * smoothstep(1.5, 4.5, x + 2.5 * drift(vec2(z * 0.22, 3.0))) * (1.0 - 0.6 * far);
        let paved = max(smoothstep(4.2 - soft, 4.2 + soft, x), smoothstep(8.4 - soft, 8.4 + soft, -x));
        let kerb = full(abs(x - 4.25) - 0.09, soft);
        let line = full(abs(x + 1.9) - 0.07, soft) * step(fract(z / 9.0), 0.34) * (1.0 - smoothstep(25.0, 60.0, t));
        road = mix(road, road * 1.5 + sheen.wall.rgb * 0.16, paved);
        road = mix(road, sheen.low.rgb * 0.34 + sheen.wall.rgb * 0.15, max(kerb * 0.6, 0.75 * line));
        road = mix(road, haze * 0.7, (1.0 - exp(-t / 260.0)) * 0.8);
        // Only as far as the houses.
        seen = mix(seen, road, smoothstep(0.0, 0.004, -r.y) * step(t, wall));
    }
    return seen;
}
/// The made-up street with two cars in it.
fn invented(sheen: Sheen, p: vec3<f32>, r: vec3<f32>, along: f32) -> vec3<f32> {
    let night = sheen.high.w;
    let back = max(r.z, 0.05);
    var seen = street(sheen, p, r, along);
    let light = sheen.low.rgb * 0.5 + sheen.wall.rgb * 0.3;
    let lit = max(night, smoothstep(0.3, 0.5, sheen.low.w));
    // Two cars some way back, one in each lane, the far one first.
    for (var i = 1; i >= 0; i--) {
        let far = array(17.0, 31.0)[i] + 4.0 * sin(along * array(0.021, 0.013)[i] + f32(i) * 2.0);
        let q = vec2(p.x + r.x / back * far - array(0.3, -3.5)[i], p.y + r.y / back * far);
        if abs(q.x) > 2.2 || q.y > 2.0 || q.y < -0.8 { continue; }
        let soft = 0.0016 * far + 0.01;
        let x = abs(q.x);
        let paint = array(vec3(0.30, 0.33, 0.37), vec3(0.26, 0.030, 0.022))[i] * light;
        // Its shadow on the road, and the tyres in it.
        let under = vec2(q.x / 1.05, (q.y + 0.02) / 0.20);
        seen *= 1.0 - 0.75 * (1.0 - 0.6 * night) * (1.0 - smoothstep(0.5, 1.25, length(under)));
        seen = mix(seen, light * 0.018, full(block(vec2(x, q.y), vec2(0.64, 0.24), vec2(0.10, 0.25), 0.05), soft));
        // Roof and pillars, then the windscreen with the sky low in it.
        let lean = x + 0.34 * (q.y - 0.95);
        seen = mix(seen, paint * (0.75 + 0.5 * smoothstep(1.30, 1.42, q.y)), full(block(vec2(lean, q.y), vec2(0.0, 1.12), vec2(0.72, 0.31), 0.12), soft));
        let glass = light * mix(vec3(0.035), vec3(0.20, 0.23, 0.26), smoothstep(1.05, 1.32, q.y) * (0.6 + 0.4 * smoothstep(-0.5, 0.5, q.x)));
        seen = mix(seen, glass, full(block(vec2(lean, q.y), vec2(0.0, 1.11), vec2(0.62, 0.22), 0.08), soft));
        // The body: bonnet light from above, flanks darker.
        let body = paint * (0.42 + 0.95 * smoothstep(0.66, 0.90, q.y)) * (1.0 - 0.3 * smoothstep(0.6, 0.85, x));
        seen = mix(seen, body, full(block(q, vec2(0.0, 0.58), vec2(0.83, 0.325), 0.13), soft));
        // Grille, plate, bumper, lamps.
        seen = mix(seen, light * 0.03, 0.9 * full(block(q, vec2(0.0, 0.64), vec2(0.44, 0.075), 0.03), soft));
        seen = mix(seen, light * 0.05, 0.85 * full(block(q, vec2(0.0, 0.36), vec2(0.84, 0.075), 0.05), soft));
        seen = mix(seen, light * 0.62, full(block(q, vec2(0.0, 0.40), vec2(0.25, 0.05), 0.01), soft));
        let lamp = vec2(x - 0.61, q.y - 0.645);
        seen = mix(seen, light * 0.75, 0.85 * full(length(lamp) - 0.085, soft));
        seen += vec3(1.0, 0.86, 0.62) * lit * (4.0 * exp(-dot(lamp, lamp) * 90.0) + (0.10 + 0.25 * night) * exp(-dot(lamp, lamp) * 5.0));
    }
    return seen;
}
/// Seen along `way` from a mirror at `p`, both in the frame of the `car`.
fn behind(sheen: Sheen, rear: Rear, picture: texture_2d<f32>, evenly: sampler, car: mat3x3<f32>, p: vec3<f32>, way: vec3<f32>, along: f32) -> vec3<f32> {
    // The driver has set them so that the horizon is in the middle. The same in rearview.rs.
    let r = normalize(way + select(vec3(0.0, 0.185, 0.0), vec3(-0.11, 0.05, 0.0), abs(p.x) < 0.4));
    let back = max(r.z, 0.05);
    let found = real(rear, picture, evenly, car, p, r);
    var seen = found.rgb;
    if found.a < 1.0 { seen = mix(invented(sheen, p, r, along), seen, found.a); }
    if abs(p.x) < 0.4 {
        // The mirror in the middle looks through the rear window, past the
        // roof lining, the pillars and the back seat.
        let t = (1.52 - p.z) / back;
        let q = vec2(p.x + r.x * t, p.y + r.y * t);
        let half = 0.66 - 0.24 * (q.y - 0.9);
        let hole = max(abs(q.x) - half, abs(q.y - 1.10) - 0.185) ;
        let lining = mix(0.10, 0.02, smoothstep(0.9, 1.25, q.y) * 0.5 + 0.3) * (sheen.low.rgb * 0.4 + sheen.wall.rgb * 0.4);
        // Headrests of the back seat against the light.
        let rest = length(max(abs(vec2(abs(q.x) - 0.33, q.y - 0.94)) - vec2(0.09, 0.05), vec2(0.0))) - 0.03;
        seen = mix(seen * vec3(0.72, 0.76, 0.76), lining, max(smoothstep(-0.008, 0.008, hole), 1.0 - smoothstep(-0.008, 0.008, rest)));
    } else {
        // The flank of the car itself along the inner edge.
        let side = abs(p.x) + sign(p.x) * r.x / back * 1.2;
        let high = p.y + r.y / back * 1.2;
        let flank = (1.0 - smoothstep(0.765, 0.785, side + 0.05 * max(high - 0.75, 0.0))) * (1.0 - smoothstep(0.99, 1.02, high));
        seen = mix(seen, mix(vec3(0.60, 0.29, 0.02), vec3(0.05), step(0.88, high)) * (sheen.low.rgb * 0.30 + sheen.wall.rgb * 0.2) * (0.6 + 0.5 * smoothstep(0.4, 0.9, high)), flank);
    }
    // Aged silver, a little green.
    return seen * vec3(0.80, 0.86, 0.84);
}
