// The panes of the taxi. From outside they mirror the street and darken what
// is behind them, more at a slant; from inside one sees dust, the dashboard
// in the windscreen, and rain with the arcs of the wipers in it.
// From src/driver/coachwork.ts and src/wipers.ts.
import bevy_pbr::render::{forward_io::VertexOutput, mesh_functions::{get_world_from_local, get_tag}, mesh_view_bindings::{view, globals}};
import super::trim_types::Trim;
import super::gloss::{avenue, drift, passed};

@group(constants::MATERIAL_BIND_GROUP) @binding(100) var<uniform> trim: Trim;

fn seed(cell: vec2<f32>) -> vec3<f32> {
    var v = fract(cell.xyx * vec3(0.1847, 0.15077, 0.13121));
    v += dot(v, v.yzx + 33.33);
    return fract((v.xxy + v.yzz) * v.zyx);
}
/// Seconds since a wiper passed, 2 where none does. `d` from its axle, `s` the
/// way it turns, `up` the glass, `arc` its reach from and to, its turn, and how
/// far the rubber lies beside the axle.
fn wiped(d: vec3<f32>, s: f32, up: vec2<f32>, arc: vec4<f32>) -> f32 {
    let a = vec2(s * d.x, dot(d.yz, up));
    let r = length(a);
    if r < arc.x || r > arc.y { return 2.0; }
    let q = (atan2(a.y, a.x) - asin(min(0.99, arc.w / r))) / arc.z;
    if q < -0.04 || q > 1.01 { return 2.0; }
    let peak = acos(clamp(1.0 - 2.0 * q, -1.0, 1.0)) * 0.159154943;
    let there = peak * 1.54;
    let back = 1.54 - there;
    let cycle = trim.wipe.x;
    if cycle >= back { return (cycle - back) * 0.77; }
    if cycle >= there { return (cycle - there) * 0.77; }
    return (cycle + trim.wipe.y - back) * 0.77;
}
/// Slope of the drop, how much of the spot it covers, and its rim.
fn beads(uv: vec2<f32>, size: f32, age: f32, pixel: f32) -> vec4<f32> {
    let g = uv * size;
    let r = seed(floor(g));
    let tick = fract(globals.time * (0.15 + 0.28 * r.z) + r.x * 13.2);
    let shown = smoothstep(0.0, 0.115, tick) * (1.0 - smoothstep(0.76, 1.0, tick));
    // Gone before a drop is as wide as its cell, or the cells would show.
    let fill = smoothstep(0.021, 0.43, age - r.z * 1.23) * shown * (1.0 - smoothstep(0.07, 0.2, pixel * size));
    var a = fract(g) - 0.5 - (r.xy - 0.5) * 0.515;
    a.y = (a.y + 0.159 * (tick - 0.5) * r.y) / (1.0 + 0.52 * r.z);
    let radius = (0.047 + 0.119 * r.y * r.y) * (0.68 + 0.35 * shown);
    let d = length(a);
    let edge = clamp(0.64 * pixel * size, 0.013, 0.18);
    return vec4(a / max(d, radius), (1.0 - smoothstep(radius - edge, radius + edge, d)) * fill, (1.0 - smoothstep(0.0, edge, abs(d - radius))) * fill);
}
/// Drops that run down the glass and leave a trail.
fn runnels(uv: vec2<f32>, age: f32, wind: f32, pixel: f32) -> vec4<f32> {
    var g = vec2((uv.x + wind * uv.y) * 27.0, uv.y * 4.3);
    g.y += seed(vec2(floor(g.x), 2.0)).r;
    let r = seed(floor(g));
    let q = fract(g) - 0.5;
    let t = fract(globals.time * (0.092 + 0.33 * r.y) + r.x * 27.0);
    let fill = smoothstep(0.37, 1.44, age) * smoothstep(0.02, 0.22, t) * (1.0 - smoothstep(0.68, 1.0, t)) * smoothstep(0.44, 0.96, r.z);
    let y = q.y - (0.195 - 0.614 * t * t);
    let x = q.x - (r.x - 0.5) * 0.55 - 0.058 * sin(g.y * 12.0 + 21.0 * r.y) - 0.018 * cos(g.y * 36.0 + 42.0 * r.z);
    let width = 0.016 + 0.034 * r.z;
    let trail = smoothstep(-0.009, 0.014, y) * (1.0 - smoothstep(0.07, 0.299 + 0.243 * r.x, y));
    let edge = max(0.009, 0.54 * pixel * 27.0);
    let streak = 1.0 - smoothstep(width - edge, width + edge, abs(x));
    let head = 1.0 - smoothstep(width - edge, width + edge, length(vec2(x, y * 5.13)) * 0.6);
    let amount = max(streak * trail * 0.59, head) * fill;
    return vec4(clamp(vec2(x, y * 3.0) / width, vec2(-1.0), vec2(1.0)), amount, amount * 0.49);
}

