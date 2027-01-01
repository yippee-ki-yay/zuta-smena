// Landmarks and trees. Port of src/landmarks/lighting.ts and the leaf material
// in src/novi/trees-mesh.ts. Names in backticks are the GLSL ones.
//
// What the renderer has to put in for a landmark:
//   sites            two for each number: the `origin` of its file, and siteCode(id) of
//                    lighting.ts: scheme + 32 * basin, + 128 * where its panes start
//   tag              number of the site + 65536 * finish, 0 to 19
// and for its glass (finish 1), which has no uv of its own:
//   tex              windowData x and y, the place inside the pane
//   colour alpha     windowData z, 0 where glass is not a single pane
//   uv_b.x           windowData w as a byte, 0 to 255
//   uv_b.y           number of the pane, see rooms.rs
import bevy_pbr::render::mesh_view_bindings::view;
import super::common::{
    Surface, settings, sites, repeat_sampler, clamp_sampler, finishes, local_map,
    SCAN_CRACKED, seconds, finish_at, scan, modulo
};
import super::window::{Behind, Lamps, Pane, pane, to_wall, home, office, shop, hall, casement, glaze};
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

/// Glass that is lit as one: towers, a mall, a station hall. Alpha 0 says that
/// this is none of it. The caller applies night.
fn lit_whole(p: Site, base: vec3<f32>) -> vec4<f32> {
    let n = p.normal;
    let y = p.local.y;
    let scheme = p.scheme;
    let horizontal = 1.0 - abs(n.y);
    let side = dot(p.local.xz, vec2(0.842, 0.539));
    let u = select(p.local.x, p.local.z, abs(n.x) > abs(n.z));
    // West 65: rooms light by the flat, spandrels stay dark. The red glass
    // of its mall is a screen, only the clear panes below it glow.
    if scheme > 8.5 && scheme < 10.5 {
        let mall = scheme == 10.0;
        let storey = (y - 5.2) / 3.72;
        if select(storey > 0.0 && fract(storey) < 0.27, base.r > base.b * 1.08, mall) { return vec4(0.0, 0.0, 0.0, 1.0); }
        let home = pattern(vec2(floor(u / select(4.26, 6.3, mall)), floor(storey)) + floor(n.xz * 3.0) * 7.1);
        var glow = 0.0;
        if mall || storey < 0.0 {
            glow = 0.55 + 0.45 * home;
        } else if storey < 38.0 {
            glow = step(0.74, home) * (0.42 + 0.5 * fract(home * 31.7));
        }
        let cool = select(step(0.8, fract(home * 17.3)), 0.12, mall);
        return vec4(mix(vec3(1.0, 0.58, 0.27), vec3(0.92, 0.9, 0.86), cool) * glow
            * (0.55 + 0.45 * clamp((base.r + base.g + base.b) * 2.0, 0.0, 1.0)), 1.0);
    }
    // Mercator's cobalt curved glazing encloses a shared concourse.
    // It follows the interior light strips instead of apartment rooms.
    if scheme == 7.0 && y > 4.4 {
        let stripe = 1.0 - smoothstep(0.036, 0.087, abs(fract((y - 0.18) / 3.47) - 0.94));
        let blue = 0.066 + 0.027 * cos(side * 0.31) + 0.089 * stripe;
        return vec4(vec3(0.21, 0.503, 1.0) * blue * horizontal, 1.0);
    }
    // The station hall is one bright room behind its green glass; the bluer
    // windows of the office wings light one by one.
    if scheme == 12.0 && base.b < base.g * 1.7 {
        return vec4(vec3(1.0, 0.79, 0.55) * (0.3 + 0.07 * sin(u * 0.9)) * horizontal * (1.0 - smoothstep(-2.0, 26.0, y)), 1.0);
    }
    return vec4(0.0);
}

/// Who is at home: brightness of the lamps in a room, and how cool they are.
fn occupied(p: Site, u: f32) -> vec2<f32> {
    let y = p.local.y;
    let scheme = p.scheme;
    let side = dot(p.local.xz, vec2(0.842, 0.539));
    let level = floor((y + 0.17) / 3.48);
    // Separate warm and cool interiors from the dark glazing of empty floors.
    let wing = p.bay.z;
    var floor_light = p.bay.w;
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
    return vec2(used, floor_light);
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
        let foot = floor(sites[2u * ((*s).tag & 65535u)].xz);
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
        look_in(s, p);
    }
}

