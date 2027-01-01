// Walls, windows, shop fronts and roofs. Port of wallShader in src/materials.ts
// with the headers it uses from src/city-surfaces.ts and src/waterfront/facades.ts.
import super::common::{
    Surface, settings, city_surface, repeat_sampler, facade_color, local_map, clamp_sampler,
    SCAN_STONE, SCAN_TILES, finish_at, scan, unpack_surface, modulo, room_seed, seconds
};
import super::stickers::{unstuck, painted_iron};
import bevy_pbr::render::mesh_view_bindings::view;

// ---- tables ----------------------------------------------------------------
// Printed from src/quarters/families.ts and src/novi/families.ts. Kits come in
// the order of their kind from 72. The last 19 are the skins of the old town.
const KIT_CELL = array<f32, 31>(0.000, 1.000, 2.000, 3.000, 4.000, 5.000, 6.000, 7.000, 8.000, 9.000, 10.000, 11.000, 12.000, 13.000, 14.000, 15.000, 16.000, 17.000, 18.000, 19.000, 20.000, 21.000, 22.000, 23.000, 24.000, 25.000, 25.000, 26.000, 26.000, 27.000, 27.000);
const KIT_SILL = array<f32, 31>(0.353, 0.360, 0.350, 0.113, 0.340, 0.333, 0.327, 0.360, 0.000, 0.000, 0.167, 0.333, 0.297, 0.297, 0.239, 0.328, 0.333, 0.337, 0.323, 0.280, 0.115, 0.073, 0.103, 0.264, 0.281, 0.329, 0.329, 0.000, 0.000, 0.000, 0.000);
const KIT_HEAD = array<f32, 31>(0.853, 0.873, 0.867, 0.873, 0.850, 0.783, 0.800, 0.853, 0.000, 0.000, 0.873, 0.833, 0.756, 0.756, 0.778, 0.807, 0.828, 0.807, 0.765, 0.800, 0.885, 0.927, 0.862, 0.744, 0.756, 0.786, 0.786, 0.000, 0.000, 0.000, 0.000);
const KIT_WINDOWS = array<f32, 31>(6.000, 6.000, 3.000, 3.000, 6.000, 6.000, 3.000, 3.000, 3.000, 3.000, 6.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 6.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000);
const SKIN_ROW = array<f32, 19>(-1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, -1.000, 0.000, 1.000, 0.000, 1.000, 0.000, 1.000);
const SKIN_AXIS = array<f32, 19>(3.600, 3.600, 2.700, 3.300, 3.400, 3.200, 3.000, 3.100, 3.200, 2.700, 2.200, 2.500, 3.400, 3.300, 3.300, 3.000, 3.000, 3.000, 3.000);
const SKIN_BASE = array<f32, 19>(2.000, 2.000, 1.000, 2.000, 0.000, 3.000, 2.000, 0.000, 0.000, 0.000, 0.000, 3.000, 3.000, 0.000, 3.000, 0.000, 0.000, 0.000, 0.000);
const SKIN_SOOT = array<f32, 19>(0.900, 0.800, 1.000, 0.700, 0.500, 0.400, 0.350, 0.200, 0.120, 0.120, 0.150, 0.800, 0.350, 0.400, 0.400, 0.800, 1.000, 0.300, 0.000);
const SKIN_LOSS = array<f32, 19>(0.000, 0.000, 0.350, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.600, 0.000, 0.000, 0.000, 0.000, 0.250, 0.000, 0.000);
const SKIN_ROLLS = array<f32, 19>(1.000, 1.000, 0.500, 1.000, 1.000, 1.000, 1.000, 1.000, 0.000, 0.000, 0.000, 0.350, 0.000, 1.000, 1.000, 1.000, 1.000, 1.000, 1.000);
const SKIN_BARS = array<f32, 19>(0.000, 0.000, 0.000, 1.000, 1.000, 0.000, 1.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 1.000, 0.000, 0.000, 0.000, 0.000);
/// First kind of the kits, how many there are, and how many come before the skins.
const NOVI: f32 = 72.0;
const KITS: f32 = 31.0;
const SLABS: f32 = 12.0;

