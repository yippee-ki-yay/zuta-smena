// The city's vehicles, all in one material. A corner carries its colour and
// the number of its surface; everything that differs between two cars of a
// kind lies in `cars`. Ported from src/fleet.ts and src/driver/surface.ts.
import bevy_pbr::prepass::io::{Vertex, FragmentOutput, decompress_vertex};
import bevy_pbr::deferred::functions::deferred_gbuffer_from_pbr_input;
import bevy_pbr::render::mesh_functions::{get_world_from_local, get_previous_world_from_local, mesh_normal_local_to_world, get_tag};
import bevy_pbr::render::mesh_bindings::mesh;
import bevy_pbr::render::mesh_view_bindings::view;
import bevy_pbr::render::view_transformations::position_world_to_clip;
import bevy_pbr::render::pbr_types::pbr_input_new;
@if(MOTION_VECTOR_PREPASS) import bevy_pbr::render::pbr_prepass_functions::calculate_motion_vector;
import super::fleet_types::{Weather, Car, unlit_state};
import super::gloss::{around, lacquer};

@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<uniform> weather: Weather;
/// Plates, displays, lamps and cabins, see tools/bake-fleet.mts.
@group(constants::MATERIAL_BIND_GROUP) @binding(1) var atlas: texture_2d<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(2) var atlas_sampler: sampler;
/// Slope in RG, roughness in B, hollows in A: lacquer, vinyl, seat, skin, metal, glass, prism, rain drops.
@group(constants::MATERIAL_BIND_GROUP) @binding(3) var coats: texture_2d_array<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(4) var coat_sampler: sampler;
@group(constants::MATERIAL_BIND_GROUP) @binding(5) var<storage, read> cars: array<Car>;

struct Between {
    @builtin(position) position: vec4<f32>,
    @location(0) world_position: vec4<f32>,
    @location(1) previous_world_position: vec4<f32>,
    @location(2) world_normal: vec3<f32>,
    /// Where on the model this is, wheels unturned, and its normal there.
    @location(3) local: vec3<f32>,
    @location(4) local_normal: vec3<f32>,
    @location(5) color: vec3<f32>,
    /// Place in the atlas, x below 0 for none. For glass the place in the pane.
    @location(6) panel: vec2<f32>,
    /// From this point to the eye, in the car's own directions.
    @location(7) eye: vec3<f32>,
    /// Roughness, metalness, glow, and the indicator's share of a lens.
    @location(8) finish: vec4<f32>,
    /// Surface, slot in `cars`, instance.
    @location(9) @interpolate(flat) ids: vec3<u32>,
}

fn panel(tile: vec4<f32>, uv: vec2<f32>) -> vec2<f32> {
    return (tile.xy + 2.0 + uv * (tile.zw - 4.0)) / vec2(2048.0, 1024.0);
}
fn modulo(a: f32, b: f32) -> f32 { return a - b * floor(a / b); }
fn linear(c: vec3<f32>) -> vec3<f32> {
    return select(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, c <= vec3(0.04045));
}

