// Ground tiles, street furniture and decks, road paint with its potholes, and
// the rivers. Every texture read takes its derivatives from the surface, as
// most of them sit inside branches.
import super::common::{Surface, settings, city_surface, repeat_sampler, repairs, local_map, clamp_sampler};
import super::common::{SCAN_ASPHALT, SCAN_CRACKED, SCAN_STONE, SCAN_CONCRETE, SCAN_GRASS};
import super::common::{seconds, unpack_surface, finish_at, scan, modulo, room_seed};
import bevy_pbr::render::mesh_view_bindings::view;

/// Colour and finish of a paved spot (`perturb`, `grit` and `water`).
struct Paving {
    color: vec3<f32>,
    slope: vec2<f32>,
    grit: f32,
    water: f32,
}

/// Stones around a point. `open` is the share of open joint.
struct Stones {
    open: f32,
    bump: vec2<f32>,
    tone: f32,
}

/// Size of a pixel on the ground in metres.
fn pixel_foot(dx: vec2<f32>, dy: vec2<f32>) -> f32 {
    return max(length(dx), length(dy));
}

// The same scan coordinates continue through road paint, covered sections and
// open spans. Sparse tar repairs carry independent tangent normals in G and B.
fn lane_paving(p: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>, wet: f32, time: f32, tracks: f32) -> Paving {
    let uv_a = p * 0.32;
    let uv_b = p * 0.112;
    let a = scan(SCAN_ASPHALT, uv_a, dx * 0.32, dy * 0.32);
    let b = scan(SCAN_CRACKED, uv_b, dx * 0.112, dy * 0.112);
    // Broad, oxidised patches have a lighter aggregate and a coarser finish.
    let age = smoothstep(0.043, 0.072, scan(SCAN_ASPHALT, p * 0.0135, dx * 0.0135, dy * 0.0135).r);
    let fraction = 0.4 + 0.4 * age;
    let aggregate = mix(
        finish_at(10, uv_a, dx * 0.32, dy * 0.32),
        finish_at(11, uv_b, dx * 0.112, dy * 0.112),
        fraction,
    );
    let repair = textureSampleGrad(repairs, repeat_sampler, p / 26.0, 0, dx / 26.0, dy / 26.0).rgb;
    let polish = tracks * (0.63 + 0.37 * smoothstep(0.145, 0.282, b.r));
    var slope = aggregate.xy * (1.77 - 0.48 * polish) + (repair.gb * 255.0 - 128.0) / 127.0;
    var grit = clamp(aggregate.z - 0.226 * repair.r - 0.14 * polish, 0.31, 1.0);
    let stone = mix(a, b * vec3(0.304, 0.317, 0.322), fraction);
    var value = (0.916 + 0.195 * age) * (1.0 - 0.26 * polish) * (1.0 - 0.68 * repair.r);
    var water = 0.0;
    // Stones of the size of a fingertip, as far as they can be told apart.
    let close = 1.0 - smoothstep(0.0015, 0.016, pixel_foot(dx, dy));
    if close > 0.0 {
        let chips = scan(SCAN_CRACKED, p * 1.63, dx * 1.63, dy * 1.63).r;
        value *= mix(1.0, 0.42 + 2.75 * chips, 0.62 * close);
        slope += finish_at(11, p * 1.63, dx * 1.63, dy * 1.63).xy * 0.95 * close * (1.0 - repair.r);
    }
    if wet > 0.01 {
        // Water first settles in depressions. Tires displace it on the driven
        // line, leaving a streak of glossy tar between the deeper reflections.
        let fill = 0.64 * scan(SCAN_CRACKED, p * 0.038, dx * 0.038, dy * 0.038).g + 0.70 * b.r + 0.055 * age;
        let pool = smoothstep(0.207, 0.401, fill);
        water = wet * (0.55 + 0.45 * pool) * (1.0 - 0.22 * polish);
        grit = mix(grit, 0.382 - 0.26 * pool + 0.063 * polish - 0.03 * repair.r, wet);
        // Not in the GLSL: standing water in full rain is smooth in the wheel
        // tracks too, so the renderer can reflect street lamps in it.
        let still = smoothstep(0.85, 1.0, pool) * smoothstep(0.85, 1.0, wet);
        grit = mix(grit, min(grit, 0.12), still);
        value *= 1.0 - wet * (0.32 + 0.19 * pool - 0.172 * polish);
        // Flatter than in the GLSL: these streets mirror real pixels, and the
        // grain of the stones would break every lamp into sparks.
        slope *= 1.0 - wet * (0.78 + 0.2 * pool);
        slope += finish_at(15, p * 0.93 + time * vec2(0.071, -0.138), dx * 0.93, dy * 0.93).xy * (0.077 * water * pool);
    }
    // The older streets east of the Sava have bleached to a warmer grey.
    let bleached = smoothstep(-1450.0, -1150.0, p.x) * (1.0 - wet);
    let color = stone * mix(vec3(1.27, 1.25, 1.22), vec3(1.78, 1.68, 1.6), bleached) * value;
    return Paving(color, slope, grit, water);
}

