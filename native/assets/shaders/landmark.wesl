// Landmarks and trees. Port of src/landmarks/lighting.ts and the leaf material
// in src/novi/trees-mesh.ts. Names in backticks are the GLSL ones.
//
// What the renderer has to put in for a landmark:
//   sites            by number: the `origin` of its file, and siteCode(id) of
//                    lighting.ts: scheme + 32 * basin
//   tag              number of the site + 65536 * finish, 0 to 19
// and for its glass (finish 1), which has no uv of its own:
//   tex              windowData x and y, the place inside the pane
//   colour alpha     windowData z, 0 where glass is not a single pane
//   uv_b.x           windowData w as a byte, 0 to 255
import bevy_pbr::render::mesh_view_bindings::view;
import super::common::{
    Surface, settings, sites, repeat_sampler, clamp_sampler, facade_color, finishes, local_map,
    SCAN_CRACKED, seconds, finish_at, scan, modulo
};
import super::masonry::{wall_of, rim, round_off, weathered, painted, wooden, blocks, board_marked, sprayed, lantern};

struct Site {
    /// `modelLocal`, metres from the foot of the site. Sites are not turned.
    local: vec3<f32>,
    /// `modelWorld` and `modelNorm`.
    world: vec3<f32>,
    normal: vec3<f32>,
    /// `bay`: place inside a pane, occupancy, colour temperature.
    bay: vec4<f32>,
    /// `finishKind`.
    kind: f32,
    /// How the site is lit, see blockType in lighting.ts.
    scheme: f32,
    /// 1 a pool, 2 a pool with lamps under water.
    basin: f32,
    /// 0 looked after, 1 falling apart.
    age: f32,
    /// Metres above the pavement, which falls along the front.
    high: f32,
}

// A decorrelated cell hash avoids repeated horizontal stripes.
fn pattern(xy: vec2<f32>) -> f32 {
    var a = fract(xy.xyx * vec3(0.1031, 0.1030, 0.0973));
    a += dot(a, a.yzx + 33.33);
    return fract((a.x + a.y) * a.z);
}

/// The picture of a finish, as light.
fn picture(kind: f32, st: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>) -> vec3<f32> {
    let c = textureSampleGrad(finishes, repeat_sampler, st, i32(kind), dx, dy).rgb;
    // The array holds plain bytes. Foliage and shelves are photographs in sRGB.
    if kind == 15.0 || kind == 16.0 {
        return select(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, c <= vec3(0.04045));
    }
    return c;
}

// Project through the pane to the first side, ceiling or back wall of a
// shallow room. Its reveal darkens as the taxi passes. Ground floor shops
// have their own display cases and stay independent of this approximation.
fn room_light(p: Site) -> f32 {
    if abs(p.normal.y) > 0.35 || p.local.y < 3.45 || p.scheme == 10.0 { return 1.0; }
    var eye = view.world_position - p.world;
    let range = length(eye);
    if range > 148.0 { return 1.0; }
    eye /= max(range, 0.01);
    let axis = normalize(vec3(p.normal.z, 0.0, -p.normal.x));
    let pitch = vec2(select(3.82, 4.9, p.scheme == 2.0), 3.46);
    let panel = vec2(dot(axis, p.local), p.local.y + 0.27) / pitch;
    let d = -vec2(dot(axis, eye), eye.y) / pitch;
    let gap = mix(fract(panel), 1.0 - fract(panel), step(vec2(0.0), d));
    let hit = gap / max(abs(d), vec2(0.0001));
    let far_wall = 3.2 / max(0.04, dot(p.normal, eye));
    let depth = min(min(hit.x, hit.y), far_wall);
    let inner = fract(panel) + d * depth;
    let back = smoothstep(0.97, 1.0, depth / far_wall);
    var light = mix(0.67, 1.11, back) + 0.18 * clamp(inner.y, 0.0, 1.0);
    light *= 0.82 + 0.24 * pattern(floor(panel));
    return mix(light, 1.0, smoothstep(72.0, 148.0, range));
}