// Printed from src/waterfront/facades.ts, one entry per face from kind 140.
const WATERFRONT: f32 = 140.0;
const FACES: f32 = 12.0;
const FACE_LATTICE: i32 = 5;
const FACE_CORAL: i32 = 7;
const FACE_RAW: i32 = 11;
/// Window in the bay: left, right, sill, head.
const BW_WINDOW = array<vec4<f32>, 12>(
    vec4<f32>(0.025, 0.975, 0.060, 0.965), vec4<f32>(0.050, 0.720, 0.160, 0.985), vec4<f32>(0.270, 0.740, 0.155, 0.930),
    vec4<f32>(0.270, 0.730, 0.300, 0.860), vec4<f32>(0.190, 0.810, 0.100, 0.970), vec4<f32>(0.220, 0.660, 0.300, 0.860),
    vec4<f32>(0.200, 0.600, 0.090, 0.930), vec4<f32>(0.300, 0.700, 0.140, 0.880), vec4<f32>(0.000, 1.000, 0.360, 0.900),
    vec4<f32>(0.090, 0.910, 0.100, 0.930), vec4<f32>(0.060, 0.940, 0.030, 0.870), vec4<f32>(0.040, 0.960, 0.060, 0.930)
);
/// Storeys joined, floor band, side panel, shift of every second storey.
const BW_LAYOUT = array<vec4<f32>, 12>(
    vec4<f32>(1.000, 0.030, 0.000, 0.000), vec4<f32>(1.000, 0.150, 0.250, 0.500), vec4<f32>(1.000, 0.150, 0.000, 0.450),
    vec4<f32>(1.000, 0.000, 0.000, 0.000), vec4<f32>(4.000, 0.000, 0.000, 0.000), vec4<f32>(1.000, 0.105, 0.000, 0.000),
    vec4<f32>(1.000, 0.000, 0.200, 0.000), vec4<f32>(1.000, 0.000, 0.000, 0.000), vec4<f32>(1.000, 0.000, 0.000, 0.000),
    vec4<f32>(2.000, 0.000, 0.000, 0.000), vec4<f32>(1.000, 0.120, 0.000, 0.000), vec4<f32>(1.000, 0.060, 0.000, 0.000)
);
const BW_MULLIONS = array<f32, 12>(2.000, 2.000, 2.000, 2.000, 1.000, 2.000, 1.000, 1.000, 3.000, 3.000, 2.000, 1.000);
const BW_BAND = array<vec3<f32>, 12>(
    vec3<f32>(0.0999, 0.1248, 0.1470), vec3<f32>(0.6514, 0.6654, 0.6514), vec3<f32>(0.6240, 0.5906, 0.5457),
    vec3<f32>(0.4851, 0.4452, 0.3813), vec3<f32>(0.6939, 0.6724, 0.6376), vec3<f32>(0.7157, 0.7157, 0.6867),
    vec3<f32>(0.6724, 0.6445, 0.5906), vec3<f32>(0.4342, 0.0844, 0.0423), vec3<f32>(0.6240, 0.5711, 0.4678),
    vec3<f32>(0.7682, 0.7379, 0.6514), vec3<f32>(0.6939, 0.6724, 0.6376), vec3<f32>(0.3968, 0.3712, 0.3231)
);
const BW_PANEL = array<vec3<f32>, 12>(
    vec3<f32>(0.0331, 0.0395, 0.0467), vec3<f32>(0.0331, 0.0395, 0.0467), vec3<f32>(0.0742, 0.0529, 0.0409),
    vec3<f32>(0.2051, 0.1620, 0.1441), vec3<f32>(0.0242, 0.0284, 0.0369), vec3<f32>(0.0356, 0.0437, 0.0513),
    vec3<f32>(0.2623, 0.1714, 0.0908), vec3<f32>(0.4342, 0.0844, 0.0423), vec3<f32>(0.0356, 0.0369, 0.0423),
    vec3<f32>(0.0782, 0.0704, 0.0595), vec3<f32>(0.0273, 0.0262, 0.0252), vec3<f32>(0.1144, 0.1046, 0.0908)
);

/// What a facade returns: colour, tangent normal XY with roughness, share of glass.
struct Facade {
    paint: vec3<f32>,
    sheet: vec3<f32>,
    glazing: f32,
}

// ---- rooms and displays ----------------------------------------------------
// Only the blurred brightness of the shop photos is used, so no sign shows up
// in a flat. Projecting toward the rear wall gives some parallax.
fn room_depth(opening: vec2<f32>, ray: vec3<f32>, n: vec3<f32>, choice: f32) -> f32 {
    let across = vec2<f32>(dot(ray.xz, vec2<f32>(n.z, -n.x)), ray.y);
    let inside = opening + 0.39 * across / max(1.0, abs(dot(ray, n)));
    let border = min(inside, 1.0 - inside);
    let back = smoothstep(-0.04, 0.1, min(border.x, border.y));
    var panel = clamp(inside, vec2<f32>(0.0), vec2<f32>(1.0));
    // Crop the wide display to the narrow window, with an offset per room, so
    // windows can share a photo without tiling it.
    panel.x = 0.595 * panel.x + 0.405 * fract(choice * 7.249);
    if choice > 0.5 { panel.x = 1.0 - panel.x; }
    // Offices, living areas and bars, cropped inside their window frames.
    var at = vec2<f32>(0.563, 0.058) + panel * vec2<f32>(0.291, 0.156);
    var layer = 6;
    var tint = 9.4;
    if choice < 0.34 {
        at = vec2<f32>(0.219, 0.788) + panel * vec2<f32>(0.123, 0.17);
        layer = 4;
        tint = 3.8;
    } else if choice < 0.65 {
        at = vec2<f32>(0.063, 0.791) + panel * vec2<f32>(0.278, 0.174);
        layer = 5;
        tint = 5.3;
    }
    let mip = 2.72 + 2.85 * smoothstep(19.0, 93.0, length(ray));
    let furniture = textureSampleLevel(facade_color, repeat_sampler, at, layer, mip).rgb;
    let luminance = dot(furniture, vec3<f32>(0.25, 0.63, 0.12));
    return mix(0.56 + 0.13 * panel.y, clamp(0.31 + tint * 0.83 * luminance, 0.36, 1.54), back);
}