// Stones and slabs are drawn from the position alone, with no texture, and
// fade to their mean tone before the joints get thinner than a pixel. `foot`
// is the size of that pixel on the ground.
fn stone_hash(p: vec2<f32>) -> vec2<f32> {
    var a = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
    a += dot(a, a.yzx + 33.33);
    return fract((a.xx + a.yz) * a.zy);
}

/// Cut stones in courses along x.
fn coursed(q: vec2<f32>, size: vec2<f32>, gap: f32, foot: f32) -> Stones {
    let row = floor(q.y / size.y);
    let at = vec2(q.x / size.x + 0.5 * modulo(row, 2.0) + 0.24 * stone_hash(vec2(row, 7.0)).x, q.y / size.y);
    let u = fract(at) - 0.5;
    let rim = (0.5 - abs(u)) * size;
    let fade = 1.0 - smoothstep(0.22, 0.8, foot / size.y);
    let bump = sign(u) * (1.0 - smoothstep(vec2(gap * 0.5), vec2(gap * 0.5 + 0.16 * size.y), rim)) * fade;
    let tone = mix(0.5, stone_hash(vec2(floor(at.x), row)).x, fade);
    let open = 1.0 - (1.0 - gap / size.x) * (1.0 - gap / size.y);
    return Stones(mix(open, 1.0 - smoothstep(gap * 0.35, gap * 0.65 + foot, min(rim.x, rim.y)), fade), bump, tone);
}

/// River stones, the nearest of the scattered centres around the point.
fn rounded(p: vec2<f32>, foot: f32) -> Stones {
    let q = p / 0.17;
    let cell = floor(q);
    let f = q - cell;
    var to = vec2(0.0);
    var id = cell;
    let fade = 1.0 - smoothstep(0.25, 0.9, foot / 0.17);
    var a = 9.0;
    var b = 9.0;
    if fade <= 0.0 { return Stones(0.3, vec2(0.0), 0.5); }
    for (var i = -1; i < 2; i++) {
        for (var j = -1; j < 2; j++) {
            let g = vec2(f32(i), f32(j));
            let r = g + 0.12 + 0.76 * stone_hash(cell + g) - f;
            let d = dot(r, r);
            if d < a {
                b = a;
                a = d;
                to = r;
                id = cell + g;
            } else {
                b = min(b, d);
            }
        }
    }
    let bump = -to * 0.62 * fade;
    let tone = mix(0.5, stone_hash(id + 3.0).y, fade);
    return Stones(mix(0.3, 1.0 - smoothstep(0.04, 0.24 + foot * 3.0, sqrt(b) - sqrt(a)), fade), bump, tone);
}

fn stone_street(p: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>, bed: vec3<f32>, rim: f32, kerb: f32, foot: f32, wet: f32) -> Paving {
    let old = scan(SCAN_CRACKED, p * 0.043, dx * 0.043, dy * 0.043).r;
    let dirt = scan(SCAN_CRACKED, p * 0.29, dx * 0.29, dy * 0.29).r;
    var stones: Stones;
    var bump: vec2<f32>;
    var face: vec3<f32>;
    var joint: vec3<f32>;
    if bed.b > 0.463 {
        let a = bed.r * 3.14159265;
        let c = cos(a);
        let s = sin(a);
        // Courses run across the street.
        stones = coursed(vec2(c * p.y - s * p.x, c * p.x + s * p.y), vec2(0.125, 0.105), 0.012, foot);
        let tilt = stones.bump;
        bump = 0.5 * vec2(c * tilt.y - s * tilt.x, c * tilt.x + s * tilt.y);
        face = vec3(0.2, 0.197, 0.187) * (0.7 + 0.6 * stones.tone);
        joint = vec3(0.062, 0.057, 0.05);
    } else {
        stones = rounded(p, foot);
        bump = stones.bump;
        face = mix(vec3(0.17, 0.155, 0.138), vec3(0.39, 0.325, 0.262), stones.tone);
        // Sand and a little grass between the stones.
        joint = mix(vec3(0.16, 0.135, 0.1), vec3(0.085, 0.1, 0.05), smoothstep(0.2, 0.34, old));
    }
    let open = stones.open;
    // Soil settles along the kerb and in the hollows.
    let soil = max(clamp(1.0 - kerb * 1.15, 0.0, 0.62), 1.0 - smoothstep(0.24, 0.42, rim));
    let paving = mix(face, joint, max(open, soil)) * (0.72 + 0.95 * old) * (0.8 + 0.75 * dirt);
    let hollow = smoothstep(0.2, 0.36, old);
    let water = wet * (0.35 + 0.5 * open + 0.3 * hollow);
    let grit = mix(0.74 + 0.16 * open, 0.3, wet * (0.5 + 0.3 * hollow));
    bump *= 1.0 - 0.45 * wet;
    return Paving(paving * (1.0 - 0.36 * wet), bump, grit, water);
}