// Reuse the out-of-focus rooms behind the glass of existing displays. Only
// low-frequency luminance survives, so no shop signs appear in apartments.
// Projecting toward the rear wall gives a little parallax while driving by.
fn room_depth(opening: vec2<f32>, ray: vec3<f32>, n: vec3<f32>, choice: f32) -> f32 {
    let across = vec2(dot(ray.xz, vec2(n.z, -n.x)), ray.y);
    let inside = opening + 0.39 * across / max(1.0, abs(dot(ray, n)));
    let border = min(inside, 1.0 - inside);
    let back = smoothstep(-0.04, 0.1, min(border.x, border.y));
    let panel = clamp(inside, vec2(0.0), vec2(1.0));
    // Crop the wide display to the narrower aperture, with a different
    // offset per room. Nearby windows can share a photo without tiling it.
    var x = 0.595 * panel.x + 0.405 * fract(choice * 7.249);
    if choice > 0.5 { x = 1.0 - x; }
    let crop = vec2(x, panel.y);
    // Offices, living areas and bars, cropped inside their window frames.
    var st = vec2(0.563, 0.058) + crop * vec2(0.291, 0.156);
    var layer = 6i;
    var tint = 9.4;
    if choice < 0.34 {
        st = vec2(0.219, 0.788) + crop * vec2(0.123, 0.17);
        layer = 4i;
        tint = 3.8;
    } else if choice < 0.65 {
        st = vec2(0.063, 0.791) + crop * vec2(0.278, 0.174);
        layer = 5i;
        tint = 5.3;
    }
    let mip = 2.72 + 2.85 * smoothstep(19.0, 93.0, length(ray));
    let furniture = textureSampleLevel(facade_color, repeat_sampler, st, layer, mip).rgb;
    let luminance = dot(furniture, vec3(0.25, 0.63, 0.12));
    return mix(0.56 + 0.13 * crop.y, clamp(0.31 + tint * 0.83 * luminance, 0.36, 1.54), back);
}

