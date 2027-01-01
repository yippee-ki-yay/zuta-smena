// What the mirrors of the taxi show: the street behind, made up. A second
// camera would cost half a frame for a picture the size of a stamp.
import super::gloss::{Sheen, avenue, drift};

/// Seen along `way` from a mirror at `p`, both in the car's frame.
fn rear(sheen: Sheen, p: vec3<f32>, way: vec3<f32>, along: f32) -> vec3<f32> {
    // The driver has set them so that the horizon is in the middle.
    let r = normalize(way + select(vec3(0.0, 0.185, 0.0), vec3(-0.11, 0.05, 0.0), abs(p.x) < 0.4));
    let night = sheen.high.w;
    let back = max(r.z, 0.05);
    var seen = avenue(sheen, r, along, 0.010);
    if r.y < 0.0 {
        // The lane ends 1.8 m to each side, dashes 3 m long with 6 m between.
        let t = p.y / -r.y;
        let x = p.x + r.x * t;
        let z = p.z + r.z * t;
        let soft = 0.012 * t + 0.02;
        let road = sheen.low.rgb * mix(0.10, 0.28, sheen.low.w) * (0.9 + 0.2 * drift(vec2(x, z + along) * 0.9) * (1.0 - smoothstep(15.0, 40.0, t)));
        let kerb = smoothstep(4.2 - soft, 4.2 + soft, x);
        let line = (1.0 - smoothstep(0.07, 0.07 + soft, abs(x + 1.9))) * step(fract((z + along) / 9.0), 0.34) * (1.0 - smoothstep(25.0, 60.0, t));
        seen = mix(road, road * 1.7 + sheen.wall.rgb * 0.25, max(kerb, 0.8 * line));
        seen = mix(seen, sheen.low.rgb * 0.2 + sheen.wall.rgb * 0.3, smoothstep(40.0, 200.0, t) * (1.0 - 0.7 * night));
    }
    // Two cars some way back, one in each lane. By night, their lamps.
    for (var i = 0; i < 2; i++) {
        let far = array(24.0, 41.0)[i] + 5.0 * sin(along * array(0.021, 0.013)[i] + f32(i) * 2.0);
        let q = vec2(p.x + r.x / back * far - array(0.3, -3.6)[i], p.y + r.y / back * far);
        let body = max(abs(q.x) - 0.86, abs(q.y - 0.55) - 0.36);
        let top = max(abs(q.x) - 0.66 + 0.35 * (q.y - 1.0), abs(q.y - 1.12) - 0.3);
        let soft = 0.0025 * far;
        let paint = array(vec3(0.5, 0.52, 0.55), vec3(0.34, 0.06, 0.05))[i] * (sheen.low.rgb * 0.5 + sheen.wall.rgb * 0.3);
        seen = mix(seen, paint * 0.18 + sheen.low.rgb * 0.05, (1.0 - smoothstep(-soft, soft, top)) * 0.95);
        seen = mix(seen, paint * mix(0.35, 1.0, smoothstep(0.3, 0.8, q.y)), 1.0 - smoothstep(-soft, soft, body));
        let lamp = vec2(abs(q.x) - 0.62, q.y - 0.62);
        seen += vec3(1.0, 0.86, 0.62) * night * (4.0 * exp(-dot(lamp, lamp) * 90.0) + 0.35 * exp(-dot(lamp, lamp) * 5.0));
    }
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
        let flank = (1.0 - smoothstep(0.765, 0.785, side + 0.05 * max(high - 0.75, 0.0))) * smoothstep(1.02, 0.99, high);
        let light = sheen.low.rgb * 0.30 + sheen.wall.rgb * 0.2;
        seen = mix(seen, mix(vec3(0.60, 0.29, 0.02), vec3(0.05), step(0.88, high)) * light * (0.6 + 0.5 * smoothstep(0.4, 0.9, high)), flank);
    }
    // Aged silver, a little green.
    return seen * vec3(0.80, 0.86, 0.84);
}