/// Not in the GLSL. Rings from raindrops on standing water, as a slope along
/// world x and z. Every cell of a grid gets a new drop each period, and its
/// ring dies out before it reaches the edge of the cell.
fn rain_rings(p: vec2<f32>, foot: f32) -> vec2<f32> {
    // The crest of a ring is about 2.5 cm wide, so wide pixels would flicker.
    let fade = 1.0 - smoothstep(0.012, 0.03, foot);
    if settings.rain <= 0.01 || fade <= 0.0 { return vec2(0.0); }
    let grid = 0.31;
    let period = 0.7;
    let width = 0.034 + 0.4 * foot / grid;
    var sum = vec2(0.0);
    for (var i = 0; i < 2; i++) {
        let layer = f32(i);
        let q = p / grid + layer * vec2(11.53, 7.41);
        let cell = floor(q);
        let turn = seconds() / period + room_seed(cell + layer * 71.0).x;
        let drop = floor(turn);
        let age = turn - drop;
        // The count wraps to keep the hash precise.
        let seed = room_seed(cell + modulo(drop, 61.0) * vec2(37.0, 17.0) + layer * 71.0 + 5.0);
        // Lighter rain leaves more cells without a drop.
        if seed.z > settings.rain { continue; }
        let away = q - cell - 0.32 - 0.36 * seed.xy;
        let reach = length(away);
        // Most drops are small and leave a small, faint ring.
        let heavy = seed.z * seed.z / max(settings.rain * settings.rain, 0.01);
        let w = (reach - 0.02 - (0.1 + 0.18 * heavy) * age) / width;
        sum += away / max(reach, 0.001) * (w * exp(-w * w) * (1.0 - age) * (1.0 - age) * (0.35 + 0.65 * heavy) * 0.034 / width);
    }
    return sum * fade * 0.8;
}

/// Adds the rings to a level surface whose `uv` follows world x and z.
fn add_rain(s: ptr<function, Surface>, film: f32) {
    if settings.rain <= 0.01 || film <= 0.0 { return; }
    let level = smoothstep(0.8, 0.95, (*s).normal.y);
    if level <= 0.0 { return; }
    let foot = pixel_foot((*s).world_dx.xz, (*s).world_dy.xz);
    (*s).slope += rain_rings((*s).world.xz, foot) * (min(film, 1.0) * level);
}