/// `architectural` for glass: the rooms behind it. The caller applies night.
fn lit_rooms(p: Site, base: vec3<f32>) -> vec3<f32> {
    let n = p.normal;
    let y = p.local.y;
    let scheme = p.scheme;
    let bay = p.bay;
    let horizontal = 1.0 - abs(n.y);
    let side = dot(p.local.xz, vec2(0.842, 0.539));
    let u = select(p.local.x, p.local.z, abs(n.x) > abs(n.z));
    let level = floor((y + 0.17) / 3.48);
    // West 65: rooms light by the flat, spandrels stay dark. The red glass
    // of its mall is a screen, only the clear panes below it glow.
    if scheme > 8.5 && scheme < 10.5 {
        let mall = scheme == 10.0;
        let storey = (y - 5.2) / 3.72;
        if select(storey > 0.0 && fract(storey) < 0.27, base.r > base.b * 1.08, mall) { return vec3(0.0); }
        let home = pattern(vec2(floor(u / select(4.26, 6.3, mall)), floor(storey)) + floor(n.xz * 3.0) * 7.1);
        var glow = 0.0;
        if mall || storey < 0.0 {
            glow = 0.55 + 0.45 * home;
        } else if storey < 38.0 {
            glow = step(0.74, home) * (0.42 + 0.5 * fract(home * 31.7));
        }
        let cool = select(step(0.8, fract(home * 17.3)), 0.12, mall);
        return mix(vec3(1.0, 0.58, 0.27), vec3(0.92, 0.9, 0.86), cool) * glow
            * (0.55 + 0.45 * clamp((base.r + base.g + base.b) * 2.0, 0.0, 1.0));
    }
    // Mercator's cobalt curved glazing encloses a shared concourse.
    // It follows the interior light strips instead of apartment rooms.
    if scheme == 7.0 && y > 4.4 {
        let stripe = 1.0 - smoothstep(0.036, 0.087, abs(fract((y - 0.18) / 3.47) - 0.94));
        let blue = 0.066 + 0.027 * cos(side * 0.31) + 0.089 * stripe;
        return vec3(0.21, 0.503, 1.0) * blue * horizontal;
    }
    // The station hall is one bright room behind its green glass; the bluer
    // windows of the office wings light one by one.
    if scheme == 12.0 && base.b < base.g * 1.7 {
        return vec3(1.0, 0.79, 0.55) * (0.3 + 0.07 * sin(u * 0.9)) * horizontal * (1.0 - smoothstep(-2.0, 26.0, y));
    }
    // Separate warm and cool interiors from the dark glazing of empty floors.
    let block = floor((p.world - p.local).xz * 0.001) * 29.77;
    var wing = bay.z;
    var floor_light = bay.w;
    var place = bay.xy;
    if !(bay.z > 0.0) {
        wing = pattern(vec2(floor(u / 4.0), level) + block);
        floor_light = pattern(vec2(level, ceil(p.world.z * 0.002)));
        place = fract(vec2(u / 4.0, (y + 0.27) / 3.46));
    }
    // `activeWindow`
    var used = smoothstep(0.46, 0.86, wing);
    if scheme == 8.0 && y > 5.0 {
        let office = pattern(vec2(level, floor(side / 19.0)));
        used = 0.055 + 0.52 * mix(used, office, 0.46);
        floor_light = 0.58 + 0.32 * floor_light;
    }
    if scheme == 2.0 { used *= 0.22 + smoothstep(0.22, 0.83, floor_light) * 0.78; }
    if scheme == 4.0 {
        used = 0.26 + 0.47 * smoothstep(0.48, 0.61, pattern(vec2(floor((u + 1.35) / 5.0), floor((y - 4.0) / 5.7))));
    }
    if scheme == 11.0 && y < 4.4 { used = 0.62 + 0.38 * used; }
    if scheme < 1.5 { used = mix(0.12 + used * 0.36, used, smoothstep(3.32, 4.36, y)); }
    var bands = 0.42 + 0.19 * smoothstep(0.14, 0.89, place.y) + 0.2 * smoothstep(0.69, 0.72, place.y);
    // A narrow curtain on one jamb and a dark sill add depth without
    // needing a separate interior texture or a light per apartment.
    if bay.z > 0.0 {
        let curtain = mix(place.x, 1.0 - place.x, step(0.5, wing));
        let shade_width = 0.08 + 0.27 * fract(floor_light * 7.37);
        bands *= 0.59 + 0.41 * smoothstep(shade_width - 0.012, shade_width + 0.016, curtain);
        bands *= 0.51 + 0.49 * smoothstep(0.03, 0.138, place.y);
    }
    if used > 0.002 && bay.z > 0.0 && scheme != 4.0 && scheme != 7.0 && y > 2.48 {
        let ray = p.world - view.world_position;
        let opening = 0.14 + place * 0.72;
        let depth = room_depth(opening, ray, n, fract(floor_light * 4.119));
        bands *= mix(1.0, depth, 0.71 * smoothstep(2.48, 4.6, y));
    }
    let lamp = mix(vec3(1.0, 0.504, 0.203), vec3(0.71, 0.847, 1.0), smoothstep(0.52, 0.95, floor_light));
    let glass = clamp((base.r + base.g + base.b) * 2.34 + 0.17, 0.23, 1.0);
    let unlit = vec3(0.005, 0.009, 0.016) * smoothstep(2.5, 5.0, y) * (1.0 - used);
    return lamp * bands * used * glass * (0.34 + 0.78 * horizontal) + unlit;
}