/// A pane, and the room behind it.
fn look_in(s: ptr<function, Surface>, spot: Site) {
    var p = spot;
    let world_dx = (*s).world_dx;
    let world_dy = (*s).world_dy;
    let px = clamp(sqrt(length(world_dx) * length(world_dy)), 0.0003, 4.0);
    let away = p.world - view.world_position;
    let dist = max(length(away), 0.05);
    let base = (*s).color;
    let night = settings.night;
    // Coated and coloured glass keeps its colour.
    let peak = max(max(base.r, max(base.g, base.b)), 0.001);
    let tint = mix(vec3(1.0), base / peak, 0.75);
    let coat = base * smoothstep(0.03, 0.2, peak);
    let flat_ = vec2(p.normal.x, p.normal.z);
    if dot(flat_, flat_) < 0.6 {
        // Glass roofs show the sky and little else.
        (*s).rough = 0.16;
        (*s).metal = 0.074;
        (*s).color = base * 0.7;
        (*s).emissive += lit_whole(p, base).rgb * night * 2.4;
        return;
    }
    var n = normalize(vec3(p.normal.x, 0.0, p.normal.z));
    var g: Pane;
    if (*s).pane > 0.5 {
        g = pane(u32(floor(sites[2u * ((*s).tag & 65535u)].w / 128.0)) + u32((*s).pane) - 1u);
        // Flat, also where the wall bends.
        n = g.out;
    }
    var r = to_wall(n, away / dist);
    r.z = max(r.z, 0.02);
    let along = p.local.x * n.z - p.local.z * n.x;

    var q = vec2(0.0);
    var size = vec2(0.0);
    var kind = 0.0;
    var edge = 1.0;
    var hash = 0.0;
    var own_hash = 0.0;
    var alone = false;
    let plain = p.scheme > 2.5 && p.scheme < 6.5;
    if (*s).pane > 0.5 {
        let place = vec2(along, p.local.y) - g.at;
        q = vec2(along, p.local.y) - g.foot;
        size = g.window;
        kind = g.kind;
        hash = g.hash;
        own_hash = fract(g.hash + (g.at.x - g.foot.x) * 3.17 + (g.at.y - g.foot.y) * 1.31);
        if kind > 29.5 { own_hash = fract(hash + g.at.x * 3.17); }
        let rim = min(place, g.size - place);
        edge = min(rim.x, rim.y);
        alone = g.size.x > g.window.x - 0.02 && g.size.y > g.window.y - 0.02 && size.x > 0.8 && size.y > 1.0 && (kind == 0.0 || kind == 2.0);
    } else {
        // A wall of glass in one sheet: offices by the storey.
        let low = p.local.y < 4.2 && p.scheme < 2.5;
        let pitch = vec2(select(12.0, 6.4, low), 3.46);
        let cell = vec2(along, p.local.y + 0.27) / pitch;
        q = fract(cell) * pitch;
        size = pitch;
        kind = select(30.0, 1.0, low);
        hash = pattern(floor(cell) + floor(n.xz * 5.0) * 7.1 + floor(spot.local.xz * 0.001));
        own_hash = fract(hash + 0.37 * floor(along / 1.5));
    }
    if kind == 1.0 && plain { kind = 2.0; }
    p.bay.z = max(hash, 0.004);
    p.bay.w = pattern(vec2(hash * 91.7, 3.0));
    var whole = vec4(0.0);
    var light = vec2(0.0);
    if night > 0.01 {
        whole = lit_whole(p, base);
        light = occupied(p, along);
    }
    let tone = mix(vec3(1.0, 0.6, 0.28), vec3(0.78, 0.88, 1.0), smoothstep(0.62, 0.95, light.y));
    let lamps = Lamps(light.x * night, tone);
    var seen: Behind;
    if kind > 30.5 { seen = Behind(vec3(0.03), vec3(0.0)); }
    else if kind > 29.5 { seen = office(vec2(along, q.y + select(0.0, 0.85, size.y < 2.4)), max(size.y + select(0.0, 0.85, size.y < 2.4), 2.6), r, hash, own_hash, lamps, px, dist); }
    else if kind > 2.5 || kind == 1.0 { seen = shop(q, size, r, hash, kind - 3.0, lamps, px, dist); }
    else if kind == 2.0 { seen = hall(q, size, r, hash, lamps, px, dist); }
    else { seen = home(q, size, r, hash, lamps, select(0.0, 0.2, (*s).pane > 0.5), px, dist); }
    if whole.a > 0.5 { seen.own = whole.rgb * night * 2.4; }
    seen.lit += coat * 0.5;
    glaze(s, n, seen, tint, edge, vec2(p.world.x * n.z - p.world.z * n.x, max(p.local.y, 0.5)), own_hash, select(0.045, 0.014, kind > 29.5), px);
    if alone {
        // All frames of a house are painted alike.
        let paint = pattern(floor((p.world - p.local).xz) * 0.37);
        let wood = casement(q, size, px);
        let coat = select(select(vec3(0.58, 0.56, 0.5), vec3(0.11, 0.07, 0.045), paint > 0.55), vec3(0.16, 0.17, 0.17), paint > 0.8);
        (*s).color = mix((*s).color, coat, wood);
        (*s).emissive *= 1.0 - wood;
    }
}

fn shade_landmark(s: ptr<function, Surface>) {
    let night = settings.night;
    let number = 2u * ((*s).tag & 65535u);
    let site = sites[number];
    // A whole number. Adding a half to round it would spoil the large ones.
    let code = site.w;
    var p: Site;
    p.world = (*s).world;
    p.local = (*s).world - site.xyz;
    p.normal = (*s).normal;
    p.bay = vec4((*s).tex, (*s).alpha, (*s).kind / 255.0);
    p.kind = f32((*s).tag >> 16u);
    p.scheme = modulo(code, 32.0);
    p.basin = floor(modulo(code, 128.0) / 32.0);
    let plane = sites[number + 1u];
    p.age = plane.w / 7.0;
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
