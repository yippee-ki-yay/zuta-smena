// Windows: what is behind the glass and what the glass mirrors. Nothing here
// is modelled. A ray goes on through the pane into a made-up room, and back
// from it into a made-up street. All glass looks through these functions, the
// landmarks' own panes and the panes in the photographs.
//
// A wall has its own directions: x to the right as seen from the street, y up,
// z into the house. Lengths are metres.
import bevy_pbr::render::mesh_view_bindings::view;
import super::common::{Surface, settings, facade_color, finishes, repeat_sampler, seconds, sites, finish_at};
import super::gloss::{chance, drift};

/// A pane of a landmark, written by `rooms.rs`.
struct Pane {
    /// Left and bottom of the pane on its wall, and its size.
    at: vec2<f32>,
    size: vec2<f32>,
    /// The same of the whole window, all panes together.
    foot: vec2<f32>,
    window: vec2<f32>,
    /// 0 a home, 1 a shop, 2 a hall, 3 and more a shop that sells `kind - 3`,
    /// 30 an office in a wall of glass, 31 glass with nothing behind it.
    kind: f32,
    hash: f32,
    /// Where the pane looks, level.
    out: vec3<f32>,
}
fn pane(number: u32) -> Pane {
    let a = sites[number * 3u];
    let b = sites[number * 3u + 1u];
    let c = sites[number * 3u + 2u];
    return Pane(a.xy, a.zw, b.xy, b.zw, floor(c.x), fract(c.x), vec3(c.y, 0.0, c.z));
}

/// What is seen behind the glass: what daylight falls on, as albedo, and what
/// shines by itself, in display units.
struct Behind {
    lit: vec3<f32>,
    own: vec3<f32>,
}
/// Somebody's lamps: how bright, 0 to 1, and their colour.
struct Lamps {
    bright: f32,
    tone: vec3<f32>,
}

fn seeds(h: f32) -> vec3<f32> { return fract(vec3(h * 7.13 + 0.17, h * 31.7 + 0.41, h * 113.9 + 0.73)); }
/// 1 between a and b, with edges w wide.
fn within(u: f32, a: f32, b: f32, w: f32) -> f32 {
    return saturate((u - a) / w + 0.5) * saturate((b - u) / w + 0.5);
}
fn block(p: vec2<f32>, a: vec2<f32>, b: vec2<f32>, w: f32) -> f32 {
    return within(p.x, a.x, b.x, w) * within(p.y, a.y, b.y, w);
}
/// From the world into the directions of a wall.
fn to_wall(n: vec3<f32>, d: vec3<f32>) -> vec3<f32> { return vec3(d.x * n.z - d.z * n.x, d.y, -dot(d, n)); }

// ---- the street in the glass -----------------------------------------------

/// The share that a double pane mirrors.
fn glance(facing: f32) -> f32 { return 0.13 + 0.77 * pow(1.0 - saturate(facing), 5.0); }

/// Sky, clouds and the sun.
fn heaven(at: vec2<f32>, r: vec3<f32>, sun: f32) -> vec3<f32> {
    let sheen = settings.sheen;
    let up = max(r.y, 0.0);
    let cloud = r.xz / (up + 0.22) * 1.5 + at * 0.01;
    let puff = smoothstep(1.0 - sheen.wall.w, 1.35 - sheen.wall.w, 0.65 * drift(cloud) + 0.35 * drift(cloud * 2.7));
    let sky = mix(mix(sheen.low.rgb, sheen.high.rgb, sqrt(up)), sheen.low.rgb * 1.12, puff * 0.75);
    // A blaze in a few windows, low in the evening.
    let gold = mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.93, 0.82), smoothstep(0.12, 0.5, settings.sun.y));
    let clear = (1.0 - settings.rain) * step(0.001, settings.sun.y);
    return sky + gold * clear * (34.0 * smoothstep(0.9990, 0.9998, sun) + 1.2 * smoothstep(0.97, 1.0, sun));
}

