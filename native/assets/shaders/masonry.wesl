// Opaque parts of houses from close by: render, stone, brick, paint and wood,
// with the weather on them. Everything is laid out in metres on the wall and
// fades out before it gets smaller than a pixel.
//
// Pictures come from tools/masonry.mts, the last four layers of `finishes`.
// Edges and materials come from src/marks.rs:
//   s.edge   place across a rectangle and up it, 0 to 1, 0.5 at a seam. For
//            bent walls a radius or a way along them, see `wall_of`
//   s.made   1 painted metal, 2 wood, 0 neither. Of things that shine: 1 a flat
//            lamp, 2 a round one, 3 a bulb
//   s.dry, s.inside, s.bent
import bevy_pbr::render::mesh_view_bindings::view;
import super::common::{Surface, settings, finishes, repeat_sampler, modulo, room_seed};

/// 1.6 m: slopes, tone, hairline cracks.
const RENDER: i32 = 20;
/// 7 m: blotches, runs of water, lost plaster, repairs. Each spread evenly.
const WEATHER: i32 = 21;
/// 1.1 m: slopes, dust, scratches.
const PAINT: i32 = 22;
/// Sixteen tags: line, outline.
const TAGS: i32 = 23;

/// Reflections in the picture start below this roughness, see sky.rs. Dark boards
/// showed them as black blotches, and whole wet fronts would pay for them.
const DULL: f32 = 0.59;

/// A place on a wall in metres, and the two ways along it.
struct Wall {
    at: vec2<f32>,
    dx: vec2<f32>,
    dy: vec2<f32>,
    across: vec3<f32>,
    up: vec3<f32>,
    /// Metres to a pixel.
    px: f32,
    /// Metres above the pavement, large where nobody knows.
    high: f32,
    /// 0 looked after, 1 falling apart.
    age: f32,
    /// How far rain, soot and damp get to it.
    open: f32,
    /// Plaster cracks and gets mended. Stone, brick and anything round do not.
    coat: f32,
}

/// Metres to the edges of the rectangle a pixel lies on.
struct Rim {
    /// Left and right, foot and head.
    sides: vec2<f32>,
    ends: vec2<f32>,
    near: f32,
    /// Which way the nearest edge is.
    toward: vec3<f32>,
}

fn sheet(layer: i32, w: Wall, scale: vec2<f32>, shift: vec2<f32>) -> vec4<f32> {
    return textureSampleGrad(finishes, repeat_sampler, w.at * scale + shift, layer, w.dx * scale, w.dy * scale);
}

/// Lay a wall out along the axis it faces.
fn wall_of(s: ptr<function, Surface>, local: vec3<f32>, high: f32, age: f32) -> Wall {
    let n = (*s).normal;
    var w: Wall;
    if abs(n.y) > 0.62 {
        w.at = local.xz;
        w.dx = (*s).world_dx.xz;
        w.dy = (*s).world_dy.xz;
        w.across = vec3(1.0, 0.0, 0.0);
        w.up = vec3(0.0, 0.0, 1.0);
    } else {
        // Walls at any angle keep their true length.
        var along = vec3(n.z, 0.0, -n.x) * inverseSqrt(max(1.0 - n.y * n.y, 0.1));
        var x = dot(along, local);
        if (*s).bent {
            let reach = (*s).edge.x;
            if reach >= 0.0 {
                // Round a column by its radius, the same way down both sides, so
                // that the two ends meet without a seam.
                let turn = atan2(n.x, n.z);
                x = reach * abs(turn);
                if turn < 0.0 { along = -along; }
            } else {
                x = -1.0 - reach;
            }
        }
        w.at = vec2(x, local.y);
        w.dx = vec2(dot(along, (*s).world_dx), (*s).world_dx.y);
        w.dy = vec2(dot(along, (*s).world_dy), (*s).world_dy.y);
        w.across = along;
        w.up = vec3(0.0, 1.0, 0.0);
    }
    w.px = sqrt(max(max(dot(w.dx, w.dx), dot(w.dy, w.dy)), 1e-12));
    w.high = high;
    w.age = age;
    w.open = select(1.0, 0.0, (*s).dry);
    w.coat = select(1.0, 0.0, (*s).bent);
    if (*s).inside {
        // Nobody sprays it, and no damp climbs it.
        w.high = 9.0;
        w.age = min(age, 0.15);
    }
    return w;
}