/// Lit rooms. The sheet repeats, but every window has its own light.
fn window_light(s: ptr<function, Surface>, style: f32, glazing: f32, paint: vec3<f32>) -> vec3<f32> {
    let office = style == 8.0 || style == 9.0;
    var bays = 3.0;
    if style == 8.0 { bays = 5.0; }
    else if style == 9.0 { bays = 7.0; }
    else if style == 10.0 { bays = 1.0; }
    else if style == 11.0 { bays = 2.0; }
    let grid = (*s).tex * vec2<f32>(bays, 2.0);
    let unit = fract(grid);
    let room = room_seed(floor(grid));
    let lit = smoothstep(0.52, 0.92, room.x);
    let edge = min(unit, 1.0 - unit);
    var opening = glazing * smoothstep(0.028, 0.111, edge.y);
    if style == 8.0 {
        // The continuous glass curtain wall has opaque spandrels and mullions.
        opening *= smoothstep(0.026, 0.084, edge.x) * (1.0 - smoothstep(0.68, 0.741, unit.y));
        opening *= smoothstep(0.018, 0.154, paint.g);
    } else if style != 9.0 {
        opening *= smoothstep(0.008, 0.08, edge.x);
    }
    if lit * opening < 0.001 { return vec3<f32>(0.0); }
    let local = vec2<f32>(1.0 - unit.x, unit.y);
    let depth = room_depth(local, (*s).world - view.world_position, (*s).normal, room.z);
    let shade = mix(unit.x, 1.0 - unit.x, step(0.5, room.z));
    var light = depth * (0.44 + 0.48 * smoothstep(0.08, 0.78, unit.y));
    if office {
        let tube = smoothstep(0.55, 0.59, unit.y) * (1.0 - smoothstep(0.602, 0.647, unit.y));
        light = 0.085 + 0.84 * light + 0.26 * tube * smoothstep(0.06, 0.16, edge.x);
    } else {
        light *= 0.48 + 0.52 * smoothstep(0.14, 0.195, shade - 0.205 * room.y);
        light += 0.097 * smoothstep(0.58, 0.89, unit.y);
    }
    let warm = vec3<f32>(1.0, 0.54, 0.248);
    let cool = vec3<f32>(0.62, 0.806, 1.0);
    let tint = mix(warm, cool, smoothstep(0.51, 0.97, room.y + select(0.0, 0.24, office)));
    return tint * lit * opening * light * (0.55 + 0.45 * room.z) * 2.3;
}

/// Shop windows. The case stays dark at its edges, the lamps, lettering and
/// pale shelves in the photo carry the highlights.
fn display_light(s: ptr<function, Surface>, photo: vec3<f32>, strength: f32, kind: f32) -> vec3<f32> {
    var paint = photo;
    let tex = (*s).tex;
    let brightness = dot(paint, vec3<f32>(0.24, 0.69, 0.07));
    let lamp = smoothstep(0.29, 0.82, brightness);
    let shop = room_seed(floor(tex) + vec2<f32>(0.5, 0.5));
    var level = 0.68 + 0.36 * shop.x;
    if kind == 34.0 || kind == 36.0 {
        // A changing wash from the phone demo and travel agency screens.
        var box = vec4<f32>(0.327, 0.411, 0.716, 0.746);
        if kind == 34.0 { box = vec4<f32>(0.37, 0.43, 0.516, 0.724); }
        let edge = min(fract(tex) - box.xy, box.zw - fract(tex));
        let monitor = smoothstep(-0.018, 0.034, min(edge.x, edge.y));
        let slide = sin((seconds() + shop.z * 13.0) * 0.53);
        let wash = mix(vec3<f32>(0.83, 1.14, 1.4), vec3<f32>(1.32, 0.98, 0.87), 0.5 + 0.46 * slide);
        paint *= mix(vec3<f32>(1.0), wash, monitor);
        level += 0.26 * monitor;
    }
    let side = smoothstep(0.018, 0.108, min(fract(tex.x), 1.0 - fract(tex.x)));
    let glow = (0.52 + 0.39 * side + 0.86 * lamp) * level;
    let warm = kind == 17.0 || kind == 19.0 || (kind >= 22.0 && kind <= 24.0) || kind == 38.0 || kind == 43.0 || kind == 45.0 || kind >= 48.0;
    let cool = kind == 18.0 || kind == 32.0 || kind == 34.0 || kind == 37.0 || kind == 42.0 || kind == 46.0;
    var temperature = shop.y;
    if warm { temperature = 0.27 * shop.y; }
    else if cool { temperature = 0.76 + 0.24 * shop.y; }
    let tone = mix(vec3<f32>(1.06, 0.765, 0.49), vec3<f32>(0.896, 0.968, 1.065), temperature);
    return paint * strength * mix(vec3<f32>(1.0, 0.89, 0.74), tone * glow, settings.night);
}

/// One cell of a photo sheet at the mesh coordinates, repeated.
fn sample_panel(s: ptr<function, Surface>, layer: i32, tiling: vec2<f32>, cell: vec2<f32>) -> Facade {
    let pad = vec2<f32>(0.007, 0.009);
    let q = (mix(pad, 1.0 - pad, fract((*s).tex)) + cell) / tiling;
    let dx = (*s).tex_dx / tiling;
    let dy = (*s).tex_dy / tiling;
    var f: Facade;
    f.sheet = finish_at(layer, q, dx, dy);
    f.paint = textureSampleGrad(facade_color, repeat_sampler, q, layer, dx, dy).rgb;
    f.glazing = 0.0;
    return f;
}