/// The far side of the street in a pane, seen along `r`, z away from the house.
/// `at`: place along the wall, and height above the street. `share` of it will
/// be seen: a lit room at night drowns what is fine in it.
fn street(at: vec2<f32>, r: vec3<f32>, sun: f32, px: f32, share: f32) -> vec3<f32> {
    let sheen = settings.sheen;
    let night = sheen.high.w;
    let t = 15.0 / max(r.z, 0.04);
    let high = at.y + r.y * t;
    let on = at.x + r.x * t;
    let wide = 0.35 + px * 1.5 + 0.012 * t;
    if px > 0.16 {
        // From afar a pane is one colour: sky above the roofs, houses below.
        let low = mix(sheen.wall.rgb * 0.75 + vec3(0.03, 0.02, 0.01) * night, sheen.low.rgb * 0.2, 0.2);
        return mix(low, mix(sheen.low.rgb, sheen.high.rgb, sqrt(max(r.y, 0.0))), smoothstep(10.0, 22.0, high));
    }
    let clear = max(1.0 - night, smoothstep(0.17, 0.24, share));
    let plot = floor(on / 17.0);
    let height = 11.0 + 10.0 * chance(vec2(plot, 3.0));
    let open = max(smoothstep(height - wide, height + wide, high), smoothstep(70.0, 190.0, abs(r.x) * t));
    var seen = vec3(0.0);
    if open > 0.01 { seen = open * heaven(at, r, sun); }
    if open < 0.99 {
        // Houses with rows of windows.
        let sharp = (1.0 - smoothstep(0.5, 1.5, wide)) * clear;
        let cell = vec2(on / 2.9, high / 3.2);
        let hole = smoothstep(0.36, 0.46, fract(cell.x)) * smoothstep(0.34, 0.44, fract(cell.y)) * smoothstep(0.02, 0.06, fract(on / 17.0));
        let look = chance(vec2(plot, 9.0));
        var house = mix(sheen.wall.rgb * (0.6 + 0.8 * look), sheen.high.rgb * 0.35, mix(0.22, hole * 0.8, sharp));
        if night > 0.01 {
            house += vec3(1.0, 0.6, 0.3) * night * 0.5 * mix(0.06, hole * step(0.72, chance(floor(cell) + plot)), sharp);
            house += vec3(1.0, 0.8, 0.55) * night * 0.35 * (1.0 - smoothstep(2.6, 3.8, high)) * step(0.2, fract(look * 7.3));
        }
        seen += house * (1.0 - open);
    }

    // Crowns along the kerb, with gaps.
    let b = 8.0 / max(r.z, 0.04);
    let crown = vec2((at.x + r.x * b) / 3.6, (at.y + r.y * b) / 3.0);
    let there = smoothstep(0.7, 1.1, crown.y) * (1.0 - smoothstep(3.6, 4.0, crown.y)) * (1.0 - smoothstep(40.0, 90.0, b)) * clear;
    if there > 0.01 {
        let fine = drift(crown * 2.7);
        let leaves = 0.6 * drift(crown) + 0.4 * fine - 0.17 * abs(crown.y - 1.9);
        let leaf = mix(sheen.wall.rgb * vec3(0.36, 0.44, 0.2), sheen.low.rgb * vec3(0.12, 0.16, 0.06), 0.5);
        seen = mix(seen, leaf * (0.5 + 0.9 * fine), there * 0.9 * smoothstep(0.26 - 0.01 * b, 0.42 + 0.01 * b, leaves));
    }

    // The roadway below the horizon, with a row of parked cars before it.
    let road = sheen.low.rgb * mix(0.14, 0.3, sheen.low.w);
    seen = mix(road, seen, smoothstep(-wide, wide, high));
    let car = 1.15 + 0.3 * sin(on * 1.37) + 0.15 * sin(on * 0.61);
    return mix(seen, sheen.wall.rgb * 0.22, (1.0 - smoothstep(car - 0.3, car + 0.3, high)) * smoothstep(0.1, 0.4, high) * 0.7);
}

// ---- homes -----------------------------------------------------------------

/// A room without its curtains.
struct Room {
    lit: vec3<f32>,
    own: vec3<f32>,
    /// The lamps as they are, a television instead of them in some.
    tone: vec3<f32>,
    bright: f32,
    /// The lamp, in metres from the corner of the window.
    bulb: vec3<f32>,
    fade: f32,
}
/// What is left of a room too small to see.
fn far_room(lamps: Lamps) -> Behind { return Behind(vec3(0.055, 0.053, 0.05), lamps.tone * lamps.bright * 0.3); }