/// The way a number from the mesh grows over the surface, per metre.
fn climb(s: ptr<function, Surface>, x: f32, y: f32) -> vec3<f32> {
    let n = (*s).normal;
    let p = (*s).world_dx;
    let q = (*s).world_dy;
    let area = dot(n, cross(p, q));
    if abs(area) < 1e-16 { return vec3(0.0); }
    return (cross(q, n) * x + cross(n, p) * y) / area;
}

fn rim(s: ptr<function, Surface>) -> Rim {
    var r = Rim(vec2(9.0), vec2(9.0), 9.0, vec3(0.0));
    if (*s).bent { return r; }
    let e = (*s).edge;
    let g = climb(s, (*s).edge_dx.x, (*s).edge_dy.x);
    let h = climb(s, (*s).edge_dx.y, (*s).edge_dy.y);
    let a = length(g);
    let b = length(h);
    if a > 1e-4 {
        r.sides = vec2(e.x, 1.0 - e.x) / a;
        r.near = min(r.sides.x, r.sides.y);
        r.toward = g / a * sign(r.sides.x - r.sides.y);
    }
    if b > 1e-4 {
        r.ends = vec2(e.y, 1.0 - e.y) / b;
        if h.y < 0.0 { r.ends = r.ends.yx; }
        let c = min(r.ends.x, r.ends.y);
        if c < r.near {
            r.near = c;
            r.toward = h / b * sign(r.ends.x - r.ends.y) * select(1.0, -1.0, h.y < 0.0);
        }
    }
    return r;
}

/// Tilt the surface by a slope along the wall.
fn bend(s: ptr<function, Surface>, lean: vec3<f32>) {
    let n = (*s).normal;
    // Tile houses are drawn from both sides.
    let side = select(-1.0, 1.0, dot(n, view.world_position - (*s).world) >= 0.0);
    (*s).normal = normalize(n + lean * side);
}

/// Edges are worn round, and painted ones show it.
fn round_off(s: ptr<function, Surface>, w: Wall, r: Rim, size: f32) {
    // Small pieces keep a flat middle.
    let wide = min(r.sides.x + r.sides.y, r.ends.x + r.ends.y);
    let radius = min(size, wide * 0.24);
    let seen = 1.0 - smoothstep(0.45 * radius, 1.5 * radius, w.px);
    if seen <= 0.0 || r.near > radius { return; }
    let t = 1.0 - clamp(r.near / max(radius, 1e-4), 0.0, 1.0);
    bend(s, r.toward * (t * t * 0.85 * seen));
}

/// Fired brick, 25 by 7.7 cm with its joint. Colour, and a slope in XY.
struct Brick {
    color: vec3<f32>,
    slope: vec2<f32>,
}
fn bricks(at: vec2<f32>, px: f32) -> Brick {
    let size = vec2(0.25, 0.077);
    let row = floor(at.y / size.y);
    let q = vec2(at.x + 0.125 * modulo(row, 2.0), at.y);
    let id = floor(q / size);
    let p = q - (id + 0.5) * size;
    let d = size * 0.5 - abs(p);
    let dice = room_seed(id);
    let joint = 1.0 - smoothstep(0.004, 0.008 + px, min(d.x, d.y));
    let seen = 1.0 - smoothstep(0.012, 0.04, px);
    var b: Brick;
    let clay = mix(vec3(0.2, 0.075, 0.045), vec3(0.36, 0.165, 0.1), mix(0.5, dice.x, seen)) * (1.0 - 0.3 * seen * step(0.86, dice.y));
    b.color = mix(clay, vec3(0.33, 0.3, 0.26) * 0.8, mix(0.2, joint, seen) * 0.85);
    b.slope = sign(p) * (1.0 - smoothstep(vec2(0.004), vec2(0.014), d)) * 0.5 * (1.0 - smoothstep(0.003, 0.012, px)) + (dice.yz - 0.5) * 0.1 * seen;
    return b;
}