@vertex
fn vertex(packed: Vertex) -> Between {
    var out: Between;
    let v = decompress_vertex(packed, packed.instance_index);
    let slot = get_tag(packed.instance_index);
    let car = cars[slot];
    let code = u32(v.color.a * 255.0 + 0.5);
    let surface = code & 127u;
    let turns = code > 127u;
    let night = weather.night;
    let state = car.lamp.x;
    let lamps = select(weather.lamps, 0.0, state < 0.0);
    let beam = select(lamps, 2.6, state > 1.5);
    let id = car.lamp.y;
    let variant = modulo(id, 4.0);
    // Eight displays in a row. The one at the back shows only the number.
    let display = vec2(256.0 * modulo(car.board, 8.0), 320.0 + 32.0 * floor(car.board / 8.0));
    let uv = vec2(v.uv.x, 1.0 - v.uv.y);

    var color = linear(v.color.rgb);
    var rough = 0.667;
    var metal = 0.012;
    var glow = 0.0;
    var signal = 0.0;
    var place = vec2(-1.0);
    // Rims are brighter than tyres.
    if turns && color.g > 0.083 { rough = 0.34; metal = 0.72; }
    switch surface {
        case 1u: {
            // Shade on lower sills and a slightly different coat per car.
            color *= car.paint.rgb * mix(0.65, 1.0, smoothstep(0.14, 0.86, v.position.y));
            rough = 0.176 + 0.012 * variant; metal = 0.238;
        }
        case 2u: { rough = 0.093; metal = 0.021; glow = 0.18 * night; }
        case 3u: { rough = 0.182; metal = 0.806; }
        case 4u: {
            color = mix(color, vec3(0.94, 0.022, 0.008), 0.62);
            rough = 0.184; metal = 0.028;
            glow = select(0.06 + 0.88 * lamps, 4.4, state > -0.5 && modulo(state, 2.0) > 0.5);
            place = panel(vec4(640.0, 448.0, 256.0, 128.0), uv);
        }
        case 5u: {
            rough = 0.155; metal = 0.047; glow = 0.04 + 5.2 * beam;
            place = panel(vec4(384.0, 448.0, 256.0, 128.0), uv);
        }
        case 6u, 7u: {
            let row = select(8.0 + floor(modulo(id, 32.0) / 16.0), floor(id / 16.0), surface == 6u);
            place = panel(vec4(modulo(id, 16.0) * 128.0, row * 32.0, 128.0, 32.0), uv);
            rough = 0.356; metal = 0.054; glow = 0.18 * lamps;
        }
        case 8u: { place = panel(vec4(1792.0, 416.0, 256.0, 32.0), uv); glow = 0.77 * lamps; }
        case 9u: { place = panel(vec4(display, 256.0, 32.0), uv); glow = 0.88; }
        case 10u: { place = panel(vec4(display, 48.0, 32.0), uv); glow = 0.88; }
        case 11u: { place = panel(vec4(1024.0 + 160.0 * variant, 416.0, 158.0, 32.0), uv); }
        case 12u: { glow = 0.55 * lamps; }
        case 13u: { rough = 0.183; metal = 0.036; glow = select(0.5 + 1.9 * lamps, 0.0, state < 0.0); }
        case 14u: { place = panel(vec4(256.0, 448.0, 128.0, 128.0), uv); }
        case 15u: { place = panel(vec4(0.0, 448.0, 256.0, 128.0), uv); }
        case 16u: { rough = 0.093; metal = 0.021; place = panel(vec4(384.0 * variant, 576.0, 384.0, 320.0), uv); glow = 0.77 * lamps; }
        case 17u: { rough = 0.093; metal = 0.021; place = panel(vec4(1536.0, 576.0, 176.0, 320.0), uv); glow = 0.56 * lamps; }
        case 18u: { place = panel(vec4(512.0 * variant, 896.0, 512.0, 128.0), uv); }
        case 19u, 20u, 21u, 22u: {
            place = uv;
            // Slightly darker glass behind the front doors.
            let dark = surface == 20u || surface == 22u;
            rough = 0.094; metal = 0.012;
            glow = night * select(0.29, 0.19, dark);
            color *= select(0.94, 0.69, dark);
        }
        case 40u, 43u: {
            // A round lamp.
            place = panel(vec4(1714.0, 778.0, 116.0, 116.0), uv);
            rough = 0.16; metal = 0.091;
            glow = 0.072 + select(0.04 * lamps, 5.1 * beam, surface == 40u);
        }
        case 41u: { rough = 0.185; metal = 0.038; }
        case 42u: { rough = 0.067; metal = 0.903; glow = 0.018; }
        default: {
            if surface >= 23u && surface <= 35u {
                let n = f32(surface - 23u);
                let at = select(vec2(1836.0, 776.0 + 40.0 * (n - 10.0)), vec2(1712.0 + 168.0 * modulo(n, 2.0), 576.0 + 40.0 * floor(n * 0.5)), n < 10.0);
                place = panel(vec4(at, 168.0, 40.0), uv);
                rough = 0.168; metal = 0.685; glow = 0.10 + 0.24 * night;
            }
        }
    }
    // The inner part of the brake lamp stays lit while indicating. Front and
    // rear lenses run in opposite directions.
    if car.lamp.z * v.position.x > 0.0 {
        if (surface == 4u && abs(v.position.x) > 0.25) || surface == 5u {
            signal = select(uv.x, 1.0 - uv.x, (v.position.x < 0.0) == (surface == 4u));
        }
        if surface == 12u || surface == 41u {
            color = vec3(1.0, 0.15, 0.002);
            glow = 4.0;
        }
    }

    // Wheels: the place in the atlas holds their axle.
    var at = v.position;
    var was = v.position;
    var normal = v.normal;
    if turns {
        let now = mat2x2(car.spin.x, -car.spin.y, car.spin.y, car.spin.x);
        let before = mat2x2(car.spin.z, -car.spin.w, car.spin.w, car.spin.z);
        at = vec3(at.x, now * (at.yz - v.uv) + v.uv);
        was = vec3(was.x, before * (was.yz - v.uv) + v.uv);
        normal = vec3(normal.x, now * normal.yz);
    }
    let world = get_world_from_local(packed.instance_index);
    out.world_position = world * vec4(at, 1.0);
    out.previous_world_position = get_previous_world_from_local(packed.instance_index) * vec4(was, 1.0);
    out.position = position_world_to_clip(out.world_position.xyz);
    out.world_normal = mesh_normal_local_to_world(normal, packed.instance_index);
    out.local = v.position;
    out.local_normal = v.normal;
    out.eye = (view.world_position - world[3].xyz) * mat3x3(world[0].xyz, world[1].xyz, world[2].xyz) - v.position;
    out.color = color;
    out.panel = place;
    out.finish = vec4(rough, metal, glow, signal);
    out.ids = vec3(surface, slot, packed.instance_index);
    return out;
}