fn shade_ground(s: ptr<function, Surface>) {
    let rain = settings.rain;
    let origin = settings.origin;
    let p = (*s).world.xz;
    let dx = (*s).world_dx.xz;
    let dy = (*s).world_dy.xz;
    (*s).uv = p;
    let ctrl = textureSampleGrad(local_map, clamp_sampler, (p - origin) / 512.0, dx / 512.0, dy / 512.0).rgb;
    if ctrl.b > 0.48 { discard; }
    // The nearest texel, unblended: it names the surface.
    let near = textureSampleLevel(local_map, clamp_sampler, (floor((p - origin) * 2.0) + 0.5) / 1024.0, 0.0);
    let foot = pixel_foot(dx, dy);
    // Water that takes rain rings. Lawns, gravel and building plots have none.
    var puddle = 0.0;
    if (*s).kind < 0.5 && near.b > 0.447 {
        let street = stone_street(p, dx, dy, near.rgb, ctrl.b, ctrl.g, foot, rain);
        (*s).color *= street.color;
        (*s).slope = street.slope;
        (*s).rough = street.grit;
        (*s).film = street.water;
        puddle = street.water;
    } else if (*s).kind < 0.5 {
        // Two tracks per surveyed lane are baked into the lower blue range.
        let tracks = smoothstep(0.014, 0.36, ctrl.b);
        let lane = lane_paving(p, dx, dy, rain, seconds(), tracks);
        (*s).color *= lane.color * mix(0.46, 1.0, ctrl.g);
        (*s).slope = lane.slope;
        (*s).rough = lane.grit;
        (*s).film = lane.water;
        puddle = lane.water;
    } else if origin.x == -1536.0 && origin.y == -512.0 && ctrl.b > 0.23 && ctrl.b < 0.35 {
        // Crushed stone landing and compacted haul roads on Sajmište. The
        // staging area is a construction site, not a continuous tiled footway.
        let coarse = finish_at(11, p * 0.18, dx * 0.18, dy * 0.18);
        let grit = scan(SCAN_CRACKED, p * 0.18, dx * 0.18, dy * 0.18).r;
        let dust = smoothstep(0.15, 0.31, scan(SCAN_CRACKED, p * 0.018, dx * 0.018, dy * 0.018).r);
        let aggregate = mix(vec3(0.47, 0.51, 0.56), vec3(1.29, 1.01, 0.73), ctrl.r);
        (*s).color *= aggregate * grit * (0.73 + dust * 0.39) * ctrl.g * (1.0 - 0.36 * rain);
        (*s).slope = coarse.xy * (1.7 - rain * 0.58);
        (*s).rough = coarse.z * (1.0 - rain * 0.46);
        (*s).film = rain * 0.35;
    } else {
        let hard = smoothstep(0.17, 0.84, ctrl.r);
        let turf = scan(SCAN_GRASS, p * 0.24, dx * 0.24, dy * 0.24) * vec3(0.64, 1.13, 0.72);
        let pave = scan(SCAN_CONCRETE, p * 0.28, dx * 0.28, dy * 0.28) * vec3(1.05, 1.155, 1.28);
        let field = finish_at(13, p * 0.24, dx * 0.24, dy * 0.24);
        let slab = finish_at(12, p * 0.28, dx * 0.28, dy * 0.28);
        let stain = hard * (1.0 - smoothstep(0.15, 0.307, scan(SCAN_CRACKED, p * 0.039, dx * 0.039, dy * 0.039).r));
        var slope = mix(field.xy, slab.xy, hard) * (1.0 - 0.49 * rain * hard);
        var rough = mix(field.z * 0.85 + 0.176, slab.z * (1.0 - rain * (0.35 + 0.32 * stain)), hard);
        var film = rain * hard * (0.32 + 0.4 * stain);
        var cover = mix(turf, pave * (1.09 - (0.18 + 0.137 * rain) * stain), hard);
        if origin.x < -1500.0 {
            // Novi Beograd. Weathered asphalt on the paths and car parks, painted
            // courts, and tracks of bare earth with a ragged edge in the lawns.
            let grain = scan(SCAN_CRACKED, p * 0.31, dx * 0.31, dy * 0.31).r;
            let patchy = scan(SCAN_CRACKED, p * 0.021, dx * 0.021, dy * 0.021).g;
            // Mown grass is neither one colour nor one length across a blok.
            let dry = smoothstep(0.13, 0.33, scan(SCAN_CRACKED, p * 0.0093, dx * 0.0093, dy * 0.0093).r + 0.33 * (patchy - 0.2));
            let lawn = turf * mix(vec3(0.7, 0.84, 0.72), vec3(1.08, 0.95, 0.74), dry) * (0.66 + 1.3 * patchy);
            cover = mix(lawn, cover, hard);
            let earth = smoothstep(0.045, 0.115, ctrl.b + 0.19 * (grain - 0.2)) * (1.0 - smoothstep(0.18, 0.24, ctrl.b));
            cover = mix(cover, vec3(0.196, 0.148, 0.098) * (0.5 + 2.3 * grain), earth * 0.86);
            let lot = smoothstep(0.2, 0.3, ctrl.b + 0.1 * (grain - 0.2));
            if lot > 0.01 {
                let lane = lane_paving(p, dx, dy, rain, seconds(), 0.0);
                let tar = lane.color * (1.56 + 0.7 * patchy);
                cover = mix(cover, tar, lot);
                slope = mix(slope, lane.slope, lot);
                rough = mix(rough, lane.grit, lot);
                film = mix(film, lane.water, lot);
            }
        }
        if origin.x > -1100.0 {
            // Finishes of the footways, laid over the slabs. A texel shared
            // with a stone street has lost its red, and says nothing.
            let mark = near.b * step(0.9, near.r);
            if mark > 0.05 && hard > 0.01 {
                let blotch = scan(SCAN_CRACKED, p * 0.021, dx * 0.021, dy * 0.021).g;
                let grain = scan(SCAN_CRACKED, p * 0.31, dx * 0.31, dy * 0.31).r;
                if mark > 0.3 {
                    // Patched asphalt.
                    let lane = lane_paving(p, dx, dy, rain, seconds(), 0.0);
                    let tar = lane.color * (1.28 + 0.9 * blotch);
                    cover = mix(cover, tar, hard);
                    slope = mix(slope, lane.slope, hard);
                    rough = mix(rough, lane.grit, hard);
                    film = mix(film, lane.water, hard);
                } else if mark > 0.17 {
                    // Small concrete blocks, 20 by 10 cm.
                    let blocks = coursed(vec2(0.77 * p.x + 0.64 * p.y, 0.77 * p.y - 0.64 * p.x), vec2(0.2, 0.1), 0.006, foot);
                    let tilt = blocks.bump;
                    cover = mix(cover, vec3(0.23, 0.212, 0.2) * (0.8 + 0.4 * blocks.tone) * (1.0 - 0.5 * blocks.open) * (0.76 + 0.95 * blotch) * (0.82 + 0.6 * grain), hard);
                    slope = mix(slope, 0.22 * vec2(0.77 * tilt.x - 0.64 * tilt.y, 0.64 * tilt.x + 0.77 * tilt.y), hard);
                } else {
                    // Granite slabs across the street, with a band of light setts between.
                    let q = vec2(0.79 * p.x - 0.61 * p.y, 0.61 * p.x + 0.79 * p.y);
                    let band = step(fract(q.y / 4.6), 0.07);
                    var laid: Stones;
                    if band > 0.5 {
                        laid = coursed(q, vec2(0.09, 0.08), 0.012, foot);
                    } else {
                        laid = coursed(q, vec2(0.78, 0.4), 0.007, foot);
                    }
                    let tilt = laid.bump;
                    let granite = mix(vec3(0.19, 0.187, 0.178), vec3(0.33, 0.31, 0.27), band) * (0.8 + 0.4 * laid.tone);
                    cover = mix(cover, granite * (1.0 - 0.55 * laid.open) * (0.8 + 0.8 * blotch) * (0.86 + 0.45 * grain), hard);
                    slope = mix(slope, 0.18 * vec2(0.79 * tilt.x + 0.61 * tilt.y, 0.79 * tilt.y - 0.61 * tilt.x), hard);
                    rough = mix(rough, 0.62 - 0.3 * rain, hard);
                }
            }
        }
        puddle = film;
        if settings.bare > 0.5 {
            // Building plots by the rivers: dug earth, rubble and dusty haul roads.
            let site = smoothstep(0.385, 0.425, ctrl.b);
            let grit = scan(SCAN_CRACKED, p * 0.21, dx * 0.21, dy * 0.21).r;
            let spread = scan(SCAN_CRACKED, p * 0.017, dx * 0.017, dy * 0.017).g;
            let haul = smoothstep(0.55, 0.82, ctrl.r + 0.5 * (spread - 0.2) + 0.3 * (grit - 0.2));
            let soil = mix(vec3(0.3, 0.215, 0.135), vec3(0.5, 0.41, 0.29), haul) * (0.52 + 1.5 * grit + 1.1 * spread);
            let rubble = finish_at(11, p * 0.21, dx * 0.21, dy * 0.21);
            cover = mix(cover, soil, site);
            slope = mix(slope, rubble.xy * (1.7 - rain * 0.6), site);
            rough = mix(rough, rubble.z * (1.0 - rain * 0.46), site);
            film = mix(film, rain * 0.42 * (1.0 - haul), site);
            puddle *= 1.0 - site;
        }
        (*s).color *= cover * ctrl.g * mix(1.0, 0.68, rain);
        (*s).slope = slope;
        (*s).rough = rough;
        (*s).film = film;
    }
    add_rain(s, puddle);
}