/// Weather on an opaque wall. `paint` is its whole colour and `cover` the share of
/// the pixel that is wall at all.
fn weathered(s: ptr<function, Surface>, w: Wall, r: Rim, cover: f32, paint: ptr<function, vec3<f32>>, rough: ptr<function, f32>) {
    let n = (*s).normal;
    let level = smoothstep(0.35, 0.8, n.y);
    let upright = 1.0 - smoothstep(0.3, 0.7, abs(n.y));
    let under = smoothstep(0.3, 0.7, -n.y);
    let age = w.age;
    // Letters, handles and thin strips gather no runs and lose no plaster.
    let size = min(r.sides.x + r.sides.y, r.ends.x + r.ends.y);
    let big = smoothstep(0.3, 0.7, size);
    let plain = settings.plain > 0.5;
    var broad = vec4(0.5, 0.45, 0.55, 0.0);
    if !plain { broad = sheet(WEATHER, w, vec2(0.029, 0.033), vec2(0.37, 0.11)); }
    // From over the roofs only the large stains are left.
    var here = vec4(0.5, 0.44, 0.5, 0.05);
    if w.px < 0.25 { here = mix(sheet(WEATHER, w, vec2(0.137), vec2(0.0)), here, smoothstep(0.15, 0.25, w.px)); }
    // From close by the grain takes over from the clouds.
    let blot = (mix(broad.r, here.r, 0.45) - 0.5) * mix(0.65, 1.0, smoothstep(0.003, 0.025, w.px));
    var color = *paint;
    // Slow changes of tone, a little warmer where it is lighter.
    color *= 1.0 + blot * (vec3(0.3, 0.27, 0.22) * (0.35 + 0.8 * age));

    // Somebody mended it once, and never found the same paint again.
    let mend = w.coat * upright * here.a * smoothstep(0.42, 0.5, broad.b) * (0.25 + 0.75 * age);
    color *= mix(vec3(1.0), mix(vec3(0.8, 0.81, 0.82), vec3(1.16, 1.14, 1.09), step(0.74, here.a)), mend);

    // Water drags soot down, most of it from ledges and sills.
    let run = smoothstep(0.34, 0.85, here.g);
    let drip = 1.0 - smoothstep(0.0, 1.5, r.ends.y);
    let tail = 1.0 - smoothstep(0.02, 0.24 + 0.9 * here.g, r.ends.y);
    // Shops wipe their white boards, and low bands gather less.
    let white = smoothstep(0.4, 0.65, dot(*paint, vec3(0.3, 0.6, 0.1)));
    let wiped = (1.0 - 0.65 * white) * smoothstep(0.3, 1.5, size);
    let soot = (0.15 + 0.85 * w.open) * upright * age * wiped * (0.26 * run * smoothstep(0.3, 0.85, broad.b) + 0.5 * run * drip + 0.24 * tail);
    color *= 1.0 - clamp(soot, 0.0, 0.7) * vec3(0.62, 0.66, 0.7);
    // Steps and ledges: dirt in the middle of the stone, rubbed clean at its edge.
    let rubbed = 1.0 - smoothstep(0.02, 0.09, r.near);
    color *= 1.0 - level * (0.26 + 0.55 * here.r * (1.0 - 0.6 * rubbed) - 0.12 * rubbed) * (0.45 + 0.6 * age);
    color *= 1.0 - under * 0.16 * smoothstep(0.5, 0.9, here.b) * age;

    // Damp climbs out of the ground and leaves a pale line of salt.
    let reach = 0.24 + age * (0.25 + 0.75 * broad.r) * (0.5 + here.r);
    let damp = upright * (1.0 - smoothstep(reach - 0.22, reach, w.high));
    let salt = upright * smoothstep(reach - 0.16, reach - 0.02, w.high) * (1.0 - smoothstep(reach, reach + 0.2, w.high));
    color *= 1.0 - damp * (0.16 + 0.2 * age) * vec3(0.9, 0.96, 1.06);
    color *= 1.0 + 0.13 * salt * age;
    color *= 1.0 - upright * (1.0 - smoothstep(0.02, 0.42, w.high)) * vec3(0.24, 0.26, 0.3);

    var grain = 0.0;
    var lean = vec2(0.0);
    var bare = 0.0;
    if w.px < 0.03 {
        let skin = sheet(RENDER, w, vec2(0.625), vec2(0.0));
        let near = 1.0 - smoothstep(0.01, 0.03, w.px);
        lean = (skin.rg * 255.0 - 128.0) / 127.0 * (0.9 + 0.7 * age) * near;
        grain = (skin.b - 0.515) * near;
        if w.px < 0.005 && !plain {
            // The same grain once more, finer and turned, for a nose at the wall.
            let close = 1.0 - smoothstep(0.0022, 0.005, w.px);
            let turned = mat2x2(1.64, 1.12, -1.12, 1.64);
            let fine = textureSampleGrad(finishes, repeat_sampler, turned * w.at, RENDER, turned * w.dx, turned * w.dy);
            lean += transpose(turned) * ((fine.rg * 255.0 - 128.0) / 127.0) * 0.34 * close;
            grain += (fine.b - 0.515) * 0.55 * close;
        }
        let crack = w.coat * skin.a * near * upright * big * (1.0 - 0.7 * white) * smoothstep(0.5, 0.72, 0.5 * broad.g + 0.5 * here.r + 0.2 * age - 0.12);
        color *= 1.0 - 0.55 * crack * (0.3 + 0.7 * age);
    }
    color *= 1.0 + grain * 1.15;

    // Plaster falls off old houses at the foot and at the corners first.
    let corner = 1.0 - smoothstep(0.0, 0.11, min(r.sides.x, r.sides.y));
    let foot = 1.0 - smoothstep(0.1, 1.3, w.high);
    let hold = 1.21 - 0.25 * age - 0.16 * foot * smoothstep(0.4, 0.8, broad.b) - 0.3 * corner * smoothstep(0.45, 0.8, here.b);
    let loss = here.b * 0.93 + 0.07 * broad.r + grain * 0.12;
    // Dark pieces are stone, paint or the back of a shop, not plaster.
    let loose = w.coat * upright * smoothstep(0.7, 1.1, size) * (1.0 - white) * step(0.55, age) * smoothstep(0.06, 0.1, dot(*paint, vec3(0.3, 0.6, 0.1)));
    bare = loose * smoothstep(hold, hold + 0.006 + w.px * 0.6, loss);
    if bare > 0.0 {
        let b = bricks(w.at, w.px);
        // The coat is a finger thick, so the brick by its rim lies in shade.
        let deep = smoothstep(hold, hold + 0.045, loss);
        color = mix(color, b.color * (0.5 + 0.5 * deep) * (1.0 + grain), bare);
        lean = mix(lean, b.slope, bare);
    }
    let rind = loose * smoothstep(hold - 0.02, hold, loss) * (1.0 - bare);
    color *= 1.0 + 0.16 * rind;
    (*rough) = clamp(*rough + (0.05 - 0.1 * here.r) * cover + bare * 0.1, 0.1, 0.98);

    // Rain: what water runs over turns dark, what hangs over stays dry.
    let rain = settings.rain * w.open;
    if rain > 0.0 {
        let splash = upright * (1.0 - smoothstep(0.1, 0.55 + 0.5 * here.r, w.high));
        let wet = rain * (1.0 - under) * clamp(level + splash + upright * (0.16 + 0.75 * run * (0.35 + 0.65 * drip) + 0.4 * tail), 0.0, 1.0);
        color *= 1.0 - 0.42 * wet * cover;
        (*rough) = mix(*rough, DULL, wet * 0.75 * cover);
    }
    bend(s, (w.across * lean.x + w.up * lean.y) * cover);
    *paint = mix(*paint, color, cover);
}