/// How much of the sky a glossy surface can mirror along r, seen from p in the
/// car's own directions: houses stand on both sides of a street, and the road
/// is darker than the sky's own idea of ground. The engine only knows an open sky.
fn street(p: vec3<f32>, r: vec3<f32>, along: f32, blur: f32) -> f32 {
    let side = max(abs(r.x), 0.02);
    // Where the ray meets the row of houses, 13 m from the lane.
    let t = 13.0 / side;
    let high = p.y + r.y * t;
    let on = along + r.z * t;
    // Houses 18 m wide. They end where the ray runs up or down the street.
    let plot = on / 18.0;
    let k = floor(plot) + 57.0 * step(0.0, r.x);
    let height = 13.0 + 11.0 * fract(sin(k * 12.9898) * 43758.547);
    let soft = 0.4 + blur * t;
    let far = smoothstep(70.0, 190.0, abs(r.z) * t);
    // Rows of windows, as long as they are wide enough to be told apart.
    let panes = step(0.42, fract(on / 3.1)) * step(0.38, fract(high / 3.3)) * (1.0 - smoothstep(0.5, 1.6, soft));
    let house = 0.26 + 0.24 * panes;
    let sky = max(smoothstep(height - soft, height + soft, high), far);
    let up = mix(house, 1.0, sky);
    return mix(0.22, up, smoothstep(-0.03, 0.03, r.y));
}

/// One look at a finish, along the side of the model that faces most this way.
fn coat(layer: i32, scale: f32, p: vec3<f32>, dx: vec3<f32>, dy: vec3<f32>, n: vec3<f32>, slope: ptr<function, vec3<f32>>) -> vec2<f32> {
    let a = abs(n);
    if a.y > a.x && a.y > a.z {
        let t = textureSampleGrad(coats, coat_sampler, p.xz * scale, layer, dx.xz * scale, dy.xz * scale);
        *slope = vec3(t.x * 2.0 - 1.0, 0.0, t.y * 2.0 - 1.0);
        return t.zw;
    } else if a.x > a.z {
        let t = textureSampleGrad(coats, coat_sampler, p.zy * scale, layer, dx.zy * scale, dy.zy * scale);
        *slope = vec3(0.0, t.y * 2.0 - 1.0, t.x * 2.0 - 1.0);
        return t.zw;
    }
    let t = textureSampleGrad(coats, coat_sampler, p.xy * scale, layer, dx.xy * scale, dy.xy * scale);
    *slope = vec3(t.xy * 2.0 - 1.0, 0.0);
    return t.zw;
}