/// A living room, a kitchen or a bedroom. `q` is the place in the window of
/// this `size`, `r` the ray into the house, `h` the household, `px` a pixel on
/// the glass, `dist` the way to the eye.
fn chamber(q: vec2<f32>, size: vec2<f32>, r: vec3<f32>, h: vec3<f32>, lamps: Lamps, px: f32, dist: f32) -> Room {
    let k = seeds(h.z);
    var tone = lamps.tone;
    var bright = lamps.bright;
    // Some watch television in the dark.
    let screen = step(0.84, k.x);
    if screen > 0.5 {
        let show = floor(seconds() * 0.45 + h.x * 40.0);
        let cut = smoothstep(0.0, 0.12, fract(seconds() * 0.45 + h.x * 40.0));
        tone = vec3(0.34, 0.55, 1.0);
        bright *= 0.42 * (0.7 + 0.5 * mix(chance(vec2(show, h.y)), chance(vec2(show + 1.0, h.y)), cut));
    }
    let plain = far_room(Lamps(bright, tone));
    let fade = smoothstep(0.035, 0.09, px);
    if fade >= 1.0 { return Room(plain.lit, plain.own, tone, bright, vec3(0.0), fade); }

    let sill = select(0.85, 0.1, size.y > 2.05);
    let room = vec3(max(size.x + 1.5, 3.4), max(sill + size.y + 0.35, 2.75), 3.3 + 1.7 * h.z);
    let p = vec3(q.x + (room.x - size.x) * mix(0.3, 0.7, h.y), q.y + sill, 0.0);
    // First of the six sides that the ray meets.
    let ahead = select(-p.xy, room.xy - p.xy, r.xy > vec2(0.0)) / select(min(r.xy, vec2(-1e-4)), max(r.xy, vec2(1e-4)), r.xy > vec2(0.0));
    let back = room.z / r.z;
    let t = max(min(min(ahead.x, ahead.y), back), 0.0);
    let hit = p + r * t;
    let w = max(px * (1.0 + t / dist), 0.004) * 1.5;
    let paint = select(select(select(vec3(0.62, 0.56, 0.44), vec3(0.5, 0.55, 0.44), h.x > 0.35), vec3(0.64, 0.5, 0.4), h.x > 0.55), vec3(0.6, 0.6, 0.58), h.x > 0.72);
    var color = paint;
    if t >= ahead.y {
        if r.y < 0.0 {
            // Parquet and a rug.
            let board = 0.85 + 0.3 * chance(floor(vec2(hit.x / 0.09, hit.z / 0.6)));
            color = vec3(0.24, 0.13, 0.065) * mix(1.0, board, 1.0 - smoothstep(0.03, 0.08, w));
            color = mix(color, mix(vec3(0.3, 0.06, 0.05), vec3(0.15, 0.17, 0.24), step(0.5, k.y)), block(hit.xz, vec2(0.7, 1.1), vec2(room.x - 0.7, room.z - 0.5), w));
        } else {
            color = vec3(0.74, 0.72, 0.68);
        }
    } else if t >= back {
        // A door, or a bookcase, and pictures.
        let door = 0.35 + k.y * (room.x - 1.6);
        if k.z < 0.45 {
            color = mix(color, vec3(0.34, 0.2, 0.11), within(hit.x, door, door + 0.95, w) * step(hit.y, 2.1));
        } else {
            let shelf = block(hit.xy, vec2(door - 0.2, 0.0), vec2(door + 1.3, 2.05), w);
            let book = vec2(floor(hit.x / 0.055), floor(hit.y / 0.34));
            let c = chance(book + h.xy * 50.0);
            let spine = mix(vec3(0.3, 0.1, 0.07), mix(vec3(0.08, 0.12, 0.2), vec3(0.5, 0.45, 0.33), c), fract(c * 7.7));
            let fine = 1.0 - smoothstep(0.02, 0.06, w);
            let spines = mix(vec3(0.2, 0.15, 0.11), spine * step(0.14, fract(hit.y / 0.34)), fine);
            color = mix(color, spines, shelf);
        }
        let frame = vec2(fract(door / 2.0 + 0.4) * (room.x - 1.2) + 0.3, 1.45);
        let art = block(hit.xy, frame, frame + vec2(0.55, 0.42), w);
        color = mix(color, mix(vec3(0.5, 0.46, 0.36), vec3(0.12, 0.2, 0.26), smoothstep(0.1, 0.4, hit.y - frame.y)), art);
    }
    // Corners are darker than the middle of a wall.
    let corner = min(hit, room - hit);
    let hollow = mix(vec3(0.55), vec3(1.0), smoothstep(vec3(-0.05), vec3(0.6), corner + select(vec3(0.0), vec3(1.0), corner < vec3(0.002))));
    color *= hollow.x * hollow.y;
    let bulb = vec3(room.x * 0.5, room.y - 0.62, room.z * 0.46);
    var far = hit;
    var thing = 0.0;
    // A sofa, a table or a wardrobe standing free in the room.
    let z = room.z * 0.62;
    if z < hit.z {
        let f = p + r * (z / r.z);
        let left = 0.25 + k.z * 0.9;
        let wide = 1.3 + 0.7 * k.y;
        let seat = max(block(f.xy, vec2(left, -0.1), vec2(left + wide, 0.82), w * 2.0), block(f.xy, vec2(left - 0.16, -0.1), vec2(left + wide + 0.16, 0.6), w * 2.0));
        let tall = block(f.xy, vec2(room.x - 0.85, -0.1), vec2(room.x + 0.1, 1.95), w) * step(0.5, k.x);
        thing = max(seat, tall);
        let stuff = mix(mix(vec3(0.2, 0.08, 0.06), vec3(0.1, 0.13, 0.15), step(0.5, h.x)), vec3(0.25, 0.14, 0.07), tall);
        color = mix(color, stuff * (0.7 + 0.5 * smoothstep(0.2, 0.82, f.y)), thing);
        far = mix(hit, f, thing);
    }
    let gap = bulb - far;
    var lit = color * (0.03 + 0.15 * exp(-far.z * 0.7));
    var own = color * tone * bright * (1.9 / (0.9 + dot(gap, gap)));
    // The lamp hangs in the middle; a ray passes it at this distance.
    let aim = bulb - p;
    let near_by = length(aim - r * dot(aim, r));
    let shade = (1.0 - smoothstep(0.14, 0.14 + w, near_by)) * (1.0 - screen);
    own = mix(own, tone * (1.5 * bright), shade * step(0.05, bright));
    own += tone * bright * 0.2 * exp(-near_by * near_by * 7.0) * (1.0 - screen);
    lit = mix(lit, lit * 0.6 + 0.045, shade);
    return Room(mix(lit, plain.lit, fade), mix(own, plain.own, fade), tone, bright, aim + vec3(q, 0.0), fade);
}