/// Painted metal and plastic: dust on top, chips at the edges, a dull shine.
fn painted(s: ptr<function, Surface>, w: Wall, r: Rim) {
    let skin = sheet(PAINT, w, vec2(0.9), vec2(0.0));
    let near = 1.0 - smoothstep(0.004, 0.016, w.px);
    let n = (*s).normal;
    var color = (*s).color;
    // Black paint still sends back some light.
    color = max(color, vec3(0.008));
    let light = dot(color, vec3(0.21, 0.72, 0.07));
    let ledge = (1.0 - smoothstep(0.0, 0.05, r.ends.x)) * step(0.1, r.ends.x + r.ends.y);
    let dust = clamp(0.03 * skin.b + 0.5 * smoothstep(0.4, 0.9, n.y) + 0.14 * ledge, 0.0, 0.6) * (0.5 + 0.5 * w.age);
    color = mix(color, color * 0.6 + vec3(0.075, 0.07, 0.062), dust * 0.6);
    let chip = near * max(skin.a * 0.8, (1.0 - smoothstep(0.001, 0.006, r.near)) * smoothstep(0.62, 0.8, skin.b)) * (0.15 + 0.5 * w.age);
    color = mix(color, mix(vec3(0.15, 0.14, 0.13) + color, vec3(0.1, 0.07, 0.05), smoothstep(0.1, 0.5, light)), chip * 0.7);
    color *= 1.0 + 0.1 * (skin.b - 0.5);
    let lean = (skin.rg * 255.0 - 128.0) / 127.0;
    bend(s, (w.across * lean.x + w.up * lean.y) * 0.7 * near);
    let under = smoothstep(0.2, 0.7, -n.y);
    let wet = settings.rain * w.open * (1.0 - under);
    (*s).color = color * (1.0 - 0.12 * wet);
    (*s).rough = clamp(0.62 + 0.05 * skin.b + 0.25 * dust + 0.2 * chip - 0.1 * wet, DULL, 0.9);
    (*s).slope = vec2(0.0);
    // Nothing tells the sky from the balcony above, so the shine stays low.
    (*s).shine = 0.72;
}