fn shade_street(s: ptr<function, Surface>) {
    let rain = settings.rain;
    let c = (*s).kind;
    let tex = (*s).tex;
    let tex_dx = (*s).tex_dx;
    let tex_dy = (*s).tex_dy;
    let world = (*s).world.xz;
    let world_dx = (*s).world_dx.xz;
    let world_dy = (*s).world_dy.xz;
    let up = (*s).normal.y;
    if c >= 40.0 && c <= 43.0 {
        // Road hardware. Masking the circular covers in the shader leaves
        // their exact footprints on the same asphalt with no decal fringe.
        let k = c - 40.0;
        let cell = vec2(modulo(k, 2.0), floor(k * 0.5));
        if (k == 0.0 || k == 3.0) && length(tex - 0.5) > 0.475 { discard; }
        (*s).uv = (cell + 0.009 + tex * 0.982) * 0.5;
        let steel = textureSampleGrad(city_surface, repeat_sampler, (*s).uv, 16, tex_dx * 0.491, tex_dy * 0.491);
        let top = unpack_surface(steel.rgb);
        let pit = smoothstep(0.047, 0.31, steel.a);
        let speck = scan(SCAN_CRACKED, world * 0.47, world_dx * 0.47, world_dy * 0.47).r;
        (*s).color *= vec3(0.91, 0.876, 0.835) * (0.025 + steel.a * steel.a * 2.74) * (0.72 + 1.39 * speck);
        (*s).metal = pit * 0.63;
        (*s).rough = clamp(top.z * (1.0 - 0.46 * rain), 0.17, 0.96);
        (*s).slope = top.xy;
        (*s).graded = true;
        (*s).film = rain * 0.39;
    } else if c == 2.0 || c == 3.0 || c == 17.0 {
        let scale = select(0.55f, 1.0f, c == 3.0);
        let st = tex * scale;
        let st_dx = tex_dx * scale;
        let st_dy = tex_dy * scale;
        (*s).uv = st;
        var stonework = finish_at(8, st, st_dx, st_dy);
        let color = scan(SCAN_STONE, st, st_dx, st_dy);
        if c != 3.0 {
            let delta = fract(tex.x + 0.5) - 0.5;
            let fw = max(abs(tex_dx.x) + abs(tex_dy.x), 0.0001);
            let joint = (1.0 - smoothstep(0.006, 0.009 + fw * 0.67, abs(delta))) * (1.0 - smoothstep(0.085, 0.39, fw));
            let dirt = smoothstep(0.12, 0.30, scan(SCAN_CRACKED, tex * 0.53, tex_dx * 0.53, tex_dy * 0.53).r);
            let stain = smoothstep(0.13, 0.34, scan(SCAN_CRACKED, world * 0.54, world_dx * 0.54, world_dy * 0.54).r);
            let cut = fract(sin(dot(floor(world * 0.87), vec2(8.916, 73.112))) * 2121.182);
            let base = max(0.0, 1.0 - up * up);
            let edge = 1.0 - smoothstep(0.0, 0.046, abs(tex.y - 0.115) - 0.062);
            (*s).color *= (0.3 + 1.76 * color.r + 0.12 * dirt) * (0.71 + 0.15 * stain + 0.09 * cut + 0.05 * edge) * (1.0 - 0.53 * joint);
            (*s).color *= 1.0 - 0.28 * base * (1.0 - smoothstep(0.03, 0.24, tex.y));
            stonework.x -= joint * sign(delta) * 0.27;
        } else {
            (*s).color *= color * 3.8;
        }
        (*s).slope = stonework.xy * 0.82;
        let damp = rain * (0.18 + 0.82 * max(0.0, up));
        (*s).rough = stonework.z * (1.0 - 0.49 * damp);
        (*s).color *= 1.0 - 0.28 * damp;
    } else if c == 16.0 {
        let st = world * 0.28;
        let st_dx = world_dx * 0.28;
        let st_dy = world_dy * 0.28;
        (*s).uv = st;
        let slab = finish_at(12, st, st_dx, st_dy);
        (*s).color *= scan(SCAN_CONCRETE, st, st_dx, st_dy) * (2.15 - 0.6 * rain);
        (*s).slope = slab.xy * (1.0 - 0.49 * rain);
        (*s).rough = slab.z * (1.0 - 0.52 * rain);
        (*s).film = rain * 0.54;
        add_rain(s, (*s).film);
    } else if c == 4.0 {
        (*s).uv = world;
        let lane = lane_paving(world, world_dx, world_dy, rain, seconds(), 0.0);
        (*s).color *= lane.color;
        (*s).slope = lane.slope;
        (*s).rough = lane.grit;
        (*s).film = lane.water;
        add_rain(s, lane.water);
    } else if c >= 6.0 && c <= 11.0 {
        let phase = modulo(seconds() + settings.clock + 16.0 * step(8.5, c), 32.0);
        var current = 0.0;
        if phase < 12.8 { current = 2.0; } else if phase < 15.0 { current = 1.0; }
        let lamp = modulo(c, 3.0);
        var glass = vec3(0.001, 0.96, 0.24);
        if lamp < 0.5 { glass = vec3(1.0, 0.007, 0.001); } else if lamp < 1.5 { glass = vec3(1.0, 0.34, 0.001); }
        (*s).color = vec3(0.004) + glass * 0.018;
        (*s).rough = 0.32;
        if abs(current - lamp) < 0.1 { (*s).emissive += glass * (2.85 + settings.night); }
    } else if c == 12.0 || c == 13.0 {
        (*s).emissive += vec3(1.0, 0.73, 0.32) * select(settings.night * 4.7, 1.9, c == 13.0);
        (*s).rough = 0.23;
    } else {
        let grain = finish_at(14, tex, tex_dx, tex_dy);
        let rail = c == 14.0 || c == 15.0;
        (*s).metal = select(0.12f, 0.83f, rail);
        var rough = 0.61;
        if c == 15.0 { rough = 0.25; } else if c == 14.0 { rough = 0.42; }
        rough += (grain.z - 0.44) * 0.55;
        (*s).rough = rough * (1.0 - 0.27 * rain);
        (*s).slope = grain.xy * select(0.23f, 0.53f, rail);
    }
}