/// Cloth in the window lets the lamp through: a pool of light round it, dark
/// towards the sides and the sill.
fn through_cloth(c: vec2<f32>, bulb: vec3<f32>) -> f32 {
    let off = (c - bulb.xy) * vec2(1.0, 0.8);
    return 0.16 + 1.05 / (1.0 + 1.1 * dot(off, off));
}

/// The same room behind curtains. `wall` is how thick the wall is.
fn home(q: vec2<f32>, size: vec2<f32>, r: vec3<f32>, hash: f32, lamps: Lamps, wall: f32, px: f32, dist: f32) -> Behind {
    let h = seeds(hash);
    let k = seeds(h.z);
    let inside = chamber(q, size, r, h, lamps, px, dist);
    let fade = inside.fade;
    if fade >= 1.0 { return Behind(inside.lit, inside.own); }
    var lit = inside.lit;
    var own = inside.own;
    let slant = r.xy / r.z;

    // Curtains hang where the wall ends.
    let c = q + slant * (wall + 0.06);
    let blur = max(px, 0.002);
    let pleat = 24.0 + 34.0 * k.y;
    let fold = mix(0.5 + 0.5 * sin(c.x * pleat + 2.6 * sin(c.x * 7.0 + h.x * 20.0)), 0.5, smoothstep(0.02, 0.07, blur));
    let from_side = min(c.x, size.x - c.x);
    let from_top = size.y - c.y;
    var cloth = 0.0;
    var stuff = vec3(0.6, 0.59, 0.55) * (0.6 + 0.5 * k.x);
    if h.x < 0.32 {
        // Nets, thin or thick, drawn or with a gap in the middle.
        let gap_at = mix(size.x * (0.35 + 0.3 * k.y), size.x, step(0.5, k.z));
        let half = select(0.0, 0.12 + 0.35 * k.x, k.z < 0.5);
        cloth = (0.36 + 0.4 * h.z + 0.16 * fold) * smoothstep(half - blur, half + 0.02 + blur, abs(c.x - gap_at) + select(0.0, 1.0, k.z >= 0.5));
        stuff *= 0.84 + 0.24 * fold;
    } else if h.x < 0.48 {
        // A roller blind part of the way down.
        let drop = size.y * (0.15 + 0.7 * k.y);
        cloth = 0.96 * smoothstep(-blur, blur, drop - from_top);
        stuff = mix(vec3(0.58, 0.52, 0.4), vec3(0.5, 0.52, 0.52), step(0.5, k.x)) * (1.0 - 0.3 * within(from_top, drop - 0.035, drop, blur));
    } else if h.x < 0.56 {
        // Slats of a Venetian blind.
        let slat = fract(c.y / 0.05);
        cloth = mix(0.62, smoothstep(0.25, 0.4, slat) * 0.95, 1.0 - smoothstep(0.012, 0.035, blur)) * smoothstep(-blur, blur, size.y * (0.4 + 0.6 * k.y) - from_top);
        stuff = vec3(0.55, 0.54, 0.5) * mix(1.0, 0.75 + 0.5 * slat, 1.0 - smoothstep(0.012, 0.035, blur));
    }
    // Heavy drapes at the sides, whatever else there is.
    if k.y > 0.5 {
        let reach = min(0.12 + 0.3 * k.x, size.x * 0.24);
        let drape = 1.0 - smoothstep(reach - blur, reach + blur, from_side + 0.02 * fold);
        let dye = select(select(vec3(0.3, 0.09, 0.07), vec3(0.34, 0.28, 0.17), k.z > 0.35), vec3(0.13, 0.19, 0.17), k.z > 0.7);
        stuff = mix(stuff, dye * (0.55 + 0.6 * fold), drape);
        cloth = max(cloth, drape);
    }
    lit = mix(lit * (1.0 - 0.45 * cloth), stuff * 0.4, cloth);
    // A plant or the back of a chair stands between the lamp and the cloth.
    let hump = (c.x - size.x * (0.2 + 0.6 * h.y)) / (0.16 + 0.3 * k.z);
    let dark = 0.45 * step(0.35, h.y) * (1.0 - smoothstep(-0.1, 0.06, c.y - size.y * 0.42 * exp(-hump * hump)));
    own = mix(own, stuff * inside.tone * inside.bright * 1.15 * through_cloth(c, inside.bulb) * (1.0 - dark), cloth);
    // Flower pots on the sill.
    if h.y > 0.62 && size.y < 2.1 {
        let s = q + slant * wall * 0.6;
        let pot = (s.x - size.x * (0.25 + 0.5 * k.x)) / 0.11;
        let clay = step(abs(pot), 0.8) * (1.0 - smoothstep(0.12, 0.12 + blur, s.y));
        let sway = 0.5 * drift(vec2(s.x + 0.4 * s.y, s.y * 0.7) * 24.0 + h.x * 30.0) + 0.5 * drift(vec2(s.x - 0.5 * s.y, s.y * 0.6) * 52.0 + h.x * 30.0);
        let leaf = smoothstep(-0.03, 0.2 + blur * 3.0, sway - 0.13 * abs(pot) - 1.5 * abs(s.y - 0.24)) * (1.0 - smoothstep(0.01, 0.03, blur) * 0.5);
        lit = mix(lit, vec3(0.3, 0.12, 0.06), clay);
        lit = mix(lit, vec3(0.032, 0.056, 0.018) * (0.4 + 1.2 * sway), leaf);
        own *= 1.0 - 0.85 * max(clay, leaf);
    }
    // The wall is as thick as an arm is long: its sides catch the daylight.
    if wall > 0.0 {
        let e = q + slant * wall;
        let inner = within(e.x, 0.0, size.x, blur) * within(e.y, 0.0, size.y, blur);
        lit = mix(vec3(0.3, 0.29, 0.27) * select(0.55, 1.0, e.y < 0.0), lit, inner);
        own = mix(vec3(0.3, 0.29, 0.27) * inside.tone * inside.bright * 0.6, own, inner);
    }
    let plain = far_room(Lamps(inside.bright, inside.tone));
    return Behind(mix(lit, plain.lit, fade), mix(own, plain.own, fade));
}