// ---- Novi Beograd slabs and the old quarters -------------------------------
fn cloudy(p: vec2<f32>) -> f32 {
    let i = floor(p);
    var f = fract(p);
    f *= f * (3.0 - 2.0 * f);
    return mix(
        mix(room_seed(i).x, room_seed(i + vec2<f32>(1.0, 0.0)).x, f.x),
        mix(room_seed(i + vec2<f32>(0.0, 1.0)).x, room_seed(i + vec2<f32>(1.0)).x, f.x),
        f.y
    );
}

/// Weather on render: broad stains, streaks under the eaves, plaster gone from
/// the foot of the wall, the finish of the ground floor and a few tags.
fn weather(
    s: ptr<function, Surface>, skin: i32, bay: vec2<f32>, v: f32, cover: f32, open: f32,
    paint: ptr<function, vec3<f32>>, sheet: ptr<function, vec3<f32>>
) {
    let block = floor(bay.y / 64.0);
    let level = bay.y - 64.0 * block;
    let high = (level + v) * 3.05;
    let axis = SKIN_AXIS[skin];
    let metre = fract((*s).tex.x * 3.0) * axis;
    // The wall in metres, with its derivatives.
    let facing_z = abs((*s).normal.z) > 0.69;
    let wall = vec2<f32>(select((*s).world.z, (*s).world.x, facing_z), (*s).world.y);
    let wall_dx = vec2<f32>(select((*s).world_dx.z, (*s).world_dx.x, facing_z), (*s).world_dx.y);
    let wall_dy = vec2<f32>(select((*s).world_dy.z, (*s).world_dy.x, facing_z), (*s).world_dy.y);
    let wall_width = abs(wall_dx) + abs(wall_dy);
    // Pixel size in metres along the bay, and in storeys.
    let tex_width = abs((*s).tex_dx) + abs((*s).tex_dy);
    let metre_width = tex_width.x * 3.0 * axis;
    let v_width = tex_width.y * 2.0;

    let blot = 0.62 * cloudy(wall * vec2<f32>(0.29, 0.35) + 90.0) + 0.38 * cloudy(wall * vec2<f32>(1.1, 1.3) + 40.0);
    let run = mix(cloudy(vec2<f32>(wall.x * 4.6, wall.y * 0.23) + 300.0), 0.5, smoothstep(0.12, 0.5, wall_width.x));
    let soot = SKIN_SOOT[skin] * (0.35 + 0.3 * block);
    let skinny = max(cover, 0.35 * (1.0 - open));
    let stain = clamp(soot * (0.75 * smoothstep(0.5, 0.92, run) * smoothstep(0.2, 0.7, blot) + 0.6 * smoothstep(0.38, 0.75, blot)), 0.0, 1.0);
    *paint *= mix(vec3<f32>(1.0), vec3<f32>(0.66, 0.63, 0.6), stain * skinny);
    // Splashes from the pavement darken the lowest metre.
    *paint *= 1.0 - (0.12 + 0.16 * soot) * (1.0 - smoothstep(0.1, 1.5, high)) * skinny;
    if level > 0.5 && SKIN_LOSS[skin] < 0.3 { return; }
    let grain = scan(SCAN_STONE, wall * 0.37, wall_dx * 0.37, wall_dy * 0.37).r * 5.6;
    let base = SKIN_BASE[skin];
    if level < 0.5 {
        if base == 1.0 {
            // Horizontal joints of the rusticated ground floor.
            let course = fract(v * 8.0);
            let w = v_width * 8.0;
            let joint = (1.0 - smoothstep(0.05, 0.09 + w, course)) * (1.0 - smoothstep(0.3, 0.8, w));
            *paint *= 1.0 - 0.42 * joint * cover;
            *paint *= 1.0 - 0.1 * cover;
        } else if base == 2.0 {
            let slab = vec2<f32>(metre / 0.62, v * 7.0);
            let w = vec2<f32>(metre_width / 0.62, v_width * 7.0);
            let edge = min(fract(slab), 1.0 - fract(slab));
            let joint = 1.0 - min(smoothstep(0.0, 0.025 + w.x, edge.x), smoothstep(0.0, 0.04 + w.y, edge.y));
            let stone_tone = mix(vec3<f32>(0.2, 0.18, 0.155), vec3<f32>(0.27, 0.245, 0.205), room_seed(floor(slab) + bay).x) * (0.75 + 0.28 * grain);
            *paint = mix(*paint, stone_tone * (1.0 - 0.3 * joint * (1.0 - smoothstep(0.2, 0.7, w.x))), cover);
        }
        if base > 0.0 {
            *paint = mix(*paint, vec3<f32>(0.115, 0.11, 0.104) * (0.7 + 0.35 * grain), cover * (1.0 - smoothstep(0.14, 0.146, v)));
        }
        if SKIN_BARS[skin] > 0.0 && open > 0.5 && v < 0.9 {
            let bar = abs(fract(metre / 0.13) - 0.5);
            let w = metre_width / 0.13;
            let rail = abs(fract(v * 5.0) - 0.5);
            let iron = painted_iron((*s).world) * max(smoothstep(0.36 - w, 0.36 + w, bar) * (1.0 - smoothstep(0.4, 1.2, w)), smoothstep(0.465, 0.475, rail));
            *paint = mix(*paint, vec3<f32>(0.16, 0.165, 0.16), 0.92 * iron);
            (*sheet).z = mix((*sheet).z, 0.6, iron);
        }
    }
    // Brick shows where the plaster has fallen, close to the ground first.
    let loss = SKIN_LOSS[skin] * (0.55 + 0.25 * block) * (1.0 - smoothstep(0.1, 3.4, high)) + 0.1 * SKIN_LOSS[skin];
    let bare = cover * smoothstep(0.93 - 0.5 * loss, 0.96 - 0.5 * loss, blot + 0.35 * (grain - 1.0)) * step(0.02, loss);
    if bare > 0.01 {
        let brick = vec2<f32>(wall.x * 4.0 + 0.5 * modulo(floor(wall.y * 13.0), 2.0), wall.y * 13.0);
        let edge = min(fract(brick), 1.0 - fract(brick));
        let mortar = 1.0 - min(smoothstep(0.02, 0.07, edge.x), smoothstep(0.05, 0.16, edge.y));
        let clay = mix(vec3<f32>(0.25, 0.105, 0.062), vec3<f32>(0.35, 0.165, 0.1), room_seed(floor(brick)).x);
        let joints = 0.8 * mortar * (1.0 - smoothstep(0.2, 0.6, wall_width.y * 13.0));
        *paint = mix(*paint, mix(clay, vec3<f32>(0.36, 0.33, 0.29), joints), bare);
        (*sheet).z = mix((*sheet).z, 0.95, bare);
    }
    // One bay in seven carries a tag. It is a drawing on the last sheet.
    let mark = room_seed(bay + vec2<f32>(31.0, f32(skin)));
    if level < 0.5 && mark.x < 0.05 + 0.045 * block && cover > 0.3 {
        let at = vec2<f32>((metre - 0.25 - mark.y * 0.5) / 1.7, (high - 0.35 - 0.5 * mark.z) / 1.35);
        if min(at.x, at.y) > 0.01 && max(at.x, at.y) < 0.99 {
            let q = vec2<f32>(
                0.5 + (0.8 + 0.2 * at.x) * 0.5,
                (0.5 + (0.05 + 0.43 * at.y + select(0.465, 0.0, mark.z < 0.5)) * 0.5) * 0.5
            );
            let dx = wall_dx * 0.06;
            let dy = wall_dy * 0.06;
            let ink = smoothstep(0.4, 0.6, textureSampleGrad(city_surface, repeat_sampler, q, 23, dx, dy).a);
            var spray = vec3<f32>(0.03);
            if mark.y >= 0.4 {
                spray = textureSampleGrad(facade_color, repeat_sampler, q, 14, dx, dy).rgb
                    * mix(vec3<f32>(0.7), vec3<f32>(0.8, 1.6, 1.9), mark.y);
            }
            *paint = mix(*paint, spray, ink * 0.86);
        }
    }
}