/// `architectural` for walls: floodlights and cornice lamps, night included.
fn floodlight(p: Site, base: vec3<f32>) -> vec3<f32> {
    let night = settings.night;
    // Stock behind a shop window is lit from inside.
    if p.kind == 16.0 { return base * (night * vec3(1.0, 0.84, 0.6) * 1.05); }
    let n = p.normal;
    let y = p.local.y;
    let scheme = p.scheme;
    let horizontal = 1.0 - abs(n.y);
    let side = dot(p.local.xz, vec2(0.842, 0.539));
    let down = clamp(-n.y, 0.0, 1.0);
    var tone = vec3(1.0, 0.678, 0.402);
    var lamp = 0.0;
    if scheme == 4.0 {
        // The main portico and wing colonnades use different spacings.
        let plan = vec2(dot(p.local.xz, vec2(0.7342, 0.6789)), dot(p.local.xz, vec2(-0.6789, 0.7342)));
        let a = abs(plan.x);
        let across = select(a, plan.y, abs(dot(n.xz, vec2(0.7342, 0.6789))) > 0.77);
        let arch = abs(fract((across - 12.05) / 4.83 + 0.5) - 0.5);
        let beam = exp(-arch * arch * max(3.0, 41.0 - y * 2.35));
        let source = 1.0 / (1.0 + max(0.0, y - 3.4) * 0.132);
        lamp = (0.24 + beam * 1.91) * source * (0.23 + 0.77 * horizontal) * smoothstep(1.0, 4.2, y);
        if plan.y > 30.0 && a < 12.4 {
            lamp = (0.77 + 0.7 * max(0.0, dot(n, normalize(vec3(-0.57, -0.52, 0.71))))) * (0.61 + 0.55 * source);
        }
        lamp += 0.33 * down;
        tone = vec3(1.0, 0.766, 0.546);
        if y > 16.3 {
            lamp += 0.43 + 0.86 * max(0.0, dot(n, normalize(vec3(-0.95, 0.08, -0.52))));
            tone = mix(tone, vec3(0.58, 0.887, 1.26), smoothstep(19.0, 32.0, y));
        }
        if plan.y > 40.0 && y < 5.0 { lamp += 0.19; }
    } else if scheme == 2.0 {
        lamp = 0.067 + 0.21 * max(0.0, -n.y);
        tone = vec3(0.482, 0.626, 0.98);
    } else if scheme == 3.0 {
        lamp = 0.22 + 0.57 * max(0.0, dot(n, normalize(vec3(-0.75, -0.52, 0.56))));
        tone = select(vec3(1.0, 0.75, 0.478), vec3(0.53, 0.804, 1.0), y < 1.1);
    } else if scheme == 6.0 {
        lamp = (0.67 + 1.72 * max(0.0, dot(n, normalize(vec3(0.82, -0.27, 0.53))))) * (1.0 + 0.92 * smoothstep(2.0, 6.0, y));
        tone = vec3(1.0, 0.739, 0.461);
    } else if scheme == 5.0 {
        lamp = 0.48 + 0.95 * max(0.0, dot(n, normalize(vec3(-0.74, -0.32, 0.48)))) + 0.24 * sin(side * 1.26);
        tone = mix(vec3(1.0, 0.86, 0.596), vec3(0.63, 0.92, 1.0), smoothstep(35.0, 61.0, y));
    } else if scheme == 1.0 || scheme == 7.0 {
        let t = abs(fract(side / 5.07) - 0.5);
        // Narrower and dimmer aloft than in the GLSL: separate cones on a dark
        // wall, where the web game washes the whole house.
        let beam = exp(-t * t * max(11.0, 64.0 - y * 3.4));
        lamp = (0.05 + beam * 0.95) * (0.19 + 0.8 * horizontal) / (1.0 + max(0.0, y - 4.0) * 0.17);
        lamp += 0.2 * down / (1.0 + max(0.0, y - 4.0) * 0.12) + 0.02;
    } else {
        lamp = 0.047 + 0.375 * (1.0 - smoothstep(2.0, 7.0, y));
    }
    return base * (night * tone * lamp);
}