/// A floor of offices behind a wall of glass. `q`: along the wall, and above
/// the floor. One ceiling for the whole storey, which `hash` stands for;
/// `own_hash` is the pane's, for its blind.
fn office(q: vec2<f32>, top: f32, r: vec3<f32>, hash: f32, own_hash: f32, lamps: Lamps, px: f32, dist: f32) -> Behind {
    let plain = Behind(vec3(0.05), lamps.tone * lamps.bright * 0.26);
    let fade = smoothstep(0.035, 0.1, px);
    if fade >= 1.0 { return plain; }
    let h = seeds(hash);
    let one = seeds(own_hash);
    let deep = 6.5 + 3.0 * h.z;
    let back = deep / r.z;
    let up = select(-q.y, top - q.y, r.y > 0.0) / select(min(r.y, -1e-4), max(r.y, 1e-4), r.y > 0.0);
    let t = max(min(back, up), 0.0);
    let hit = vec3(q, 0.0) + r * t;
    let w = max(px * (1.0 + t / dist), 0.01) * 1.5;
    var color = vec3(0.42, 0.41, 0.39);
    var glow = 0.34;
    if t < back {
        if r.y > 0.0 {
            // Rows of tubes along the front.
            let tube = within(fract(hit.z / 2.2 + 0.3) * 2.2, 0.95, 1.2, w) * within(fract(hit.x / 1.8 + h.x) * 1.8, 0.15, 1.5, w);
            color = vec3(0.6);
            glow = 0.42 + 2.2 * tube;
        } else {
            color = vec3(0.1, 0.1, 0.11);
            glow = 0.5;
        }
    } else {
        // Cupboards and doors along the back.
        let cell = hit.x / 1.15 + h.y * 9.0;
        color *= mix(1.0, 0.6 + 0.5 * chance(vec2(floor(cell), h.x)), step(hit.y, 2.05) * (1.0 - smoothstep(0.1, 0.4, w)));
    }
    // Desks near the glass.
    let f = q + r.xy * (1.3 / r.z);
    let desk = step(1.3, hit.z) * max(block(vec2(fract(f.x / 2.3 + h.y) * 2.3, f.y), vec2(0.2, 0.0), vec2(1.9, 0.76), w), block(vec2(fract(f.x / 2.3 + h.y) * 2.3, f.y), vec2(0.75, 0.7), vec2(1.3, 1.16), w));
    color = mix(color, vec3(0.045, 0.045, 0.05), desk);
    glow = mix(glow, 0.5, desk);
    var lit = color * (0.05 + 0.2 * exp(-hit.z * 0.5));
    var own = color * lamps.tone * lamps.bright * glow * 1.5;
    // A few have let the blind down.
    let blind = 0.9 * step(0.74, one.x) * smoothstep(-px, px, q.y - top * (0.35 + 0.5 * one.y));
    lit = mix(lit, vec3(0.17, 0.165, 0.155), blind);
    own = mix(own, vec3(0.24) * lamps.tone * lamps.bright, blind);
    return Behind(mix(lit, plain.lit, fade), mix(own, plain.own, fade));
}

// ---- shops -----------------------------------------------------------------