/// Each flat closes its own rollers. The sheet only holds bare windows, the
/// storey picks one of its two rows and every blind gets a height and colour.
fn kit_panel(s: ptr<function, Surface>, family: i32, tint: vec3<f32>) -> Facade {
    let tex = (*s).tex;
    let skin = family - i32(SLABS);
    let k = KIT_CELL[family];
    let storey = floor(tex.y * 2.0 + 0.0001);
    let v = clamp(tex.y * 2.0 - storey, 0.0, 1.0);
    let bay = vec2<f32>(floor(tex.x * 3.0), storey);
    var row = -1.0;
    if skin >= 0 { row = SKIN_ROW[skin]; }
    if row < 0.0 { row = step(0.5, room_seed(bay + vec2<f32>(k * 7.0, 3.0)).y); }
    let at = unstuck(vec2<f32>(fract(tex.x), (row + clamp(v, 0.004, 0.996)) * 0.5), family, bay, (*s).world);
    let cell = vec2<f32>(modulo(k, 2.0), 1.0 - floor(modulo(k, 4.0) * 0.5));
    let q = (mix(vec2<f32>(0.002), vec2<f32>(0.998), at) + cell) / 2.0;
    let dx = (*s).tex_dx / 2.0;
    let dy = (*s).tex_dy / 2.0;
    let bank = i32(floor(k * 0.25));
    let relief = textureSampleGrad(city_surface, repeat_sampler, q, 17 + bank, dx, dy);
    var paint = textureSampleGrad(facade_color, repeat_sampler, q, 8 + bank, dx, dy).rgb;
    var sheet = unpack_surface(relief.rgb);
    let open = smoothstep(0.7, 0.93, relief.a);
    let cover = 1.0 - min(1.0, 2.0 * abs(relief.a - 0.5));
    var glazing = open * (1.0 - smoothstep(0.22, 0.42, sheet.z));
    paint *= mix(vec3<f32>(1.0), tint, cover);
    if open > 0.01 && KIT_HEAD[family] > 0.0 {
        let n = KIT_WINDOWS[family];
        let sill = KIT_SILL[family];
        let head = KIT_HEAD[family];
        let flat_ = room_seed(vec2<f32>(floor(tex.x * n), storey) + vec2<f32>(11.0, k));
        let home = room_seed(vec2<f32>(floor(tex.x * 3.0), storey) + vec2<f32>(5.0, k + 29.0));
        var none = 0.4;
        if skin >= 0 { none = 1.0 - 0.6 * SKIN_ROLLS[skin]; }
        var drop = 0.12 + 0.8 * flat_.y;
        if flat_.x < none { drop = 0.0; }
        else if flat_.x < 0.56 { drop = 1.03; }
        let edge = head - drop * (head - sill);
        let w = max((abs((*s).tex_dx.y) + abs((*s).tex_dy.y)) * 2.0, 0.0015);
        let shut = open * smoothstep(edge - w, edge + w, v) * step(0.001, drop);
        if shut > 0.0 {
            var blind = vec3<f32>(0.17, 0.27, 0.22);
            if home.z < 0.4 { blind = vec3<f32>(0.66, 0.66, 0.63); }
            else if home.z < 0.58 { blind = vec3<f32>(0.5, 0.47, 0.39); }
            else if home.z < 0.74 { blind = vec3<f32>(0.33, 0.2, 0.12); }
            else if home.z < 0.86 { blind = vec3<f32>(0.47, 0.34, 0.16); }
            else if home.z < 0.94 { blind = vec3<f32>(0.32, 0.37, 0.4); }
            let slat = fract(v * 56.0);
            let fade = 1.0 - smoothstep(0.12, 0.42, w * 56.0);
            blind *= 0.9 + 0.16 * home.x + 0.13 * fade * (slat - 0.5) - 0.32 * fade * smoothstep(0.86, 0.95, slat);
            blind *= 1.0 - 0.42 * smoothstep(head - 0.075, head, v);
            blind *= 1.0 - 0.5 * (1.0 - smoothstep(edge + 0.008, edge + 0.014, v));
            paint = mix(paint, blind, shut);
            sheet = mix(sheet, vec3<f32>(0.0, 0.26 * fade * (slat - 0.5), 0.52), shut);
            glazing *= 1.0 - shut;
        }
    }
    if skin >= 0 { weather(s, skin, bay, v, cover, open, &paint, &sheet); }
    return Facade(paint, sheet, glazing);
}