/// What is seen through a pane: seats a little way in, and the driver.
/// The view ray meets two flat pictures behind the glass, so they move
/// against each other as one drives by.
fn cabin(in: Between, car: Car, lod: f32, wires: f32) -> vec3<f32> {
    let surface = in.ids.x;
    let eye = normalize(in.eye);
    let side = surface > 20u;
    let rear = surface == 20u;
    var ray = vec2(select(select(eye.x, -eye.x, rear), -eye.z, side), eye.y);
    ray /= max(0.59, select(abs(eye.z), abs(eye.x), side));
    let seat = f32(surface - 19u);
    var point = in.panel;
    if side { point.x = 0.5 + (in.local.z - select(0.97, 0.04, seat < 2.5)) * 0.90; }
    let inner = clamp(point + vec2(select(0.4, 0.39, side), 0.45) * ray, vec2(0.0), vec2(1.0));
    let cell = vec2(898.0 + 256.0 * seat, 450.0) + inner * vec2(252.0, 124.0);
    var seen = textureSampleLevel(atlas, atlas_sampler, cell / vec2(2048.0, 1024.0), lod).rgb;
    // Nobody sits in a parked car.
    if !unlit_state(car.lamp.x) {
        let offset = in.local - vec3(-0.37, car.paint.w, -0.043);
        let right = normalize(vec3(eye.z, 0.0, -eye.x));
        let up = cross(eye, right);
        var d = vec2(0.5 + dot(offset, right) * 2.09, 0.30 - dot(offset, up) * 1.42);
        let profile = abs(eye.x) > abs(eye.z);
        if profile && eye.x > 0.0 { d.x = 1.0 - d.x; }
        let pix = vec2(select(1922.0, 1986.0, profile), 450.0) + clamp(d, vec2(0.0), vec2(1.0)) * vec2(60.0, 124.0);
        let who = textureSampleLevel(atlas, atlas_sampler, pix / vec2(2048.0, 1024.0), min(lod, 3.0));
        let clothes = mix(vec3(0.81, 0.96, 1.05), vec3(1.19, 0.9, 0.73), modulo(car.lamp.y, 4.0) / 3.0);
        let inside = (1.0 - smoothstep(0.45, 0.5, abs(d.x - 0.5))) * step(0.0, dot(offset, eye));
        let hidden = 0.91 - 0.67 * smoothstep(-0.32, 0.72, max(eye.x, eye.z));
        seen = mix(seen, who.rgb * clothes, who.a * inside * hidden);
    }
    if rear {
        // Heating wires.
        let wire = abs(fract(in.panel.y * 10.0) - 0.5);
        seen *= 1.0 - 0.20 * (1.0 - smoothstep(0.0, 0.10 + wires, wire)) * (1.0 - smoothstep(0.2, 0.5, wires));
    }
    return seen;
}