/// Varnished doors and frames, the grain along their longer side.
fn wooden(s: ptr<function, Surface>, w: Wall, r: Rim) {
    let size = vec2(r.sides.x + r.sides.y, r.ends.x + r.ends.y);
    let lying = size.x > size.y * 1.6;
    var grid = w;
    if lying {
        grid.at = w.at.yx;
        grid.dx = w.dx.yx;
        grid.dy = w.dy.yx;
    }
    // Long runs of water make a fair grain when squeezed.
    let grain = sheet(WEATHER, grid, vec2(1.3, 0.17), vec2(0.0)).g;
    let skin = sheet(PAINT, grid, vec2(0.9), vec2(0.31, 0.0));
    let near = 1.0 - smoothstep(0.005, 0.02, w.px);
    var color = (*s).color * (1.0 + 0.55 * (grain - 0.44) * near) * (0.94 + 0.12 * skin.b);
    // Sun and boots take the varnish off low down.
    let worn = (0.25 + 0.75 * w.age) * (0.45 * (1.0 - smoothstep(0.05, 0.9, w.high)) * skin.b + skin.a * near * 0.6);
    color = mix(color, vec3(0.17, 0.14, 0.11), clamp(worn, 0.0, 0.6));
    let wet = settings.rain * w.open;
    (*s).color = color * (1.0 - 0.15 * wet);
    (*s).rough = clamp(0.64 + 0.3 * worn + 0.16 * (grain - 0.4) - 0.1 * wet, DULL, 0.9);
    (*s).slope = vec2(0.0);
    (*s).shine = 0.75;
}