// ---- Beograd na vodi -------------------------------------------------------
/// The part of a pixel w wide which lies between a and b.
fn covered(u: f32, a: f32, b: f32, w: f32) -> f32 {
    return clamp((u - a) / w + 0.5, 0.0, 1.0) * clamp((b - u) / w + 0.5, 0.0, 1.0);
}

/// One bay by one storey holds one window, drawn from the tables above.
fn waterfront_wall(s: ptr<function, Surface>, k: i32, wall: vec3<f32>) -> Facade {
    let hole = BW_WINDOW[k];
    let plan = BW_LAYOUT[k];
    let band = BW_BAND[k];
    let cladding = BW_PANEL[k];
    let mullions = BW_MULLIONS[k];
    let twice = vec2<f32>(1.0, 2.0);
    let g = (*s).tex * twice;
    let g_dx = (*s).tex_dx * twice;
    let g_dy = (*s).tex_dy * twice;
    let w = clamp(abs(g_dx) + abs(g_dy), vec2<f32>(0.003), vec2<f32>(1.0));
    let storey = floor(g.y + 0.0001);
    let v = g.y - storey;
    let along = g.x + plan.w * modulo(storey, 2.0);
    let bay = floor(along);
    let u = along - bay;
    let flat_ = room_seed(vec2<f32>(bay, storey) + vec2<f32>(3.0, f32(k) * 7.0));
    let across = covered(u, hole.x, hole.y, w.x);
    var spandrel = 0.0;
    var up = 0.0;
    if plan.x > 1.5 {
        // Windows of several storeys joined into one tall slot.
        let part = modulo(storey, plan.x) + v;
        up = covered(part, hole.z, plan.x - 1.0 + hole.w, w.y);
        spandrel = up * (1.0 - covered(v, 0.16, 0.97, w.y));
    } else {
        up = covered(v, hole.z, hole.w, w.y);
    }
    var window = across * up;
    var paint = wall;
    let grain_scale = vec2<f32>(0.9, 0.8);
    let grain = scan(SCAN_STONE, g * grain_scale, g_dx * grain_scale, g_dy * grain_scale).r;
    paint *= 0.86 + 0.55 * grain;
    var beside = 0.0;
    if plan.z > 0.0 { beside = up * covered(u, hole.y, hole.y + plan.z, w.x); }
    paint = mix(paint, cladding * (0.9 + 0.3 * flat_.z), beside);
    if k == FACE_CORAL {
        // Coral ribs round fields of three bays and four storeys.
        let rib = max(
            1.0 - covered(fract(g.x / 3.0), 0.05, 0.95, w.x / 3.0),
            1.0 - covered(fract(g.y * 0.25), 0.045, 0.955, w.y * 0.25)
        );
        paint = mix(paint, band, rib);
        window *= 1.0 - rib;
    }
    if plan.y > 0.0 {
        let strip = 1.0 - covered(v, plan.y, 2.0, w.y);
        paint = mix(paint, band * (0.8 + 0.8 * grain), strip);
        window *= 1.0 - strip;
    }
    if k == FACE_LATTICE {
        let rib = 1.0 - covered(u, 0.07, 0.93, w.x);
        paint = mix(paint, band, rib);
        window *= 1.0 - rib;
    }
    // Glass behind a thin dark frame, set back so its head and side are in shade.
    let local = vec2<f32>((u - hole.x) / (hole.y - hole.x), (v - hole.z) / (hole.w - hole.z));
    let cell = fract(local.x * mullions);
    let bar = w.x * mullions / (hole.y - hole.x);
    let frame = max(1.0 - covered(cell, 0.045, 0.955, bar), 1.0 - covered(local.y, 0.03, 0.97, w.y / (hole.w - hole.z)));
    let curtain = step(0.55, flat_.x) * step(flat_.y * 0.8 + 0.12, abs(local.x - step(0.5, flat_.z)));
    var glass = mix(vec3<f32>(0.021, 0.03, 0.04), vec3<f32>(0.06, 0.088, 0.115), flat_.y);
    glass = mix(glass, vec3<f32>(0.27, 0.255, 0.235) * (0.7 + 0.5 * flat_.z), curtain * 0.62);
    let shade = (1.0 - 0.55 * smoothstep(0.82, 1.0, local.y)) * (1.0 - 0.3 * smoothstep(0.9, 1.0, local.x));
    var opening = mix(glass * shade, vec3<f32>(0.032, 0.034, 0.037), frame * 0.85);
    opening = mix(opening, cladding * 0.8, spandrel);
    var glazing = 0.0;
    if k == FACE_RAW {
        // The light falls a little way in, over the slab and a grey back wall.
        opening = cladding * (0.24 + 0.5 * (1.0 - smoothstep(0.0, 0.55, v)) + 0.35 * step(0.7, flat_.x)) * (0.8 + 0.5 * grain);
    } else {
        glazing = window * (1.0 - frame * 0.85) * (1.0 - spandrel);
    }
    // Beyond a pixel per window both tones settle to their mean.
    paint = mix(paint, opening, window);
    var lip = 0.0;
    if window <= 0.5 {
        lip = smoothstep(0.0, 0.05, hole.z - v) * (1.0 - smoothstep(0.05, 0.12, hole.z - v)) * across;
    }
    paint *= 1.0 - 0.12 * lip;
    let rough = mix(0.82, mix(0.5, 0.085, 1.0 - curtain * 0.35), glazing);
    return Facade(paint, vec3<f32>(0.0, 0.0, rough), glazing);
}