/// Photographed shops without their frames: left, right, top and bottom on a
/// sheet 660 wide. The sheet follows from the number. Sixteen of them.
const TRADES = array<vec4<f32>, 18>(
    // services: telephones, barber, travel, chemist, cobbler
    vec4(12.0, 196.0, 174.0, 320.0), vec4(12.0, 212.0, 174.0, 316.0), vec4(20.0, 240.0, 340.0, 482.0), vec4(342.0, 498.0, 340.0, 478.0), vec4(398.0, 562.0, 506.0, 626.0),
    // retail: shoes, sport, glasses, jewels, flowers, books, meat
    vec4(18.0, 236.0, 10.0, 138.0), vec4(344.0, 576.0, 10.0, 150.0), vec4(210.0, 318.0, 176.0, 294.0), vec4(346.0, 552.0, 174.0, 280.0), vec4(12.0, 246.0, 340.0, 466.0), vec4(346.0, 580.0, 342.0, 456.0), vec4(342.0, 566.0, 506.0, 630.0),
    // food: bakery, cakes, cafe, pizza, grill, bar
    vec4(18.0, 232.0, 12.0, 126.0), vec4(340.0, 484.0, 12.0, 126.0), vec4(12.0, 238.0, 174.0, 318.0), vec4(340.0, 576.0, 174.0, 318.0), vec4(340.0, 566.0, 342.0, 460.0), vec4(340.0, 572.0, 506.0, 648.0)
);

/// A shop: the photographed counter some way in, and between it and the glass
/// the floor, the side walls and a ceiling with spots.
fn shop(q: vec2<f32>, size: vec2<f32>, r: vec3<f32>, hash: f32, trade: f32, lamps: Lamps, px: f32, dist: f32) -> Behind {
    let h = seeds(hash);
    var which = floor(h.x * 17.99);
    if trade >= 0.0 { which = trade; }
    let sheet = select(select(6i, 5i, which < 11.5), 4i, which < 4.5);
    let crop = TRADES[u32(which)];
    let day = 1.0 - settings.night;
    // Shops keep their lights on by day, and a few are shut at night.
    let open = select(1.0, 0.1, trade < 0.0 && h.y > 0.9);
    let bright = open * (0.3 + 0.7 * settings.night) * (0.85 + 0.3 * h.z);
    let room = vec3(size.x + 0.3, size.y + 0.4, 1.1 + 0.9 * h.z);
    let p = vec3(q + vec2(0.15, 0.1), 0.0);
    let ahead = select(-p.xy, room.xy - p.xy, r.xy > vec2(0.0)) / select(min(r.xy, vec2(-1e-4)), max(r.xy, vec2(1e-4)), r.xy > vec2(0.0));
    let back = room.z / r.z;
    let t = max(min(min(ahead.x, ahead.y), back), 0.0);
    let hit = p + r * t;
    let w = max(px * (1.0 + t / dist), 0.003);
    let pale = select(vec3(0.3, 0.25, 0.2), vec3(0.6, 0.6, 0.58), which < 5.5 || which == 7.0 || which == 11.0);
    let warm = select(vec3(1.0, 0.95, 0.9), vec3(1.0, 0.78, 0.54), which > 11.5 || which == 10.0 || which == 1.0);
    var color = pale;
    var glow = vec3(0.0);
    if t >= back {
        // The picture in its true size, every second one turned round.
        let tall = (crop.w - crop.z) * 0.0186;
        let grown = clamp(room.y / tall, 1.0, 1.35);
        let real = vec2((crop.y - crop.x) * 0.0186, tall) * grown;
        let spare = 1.0 - room.x / real.x;
        var u = hit.x / real.x + select(0.5 * spare, spare * h.z, spare > 0.0);
        let turn = floor(u);
        u = fract(u);
        if fract(turn * 0.5 + step(0.5, h.y) * 0.5) > 0.25 { u = 1.0 - u; }
        let st = vec2(mix(crop.x, crop.y, u), 660.0 - mix(crop.w, crop.z, saturate(hit.y / real.y))) / 660.0;
        color = textureSampleLevel(facade_color, repeat_sampler, st, sheet, log2(max(w * 102.0 / grown, 1.0))).rgb * 1.35;
        glow = color * (1.0 + 1.6 * smoothstep(0.35, 0.95, max(color.r, max(color.g, color.b))));
        // The wall above it, lit from below.
        let over = smoothstep(real.y - w, real.y + w, hit.y);
        color = mix(color, pale * 0.7, over);
        glow = mix(glow, pale * (0.22 + 0.5 * exp(-2.5 * max(hit.y - real.y, 0.0))), over);
    } else if t >= ahead.y {
        if r.y < 0.0 {
            let tile = abs(fract(hit.xz / 0.4) - 0.5);
            let joint = smoothstep(0.47, 0.485, max(tile.x, tile.y)) * (1.0 - smoothstep(0.01, 0.03, w));
            color = mix(pale * 0.5, vec3(0.2, 0.13, 0.08), step(0.5, h.y)) * (1.0 - 0.5 * joint);
            glow = color * 0.55;
        } else {
            // Spots in the ceiling.
            let spot = length((fract(vec2(hit.x / 0.95, hit.z / 0.8)) - 0.5) * vec2(0.95, 0.8));
            color = pale;
            glow = pale * (0.25 + 0.6 * exp(-spot * spot * 22.0)) + 2.6 * (1.0 - smoothstep(0.045, 0.045 + w * 2.0, spot));
        }
    } else {
        // Shelves up the side walls, or plain boards.
        glow = pale * (0.35 + 0.4 * smoothstep(0.3, 2.4, hit.y));
        if h.y < 0.5 {
            let level = log2(max(w * 107.0, 1.0));
            let goods = textureSampleLevel(finishes, repeat_sampler, vec2(hit.z + h.x * 4.0, hit.y + floor(h.z * 9.0) * 0.48) / 4.8, 16i, level).rgb;
            let pack = goods * goods;
            color = mix(vec3(dot(pack, vec3(0.3, 0.6, 0.1))), pack, 0.55) * vec3(1.25, 1.1, 0.95);
            glow = color * 1.1;
        } else {
            // Boards to the hip, and a framed picture of the goods.
            let plank = 0.8 + 0.25 * chance(vec2(floor(hit.z / 0.14), h.x));
            let wood = mix(vec3(0.17, 0.095, 0.05), vec3(0.1, 0.12, 0.11), step(0.75, h.y)) * mix(1.0, plank, 1.0 - smoothstep(0.03, 0.08, w));
            let low = 1.0 - smoothstep(1.05 - w, 1.05 + w, hit.y);
            color = mix(pale, wood, low);
            glow = mix(glow, wood, low);
            let f = (hit.zy - vec2(0.3, 1.35)) / vec2(0.62, 0.85);
            let framed = block(f, vec2(0.0), vec2(1.0), w * 1.4);
            if framed > 0.0 {
                let st = vec2(mix(crop.x, crop.y, 0.25 + 0.3 * saturate(f.x)), 660.0 - mix(crop.w, crop.z, saturate(f.y))) / 660.0;
                let art = textureSampleLevel(facade_color, repeat_sampler, st, sheet, log2(max(w * 210.0, 1.0))).rgb * 1.2;
                let rim = block(f, vec2(0.07, 0.05), vec2(0.93, 0.95), w * 1.4);
                color = mix(color, mix(vec3(0.06, 0.045, 0.035), art, rim), framed);
                glow = mix(glow, mix(vec3(0.06, 0.045, 0.035), art, rim), framed);
            }
        }
        color *= 0.8;
    }
    // High rooms have lamps hanging in a row.
    if room.y > 3.3 && 0.6 < hit.z {
        let f = p + r * (0.6 / r.z);
        let globe = length(vec2((fract(f.x / 1.3) - 0.5) * 1.3, f.y - min(room.y - 0.7, 3.15)));
        let cord = within(fract(f.x / 1.3) * 1.3, 0.643, 0.657, max(w, 0.008)) * step(min(room.y - 0.7, 3.15), f.y) * (1.0 - smoothstep(0.01, 0.03, w));
        let ball = 1.0 - smoothstep(0.13, 0.13 + w * 1.5, globe);
        glow = mix(glow * (1.0 - 0.8 * cord), vec3(1.5), ball) + 0.25 * exp(-globe * globe * 9.0);
        color *= 1.0 - max(0.8 * cord, 0.5 * ball);
    }
    // A kerb of light and shade where the sides meet.
    let corner = min(hit.xy, room.xy - hit.xy);
    let hollow = select(1.0, 0.6 + 0.4 * smoothstep(0.0, 0.35, min(corner.x, corner.y)), t >= back);
    let fade = smoothstep(0.1, 0.3, px);
    let seen = Behind(color * (0.34 * exp(-hit.z * 0.35)) * hollow, glow * warm * (1.25 * bright * hollow));
    return Behind(mix(seen.lit, vec3(0.06), fade), mix(seen.own, warm * bright * 0.3, fade));
}