/// Dressed blocks: a groove between them, soft edges, each its own tone and tilt.
fn blocks(s: ptr<function, Surface>, w: Wall, q: vec2<f32>, size: vec2<f32>, bond: f32, mortar: f32, groove: f32) {
    let row = floor(q.y / size.y);
    let p = vec2(q.x + bond * size.x * modulo(row, 2.0), q.y);
    let id = floor(p / size);
    let c = p - (id + 0.5) * size;
    let d = size * 0.5 - abs(c);
    let seen = 1.0 - smoothstep(groove * 0.5, groove * 2.2, w.px);
    let far = 1.0 - smoothstep(size.y * 0.25, size.y * 0.8, w.px);
    let dice = room_seed(id + 17.0);
    let chip = smoothstep(0.7, 0.95, sheet(RENDER, w, vec2(0.9), vec2(0.0)).b + 0.25) * 0.012 * w.age;
    let near = min(d.x, d.y) - chip;
    let joint = 1.0 - smoothstep(mortar * 0.5, mortar * 0.5 + 0.003 + w.px, near);
    (*s).color *= 1.0 + far * (dice.x - 0.5) * 0.2;
    (*s).color *= 1.0 - 0.42 * joint * seen;
    // The shoulder of a block, and no two of them quite in one plane.
    let fall = (1.0 - smoothstep(vec2(mortar * 0.5), vec2(mortar * 0.5 + groove), d)) * sign(c) * 0.55 * (1.0 - joint) * seen;
    let lean = fall + (dice.yz - 0.5) * 0.045 * far;
    bend(s, w.across * lean.x + w.up * lean.y);
    (*s).rough = clamp((*s).rough + 0.1 * joint * seen + (dice.y - 0.5) * 0.1 * far, 0.1, 0.98);
}

/// Concrete as it came out of the boards, with the holes of the ties.
fn board_marked(s: ptr<function, Surface>, w: Wall) {
    let board = w.at / vec2(0.145, 2.4);
    let id = vec2(floor(board.x), floor(board.y + 0.5 * modulo(floor(board.x / 8.0), 2.0)));
    let dice = room_seed(id + 5.0);
    let seen = 1.0 - smoothstep(0.02, 0.08, w.px);
    let close = 1.0 - smoothstep(0.003, 0.012, w.px);
    let c = fract(board.x) - 0.5;
    (*s).color *= 1.0 + 0.13 * (dice.x - 0.5) * seen - 0.16 * smoothstep(0.46, 0.49, abs(c)) * close;
    let panel = w.at / vec2(1.16, 1.2);
    let edge = (0.5 - abs(fract(panel) - 0.5)) * vec2(1.16, 1.2);
    (*s).color *= 1.0 - 0.3 * (1.0 - smoothstep(0.004, 0.009 + w.px, min(edge.x, edge.y))) * (1.0 - smoothstep(0.01, 0.03, w.px));
    let hole = length((fract(panel + 0.5) - 0.5) * vec2(1.16, 1.2) - vec2(0.29 * sign(fract(panel.x + 0.5) - 0.5), 0.0));
    (*s).color *= 1.0 - 0.6 * (1.0 - smoothstep(0.011, 0.014 + w.px, hole)) * (1.0 - smoothstep(0.006, 0.016, w.px));
    bend(s, w.across * (dice.y - 0.5) * 0.06 * seen + w.across * sign(c) * smoothstep(0.44, 0.5, abs(c)) * 0.2 * close);
}