/// `masonry`. `tint` is the vertex colour before the picture went over it.
fn dress_wall(s: ptr<function, Surface>, p: Site, tint: vec3<f32>) {
    let rain = settings.rain;
    let kind = p.kind;
    let r = rim(s);
    let w = wall_of(s, p.local, p.high, p.age);
    if kind < 9.5 {
        // Render, stone and brick, all in metres. One picture is 9.6 m wide.
        (*s).slope = vec2(0.0);
        if kind == 0.0 && (*s).made == 1.0 {
            round_off(s, w, r, 0.005);
            painted(s, w, r);
            return;
        }
        if kind == 0.0 && (*s).made == 2.0 {
            round_off(s, w, r, 0.006);
            wooden(s, w, r);
            return;
        }
        let q = (*s).tex * 9.6;
        var rough = 0.86;
        if kind == 2.0 { blocks(s, w, q, vec2(1.2, 0.6), 0.5, 0.008, 0.022); }
        else if kind == 9.0 { blocks(s, w, q, vec2(0.6), 0.0, 0.006, 0.01); }
        else if kind == 3.0 { blocks(s, w, q, vec2(0.3, 0.6), 0.5, 0.006, 0.01); }
        else if kind == 4.0 { blocks(s, w, q, vec2(1.2, 0.6), 0.5, 0.01, 0.014); }
        else if kind == 6.0 { blocks(s, w, q, vec2(0.3, 0.075), 0.5, 0.009, 0.006); }
        else if kind == 0.0 && p.age < 0.2 && p.local.y > -1.0 && abs(p.normal.y) < 0.3 && max(r.sides.x + r.sides.y, r.ends.x + r.ends.y) > 2.0 {
            let c = (*s).color;
            let high = max(c.r, max(c.g, c.b));
            // Grey and unpainted: bare concrete on the newer houses.
            if high - min(c.r, min(c.g, c.b)) < high * 0.14 && high < 0.42 { board_marked(s, w); }
        }
        if kind == 5.0 || kind == 7.0 { rough = 0.5; }
        else if kind == 2.0 || kind == 3.0 || kind == 9.0 { rough = 0.74; }
        var age = p.age;
        var coat = w;
        // Dressed stone keeps its face.
        if kind != 0.0 {
            coat.coat = 0.0;
            age = min(age * 0.8, 0.54);
        }
        if !(*s).inside { coat.age = age; }
        round_off(s, w, r, select(0.014, 0.01, kind != 0.0));
        var color = (*s).color;
        weathered(s, coat, r, 1.0, &color, &rough);
        let foot = floor(sites[(*s).tag & 65535u].xz);
        if kind == 0.0 { sprayed(s, w, r, modulo(foot.x + 3.0 * foot.y, 97.0), (0.02 + 0.09 * p.age) * step(0.2, p.age), 0.75, 1.7, &color, 1.0); }
        (*s).color = color;
        (*s).rough = rough;
        return;
    }
    let st = (*s).tex;
    let dx = (*s).tex_dx;
    let dy = (*s).tex_dy;
    let fw = abs(dx) + abs(dy);
    var color = (*s).color;
    let grit = finish_at(8, st * 2.1, dx * 2.1, dy * 2.1);
    var relief = grit.xy * 0.44;
    let exposure = rain * (0.17 + 0.83 * max(0.0, p.normal.y));
    // Ribs, tiles, boards and joints take their relief from the image itself.
    let texel = 0.7 / 512.0;
    let plant = picture(kind, st, dx, dy);
    let near = 1.0 - smoothstep(1.0, 3.4, max(fw.x, fw.y) * 512.0);
    // Only nearby surfaces pay for the two extra samples.
    if near > 0.02 {
        relief = relief * 0.5 + near * 1.15 * vec2(
            plant.g - picture(kind, st + vec2(texel, 0.0), dx, dy).g,
            plant.g - picture(kind, st + vec2(0.0, texel), dx, dy).g);
    }
    if kind == 16.0 { relief = vec2(0.0); }
    if kind == 18.0 {
        // The baked colour belongs to the petals. Leaves keep their own green.
        color = mix(vec3(0.13, 0.27, 0.07) * plant.g, tint * plant.r, smoothstep(0.3, 0.7, plant.b));
    }
    (*s).uv = st;
    (*s).slope = relief * (1.0 - 0.4 * exposure);
    var rough = clamp(grit.z * (1.0 - 0.45 * exposure), 0.16, 0.99);
    // Stock behind a shop window keeps the sheen of the pane.
    if kind == 16.0 { rough = 0.14; }
    else if kind == 10.0 { rough *= 0.74; }
    color *= 1.0 - 0.225 * exposure;
    if kind == 10.0 || kind == 12.0 || kind == 17.0 || kind == 11.0 {
        // Sheet, boards, tiles and awnings: dust and runs, but never brick.
        var coat = w;
        coat.age = min(p.age, 0.5);
        coat.high = 9.0;
        weathered(s, coat, r, 0.7, &color, &rough);
        round_off(s, w, r, 0.006);
    }
    (*s).color = color;
    (*s).rough = rough;
}