/// A stairwell behind a glazed door: oil paint as high as a shoulder, steps.
fn hall(q: vec2<f32>, size: vec2<f32>, r: vec3<f32>, hash: f32, lamps: Lamps, px: f32, dist: f32) -> Behind {
    let h = seeds(hash);
    let fade = smoothstep(0.05, 0.14, px);
    let room = vec3(size.x + 1.0, max(size.y + 0.4, 2.8), 4.5 + 2.0 * h.z);
    let p = vec3(q + vec2(0.5, 0.05), 0.0);
    let ahead = select(-p.xy, room.xy - p.xy, r.xy > vec2(0.0)) / select(min(r.xy, vec2(-1e-4)), max(r.xy, vec2(1e-4)), r.xy > vec2(0.0));
    let back = room.z / r.z;
    let t = max(min(min(ahead.x, ahead.y), back), 0.0);
    let hit = p + r * t;
    let w = max(px * (1.0 + t / dist), 0.004) * 1.5;
    let oil = select(select(vec3(0.3, 0.33, 0.22), vec3(0.42, 0.31, 0.16), h.x > 0.4), vec3(0.28, 0.32, 0.34), h.x > 0.75);
    var color = mix(oil, vec3(0.6, 0.57, 0.5), smoothstep(1.45 - w, 1.45 + w, hit.y));
    if t >= ahead.y {
        let chips = drift(hit.xz * 22.0);
        color = select(vec3(0.6, 0.58, 0.54), vec3(0.3, 0.28, 0.25) * (0.8 + 0.4 * mix(chips, 0.5, smoothstep(0.01, 0.05, w))), r.y < 0.0);
    } else if t >= back {
        // A flight of stairs, going up.
        let step_at = hit.y / 0.17;
        let riser = 0.55 + 0.45 * smoothstep(0.1, 0.35, fract(step_at));
        color = mix(color, vec3(0.34, 0.32, 0.29) * mix(0.8, riser, 1.0 - smoothstep(0.04, 0.12, w)), step(hit.y, 1.9) * step(0.35 * room.x, hit.x));
    } else if t >= ahead.x {
        // Letter boxes.
        let box_at = vec2((hit.z - 1.2) / 0.3, (hit.y - 1.0) / 0.14);
        let inside = step(0.0, min(box_at.x, box_at.y)) * step(box_at.x, 4.0) * step(box_at.y, 4.0);
        let seam = max(abs(fract(box_at.x) - 0.5), abs(fract(box_at.y) - 0.5));
        color = mix(color, vec3(0.3, 0.31, 0.3) * (1.0 - 0.6 * smoothstep(0.4, 0.5, seam)), inside * step(0.5, h.y));
    }
    let bulb = vec3(room.x * 0.5, room.y - 0.15, room.z * 0.4);
    let gap = bulb - hit;
    let tone = vec3(1.0, 0.74, 0.46);
    let on = settings.night * select(0.16, 0.75, h.z > 0.35);
    let aim = bulb - p;
    let near_by = length(aim - r * dot(aim, r));
    let own = color * tone * on * (1.5 / (0.8 + dot(gap, gap))) + tone * on * 1.6 * (1.0 - smoothstep(0.1, 0.1 + w, near_by));
    return Behind(mix(color * (0.05 + 0.3 * exp(-hit.z * 0.7)), vec3(0.06), fade), mix(own, tone * on * 0.25, fade));
}