/// A hole in the road. Looks down into it along the view ray, so the near wall
/// hides the bottom until the taxi is close. The vertex colour carries the
/// size and bearing, `under` is the road around it.
fn shade_pothole(s: ptr<function, Surface>, under: vec3<f32>, wet: f32) {
    // Metres to one unit of vertex colour, from potholes.ts.
    let color_scale = 1.5;
    let data = (*s).color;
    let tex = (*s).tex;
    let at = (*s).uv;
    let dx = (*s).world_dx.xz;
    let dy = (*s).world_dy.xz;
    let bearing = data.b * 6.2831853;
    let radii = data.rg * color_scale;
    let ahead = vec2(sin(bearing), -cos(bearing));
    let across = vec2(cos(bearing), sin(bearing));
    let crater = step(0.55, radii.x);
    let depth = 0.026 + 0.058 * clamp(mix((radii.x - 0.17) / 0.36, 0.6 + (radii.x - 0.72) / 0.8, crater), 0.0, 1.0);
    // Slabs break away unevenly. Lobes give every hole its own outline and the
    // road's own scan, slightly blurred, chips the edge.
    let turn = atan2(tex.y / radii.y, tex.x / radii.x);
    let seed = bearing * 7.0 + radii.x * 41.0;
    // The blur was a mip bias of 1.6: the footprint grows by 2 to that power.
    let blur = 0.47 * 3.0314331;
    let ragged = smoothstep(0.12, 0.32, scan(SCAN_CRACKED, at * 0.47, dx * blur, dy * blur).r);
    let edge = 1.0 - length(tex / radii) + 0.12 * sin(2.0 * turn + seed) + 0.1 * sin(3.0 * turn + seed * 2.3)
        + 0.065 * sin(7.0 * turn + seed * 4.1) + 0.24 * (ragged - 0.5);
    // Tyres drag lumps of pale asphalt out of a crater and strew them around it,
    // thinner with distance. That ring is what shows from far down the street.
    // Single lumps blur away with distance, so close the gaps between them.
    let ray = (*s).world - view.world_position;
    let far = smoothstep(6.0, 16.0, length(ray));
    let panel = abs(tex) / (radii * 1.95);
    let lumps = clamp(
        0.55 + 0.3 * far
            + 4.0 * (scan(SCAN_CRACKED, at * 0.83 + seed, dx * 0.83, dy * 0.83).r - 0.255)
            + 6.0 * (scan(SCAN_CRACKED, at * 2.1 + seed, dx * 2.1, dy * 2.1).r - 0.255),
        0.0,
        1.0,
    );
    let spill = crater * smoothstep(-0.78, -0.12, edge) * (1.0 - smoothstep(0.8, 1.0, max(panel.x, panel.y)));
    if edge < -0.13 && lumps < 1.0 - spill { discard; }
    let lean = vec2(dot(ray.xz, ahead), dot(ray.xz, across)) / max(-ray.y, 0.09 * length(ray));
    // Step down the ray until it meets the bowl.
    var down = 0.0;
    var floor_at = 0.0;
    var rim = edge;
    for (var i = 1; i <= 7; i++) {
        floor_at = depth * smoothstep(0.0, 0.3, rim);
        if down >= floor_at { break; }
        down += depth / 7.0;
        rim = edge + length(tex / radii) - length((tex + lean * down) / radii);
    }
    let fall = smoothstep(0.0, 0.3, rim);
    let hit = tex + lean * min(down, floor_at);
    let spot = at + ahead * (hit.x - tex.x) + across * (hit.y - tex.y);
    // Walls lean inward. Their slope is that of the bowl at the point seen.
    let outward = hit / (radii * radii * max(0.08, length(hit / radii)));
    let wall = clamp(rim / 0.3, 0.0, 1.0);
    let steep = depth * 6.0 * wall * (1.0 - wall) / 0.3 * step(0.001, rim);
    let gravel = finish_at(11, spot * 0.71, dx * 0.71, dy * 0.71);
    let stones = scan(SCAN_CRACKED, spot * 1.3, dx * 1.3, dy * 1.3);
    let pebble = smoothstep(0.1, 0.34, stones.r);
    // Dark enough to pick out from the driver's seat in time to steer round.
    var bottom = mix(vec3(0.013, 0.0115, 0.01), vec3(0.105, 0.096, 0.084), pebble * (0.45 + 0.55 * ragged));
    // Crumbled asphalt around the lip is dry and pale, with a dark crack.
    let crumb = smoothstep(-0.13, -0.02, edge) * (1.0 - smoothstep(0.0, 0.06, edge));
    var lip = under * (1.0 + 0.3 * crumb * (1.0 - 0.6 * wet)) * (1.0 - 0.62 * smoothstep(-0.07, 0.0, edge));
    let rubble = mix(vec3(0.075, 0.07, 0.063), vec3(0.35, 0.33, 0.29) * (1.0 + 0.3 * far), smoothstep(0.12, 0.6, lumps)) * (1.0 - 0.35 * wet);
    // The GLSL had the edges the other way round, which Metal leaves undefined.
    lip = mix(lip, rubble, crater * (1.0 - smoothstep(-0.05, 0.01, edge)));
    // The deep ones fall away into black under the near wall.
    bottom *= 1.0 - crater * (0.5 - 0.3 * smoothstep(0.3, 1.0, fall) + 0.35 * far);
    (*s).color = mix(lip, bottom * (1.0 - (0.45 + 0.3 * crater) * wall * (1.0 - wall) * 4.0), step(0.0, edge));
    if edge > 0.0 {
        var slope = clamp(-(ahead * outward.x + across * outward.y) * steep, vec2(-0.8), vec2(0.8)) + gravel.xy * 1.5;
        // Rain stands in the bottom and turns it into a dark mirror.
        let pool = smoothstep(0.55, 0.8, fall) * smoothstep(0.12, 0.5, wet);
        (*s).color *= 1.0 - 0.55 * pool - 0.2 * wet;
        slope *= 1.0 - 0.94 * pool;
        slope += pool * 0.05 * finish_at(15, spot * 0.9 + seconds() * vec2(0.07, -0.13), dx * 0.9, dy * 0.9).xy;
        (*s).slope = slope;
        (*s).rough = mix(0.95 - 0.3 * wet, 0.09, pool);
        (*s).film = max(wet * 0.4, pool);
    }
}

