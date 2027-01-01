// Everything solid on the taxi: paint, chrome, rubber, wheels, lamps, seats
// and dashboard. One material for all parts, `pivot.w` says which. From
// src/driver/surface.ts, coachwork.ts, coachwork-light.ts and interior.ts.
// The place on the model comes in the texture coordinates: world places are
// too coarse for grain half a millimetre wide.
import bevy_pbr::prepass::io::{VertexOutput, FragmentOutput};
import bevy_pbr::deferred::functions::deferred_output;
import bevy_pbr::render::{pbr_fragment::pbr_input_from_standard_material, mesh_functions::{get_world_from_local, get_tag}, mesh_view_bindings::view};
import super::trim_types::Trim;
import super::gloss::{avenue, drift, chance, lacquer, passed};
import super::cabin::{shelter, indoors, hearth};
import super::rearview::{Rear, behind};

@group(constants::MATERIAL_BIND_GROUP) @binding(100) var<uniform> trim: Trim;
/// Slope in RG, roughness in B, hollows in A: lacquer, vinyl, seat, skin, metal, glass, prism, rain drops.
@group(constants::MATERIAL_BIND_GROUP) @binding(101) var coats: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(102) var coat_sampler: sampler;
/// Vinyl, piping and weave of the cabin.
@group(constants::MATERIAL_BIND_GROUP) @binding(103) var grain: texture_2d<f32>;
/// Dial faces dark and lit, the display in strips, and the writing on the tyres.
@group(constants::MATERIAL_BIND_GROUP) @binding(104) var dials: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(105) var dial_sampler: sampler;
/// What a camera sees behind the taxi, see rearview.rs.
@group(constants::MATERIAL_BIND_GROUP) @binding(106) var picture: texture_2d<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(107) var<uniform> rear: Rear;

const LACQUER: u32 = 0u;
const CHROME: u32 = 2u;
const RUBBER: u32 = 3u;
const WHEEL: u32 = 4u;
const HEADLAMP: u32 = 5u;
const REAR_LAMP: u32 = 6u;
const SIGN: u32 = 7u;
const TRIM: u32 = 8u;
const WHEEL_IN_HAND: u32 = 9u;
const SEAT: u32 = 10u;
const KNOB: u32 = 11u;
const MIRROR: u32 = 12u;
const NEEDLE: u32 = 13u;
const FACE: u32 = 14u;
const DISPLAY: u32 = 15u;

/// Share of each of the three sides of space that a surface faces.
fn sides(n: vec3<f32>) -> vec3<f32> {
    var b = abs(n);
    b *= b; b *= b; b *= b;
    return b / max(b.x + b.y + b.z, 1e-4);
}
/// A finish from the three sides, as its slope, roughness and hollows.
fn coat(layer: i32, scale: f32, p: vec3<f32>, dx: vec3<f32>, dy: vec3<f32>, w: vec3<f32>, slope: ptr<function, vec3<f32>>) -> vec2<f32> {
    var tilt = vec3(0.0);
    var rest = vec2(0.0);
    if w.x > 0.02 {
        let t = textureSampleGrad(coats, coat_sampler, p.zy * scale, layer, dx.zy * scale, dy.zy * scale);
        tilt += vec3(0.0, t.y * 2.0 - 1.0, t.x * 2.0 - 1.0) * w.x; rest += t.zw * w.x;
    }
    if w.y > 0.02 {
        let t = textureSampleGrad(coats, coat_sampler, p.xz * scale, layer, dx.xz * scale, dy.xz * scale);
        tilt += vec3(t.x * 2.0 - 1.0, 0.0, t.y * 2.0 - 1.0) * w.y; rest += t.zw * w.y;
    }
    if w.z > 0.02 {
        let t = textureSampleGrad(coats, coat_sampler, p.xy * scale, layer, dx.xy * scale, dy.xy * scale);
        tilt += vec3(t.xy * 2.0 - 1.0, 0.0) * w.z; rest += t.zw * w.z;
    }
    *slope = tilt;
    return rest;
}
/// Flecks of vinyl, piping and weave, around nothing.
fn weave(p: vec3<f32>, dx: vec3<f32>, dy: vec3<f32>, w: vec3<f32>) -> vec3<f32> {
    return textureSampleGrad(grain, coat_sampler, p.zy, dx.zy, dy.zy).rgb * w.x
        + textureSampleGrad(grain, coat_sampler, p.xz, dx.xz, dy.xz).rgb * w.y
        + textureSampleGrad(grain, coat_sampler, p.xy, dx.xy, dy.xy).rgb * w.z - 0.5;
}