/// `glazing`: windows, curtain walls and the water of pools.
fn dress_glass(s: ptr<function, Surface>, p: Site, pool: bool) {
    // The face looks along one axis. Take the other two as coordinates.
    var st = p.local.zy;
    var dx = (*s).world_dx.zy;
    var dy = (*s).world_dy.zy;
    if abs(p.normal.y) > 0.6 {
        st = p.local.xz;
        dx = (*s).world_dx.xz;
        dy = (*s).world_dy.xz;
    } else if abs(p.normal.z) > 0.69 {
        st = p.local.xy;
        dx = (*s).world_dx.xy;
        dy = (*s).world_dy.xy;
    }
    (*s).uv = st;
    if pool {
        let time = seconds();
        let a = finish_at(15, st * 0.165 + time * vec2(0.06, -0.035), dx * 0.165, dy * 0.165);
        let b = finish_at(15, st.yx * 0.431 + time * vec2(-0.037, 0.057), dx.yx * 0.431, dy.yx * 0.431);
        (*s).slope = a.xy + b.yx * 0.54;
        (*s).rough = mix(a.z, b.z, 0.43);
        (*s).metal = 0.0;
        // Water reflects 2 percent, `specularColor` .02037.
        (*s).film = 1.0;
        if p.basin > 1.5 {
            // Bright wandering threads of light on a shallow floor.
            let w = st * 1.7 + vec2(a.x, b.y) * 2.6;
            let net = abs(sin(w.x + sin(w.y * 1.3 + time * 0.7))) * abs(sin(w.y * 1.1 + sin(w.x * 0.9 - time * 0.6)));
            (*s).color *= 0.93 + 0.62 * pow(max(1.0 - net, 0.0), 7.0)
                * (1.0 - smoothstep(25.0, 90.0, distance(view.world_position, p.world)));
        }
    } else {
        let ripple = finish_at(14, st * 0.22, dx * 0.22, dy * 0.22);
        (*s).slope = ripple.xy * 0.059;
        (*s).rough = clamp((*s).rough + (ripple.z - 0.44) * 0.19 - settings.rain * 0.026, 0.083, 0.31);
        (*s).color *= room_light(p);
    }
}

fn shade_landmark(s: ptr<function, Surface>) {
    let night = settings.night;
    let number = (*s).tag & 65535u;
    let site = sites[number];
    let code = floor(site.w + 0.5);
    var p: Site;
    p.world = (*s).world;
    p.local = (*s).world - site.xyz;
    p.normal = (*s).normal;
    p.bay = vec4((*s).tex, (*s).alpha, (*s).kind / 255.0);
    p.kind = f32((*s).tag >> 16u);
    p.scheme = modulo(code, 32.0);
    p.basin = modulo(floor(code / 32.0), 4.0);
    p.age = floor(code / 128.0) / 7.0;
    let plane = sites[number + arrayLength(&sites) / 2u];
    p.high = p.local.y - dot(plane.xyz, vec3(p.local.xz, 1.0));

    if p.kind == 8.0 {
        // `luminaire`. West 65's light lines and letters are only switched on after dark.
        (*s).rough = 0.36;
        let base = (*s).color;
        if (*s).made > 0.0 {
            let r = rim(s);
            let w = wall_of(s, p.local, 9.0, 0.3);
            let shine = lantern(s, r, w.px);
            (*s).color = mix(vec3(0.02, 0.02, 0.022), base * 0.55, min(shine, 1.0));
            (*s).emissive += base * shine * (0.2 + night * 2.3);
            return;
        }
        let dusk = p.scheme > 8.5 && !(p.scheme == 10.0 && p.local.y > 11.6);
        (*s).emissive += base * select(0.84 + night * 1.36, 0.12 + night * 2.1, dusk);
        let tint = max(max(base.r, base.g), base.b) - min(min(base.r, base.g), base.b);
        (*s).color = base * select(0.34, (1.0 - 0.66 * night) * (1.0 - 0.9 * smoothstep(0.12, 0.4, tint)), dusk);
        return;
    }
    if p.kind == 1.0 {
        (*s).rough = 0.196;
        (*s).metal = 0.074;
        let pool = p.basin > 0.5 && p.normal.y > 0.95 && p.local.y < 2.7;
        dress_glass(s, p, pool);
        let base = (*s).color;
        if night > 0.01 && !pool { (*s).emissive += lit_rooms(p, base) * night * 3.6; }
        if pool && p.basin > 1.5 { (*s).emissive += night * base * vec3(0.5, 0.62, 0.72); }
        return;
    }
    let tint = (*s).color;
    if p.kind == 0.0 {
        // Plain render: the grain comes later, its picture was mostly white.
        (*s).color = tint * 0.906;
    } else {
        (*s).color = tint * picture(p.kind, (*s).tex, (*s).tex_dx, (*s).tex_dy);
    }
    dress_wall(s, p, tint);
    if night > 0.01 { (*s).emissive += floodlight(p, (*s).color); }
}