fn shade_paint(s: ptr<function, Surface>) {
    let c = (*s).kind;
    let p = (*s).world.xz;
    let dx = (*s).world_dx.xz;
    let dy = (*s).world_dy.xz;
    (*s).uv = p;
    (*s).graded = true;
    // Kind 18 lies in a tunnel.
    let wet = select(settings.rain, 0.0, c == 18.0);
    let road = lane_paving(p, dx, dy, wet, seconds(), 0.0);
    let under = road.color;
    (*s).slope = road.slope;
    (*s).rough = road.grit;
    (*s).film = road.water;
    if c == 44.0 {
        // potholeKind
        shade_pothole(s, under, wet);
    } else {
        // Worn and chipped paint exposes the same material as the adjacent road.
        let chip = smoothstep(0.157, 0.235, scan(SCAN_CRACKED, p * 0.19, dx * 0.19, dy * 0.19).r);
        let cover = 0.27 + 0.715 * chip;
        (*s).color = mix(under, (*s).color * (0.835 - 0.216 * wet), cover);
        if c == 18.0 { (*s).emissive += (*s).color * vec3(0.48, 0.257, 0.121); }
        (*s).rough = mix((*s).rough, 0.56 - 0.33 * wet, 0.84 * cover);
        (*s).slope *= 1.0 - 0.47 * cover;
    }
    // Rings run on across the lines. In a tunnel the film is 0, so none there.
    add_rain(s, (*s).film);
}