// ---- entry -----------------------------------------------------------------
fn shade_building(s: ptr<function, Surface>) {
    let c = (*s).kind;
    let tex = (*s).tex;
    let dx = (*s).tex_dx;
    let dy = (*s).tex_dy;
    let night = settings.night;
    var patina = vec3<f32>(1.0);
    var sheet = vec3<f32>(0.0, 0.0, 0.79);
    if c > 0.5 && c < 12.5 {
        let style = c - 1.0;
        let cell = vec2<f32>(modulo(style, 2.0), 1.0 - floor(modulo(style, 4.0) * 0.5));
        let f = sample_panel(s, i32(floor(style * 0.25)), vec2<f32>(2.0), cell);
        patina = f.paint;
        sheet = f.sheet;
        let glazing = 1.0 - smoothstep(0.25, 0.57, sheet.z);
        if style == 8.0 { (*s).metal = glazing * 0.14; }
        if night > 0.01 && glazing > 0.01 {
            let light = window_light(s, style, glazing, patina);
            (*s).emissive += night * light;
        }
        patina *= mix(1.18, 0.84, glazing);
    } else if c == 15.0 || c == 29.0 {
        patina = 0.47 + scan(SCAN_STONE, tex, dx, dy) * 3.07;
        sheet = finish_at(8, tex, dx, dy);
    } else if c >= 17.0 && c <= 24.0 {
        let i = c - 17.0;
        let cell = vec2<f32>(modulo(i, 2.0), 3.0 - floor(i / 2.0));
        let f = sample_panel(s, 3, vec2<f32>(2.0, 4.0), cell);
        patina = f.paint;
        sheet = f.sheet;
        let light = display_light(s, patina, night * 0.65 + 0.12, c);
        (*s).emissive += light;
    } else if c >= NOVI && c < NOVI + KITS {
        // The vertex colour is the building tint times the shade at its foot.
        // Across the river the tints are darker than white, so there the colour
        // is the tint alone and the weather adds the shade.
        let base = (*s).color;
        var foot = 1.0;
        if c < NOVI + SLABS { foot = max(base.r, max(base.g, base.b)); }
        let tint = base / max(foot, 0.001);
        (*s).color = vec3<f32>(foot);
        let f = kit_panel(s, i32(c) - i32(NOVI), tint);
        patina = f.paint;
        sheet = f.sheet;
        if night > 0.01 && f.glazing > 0.01 {
            let light = window_light(s, 3.0, f.glazing, patina);
            (*s).emissive += night * light;
        }
    } else if c >= WATERFRONT && c < WATERFRONT + FACES {
        // The vertex colour is the wall, so a tower can change its render.
        let f = waterfront_wall(s, i32(c) - i32(WATERFRONT), (*s).color);
        patina = f.paint;
        sheet = f.sheet;
        (*s).color = vec3<f32>(1.0);
        (*s).metal = f.glazing * 0.3;
        if night > 0.01 && f.glazing > 0.01 {
            let light = window_light(s, 10.0, f.glazing, patina);
            (*s).emissive += night * light;
        }
    } else if c >= 32.0 && c <= 55.0 {
        let i = modulo(c - 32.0, 8.0);
        let cell = vec2<f32>(modulo(i, 2.0), 3.0 - floor(i / 2.0));
        let f = sample_panel(s, i32(floor(c * 0.125)), vec2<f32>(2.0, 4.0), cell);
        patina = f.paint;
        sheet = f.sheet;
        let light = display_light(s, patina, 0.19 + night * 0.86, c);
        (*s).emissive += light;
    } else if c >= 56.0 && c <= 63.0 {
        let i = c - 56.0;
        let cell = vec2<f32>(modulo(i, 4.0), 1.0 - floor(i / 4.0));
        let f = sample_panel(s, 7, vec2<f32>(4.0, 2.0), cell);
        patina = f.paint;
        sheet = f.sheet;
        if i == 4.0 || i == 5.0 || i == 7.0 { (*s).emissive += patina * night * vec3<f32>(0.84, 0.51, 0.31); }
        patina *= 1.06;
    } else if c == 64.0 {
        // Display reveals, ledges and soffits pick up light from the shop.
        let wide = vec2<f32>(2.0, 1.0);
        sheet = finish_at(8, tex * wide, dx * wide, dy * wide);
        sheet = vec3<f32>(sheet.xy * 0.17, sheet.z);
        let pool = 0.56 + 0.64 * smoothstep(0.18, 1.0, tex.y);
        patina *= pool;
        (*s).emissive += (*s).color * pool * (0.13 + night * 0.38) * vec3<f32>(1.0, 0.904, 0.82);
    } else if c == 65.0 {
        let wide = vec2<f32>(2.0, 1.0);
        sheet = finish_at(14, tex * wide, dx * wide, dy * wide);
        sheet = vec3<f32>(sheet.xy * 0.17, 0.28);
        (*s).metal = 0.52;
        (*s).emissive += (*s).color * night * 0.115;
    } else if c == 66.0 {
        (*s).emissive += (*s).color * (0.9 + 2.5 * night);
    } else if c == 67.0 || c == 68.0 {
        // Printed canvas follows the same folds and valance as its frame.
        sheet = finish_at(8, tex, dx, dy);
        sheet = vec3<f32>(sheet.xy * 0.25, 0.82);
        let edge = abs(fract(tex.x) - 0.5);
        let aa = clamp((abs(dx.x) + abs(dy.x)) * 0.65, 0.003, 0.26);
        let stripe = smoothstep(0.25 - aa, 0.25 + aa, edge);
        if c == 68.0 { (*s).color = mix((*s).color, vec3<f32>(0.796, 0.742, 0.628), stripe); }
        let seam = smoothstep(0.465 - aa, 0.465 + aa, edge);
        patina = vec3<f32>((0.86 + 0.2 * tex.y - 0.11 * seam) * (0.98 + 0.047 * cos(6.283 * tex.x)));
        (*s).emissive += (*s).color * night * 0.075;
    } else if c == 28.0 {
        patina = scan(SCAN_TILES, tex, dx, dy) * vec3<f32>(3.2, 6.0, 11.0) + 0.13;
        sheet = finish_at(9, tex, dx, dy);
        sheet = vec3<f32>(sheet.xy * 0.67, sheet.z);
    } else if c == 31.0 {
        // The sign sheet is stored top row first, so v runs the other way.
        let turn = vec2<f32>(1.0, -1.0);
        patina = textureSampleGrad(local_map, clamp_sampler, vec2<f32>(tex.x, 1.0 - tex.y), dx * turn, dy * turn).rgb;
        (*s).emissive += patina * (0.22 + night * 0.95);
        let wide = vec2<f32>(3.0, 1.0);
        sheet = finish_at(14, tex * wide, dx * wide, dy * wide);
        sheet = vec3<f32>(sheet.xy * 0.19, sheet.z);
    } else {
        // Project weathering in metres so deep balcony reveals and short pieces
        // of moulding carry the same grain as an uninterrupted cornice.
        let p = (*s).world;
        let p_dx = (*s).world_dx;
        let p_dy = (*s).world_dy;
        var at = p.zy;
        var at_dx = p_dx.zy;
        var at_dy = p_dy.zy;
        if abs((*s).normal.y) > 0.62 {
            at = p.xz;
            at_dx = p_dx.xz;
            at_dy = p_dy.xz;
        } else if abs((*s).normal.z) > 0.69 {
            at = p.xy;
            at_dx = p_dx.xy;
            at_dy = p_dy.xy;
        }
        (*s).uv = at * 0.43;
        sheet = finish_at(8, at * 0.43, at_dx * 0.43, at_dy * 0.43);
        sheet = vec3<f32>(sheet.xy * 0.38, sheet.z);
    }
    var exposure = 0.18 + 0.72 * max(0.0, (*s).normal.y);
    if c >= 64.0 && c <= 66.0 { exposure = 0.025; }
    let damp = settings.rain * exposure;
    (*s).rough = clamp(sheet.z * (1.0 - damp * 0.49), 0.094, 1.0);
    (*s).slope = sheet.xy * (1.0 - damp * 0.36);
    (*s).color *= patina * (1.0 - damp * 0.21);
}