/// Leaves (kind 0 and 2) and bark (kind 1) from one sheet. The vertex colour
/// arrives with the tint of the tree already on the leaves, not on the bark.
fn shade_tree(s: ptr<function, Surface>) {
    let bark = select(0.0, 1.0, (*s).kind == 1.0);
    let leaf = textureSampleGrad(local_map, clamp_sampler, (*s).tex, (*s).tex_dx, (*s).tex_dy);
    var alpha = leaf.a;
    // Mipmaps average a spray towards half clear. Without this gain a
    // distant crown would dissolve.
    let sheet = vec2(2048.0, 1536.0);
    let tx = (*s).tex_dx * sheet;
    let ty = (*s).tex_dy * sheet;
    let blur = max(max(dot(tx, tx), dot(ty, ty)), 1e-12);
    alpha *= 1.0 + max(0.0, 0.5 * log2(blur)) * 0.27;
    // A spray seen from its edge would smear into long streaks.
    let across = cross((*s).world_dx, (*s).world_dy);
    let plane = across * inverseSqrt(max(dot(across, across), 1e-30));
    let to_eye = normalize(view.world_position - (*s).world);
    alpha *= mix(smoothstep(0.18, 0.5, abs(dot(plane, to_eye))), 1.0, bark);
    if alpha < 0.45 { discard; }

    let rain = settings.rain;
    (*s).color *= leaf.rgb;
    if bark < 0.5 {
        // Every spray leans its own way out of the smooth crown.
        var n = (*s).normal;
        n = normalize(n + plane * sign(dot(plane, n) + 1e-6) * 0.75);
        // Leaves let the sun through. A spray lit from behind takes its light
        // from there, so what shades the sun shades this too.
        let sun = settings.sun;
        let toward = dot(n, sun);
        if toward < 0.0 && sun.y > 0.0 {
            n = normalize(n - sun * toward * 1.7);
            (*s).color *= mix(vec3(1.0), vec3(1.75, 1.5, 0.5), saturate(-toward * 1.6));
        }
        (*s).normal = n;
        // Less like lettuce: duller, with darker gaps between the leaves.
        let grey = dot((*s).color, vec3(0.21, 0.72, 0.07));
        (*s).color = mix(vec3(grey) * vec3(1.05, 1.0, 0.82), (*s).color, 0.72);
        let tone = dot(leaf.rgb, vec3(0.21, 0.72, 0.07));
        (*s).color *= 0.62 + 0.8 * smoothstep(0.02, 0.2, tone);
    }
    (*s).color *= 1.0 - rain * mix(0.1, 0.28, bark);
    (*s).rough = 0.8 * (1.0 - rain * 0.3);
    (*s).metal = 0.0;
    // The leaf keeps .42 of the usual reflection when dry and .8 when wet.
    // Reflectance is its square root, and `finish` goes no lower than .357.
    (*s).film = saturate((0.5 - 0.5 * sqrt(mix(0.42, 0.8, rain))) / 0.143);
    // The low value also takes the glare at grazing angles down with it.
    (*s).shine = 0.15;
}