/// Sava and Danube. This has no branches, so it may take screen derivatives of
/// the ripples that bend the next, finer layer.
fn shade_water(s: ptr<function, Surface>) {
    let rain = settings.rain;
    let p = (*s).world.xz;
    let dx = (*s).world_dx.xz;
    let dy = (*s).world_dy.xz;
    let drift = vec2(-0.021, 0.013) * seconds();
    // Carry the wind ripples on a slower, longer current. Change both
    // their amplitude and direction so the river has no visible grid.
    let broad_scale = vec2(0.0036, 0.0047);
    let current = finish_at(15, p * broad_scale + drift * 0.162, dx * broad_scale, dy * broad_scale);
    let current_dx = dpdx(current.xy);
    let current_dy = dpdy(current.xy);
    let swell_scale = vec2(0.061, 0.039);
    let swell = finish_at(
        15,
        p * swell_scale + drift * 0.51 + 0.36 * current.xy,
        dx * swell_scale + 0.36 * current_dx,
        dy * swell_scale + 0.36 * current_dy,
    );
    let swell_dx = dpdx(swell.xy);
    let swell_dy = dpdy(swell.xy);
    let crosswind = mat2x2<f32>(0.8, 0.6, -0.6, 0.8);
    let wind = finish_at(
        15,
        crosswind * p * 0.147 + drift.yx + 0.066 * swell.xy,
        crosswind * dx * 0.147 + 0.066 * swell_dx,
        crosswind * dy * 0.147 + 0.066 * swell_dy,
    );
    let breeze = 0.64 + 1.73 * min(0.174, length(current.xy)) + rain * 0.41;
    let ripple = (swell.xy + 0.64 * (wind.xy * crosswind) + 0.26 * current.xy) * breeze;
    // 0x274a4d in linear light.
    (*s).color = vec3(0.0202886, 0.0684782, 0.0742136);
    // The GLSL sets the normal to normalize(vec3(ripple.x, 1, ripple.y)). On a
    // level surface with uv along x and z this slope gives the same one.
    (*s).uv = p;
    (*s).slope = ripple / sqrt(1.0 + dot(ripple, ripple));
    (*s).rough = mix(swell.z, wind.z, 0.54) + rain * 0.062;
    (*s).metal = 0.0;
    (*s).film = 1.0;
    // The sheet can be wound either way. Its plane, turned to the eye, is up.
    (*s).normal = vec3(0.0, 1.0, 0.0);
    (*s).graded = true;
}