/// Spray paint. A tag is at most 1.7 m wide and stands clear of the edges. Every
/// third one was rolled over. `house` is any number that is the same for one
/// house: sixteen places in a row along its wall have sixteen drawings.
fn sprayed(s: ptr<function, Surface>, w: Wall, r: Rim, house: f32, share: f32, foot: f32, size: f32, paint: ptr<function, vec3<f32>>, cover: f32) {
    if w.high > 2.6 || w.high < 0.2 || w.up.y < 0.5 || (*s).inside || (*s).bent { return; }
    // Nobody sprays a shop's coloured boards.
    let most = max((*paint).r, max((*paint).g, (*paint).b));
    if min((*paint).r, min((*paint).g, (*paint).b)) < 0.3 * most || most < 0.05 { return; }
    let pitch = 3.4;
    // The surface may be tilted by its grain already, the wall is not.
    let n = vec3(-w.across.z, 0.0, w.across.x);
    let slot = floor(w.at.x / pitch);
    // Nothing here may change along a wall, or two tags could come out alike.
    let wall = modulo(house * 7.0 + floor(n.x * 2.0 + 0.53) * 3.0 + floor(n.z * 2.0 + 0.53) * 6.0, 97.0);
    let dice = room_seed(vec2(slot, wall));
    if dice.x > share { return; }
    let wide = size * (0.68 + 0.32 * dice.y);
    let middle = (slot + 0.5) * pitch + (dice.z - 0.5) * 1.5;
    // The same answer for the whole tag: how far its middle is from the edges.
    let off = middle - w.at.x;
    let turned = select(-1.0, 1.0, dot(climb(s, (*s).edge_dx.x, (*s).edge_dy.x), w.across) >= 0.0);
    let room = vec2(r.sides.x + off * turned, r.sides.y - off * turned);
    if min(room.x, room.y) < wide * 0.55 { return; }
    let low = foot * (1.0 + 0.6 * fract(dice.x * 91.7));
    let q = vec2(w.at.x - middle, w.high - low) / wide + vec2(0.5, 0.3);
    if min(q.x, q.y) < 0.01 || max(q.x, q.y) > 0.99 { return; }
    if fract(dice.y * 37.1) < 0.34 {
        // Rolled over with what was left in the tin.
        let d = max(abs(q.x - 0.5) * 1.1, abs(q.y - 0.5) * 1.7) + 0.05 * sin(q.y * 31.0 + dice.z * 9.0);
        (*paint) = mix((*paint), vec3(dot((*paint), vec3(0.3, 0.6, 0.1))) * vec3(1.2, 1.18, 1.1), cover * 0.75 * (1.0 - smoothstep(0.43, 0.455, d)));
        return;
    }
    // Neighbours differ: the slot itself picks the drawing.
    let which = modulo(slot * 5.0 + wall, 16.0);
    let cell = vec2(modulo(which, 4.0), floor(which / 4.0));
    let st = (cell + q) / 4.0;
    let scale = 0.25 / wide;
    let ink = textureSampleGrad(finishes, repeat_sampler, st, TAGS, w.dx * scale, w.dy * scale).rg;
    var spray = vec3(0.022, 0.022, 0.028);
    let tin = fract(dice.z * 53.3);
    if tin > 0.84 { spray = vec3(0.34, 0.035, 0.03); }
    else if tin > 0.7 { spray = vec3(0.035, 0.09, 0.3); }
    else if tin > 0.58 { spray = vec3(0.05, 0.05, 0.05) + 0.42; }
    (*paint) = mix((*paint), vec3(0.02), cover * ink.g * 0.8);
    (*paint) = mix((*paint), select(spray, vec3(0.5, 0.52, 0.55), ink.g > 0.5 && tin < 0.58), cover * smoothstep(0.3, 0.7, ink.r) * 0.86);
}

/// A lamp rather than a glowing shape: a metal frame round milky glass with a
/// bulb behind. Gives back how brightly the face shines, 0 to 1 and a bit.
fn lantern(s: ptr<function, Surface>, r: Rim, px: f32) -> f32 {
    let n = (*s).normal;
    if (*s).made > 2.5 {
        // A bulb is brightest where it faces us, and darker towards its rim.
        let facing = max(dot(n, normalize(view.world_position - (*s).world)), 0.0);
        return 0.3 + 1.05 * facing * facing;
    }
    // A lid on top, and the metal round a flat one.
    if n.y > 0.7 || (*s).dry { return 0.0; }
    let size = vec2(r.sides.x + r.sides.y, r.ends.x + r.ends.y);
    let small = min(size.x, size.y);
    let bar = clamp(small * 0.1, 0.008, 0.022);
    var q = vec2(r.sides.x / size.x, r.ends.x / size.y) - 0.5;
    var near = r.near;
    if (*s).made > 1.5 { near = (0.47 - length(q)) * small; }
    else { q.y -= 0.02; }
    let frame = 1.0 - smoothstep(bar, bar + 0.002 + px, near);
    let bulb = exp(-dot(q, q) * 9.0);
    return mix(0.42 + 0.95 * bulb, 0.0, frame * (1.0 - smoothstep(0.02, 0.06, px)));
}