/// How much of a pixel is the wooden frame of a window that was modelled as one
/// bare sheet of glass: a rim, and bars between casements.
fn casement(q: vec2<f32>, size: vec2<f32>, px: f32) -> f32 {
    let w = max(px, 0.003);
    let leaf = size.x / max(1.0, round(size.x / 0.72));
    let bar = abs(fract(q.x / leaf + 0.5) - 0.5) * leaf;
    let over = select(99.0, abs(q.y - size.y * 0.72), size.y > 1.7);
    return 1.0 - saturate((min(min(bar, over) - 0.004, min(q.y, size.y - q.y)) - 0.05) / w + 0.5);
}

// ---- the pane itself -------------------------------------------------------

/// A pane over what is behind it. `edge` is how far the frame is, in metres,
/// `at` the place along the wall and above the street, `tint` the glass,
/// `hash` its own, for the way it leans, by `askew`. Everything ends up in the glow: the
/// engine's sky would mirror through roofs and balconies, and its search for
/// mirrored things costs more than this.
fn glaze(s: ptr<function, Surface>, n: vec3<f32>, b: Behind, tint: vec3<f32>, edge: f32, at: vec2<f32>, hash: f32, askew: f32, px: f32) {
    let to_eye = normalize(view.world_position - (*s).world);
    // Hung a little askew, and drawn glass is wavy.
    let lean = (seeds(hash).xy - 0.5) * askew;
    let calm = 1.0 - smoothstep(0.03, 0.15, px);
    var wave = vec3(0.0, 0.0, 0.44);
    if calm > 0.0 { wave = finish_at(14, at * 0.31 + hash * 7.0, vec2(px * 0.31, 0.0), vec2(0.0, px * 0.31)); }
    let tip = lean + wave.xy * 0.02 * calm;
    let side = vec3(n.z, 0.0, -n.x);
    let m = normalize(n + side * tip.x + vec3(0.0, tip.y, 0.0));
    let facing = saturate(dot(m, to_eye));
    var ray = reflect(-to_eye, m);
    ray += n * max(0.0, 0.02 - dot(ray, n));
    let out = vec3(dot(ray, side), ray.y, dot(ray, n));
    let share = glance(facing);
    let mirrored = street(at, out, dot(ray, settings.sun), px, share);
    // Dust gathers at the rim and dulls the light that falls on it.
    let near_rim = 1.0 - smoothstep(0.0, 0.14, edge);
    let dust = 0.012 + 0.05 * near_rim * saturate(wave.z * 1.6) * calm;
    let putty = mix(1.0, smoothstep(0.0, 0.016, edge), calm * (1.0 - smoothstep(0.006, 0.02, px)));
    (*s).color = b.lit * tint * (0.9 - share) * putty + vec3(0.52, 0.49, 0.43) * dust;
    (*s).emissive += (b.own * tint * (0.95 - share) + mirrored * share) * putty;
    (*s).rough = 0.62;
    (*s).metal = 0.0;
    (*s).shine = 0.3;
    (*s).slope = vec2(0.0);
}