@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) front: bool) -> @location(0) vec4<f32> {
    let here = vec3(in.uv, in.uv_b.x);
    let p = here + trim.pivot.xyz;
    let sheen = trim.sheen;
    let night = sheen.high.w;
    let world = get_world_from_local(in.instance_index);
    let axes = mat3x3(normalize(world[0].xyz), normalize(world[1].xyz), normalize(world[2].xyz));
    let along = passed(get_tag(in.instance_index), p.z);
    let to_eye = view.world_position - in.world_position.xyz;
    let far = length(to_eye);
    let eye = (to_eye / far) * axes;
    // The normal of the glass, always out of the car.
    let out = normalize(in.world_normal) * axes;
    let from_inside = dot(out, eye) < 0.0;
    var n = select(out, -out, from_inside);
    let pane = floor(in.uv_b.y);
    let bought = trim.glow.w > 0.5;
    let side = abs(out.x) > 0.66;
    let hatch = !side && p.z > 0.6;
    let spread = fwidth(here);
    let pixel = max(length(spread) * 0.7, 1e-5);
    // The driver's own pane slides down into his door. In front it follows the
    // slant of the pillar. See src/driver/driver-window.ts.
    let lowered = trim.gauge.x;
    let run = -0.165 - p.z;
    let bend = max(0.012 - abs(run), 0.0);
    let lip = 1.296 - p.y - lowered - 1.04 * (max(run, 0.0) + bend * bend / 0.048);
    let lip_wide = max(fwidth(lip), 1e-5);
    let sliding = lowered > 0.0 && !bought && out.x < -0.66 && p.z > -0.345 && p.z < 0.43;
    if sliding && lip < 0.0 { return vec4(0.0); }

    // Side panes are bowed a few millimetres, which bends the street in them.
    if side { n = normalize(n + vec3(0.0, 0.12 * (p.y - 1.098), 0.12 * (p.z - select(-0.058, 0.865, p.z > 0.42)))); }
    let cos_in = saturate(dot(n, eye));
    // Less than glass has: the cabin behind is darker than in life, and people
    // should be seen.
    let fresnel = 0.022 + 0.8 * pow(1.0 - cos_in, 5.0);
    let r = reflect(-eye, n);

    var color = vec3(0.0);
    var cover = 0.0;
    if from_inside {
        // A film of dust that shows against the light, thicker where the
        // wipers do not reach, and the pale top of the dashboard.
        let dust = 0.35 + 0.65 * drift(p.xy * vec2(7.0, 5.0) + p.z * 6.0);
        var haze = 0.012 * dust;
        if !side && !hatch { haze += 0.022 * (1.0 - smoothstep(0.90, 1.02, p.y)); }
        color = (sheen.low.rgb * 0.6 + sheen.wall.rgb * 0.4) * haze + avenue(sheen, r, along, 0.1) * fresnel * 0.05;
        cover = 0.035 + haze;
        // Tinted strip along the top of the windscreen.
        if !side && !hatch && !bought {
            let strip = smoothstep(1.225, 1.285, p.y);
            cover = mix(cover, 0.5, strip * 0.8);
            color += vec3(0.004, 0.02, 0.016) * strip * (sheen.low.rgb + 0.05);
        }
    } else {
        // Smoked panes behind the front doors.
        let quarter = side && p.z > 0.42;
        var tint = 0.10;
        if hatch { tint = 0.30; } else if quarter { tint = 0.26; }
        if hatch && !bought {
            // The printed border, and the heating wires.
            let h = saturate((p.y - 0.884) / 0.454);
            let x = abs(p.x) / (0.721 - 0.108 * h);
            tint = mix(tint, 0.955, smoothstep(0.91, 1.0, max(x / 0.88, abs(h - 0.505) / 0.423)));
            let wire = abs(fract(h * 11.0) - 0.5);
            let wide = spread.y / 0.454 * 11.0;
            tint += 0.22 * (1.0 - smoothstep(0.03, 0.03 + wide, wire)) * (1.0 - smoothstep(0.25, 0.8, wide)) * step(x, 0.84) * step(abs(h - 0.5), 0.38);
        }
        if !side && !hatch { tint += 0.45 * smoothstep(1.235, 1.285, p.y); }
        // A longer way through the glass at a slant, and both of its faces.
        let inward = sqrt(1.0 - (1.0 - cos_in * cos_in) / 2.31);
        let through = pow(1.0 - min(tint + 0.05, 0.96), 1.0 / inward) * (1.0 - fresnel) / (1.0 + fresnel);
        cover = 1.0 - through;
        color = avenue(sheen, r, along, 0.008) * vec3(0.95, 1.0, 1.0) * min(fresnel * 1.5 / (1.0 + fresnel), 0.7);
        // Green at the edge, where one looks along the glass.
        color += vec3(0.02, 0.05, 0.04) * sheen.low.rgb * (1.0 - cos_in) * 0.35;
        // Dust on the glass shows in daylight.
        color += (sheen.low.rgb * 0.5 + sheen.wall.rgb * 0.4) * 0.010 * drift(p.zy * 9.0 + p.x * 5.0) * (1.0 - 0.9 * trim.wipe.z);
    }

    let wet = trim.wipe.z;
    // Too small to tell apart, they still blur what is behind.
    if !from_inside { let mist = 0.02 * wet * smoothstep(0.0012, 0.004, pixel); color += sheen.low.rgb * mist; cover += (1.0 - cover) * mist; }
    if wet > 0.01 && pixel < 0.006 {
        var age = 2.0;
        var wind = 0.0;
        var at = p.zy;
        if side {
            wind = trim.wipe.w * 0.67;
            // Drops go down with the glass they hang on.
            if sliding { at.y += lowered; }
        } else if !hatch {
            let up = vec2(0.708, 0.706);
            let arc = vec4(0.093, 0.421, 1.549, 0.088);
            at = vec2(p.x, dot(p.yz, up));
            if !bought { age = min(wiped(p - vec3(-0.22, 0.89, -0.71), -1.0, up, arc), wiped(p - vec3(0.44, 0.88, -0.69), -1.0, up, arc)); }
        } else {
            let up = vec2(0.756, -0.655);
            at = vec2(p.x, dot(p.yz, up));
            if !bought { age = wiped(p - vec3(-0.17, 0.91, 1.62), 1.0, up, vec4(0.093, 0.55, 2.18, 0.088)); }
        }
        // Seen from the street they are larger, or they would be one pixel
        // each, a scatter of white dots.
        let size = select(44.0, 71.0, from_inside);
        var drop = beads(at, size, age, pixel);
        var small = beads(at + 1.7, size * 1.94, age, pixel);
        small = vec4(small.xy, small.zw * 0.41);
        if small.z > drop.z { drop = small; }
        let run = runnels(at, age, wind, pixel);
        if run.z > drop.z { drop = run; }
        let close = 1.0 - select(smoothstep(0.0016, 0.0046, pixel), smoothstep(0.0025, 0.006, pixel), from_inside);
        if drop.z > 0.01 {
            // A drop is a lens: it holds the street upside down.
            let across = select(vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), side);
            let upward = normalize(cross(across, out)) * sign(cross(across, out).y);
            let bent = normalize(-eye + (across * drop.x + upward * drop.y) * -1.1);
            var seen = vec3(0.0);
            if from_inside { seen = avenue(sheen, bent, along, 0.15); } else {
                // From outside it holds the dark cabin, a dark rim, and light
                // that gathers at its foot and glints at its top.
                let foot = (1.0 - smoothstep(-0.9, 0.1, drop.y)) * (1.0 - drop.w);
                let glint = (1.0 - smoothstep(0.05, 0.35, length(drop.xy - vec2(0.3, 0.5))));
                seen = sheen.low.rgb * (0.02 + 0.16 * foot + 0.55 * glint);
            }
            let a = min(0.8, drop.z * 0.62 + 0.25 * drop.w) * wet * close;
            color = mix(color, seen * 0.8 * a + color * (1.0 - a), step(0.0, a));
            cover = 1.0 - (1.0 - cover) * (1.0 - a * 0.9);
        }
    }
    if sliding {
        // The polished upper edge, 3.6 mm of glass seen along its length, with
        // a thin shine on the bevel.
        let edge = saturate(0.5 + (0.0036 - lip) / lip_wide) * min(1.0, 0.0036 / lip_wide);
        let shine = 1.0 - smoothstep(0.0005, 0.0025 + lip_wide * 0.5, lip);
        let light = (sheen.low.rgb * 0.7 + sheen.high.rgb * 0.3) * (vec3(0.03, 0.09, 0.08) + vec3(0.25, 0.29, 0.305) * shine);
        color = mix(color, 0.38 * color + light, edge);
        cover = mix(cover, 0.87, edge);
    }
    return vec4(color, cover);
}