@fragment
fn fragment(in: Between) -> FragmentOutput {
    let car = cars[in.ids.y];
    let surface = in.ids.x;
    let to_eye = view.world_position - in.world_position.xyz;
    let far = length(to_eye);
    let panel_dx = dpdx(in.panel);
    let panel_dy = dpdy(in.panel);
    let local_dx = dpdx(in.local);
    let local_dy = dpdy(in.local);

    var color = in.color;
    var rough = in.finish.x;
    var metal = in.finish.y;
    var glow = in.finish.z;
    var painted = surface == 1u;
    let glass = rough < 0.15 && metal < 0.1;
    if surface >= 19u && surface <= 22u {
        let step = max(length(panel_dx * vec2(252.0, 124.0)), length(panel_dy * vec2(252.0, 124.0)));
        color *= cabin(in, car, log2(max(step, 1.0)), 10.0 * (abs(panel_dx.y) + abs(panel_dy.y)));
    } else if in.panel.x >= 0.0 {
        let label = textureSampleGrad(atlas, atlas_sampler, in.panel, panel_dx, panel_dy);
        if surface >= 23u && surface <= 35u {
            // Between the letters of a badge one sees what it is mounted on:
            // black grille in front, paint behind. Cutting holes instead would
            // make the chip shade every hidden part of every car.
            let solid = smoothstep(0.25, 0.5, label.a);
            let under = select(car.paint.rgb, vec3(0.012), in.local.z < -1.5);
            color = mix(under, color * label.rgb, solid);
            glow *= solid;
            painted = solid < 0.5;
        } else {
            color *= label.rgb;
        }
    }
    var emissive = color * glow;
    let signal = smoothstep(0.59, 0.625, in.finish.w);
    let amber = vec3(1.0, 0.135, 0.002);
    color = mix(color, amber, signal);
    emissive = mix(emissive, amber * 3.88, signal);

    // Orange peel in the paint, grain in rubber, ribs in lamps, drops of rain.
    var n = normalize(in.world_normal);
    if far < 34.0 {
        let near = 1.0 - smoothstep(22.0, 34.0, far);
        // Layer, repeats a metre, slope and roughness, as in surface.ts.
        var grade = vec4(1.0, 5.6, 0.081, 0.38);
        if rough < 0.15 { grade = vec4(5.0, 1.8, 0.009, 0.086); }
        else if metal > 0.59 { grade = vec4(4.0, 5.0, 0.061, 0.42); }
        else if surface == 1u { grade = vec4(0.0, 3.4, 0.018, 0.19); }
        else if surface == 4u || surface == 5u { grade = vec4(6.0, 6.25, 0.225, 0.19); }
        var slope: vec3<f32>;
        let grain = coat(i32(grade.x), grade.y, in.local, local_dx, local_dy, in.local_normal, &slope);
        slope *= grade.z;
        color *= 1.0 + near * (grain.y - 0.5) * min(0.33, grade.z * 1.8);
        var vary = (grain.x - 0.5) * grade.w;
        if weather.rain > 0.001 {
            var bead: vec3<f32>;
            let drops = coat(7, 5.38, in.local, local_dx, local_dy, in.local_normal, &bead).y * weather.rain;
            slope += bead * 0.28 * weather.rain;
            vary -= 0.21 * drops + 0.035 * weather.rain;
        }
        rough = clamp(rough + vary * near, 0.061, 1.0);
        slope *= near;
        let lie = normalize(in.local_normal);
        var push = slope - lie * dot(slope, lie);
        push *= inverseSqrt(1.0 + 3.0 * dot(push, push));
        let world = get_world_from_local(in.ids.z);
        n = normalize(n + mat3x3(world[0].xyz, world[1].xyz, world[2].xyz) * push);
    }

    var pbr = pbr_input_new();
    let v = to_eye / far;
    // Past the edge a surface would mirror the whole sky.
    let facing = dot(n, v);
    if facing < 0.06 { n = normalize(n + v * (0.06 - facing)); }
    pbr.flags = mesh[in.ids.z].flags;
    pbr.frag_coord = in.position;
    pbr.world_position = in.world_position;
    pbr.world_normal = n;
    pbr.N = n;
    pbr.V = v;
    pbr.material.base_color = vec4(max(color, vec3(0.0)), 1.0);
    pbr.material.emissive = vec4(emissive, 0.0);
    pbr.material.metallic = metal;
    var mirrored = 1.0;
    var rises = 0.0;
    if painted || glass {
        let world = get_world_from_local(in.ids.z);
        let axes = mat3x3(world[0].xyz, world[1].xyz, world[2].xyz);
        let r = reflect(-v, n);
        rises = max(smoothstep(0.1, 0.3, r.y), smoothstep(0.55, 0.85, n.y));
        mirrored = street(in.local, r * axes, dot(in.world_position.xyz, axes[2]), 0.0025 * far);
    }
    if painted {
        // Lacquer over metallic paint. Near by, the paint mirrors what is on the
        // screen. That search costs by the pixel and finds only specks of
        // the trees overhead, so further off, and on bonnets and roofs, the paint
        // is too rough for it and the lacquer mirrors the sky.
        pbr.material.clearcoat = mirrored;
        pbr.material.clearcoat_perceptual_roughness = clamp(rough * 0.3, 0.034, 0.2);
        pbr.material.reflectance = vec3(mix(0.3, 0.85, mirrored));
        // The colours of the street on top: sky, houses, lamps passing by.
        let axes = get_world_from_local(in.ids.z);
        let turn = mat3x3(axes[0].xyz, axes[1].xyz, axes[2].xyz);
        let seen = around(weather.sheen, reflect(-v, n) * turn, dot(in.world_position.xyz, turn[2]), 0.02 + 0.0025 * far);
        pbr.material.emissive += vec4(seen * lacquer(dot(n, v)) * (1.0 - smoothstep(60.0, 140.0, far)), 0.0);
        rough = mix(rough, 0.6, max(rises, smoothstep(26.0, 44.0, far)));
    } else if glass {
        pbr.material.reflectance = vec3(mix(0.45, 1.0, mirrored));
    }
    pbr.material.perceptual_roughness = clamp(rough, 0.05, 1.0);

    var out: FragmentOutput;
    out.deferred = deferred_gbuffer_from_pbr_input(pbr);
    out.deferred_lighting_pass_id = pbr.material.deferred_lighting_pass_id;
    @if(NORMAL_PREPASS)
    out.normal = vec4(n * 0.5 + 0.5, 1.0);
    @if(MOTION_VECTOR_PREPASS)
    out.motion_vector = calculate_motion_vector(in.world_position, in.previous_world_position);
    return out;
}