@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) front: bool) -> FragmentOutput {
    let kind = u32(trim.pivot.w);
    let bought = trim.glow.w > 0.5;
    let sheen = trim.sheen;
    let night = sheen.high.w;
    let rain = sheen.low.w;
    // On the part itself, so that grain turns with it, and in the car.
    let here = vec3(in.uv, in.uv_b.x);
    let p = here + trim.pivot.xyz;
    let made = i32(in.uv_b.y * 8.0 + 0.5);
    let dx = dpdx(here);
    let dy = dpdy(here);
    let fine = max(length(dx), length(dy));

    var pbr = pbr_input_from_standard_material(in, front);
    let world = get_world_from_local(in.instance_index);
    let axes = mat3x3(normalize(world[0].xyz), normalize(world[1].xyz), normalize(world[2].xyz));
    let flat_normal = pbr.N * axes;
    let eye = pbr.V * axes;
    let w = sides(flat_normal);
    let along = passed(get_tag(in.instance_index), p.z);

    var color = pbr.material.base_color.rgb;
    var glow = trim.glow.rgb;
    var rough = 0.6;
    var reflectance = 0.5;
    var coated = 0.0;
    var inside = indoors(p);
    // The roof ends where its lining begins.
    if kind == LACQUER || kind == CHROME || kind == RUBBER { inside *= 1.0 - smoothstep(0.3, 0.6, flat_normal.y) * step(1.29, p.y); }
    if kind == WHEEL || kind == HEADLAMP || kind == SIGN { inside = 0.0; }
    let wet = rain * (1.0 - inside);
    // Rainwater lies on what faces up and runs down the sides.
    let soaked = wet * mix(0.55, 1.0, max(flat_normal.y, 0.0));

    // The finish: layer, repeats a metre, slope, roughness.
    var grade = vec4(1.0, 6.3, 0.112, 0.43);
    var fabric = 0.0;
    switch kind {
        case LACQUER: { grade = vec4(0.0, 3.4, 0.010, 0.2); }
        case CHROME: { grade = vec4(4.0, 4.6, 0.024, 0.23); }
        case RUBBER: { grade = vec4(1.0, 5.6, 0.081, 0.38); }
        case WHEEL: { grade = select(vec4(1.0, 5.6, 0.081, 0.38), vec4(4.0, 5.0, 0.061, 0.42), length(here.yz) < 0.176); }
        case HEADLAMP, REAR_LAMP: { grade = vec4(6.0, 6.25, 0.225, 0.19); }
        case SIGN: { grade = vec4(1.0, 7.8, 0.05, 0.28); }
        case TRIM: {
            // Cloth on the lower door cards, and the lining of the roof.
            fabric = max(1.0 - smoothstep(0.415, 0.526, p.y), smoothstep(1.18, 1.25, p.y));
            fabric = max(fabric, smoothstep(0.58, 0.66, abs(p.x)) * (1.0 - smoothstep(0.79, 0.91, p.y)));
            if bought { fabric = max(smoothstep(1.18, 1.25, p.y), f32(made == 4 || made == 7)); }
        }
        case SEAT: { fabric = f32(!bought || made == 0 || made == 4 || made == 7); }
        default: {}
    }
    if fabric > 0.5 { grade = vec4(2.0, 9.0, 0.165, 0.32); }
    var slope = vec3(0.0);
    var vary = 0.0;
    var hollow = 0.5;
    var near = 1.0 - smoothstep(0.004, 0.012, fine);
    if near > 0.0 && kind != FACE && kind != DISPLAY && kind != MIRROR {
        let t = coat(i32(grade.x), grade.y, here, dx, dy, w, &slope);
        slope *= grade.z * near;
        vary = (t.x - 0.5) * grade.w * near;
        hollow = mix(0.5, t.y, near);
        color *= 1.0 + (hollow - 0.5) * min(0.33, grade.z * 1.8);
    }
    var bead = 0.0;
    if soaked > 0.01 && near > 0.0 && kind != WHEEL && kind != MIRROR {
        // Drops stand on paint and trim. On the mirrors they would hide the
        // little that is to be seen.
        var round = vec3(0.0);
        bead = coat(7, 5.38, here, dx, dy, w, &round).y * soaked * near;
        slope += round * 0.34 * soaked * near;
    }

    switch kind {
        case LACQUER: {
            let grey = dot(color, vec3(0.21, 0.72, 0.07));
            color = max(mix(vec3(grey), color, 1.16), vec3(0.0));
            // The model paints the foot of the doors black, a shadow that the
            // engine casts as well. Only yellow is taken back: print is print.
            let yellow = smoothstep(0.15, 0.3, color.r) * (1.0 - smoothstep(0.1, 0.5, color.b / max(color.r, 0.01)));
            color *= mix(1.0, 0.8 / clamp(color.r, 0.35, 0.8), yellow * (1.0 - smoothstep(0.35, 0.55, p.y)) * smoothstep(0.66, 0.70, abs(p.x)));
            // Road dust on the sills, washed off by rain.
            let sill = (1.0 - smoothstep(0.225, 0.58, p.y)) * smoothstep(0.49, 0.70, abs(p.x));
            let arch = (1.0 - smoothstep(0.30, 0.40, length(vec2(abs(p.z) - 1.08, p.y - 0.28)))) * smoothstep(0.49, 0.70, abs(p.x));
            let dust = max(sill, 0.7 * arch) * (0.16 + 0.62 * drift(vec2(p.z * 9.0, p.y * 14.0)) * hollow) * (1.0 - 0.69 * rain);
            color = mix(color, vec3(0.27, 0.215, 0.15), dust);
            // Flakes of mica sparkle one by one from close by.
            let flake = 1.0 - smoothstep(0.0005, 0.0015, fine);
            if flake > 0.0 {
                let q = floor(here * 900.0);
                color *= 1.0 + 0.16 * flake * (chance(q.xy + q.z * 17.0) - 0.5);
            }
            // Pressed sheet is never quite flat: the door skins are crowned,
            // the bonnet and roof swell a little.
            let flank = smoothstep(0.81, 0.985, abs(flat_normal.x)) * (1.0 - smoothstep(0.67, 0.85, p.y));
            slope += flank * vec3(0.0, (p.y - 0.53) * 0.28, 0.021 * sin(4.4 * p.z));
            rough = 0.62;
            // The coat on top gives the sharp glint of the sun. The sky in it
            // is ours, so the engine's own is kept low.
            coated = (1.0 - dust) * (1.0 - inside);
            reflectance = 0.25;
            // Red and green at their brightest bleach to cream in the picture,
            // soonest in the low sun of the evening.
            let shaded = color * mix(vec3(1.0), vec3(0.80, 0.74, 0.3), yellow);
            color = shaded * (1.0 - 0.46 * yellow * (1.0 - rain) * max(0.0, 1.0 - 4.0 * abs(night - 0.45)));
            // A blue sky on yellow paint comes out khaki. The eye takes the
            // blue away, so half of that light is given back without it.
            pbr.diffuse_occlusion *= 1.0 - 0.7 * yellow;
            let sky = dot(sheen.low.rgb, vec3(0.3, 0.6, 0.1));
            glow += yellow * (1.0 - inside) * shaded * vec3(1.0, 0.88, 0.4) * sky * (0.35 + 0.30 * rain) * (0.62 + 0.38 * flat_normal.y) * pbr.diffuse_occlusion;
        }
        case CHROME, MIRROR: { rough = 0.6; reflectance = 0.2; coated = 1.0; }
        case RUBBER: {
            rough = clamp(0.66 + vary - 0.28 * soaked, 0.1, 0.95);
            reflectance = 0.38;
            color *= 1.0 - 0.25 * soaked;
            // Dust in the folds of the bumpers.
            color = mix(color, vec3(0.105, 0.086, 0.066), 0.14 * (1.0 - rain) * (1.0 - inside) * (1.0 - smoothstep(0.25, 0.62, p.y)) * smoothstep(0.3, 0.8, drift(p.xz * 11.0 + p.y * 7.0)));
            // The numbers on the plate and other white print.
            reflectance = mix(reflectance, 0.5, smoothstep(0.3, 0.6, color.g));
        }
        case WHEEL: {
            let r = length(here.yz);
            let rim = 1.0 - smoothstep(0.171, 0.181, r);
            let steel = rim * smoothstep(0.022, 0.092, color.g);
            // What turns fast blurs.
            let still = 1.0 - trim.gauge.z;
            let clear = (1.0 - smoothstep(0.002, 0.006, fine)) * still;
            let out = here.yz / max(r, 1e-3);
            let face = smoothstep(0.55, 0.9, abs(flat_normal.x));
            if rim < 0.5 {
                let turn = atan2(here.y, -here.z * sign(flat_normal.x + 1e-4));
                // Rings on the sidewall, and the tread: four grooves round the
                // tyre with cuts between them.
                let ring = sin(r * 1100.0) * smoothstep(0.196, 0.2, r) * (1.0 - smoothstep(0.212, 0.216, r)) + sin(r * 700.0) * smoothstep(0.255, 0.258, r);
                let even = 1.0 - smoothstep(0.0009, 0.0028, fine);
                slope += vec3(0.0, out * ring * 0.45 * face * even);
                let tread = smoothstep(0.262, 0.272, r) * (1.0 - face);
                let groove = smoothstep(0.55, 0.85, abs(sin(here.x * 92.0)));
                let cut = smoothstep(0.75, 0.95, abs(sin(turn * 46.0 + here.x * 55.0)));
                color *= 1.0 - tread * (0.55 * (1.0 - groove) + 0.45 * cut * clear);
                // The maker's name stands out of the rubber, twice around.
                let v = (r - 0.2185) / 0.034;
                if face > 0.1 && v > 0.0 && v < 1.0 && clear > 0.0 {
                    let u = -turn / 3.14159265;
                    let du = vec2(dot(vec2(-out.y, out.x), dx.yz), dot(vec2(-out.y, out.x), dy.yz)) / (r * 3.14159265);
                    let dv = vec2(dot(out, dx.yz), dot(out, dy.yz)) / 0.034;
                    let text = textureSampleGrad(dials, dial_sampler, vec2(fract(u), 0.752 + 0.121 * (1.0 - v)), 6, vec2(du.x, dv.x * 0.121), vec2(du.y, dv.y * 0.121)).r;
                    color = mix(color, color * 1.5 + 0.045, text * face * clear);
                    vary -= 0.1 * text;
                }
                // Grey road dust on the flanks.
                color = mix(color, vec3(0.06, 0.053, 0.045), face * (0.18 + 0.25 * hollow) * (1.0 - rain));
            }
            // Brake dust on the steel.
            color = mix(color, vec3(0.055, 0.042, 0.032), steel * (0.10 + 0.55 * smoothstep(0.115, 0.17, r) * hollow));
            rough = clamp(mix(0.80 - 0.35 * rain, 0.5, steel) + vary, 0.15, 0.95);
            reflectance = mix(0.34, 0.5, steel);
            coated = 0.55 * steel;
            color *= 1.0 - 0.25 * rain * (1.0 - steel);
            // Deep in the arch it is dark.
            pbr.diffuse_occlusion *= mix(1.0, 0.35, (1.0 - smoothstep(-0.06, 0.05, here.x)));
        }
        case HEADLAMP: {
            rough = 0.2;
            reflectance = 0.35;
            coated = 1.0;
            if bought {
                let source = smoothstep(0.10, 0.78, dot(color, vec3(0.3, 0.5, 0.2)));
                glow *= (0.02 + 1.12 * source * source) * color;
            } else {
                // A silvered bowl behind pressed glass: the flutes bend what it
                // mirrors, the bulb glows in the middle.
                let q = (vec2(abs(p.x), p.y) - vec2(0.577, 0.573)) / vec2(0.09, 0.07);
                let r2 = dot(q, q);
                let even = 1.0 - smoothstep(0.03, 0.115, fwidth(q.x));
                let ribs = sin(q.x * 43.98) * even;
                let bars = smoothstep(0.90, 1.0, abs(sin(q.y * 7.9))) * (1.0 - smoothstep(0.05, 0.2, fwidth(q.y)));
                let lens = clamp(0.62 + 0.24 * ribs + 0.55 * hollow - 0.28 * bars, 0.3, 1.4);
                let core = exp(-30.0 * dot(q * vec2(0.74, 1.62), q * vec2(0.74, 1.62)));
                let shoulder = exp(-41.0 * (r2 - 0.61) * (r2 - 0.61));
                let bowl = exp(-2.7 * r2);
                let frame = 1.0 - smoothstep(0.75, 1.0, max(abs(q.x), abs(q.y)));
                let edge = smoothstep(0.86, 0.97, max(abs(q.x), abs(q.y)));
                // What the bowl throws back is the street in front, upside down.
                let bowlward = normalize(vec3(-sign(p.x) * q.x * 0.9 + 0.22 * ribs, -q.y * 0.8 + 0.1, -1.0));
                let back = avenue(sheen, normalize(mix(bowlward, eye, 0.35)), along, 0.25);
                color *= vec3(0.55, 0.57, 0.6) * (0.14 + 0.35 * shoulder) * lens * (1.0 - 0.75 * edge);
                let light = glow * lens * (0.022 + 0.36 * shoulder + frame * (1.33 * bowl + 2.56 * core));
                glow = light * vec3(0.62) + back * lens * (0.16 + 0.42 * shoulder + 0.22 * bowl) * (1.0 - 0.85 * edge);
                // The bulb behind its little cap.
                glow *= 1.0 - 0.45 * (1.0 - smoothstep(0.03, 0.045, r2)) * (1.0 - step(0.5, trim.spill.z));
                slope += vec3(0.30 * cos(q.x * 43.98) * even, 0.0, 0.0);
            }
        }
        case REAR_LAMP: {
            rough = 0.2;
            reflectance = 0.4;
            coated = 1.0;
            let even = 1.0 - smoothstep(0.001, 0.005, fwidth(p.x));
            let grid = cos(p.x * 785.398) * even;
            if bought {
                let source = max(color.r, color.g);
                glow *= color * (0.16 + 2.25 * smoothstep(0.16, 0.62, source)) * (0.72 + 0.61 * hollow);
                color *= 1.0 + 0.09 * grid;
            } else if p.z > 1.60 && p.y < 0.76 {
                // Three chambers on each side, each with its bulb.
                let q = vec2(abs(p.x), p.y);
                var centre = vec4(0.65, 0.645, 0.061, 0.041);
                if q.y < 0.598 { centre = vec4(0.602, 0.552, 0.107, 0.043); } else if q.x < 0.587 { centre = vec4(0.539, 0.645, 0.045, 0.041); }
                let d = (q - centre.xy) / centre.zw;
                let r2 = dot(d, d);
                let border = smoothstep(0.71, 1.0, max(abs(d.x), abs(d.y)));
                let hot = exp(-4.6 * r2);
                let bowl = exp(-33.0 * (r2 - 0.52) * (r2 - 0.52));
                let ribs = cos(p.y * 392.699) * (1.0 - smoothstep(0.003, 0.011, abs(dx.y) + abs(dy.y)));
                let lens = 0.93 + 0.27 * grid + 0.17 * ribs;
                let share = (0.26 + 4.8 * hot + 0.85 * bowl) * lens * (1.0 - 0.68 * border);
                let plastic = color;
                color *= (0.38 + 0.5 * hot + 0.42 * bowl) * lens * (1.0 - 0.57 * border);
                // Daylight that went in comes back from the bowl.
                glow = glow * share * 0.42 + plastic * avenue(sheen, normalize(vec3(eye.x, eye.y * 0.5 + 0.1, 1.0)), along, 0.3) * (0.05 + 0.16 * bowl) * lens;
                if q.y < 0.598 { glow.g += glow.r * hot * 0.05; }
                slope += vec3(-0.16 * sin(p.x * 785.398) * even, 0.0, 0.0);
            } else {
                glow *= (0.72 + 0.61 * hollow) * (1.0 + 0.25 * grid);
            }
        }
        case SIGN: {
            rough = 0.45;
            coated = 0.5;
            let d = vec2(p.x, p.y - 1.511) * vec2(3.1, 14.0);
            let tube = exp(-dot(d, d));
            let foot = 1.0 - smoothstep(1.433, 1.466, p.y);
            // Letters are painted on: they hold the light back.
            let paint = smoothstep(0.02, 0.3, color.g);
            glow *= (0.5 + 1.1 * tube) * (1.0 - 0.54 * foot) * mix(0.02, 1.0, paint) * (0.85 + 0.3 * hollow);
            color *= 0.9;
        }
        case TRIM: {
            let t = weave(here * 4.7, dx * 4.7, dy * 4.7, w) * (1.0 - smoothstep(0.0015, 0.005, fine));
            color *= vec3(0.985, 0.99, 1.0) * (0.998 + mix(t.r * 0.45, t.b * 0.75, fabric));
            rough = clamp(mix(0.64, 0.93, fabric) + vary, 0.45, 1.0);
            reflectance = mix(0.42, 0.2, fabric);
            if bought && (made == 1 || made == 2 || made == 5) { rough = 0.45; reflectance = 0.45; }
        }
        case WHEEL_IN_HAND: {
            let t = weave(here * 4.7, dx * 4.7, dy * 4.7, w) * (1.0 - smoothstep(0.0015, 0.005, fine));
            color *= 0.983 + t.r * 0.53;
            // The rim and the knob are polished where hands touch them.
            let held = 1.0 - smoothstep(0.015, 0.084, abs(here.z));
            rough = clamp(0.62 - 0.14 * held + vary, 0.35, 0.9);
            reflectance = 0.42;
            // The badge, and bare steel below the knob.
            let alloy = smoothstep(0.36, 0.45, color.g) * (1.0 - smoothstep(0.1, 0.12, here.y));
            if alloy > 0.0 {
                let r = reflect(-eye, flat_normal);
                glow += color * avenue(sheen, r, along, 0.12) * alloy * 0.25;
                color *= 1.0 - 0.6 * alloy;
            }
        }
        case SEAT: {
            let t = weave(here * 4.7, dx * 4.7, dy * 4.7, w) * (1.0 - smoothstep(0.0015, 0.005, fine));
            if kind == SEAT && !bought {
                // Piping down the cushions every 49 mm, with a stitched seam.
                let clear = 1.0 - smoothstep(0.003, 0.009, fwidth(here.x));
                let phase = here.x * 129.4 + 0.008 * sin(here.y * 212.0);
                let piping = smoothstep(0.86, 0.98, sin(phase)) * clear * (1.0 - w.x);
                color *= vec3(0.92, 0.93, 0.95) * (1.0 + t.g * 0.30 + t.b * 0.55 - 0.34 * piping);
                slope.x += cos(phase) * smoothstep(0.55, 0.95, sin(phase)) * 0.9 * clear * (1.0 - w.x);
                let stitch = step(0.5, fract((here.y + here.z) * 140.0)) * smoothstep(0.985, 1.0, sin(phase)) * (1.0 - smoothstep(0.0008, 0.002, fine));
                color += vec3(0.10, 0.095, 0.085) * stitch * (1.0 - w.x);
            } else { color *= 1.0 + 0.87 * t.b; }
            rough = mix(0.55, 0.95, fabric);
            reflectance = mix(0.4, 0.16, fabric);
            // The nap catches light at its edges.
            let edge = 1.0 - saturate(abs(dot(eye, flat_normal)));
            color *= 1.0 + 0.45 * edge * edge * fabric;
        }
        case KNOB: {
            rough = clamp(0.5 + vary, 0.25, 0.9);
            reflectance = 0.42;
        }
        case NEEDLE: { rough = 0.5; reflectance = 0.1; }
        case FACE, DISPLAY: {
            rough = 0.35;
            reflectance = 0.0;
            color = vec3(0.003);
        }
        default: {}
    }

    // Lay the grain on the surface.
    let lie = flat_normal;
    var push = slope - lie * dot(slope, lie);
    push *= inverseSqrt(1.0 + 3.0 * dot(push, push));
    var n = normalize(lie + push);
    // Past the edge a surface would mirror the whole sky.
    let facing = dot(n, eye);
    if facing < 0.05 { n = normalize(n + eye * (0.05 - facing)); }
    let r = reflect(-eye, n);

    // What the surface mirrors. The engine knows only an open sky.
    var mirrored = vec3(0.0);
    switch kind {
        case LACQUER: {
            // Water makes the coat smoother and mirror more.
            let share = (lacquer(dot(n, eye)) * 1.15 + 0.035 + 0.075 * soaked) * coated;
            // At a slant it takes on some of the paint, or the bonnet turns beige
            // in front of the driver.
            let hue = color / max(max(color.r, color.g), 0.05);
            // Along the bonnet the far end of the street would lie in it as
            // a few odd hard shapes. There it mirrors houses below, sky above.
            let slant = 1.0 - smoothstep(0.10, 0.32, dot(n, eye));
            let plain = mix(sheen.wall.rgb * 0.8 + sheen.low.rgb * 0.08, sheen.low.rgb * 0.75, smoothstep(0.02, 0.55, r.y));
            mirrored = mix(avenue(sheen, r, along, mix(0.022, 0.025, soaked)), plain, slant) * share * mix(vec3(1.0), hue, 0.92 - 0.24 * smoothstep(0.1, 0.6, dot(n, eye)));
            color *= 1.0 - share;
        }
        case CHROME: {
            // Inside the cabin it mirrors the cabin.
            let bright = smoothstep(0.02, 0.2, color.g);
            let blur = mix(0.06, 0.03, soaked) + 0.12 * abs(vary);
            mirrored = avenue(sheen, r, along, blur) * mix(vec3(0.05), color * 1.12, bright) * mix(1.0, 0.3, inside);
            color *= mix(0.8, 0.12, bright);
            coated *= bright;
        }
        case RUBBER: { mirrored = avenue(sheen, r, along, 0.2) * (0.03 + 0.5 * pow(1.0 - saturate(dot(n, eye)), 5.0)) * soaked; }
        case WHEEL: {
            let steel = coated / 0.55;
            mirrored = avenue(sheen, normalize(r + vec3(0.0, 0.1, 0.0)), along, 0.18) * color * 0.5 * steel;
            color *= 1.0 - 0.5 * steel;
        }
        case HEADLAMP, REAR_LAMP: { mirrored = avenue(sheen, r, along, 0.04) * lacquer(dot(n, eye)) * (1.0 - inside); }
        case SIGN: { mirrored = avenue(sheen, r, along, 0.1) * lacquer(dot(n, eye)) * 0.6; }
        case MIRROR: {
            // The housing is the darker part round the rim of the glass.
            mirrored = behind(sheen, rear, picture, coat_sampler, mat3x3(world[0].xyz, world[1].xyz, world[2].xyz), p, r, along) * smoothstep(0.1, 0.3, color.g);
            color = vec3(0.01);
            coated = 0.0;
        }
        case FACE: {
            // Two pictures of each dial: dark, and with the bulbs on.
            let which = i32(trim.gauge.x) * 2 + i32(step(0.01, trim.spill.w));
            var ink = textureSampleGrad(dials, dial_sampler, in.uv_b * 0.0 + here.xy / 0.1162 * vec2(1.0, -1.0) + 0.5, which, dx.xy / 0.1162, dy.xy / 0.1162).rgb;
            // The brake lamp in the rev counter.
            let red = smoothstep(0.006, 0.02, ink.r - 2.2 * ink.g) * step(length(here.xy + vec2(0.0, 0.0179)), 0.0114);
            ink = mix(ink, ink * vec3(14.0, 5.0, 4.0), red * trim.gauge.w);
            glow = ink * trim.glow.rgb;
            mirrored = avenue(sheen, r, along, 0.1) * 0.012;
        }
        case DISPLAY: {
            glow = digits(here.xy / vec2(0.159, 0.0358) * vec2(1.0, -1.0) + 0.5, dx.xy / vec2(0.159, 0.0358), dy.xy / vec2(0.159, 0.0358)) * trim.glow.rgb;
            mirrored = avenue(sheen, r, along, 0.1) * 0.012;
        }
        default: {}
    }

    // The cabin: little sky, no open-air shine, a soft light of its own.
    if inside > 0.0 && kind != MIRROR {
        pbr.diffuse_occlusion *= mix(1.0, shelter(p, n), inside);
        glow += color * hearth(p, n, sheen.low.rgb, trim.spill.w) * inside;
        reflectance *= mix(1.0, 0.42, inside);
        coated *= 1.0 - inside;
        if kind != FACE && kind != DISPLAY && night > 0.3 {
            // Street lamps sweep through as the taxi passes them.
            let gap = (fract((along + 0.5 * p.z) / 26.0) - 0.5) * 9.0;
            let lamp = exp(-gap * gap);
            glow += color * vec3(1.0, 0.72, 0.42) * 0.05 * night * lamp * smoothstep(0.35, 1.0, p.y) * (0.5 + 0.5 * abs(n.x));
        }
    }
    // Lamps of the taxi on its own body: the sign on the roof, the tail lamps
    // and the bulbs beside the number plate on the bumper.
    if kind == LACQUER && flat_normal.y > 0.5 && p.y > 1.31 && p.z < 1.23 {
        let off = p.xz - vec2(0.0, 0.262);
        let gap = max(abs(off) - vec2(0.255, 0.075), vec2(0.0));
        let g2 = dot(gap, gap);
        glow += color * vec3(1.0, 0.72, 0.36) * trim.spill.x * 0.55 * smoothstep(0.00015, 0.0064, g2) / (1.0 + g2 * 52.0);
    }
    if kind == RUBBER && p.z > 1.58 && p.y < 0.69 {
        let q = vec2(abs(p.x), p.y);
        let bulb = q - vec2(0.312, 0.601);
        glow += color * vec3(1.0, 0.68, 0.39) * trim.spill.z * (1.0 - smoothstep(0.27, 0.31, q.x)) / (1.0 + dot(bulb, bulb) * 112.0) * 0.6;
        let d = vec3(max(0.0, abs(q.x - 0.602) - 0.06), q.y - 0.552, p.z - 1.663);
        glow += vec3(0.10, 0.002, 0.0005) * trim.spill.y * (0.12 + 0.88 * max(0.0, flat_normal.y)) / (1.0 + dot(d, d) * 162.0);
    }

    pbr.N = normalize(axes * n);
    pbr.material.base_color = vec4(max(color, vec3(0.0)), 1.0);
    pbr.material.metallic = 0.0;
    pbr.material.perceptual_roughness = rough;
    pbr.material.reflectance = vec3(reflectance);
    // Four bits hold the strength of the coat. Just enough for the sun in it.
    // Looking along the bonnet into a low sun, more of it hides the paint.
    pbr.material.clearcoat = mix(0.14, 0.27 * smoothstep(0.08, 0.45, dot(n, eye)), f32(kind == LACQUER)) * coated;
    pbr.material.clearcoat_perceptual_roughness = clamp(0.07 + 0.3 * abs(vary), 0.067, 0.5);
    pbr.material.emissive = vec4(max(glow + mirrored, vec3(0.0)), 0.0);
    return deferred_output(in, pbr);
}

/// The lit figures over the dials. The strips hold every digit three times,
/// each with another gear, see bake-art.mts.
fn digits(uv: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>) -> vec3<f32> {
    let speed = trim.gauge.x;
    let x = uv.x * 640.0;
    var row = 10.0;
    if x < 89.0 { if speed >= 100.0 { row = floor(speed / 100.0) % 10.0; } }
    else if x < 162.0 { if speed >= 10.0 { row = floor(speed / 10.0) % 10.0; } }
    else if x < 236.0 { row = speed % 10.0; }
    // R, N, then the gears.
    else if x > 440.0 { row = trim.gauge.y + 1.0; }
    let inset = clamp(uv.y, 0.01, 0.99);
    let scale = vec2(1.0, 0.25);
    return textureSampleGrad(dials, dial_sampler, vec2(uv.x, (row % 4.0 + inset) * 0.25), 4 + i32(row / 4.0), dx * scale, dy * scale).rgb;
}
