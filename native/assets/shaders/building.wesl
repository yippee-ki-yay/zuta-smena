// Walls, windows, shop fronts and roofs. Port of wallShader in src/materials.ts
// with the headers it uses from src/city-surfaces.ts and src/waterfront/facades.ts.
import super::common::{
    Surface, settings, city_surface, repeat_sampler, facade_color, local_map, clamp_sampler,
    SCAN_STONE, SCAN_TILES, finish_at, scan, unpack_surface, modulo, room_seed, seconds
};
import super::masonry::{Wall, Rim, wall_of, rim, round_off, weathered, painted, sprayed};
import super::stickers::{unstuck, painted_iron};
import bevy_pbr::render::mesh_view_bindings::view;
import super::window::{Behind, Lamps, to_wall, home, chamber, far_room, through_cloth, seeds, within, glaze};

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

/// Windows in the photographed styles, in 480ths of a sheet, which shows 9 m
/// of wall and two storeys. Left edge of the first, step to the next, width,
/// and what the middle one has more on each side.
const PHOTO_COLUMNS = array<vec4<f32>, 12>(
    vec4(52.0, 151.5, 73.0, 0.0), vec4(55.0, 155.0, 73.0, 0.0), vec4(52.0, 154.0, 72.0, 0.0), vec4(44.0, 155.5, 91.0, 0.0),
    vec4(31.0, 159.5, 99.0, 0.0), vec4(27.0, 164.0, 106.0, 0.0), vec4(25.0, 161.5, 107.0, 0.0), vec4(15.0, 170.5, 110.0, 24.0),
    vec4(3.0, 96.0, 86.0, 0.0), vec4(7.0, 68.3, 60.0, 0.0), vec4(50.0, 480.0, 382.0, 0.0), vec4(78.0, 235.0, 95.0, 0.0)
);
/// Sill and head of the lower storey, then of the upper.
const PHOTO_ROWS = array<vec4<f32>, 12>(
    vec4(38.0, 180.0, 278.0, 413.0), vec4(36.0, 182.0, 295.0, 423.0), vec4(20.0, 155.0, 268.0, 418.0), vec4(13.0, 155.0, 267.0, 425.0),
    vec4(43.0, 191.0, 285.0, 434.0), vec4(75.0, 195.0, 305.0, 424.0), vec4(75.0, 207.0, 300.0, 430.0), vec4(70.0, 213.0, 300.0, 440.0),
    vec4(5.0, 193.0, 245.0, 422.0), vec4(83.0, 208.0, 297.0, 420.0), vec4(20.0, 193.0, 255.0, 420.0), vec4(45.0, 190.0, 302.0, 437.0)
);

/// What a facade returns: colour, tangent normal XY with roughness, share of glass.
struct Facade {
    paint: vec3<f32>,
    sheet: vec3<f32>,
    glazing: f32,
    /// Of the window under this pixel: the place in it and its size in metres.
    at: vec2<f32>,
    size: vec2<f32>,
    /// Column and storey.
    room: vec2<f32>,
}

// ---- rooms and displays ----------------------------------------------------
/// A pixel on the wall in metres, for everything that fades with size.
fn pixel(s: ptr<function, Surface>) -> f32 {
    return clamp(sqrt(length((*s).world_dx) * length((*s).world_dy)), 0.0003, 4.0);
}
/// The ray into the wall, see `window.wesl`.
fn inward(s: ptr<function, Surface>) -> vec3<f32> {
    var r = to_wall((*s).normal, normalize((*s).world - view.world_position));
    // Walls are drawn from both sides.
    r.z = max(abs(r.z), 0.02);
    return r;
}

/// The tenants of a window: their own number, and how their lamps are.
struct Tenant {
    hash: f32,
    lamps: Lamps,
    lean: f32,
}
fn tenant(s: ptr<function, Surface>, n: vec3<f32>, room: vec2<f32>, office: bool) -> Tenant {
    // Houses share their sheets but not their tenants.
    let house = floor(dot((*s).world, n) * 0.5 + 0.25);
    let seed = room_seed(room + vec2(house * 3.0, house));
    let cool = smoothstep(0.62, 0.95, seed.y + select(0.0, 0.3, office));
    let bright = smoothstep(0.52, 0.92, seed.x) * (0.55 + 0.45 * seed.z) * settings.night;
    return Tenant(fract(seed.x * 3.7 + seed.z), Lamps(bright, mix(vec3(1.0, 0.6, 0.28), vec3(0.78, 0.88, 1.0), cool)), fract(seed.x + seed.y * 7.0));
}
/// The normal on the side that is looked at: some walls are drawn from both.
fn toward(s: ptr<function, Surface>) -> vec3<f32> {
    let n = (*s).normal;
    return select(n, -n, dot(n, view.world_position - (*s).world) < 0.0);
}

/// The glass in a painted wall. Called last: `own` and the colour of the
/// surface are what the picture shows there, `share` how much of that stays in
/// front of the room, 1 for shops, whose picture is the room. Returns its share.
fn put_glass(s: ptr<function, Surface>, f: Facade, share: f32, own: vec3<f32>) -> f32 {
    let n = toward(s);
    if f.glazing < 0.01 || abs(n.y) > 0.3 { return 0.0; }
    let px = pixel(s);
    let wall = vec2(dot((*s).world, vec3(n.z, 0.0, -n.x)), max((*s).tex.y * 6.1, 1.0));
    let who = tenant(s, (*s).normal, f.room, false);
    let lamps = who.lamps;
    var behind = Behind((*s).color, own);
    if share < 1.0 {
        let dist = max(distance((*s).world, view.world_position), 0.05);
        behind = home(f.at, f.size, inward(s), who.hash, lamps, 0.0, px, dist);
        // Curtains in the picture hang before the room and let some light out.
        let veil = smoothstep(0.03, 0.2, dot((*s).color, vec3(0.25, 0.63, 0.12)));
        behind.own = mix(behind.own, lamps.tone * lamps.bright * (0.1 + 0.9 * veil) * 0.55, share);
        behind.lit = mix(behind.lit, (*s).color, share);
    }
    var pane = *s;
    pane.emissive = vec3(0.0);
    glaze(&pane, n, behind, vec3(0.97, 1.0, 0.99), 1.0, wall, who.lean, 0.045, px);
    (*s).color = mix((*s).color, pane.color, f.glazing);
    (*s).emissive = mix((*s).emissive, pane.emissive, f.glazing);
    (*s).rough = mix((*s).rough, pane.rough, f.glazing);
    (*s).shine = mix((*s).shine, pane.shine, f.glazing);
    (*s).slope *= 1.0 - f.glazing;
    (*s).metal *= 1.0 - f.glazing;
    return f.glazing;
}
/// The opening of a photographed house that is nearest to a pixel: the place in
/// it and its size in metres, how much of the pixel it has, column and storey.
struct Opening {
    at: vec2<f32>,
    size: vec2<f32>,
    hole: f32,
    room: vec2<f32>,
}
fn photo_opening(s: ptr<function, Surface>, style: i32) -> Opening {
    let columns = PHOTO_COLUMNS[style];
    let rows = PHOTO_ROWS[style];
    let tex = (*s).tex;
    let spot = fract(tex) * 480.0;
    let count = floor((480.0 - columns.x) / columns.y + 0.4);
    let column = clamp(round((spot.x - columns.x - 0.5 * columns.z) / columns.y), 0.0, count - 1.0);
    let grow = select(0.0, columns.w, column == 1.0);
    let upper = spot.y > 0.5 * (rows.y + rows.z);
    let storey = select(rows.xy, rows.zw, upper);
    let metre = vec2(9.0, 6.1) / 480.0;
    let size = vec2(columns.z + 2.0 * grow, storey.y - storey.x) * metre;
    let at = (spot - vec2(columns.x + column * columns.y - grow, storey.x)) * metre;
    let soft = max(pixel(s), 0.02);
    let hole = within(at.x, 0.0, size.x, soft) * within(at.y, 0.0, size.y, soft);
    return Opening(at, size, hole, vec2(floor(tex.x) * count + column, floor(tex.y) * 2.0 + select(0.0, 1.0, upper)));
}
/// The windows of a photographed house, styles from 0. The picture keeps its
/// own frames, bars, curtains and flowers; where it shows dark glass one looks
/// into a room, and after dark its curtains let the lamp through. `paint` is
/// the picture before any tint. Returns the share of glass.
fn photo_glass(s: ptr<function, Surface>, style: i32, paint: vec3<f32>, o: Opening) -> f32 {
    let n = toward(s);
    if abs(n.y) > 0.3 { return 0.0; }
    let px = pixel(s);
    let tex = (*s).tex;
    let at = o.at;
    let size = o.size;
    let hole = o.hole;
    let soft = max(px, 0.02);
    // Smooth pixels elsewhere are ledges and shaded plaster, not glass.
    (*s).rough = max((*s).rough, 0.6 * (1.0 - hole));
    if hole < 0.01 { return 0.0; }

    // White and brown things are frames, shutters, blinds and flowers. What is
    // grey and lighter than the glass is cloth. The last office style is all sky.
    let light = dot(paint, vec3(0.25, 0.63, 0.12));
    var hue = paint;
    if px < 0.03 {
        // Single dark pixels say little about wood or glass: ask their neighbours.
        let cell = vec2(f32(style % 2), 1.0 - f32((style % 4) / 2));
        hue = textureSampleLevel(facade_color, repeat_sampler, (mix(vec2(0.007, 0.009), vec2(0.993, 0.991), fract(tex)) + cell) * 0.5, style / 4, 2.0).rgb;
    }
    let brown = smoothstep(1.1, 1.45, hue.r / max(hue.b, 0.004)) * smoothstep(0.004, 0.02, light);
    var solid = max(brown, smoothstep(0.44, 0.6, light));
    var cloth = smoothstep(0.05, 0.16, light);
    if style == 8 { cloth = 0.3; solid = 0.0; }
    else if style == 10 { cloth *= 0.5; solid = brown; }
    else {
        // Every window has a rim, in the dark ones too dark to tell by its colour.
        let rim = min(min(at.x, size.x - at.x), min(at.y, size.y - at.y));
        solid = max(solid, 1.0 - smoothstep(0.055 - soft, 0.055 + soft, rim));
    }
    let glass = hole * (1.0 - solid);
    if glass < 0.01 { return 0.0; }
    let who = tenant(s, (*s).normal, o.room, style == 8 || style == 9);
    let lamps = who.lamps;
    var behind = far_room(lamps);
    var glow = 0.45;
    let fade = smoothstep(0.035, 0.09, px);
    if fade < 1.0 {
        let room = chamber(at, size, inward(s), seeds(who.hash), lamps, px, max(distance((*s).world, view.world_position), 0.05));
        behind = Behind(room.lit, room.own);
        glow = mix(through_cloth(at, room.bulb), 0.45, fade);
    }
    behind.lit = mix(behind.lit, (*s).color, 0.35 + 0.65 * cloth);
    behind.own = mix(behind.own, lamps.tone * lamps.bright * (0.1 + 2.0 * min(light, 0.28)) * glow, cloth);
    var pane = *s;
    pane.emissive = vec3(0.0);
    let wall = vec2(dot((*s).world, vec3(n.z, 0.0, -n.x)), max(tex.y * 6.1, 1.0));
    glaze(&pane, n, behind, vec3(0.97, 1.0, 0.99), 1.0, wall, who.lean, select(0.045, 0.014, style == 8), px);
    (*s).color = mix((*s).color, pane.color, glass);
    (*s).emissive = mix((*s).emissive, pane.emissive, glass);
    (*s).rough = mix((*s).rough, pane.rough, glass);
    (*s).shine = mix((*s).shine, pane.shine, glass);
    (*s).slope *= 1.0 - glass;
    (*s).metal *= 1.0 - glass;
    return glass;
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
    f.size = vec2(3.0, 2.0);
    return f;
}

/// A photographed shop front whose goods stand some way behind the glass.
fn shop_panel(s: ptr<function, Surface>, layer: i32, cell: vec2<f32>) -> Facade {
    var f = sample_panel(s, layer, vec2<f32>(2.0, 4.0), cell);
    f.glazing = 1.0 - smoothstep(0.25, 0.57, f.sheet.z);
    let back = 0.4 * (1.0 - smoothstep(0.015, 0.04, pixel(s)));
    if f.glazing > 0.01 && back > 0.001 {
        let r = inward(s);
        let tex = (*s).tex;
        let corner = floor(tex);
        (*s).tex = corner + clamp(tex - corner + clamp(r.xy / r.z, vec2(-2.5), vec2(2.5)) * back / vec2(5.2, 3.1), vec2(0.0), vec2(0.999));
        let g = sample_panel(s, layer, vec2<f32>(2.0, 4.0), cell);
        (*s).tex = tex;
        f.paint = mix(f.paint, g.paint, f.glazing * (1.0 - smoothstep(0.25, 0.57, g.sheet.z)));
    }
    return f;
}

// ---- Novi Beograd slabs and the old quarters -------------------------------
/// The finish of the ground floor. What time does to it is in masonry.wesl.
fn ground_floor(
    s: ptr<function, Surface>, skin: i32, bay: vec2<f32>, v: f32, cover: f32, open: f32,
    paint: ptr<function, vec3<f32>>, sheet: ptr<function, vec3<f32>>
) {
    let block = floor(bay.y / 64.0);
    let level = bay.y - 64.0 * block;
    if level > 0.5 { return; }
    let axis = SKIN_AXIS[skin];
    let metre = fract((*s).tex.x * 3.0) * axis;
    // The wall in metres, with its derivatives.
    let facing_z = abs((*s).normal.z) > 0.69;
    let wall = vec2<f32>(select((*s).world.z, (*s).world.x, facing_z), (*s).world.y);
    let wall_dx = vec2<f32>(select((*s).world_dx.z, (*s).world_dx.x, facing_z), (*s).world_dx.y);
    let wall_dy = vec2<f32>(select((*s).world_dy.z, (*s).world_dy.x, facing_z), (*s).world_dy.y);
    // Pixel size in metres along the bay, and in storeys.
    let tex_width = abs((*s).tex_dx) + abs((*s).tex_dy);
    let metre_width = tex_width.x * 3.0 * axis;
    let v_width = tex_width.y * 2.0;

    let grain = scan(SCAN_STONE, wall * 0.37, wall_dx * 0.37, wall_dy * 0.37).r * 5.6;
    let base = SKIN_BASE[skin];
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

/// Each flat closes its own rollers. The sheet only holds bare windows, the
/// storey picks one of its two rows and every blind gets a height and colour.
fn kit_panel(s: ptr<function, Surface>, family: i32, tint: vec3<f32>) -> Facade {
    var tex = (*s).tex;
    let skin = family - i32(SLABS);
    let k = KIT_CELL[family];
    let storey = floor(tex.y * 2.0 + 0.0001);
    var v = clamp(tex.y * 2.0 - storey, 0.0, 1.0);
    let bay = vec2<f32>(floor(tex.x * 3.0), storey);
    var row = -1.0;
    if skin >= 0 { row = SKIN_ROW[skin]; }
    if row < 0.0 { row = step(0.5, room_seed(bay + vec2<f32>(k * 7.0, 3.0)).y); }
    var at = unstuck(vec2<f32>(fract(tex.x), (row + clamp(v, 0.004, 0.996)) * 0.5), family, bay, (*s).world);
    let cell = vec2<f32>(modulo(k, 2.0), 1.0 - floor(modulo(k, 4.0) * 0.5));
    var q = (mix(vec2<f32>(0.002), vec2<f32>(0.998), at) + cell) / 2.0;
    let dx = (*s).tex_dx / 2.0;
    let dy = (*s).tex_dy / 2.0;
    let bank = i32(floor(k * 0.25));
    var relief = textureSampleGrad(city_surface, repeat_sampler, q, 17 + bank, dx, dy);
    // Windows stand back in the wall: look past its edge at what is there.
    var axis = 3.3;
    if skin >= 0 { axis = SKIN_AXIS[skin]; }
    let opening = smoothstep(0.7, 0.93, relief.a);
    let back = 0.11 * (1.0 - smoothstep(0.02, 0.05, pixel(s)));
    var jamb = 0.0;
    var under = 0.0;
    var sunlit = 1.0;
    if opening > 0.01 && back > 0.001 {
        let r = inward(s);
        let scale = back / vec2(3.0 * axis, 6.1);
        let shift = clamp(r.xy / r.z, vec2(-3.0), vec2(3.0)) * scale;
        under = step(0.0, shift.y);
        v = clamp(v + shift.y * 2.0, 0.0, 1.0);
        tex = vec2(tex.x + shift.x, (storey + v) * 0.5);
        at = unstuck(vec2(fract(tex.x), (row + clamp(v, 0.004, 0.996)) * 0.5), family, bay, (*s).world);
        q = (mix(vec2(0.002), vec2(0.998), at) + cell) / 2.0;
        relief = textureSampleGrad(city_surface, repeat_sampler, q, 17 + bank, dx, dy);
        jamb = opening * (1.0 - smoothstep(0.55, 0.9, relief.a));
        let sun = to_wall((*s).normal, -settings.sun);
        if sun.z > 0.03 && settings.sun.y > 0.0 {
            let thrown = clamp(-sun.xy / sun.z, vec2(-1.2), vec2(1.2)) * scale;
            let shade = textureSampleGrad(city_surface, repeat_sampler, q + thrown * 0.5, 17 + bank, dx, dy).a;
            // Weak, since nothing here knows whether the house is in the shade of
            // another, and none at night or in the rain.
            let strong = 0.25 * smoothstep(0.03, 0.25, sun.z) * smoothstep(0.0, 0.1, settings.sun.y) * (1.0 - settings.rain);
            sunlit = 1.0 - strong * (1.0 - smoothstep(0.5, 0.97, shade));
        }
    }
    var paint = textureSampleGrad(facade_color, repeat_sampler, q, 8 + bank, dx, dy).rgb;
    var sheet = unpack_surface(relief.rgb);
    let open = smoothstep(0.7, 0.93, relief.a);
    let cover = 1.0 - min(1.0, 2.0 * abs(relief.a - 0.5));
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
        }
    }
    // The side of the recess is the wall itself, out of the light. Iron bars
    // stand before it.
    paint *= sunlit * mix(1.0, mix(0.72, 0.42, under), jamb);
    sheet = mix(sheet, vec3(0.0, 0.0, 0.85), jamb);
    if skin >= 0 { ground_floor(s, skin, bay, v, cover, max(open, jamb), &paint, &sheet); }
    if cover > 0.02 {
        let block = floor(storey / 64.0);
        let high = (storey - 64.0 * block + v) * 3.05;
        var age = 0.3;
        if skin >= 0 { age = clamp(SKIN_SOOT[skin] * 0.5 + 0.06 * block + step(0.2, SKIN_LOSS[skin]) * (0.3 + 0.4 * SKIN_LOSS[skin]), 0.05, 1.0); }
        let w = wall_of(s, tile_place(s), high, age);
        var r = rim(s);
        r.ends = vec2(9.0);
        let sill = KIT_SILL[family];
        if sill > 0.0 && v < sill && w.px < 0.05 {
            // Ask the sheet whether a window stands above: its sill drips.
            let above = q + vec2(0.0, (sill + 0.06 - v) * 0.25);
            let window = smoothstep(0.7, 0.93, textureSampleLevel(city_surface, repeat_sampler, above, 17 + bank, 2.0).a);
            // The storey below knows nothing of it, so the runs end here.
            r.ends.y = mix(9.0, (sill - v) * max(3.05, 1.5 / sill), step(0.5, window));
        }
        var rough = sheet.z;
        weathered(s, w, r, cover, &paint, &rough);
        sheet.z = rough;
        if storey - 64.0 * block < 0.5 { sprayed(s, w, r, f32(family), 0.02 + 0.1 * age, 0.24, 1.25, &paint, cover); }
    }
    // Bars and blinds are rougher than the glass behind them.
    let glazing = open * (1.0 - jamb) * (1.0 - smoothstep(0.22, 0.42, sheet.z));
    let count = max(KIT_WINDOWS[family], 3.0);
    let size = vec2(3.0 * axis / count, max((KIT_HEAD[family] - KIT_SILL[family]) * 3.05, 1.4));
    let spot = vec2(fract(tex.x * count) * size.x, (v - KIT_SILL[family]) * 3.05);
    return Facade(paint, sheet, glazing, spot, size, vec2(floor(tex.x * count), storey));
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
    let size = vec2(3.6, 2.4);
    return Facade(paint, vec3<f32>(0.0, 0.0, rough), glazing, saturate(local) * size, size, vec2(bay, storey));
}

/// Metres from the corner of the tile, for steadier numbers than the world's.
fn tile_place(s: ptr<function, Surface>) -> vec3<f32> {
    return (*s).world - vec3(settings.origin.x, 0.0, settings.origin.y);
}

/// Flat sheets and mouldings take their weather in metres.
fn aged(s: ptr<function, Surface>, age: f32, cover: f32, edge: f32, paint: ptr<function, vec3<f32>>, sheet: ptr<function, vec3<f32>>) {
    let w = wall_of(s, tile_place(s), 9.0, age);
    let r = rim(s);
    if edge > 0.0 { round_off(s, w, r, edge); }
    if cover <= 0.02 { return; }
    *paint *= (*s).color;
    (*s).color = vec3<f32>(1.0);
    var rough = (*sheet).z;
    weathered(s, w, r, cover, paint, &rough);
    (*sheet).z = rough;
}

// ---- entry -----------------------------------------------------------------
fn shade_building(s: ptr<function, Surface>) {
    let c = (*s).kind;
    let tex = (*s).tex;
    let dx = (*s).tex_dx;
    let dy = (*s).tex_dy;
    let night = settings.night;
    let flat_wall = (*s).normal;
    var patina = vec3<f32>(1.0);
    var sheet = vec3<f32>(0.0, 0.0, 0.79);
    // Glass: its share of the pixel, its window, how much of the picture stays.
    var glass: Facade;
    var opening: Opening;
    var share = 0.0;
    var shown = vec3<f32>(0.0);
    if c > 0.5 && c < 12.5 {
        let style = c - 1.0;
        let cell = vec2<f32>(modulo(style, 2.0), 1.0 - floor(modulo(style, 4.0) * 0.5));
        let f = sample_panel(s, i32(floor(style * 0.25)), vec2<f32>(2.0), cell);
        patina = f.paint;
        sheet = f.sheet;
        shown = f.paint;
        let glazing = 1.0 - smoothstep(0.25, 0.57, sheet.z);
        patina *= mix(1.18, 0.84, glazing);
        // Dirt stays on the wall, off the curtains.
        opening = photo_opening(s, i32(style));
        aged(s, 0.3, (1.0 - glazing) * (1.0 - opening.hole) * 0.75, 0.0, &patina, &sheet);
    } else if c == 15.0 || c == 29.0 {
        // Blind side walls and flat roofs.
        patina = vec3<f32>(0.9);
        sheet = vec3<f32>(0.0, 0.0, 0.84);
        aged(s, 0.62, 1.0, 0.02, &patina, &sheet);
    } else if c >= 17.0 && c <= 24.0 {
        let i = c - 17.0;
        let cell = vec2<f32>(modulo(i, 2.0), 3.0 - floor(i / 2.0));
        let f = shop_panel(s, 3, cell);
        patina = f.paint;
        sheet = f.sheet;
        let light = display_light(s, patina, night * 0.65 + 0.12, c);
        (*s).emissive += light;
        glass = f;
        share = 1.0;
        shown = light;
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
        glass = f;
    } else if c >= WATERFRONT && c < WATERFRONT + FACES {
        // The vertex colour is the wall, so a tower can change its render.
        let f = waterfront_wall(s, i32(c) - i32(WATERFRONT), (*s).color);
        patina = f.paint;
        sheet = f.sheet;
        (*s).color = vec3<f32>(1.0);
        aged(s, 0.06, 1.0 - smoothstep(0.0, 0.1, f.glazing), 0.0, &patina, &sheet);
        glass = f;
        share = 0.3;
    } else if c >= 32.0 && c <= 55.0 {
        let i = modulo(c - 32.0, 8.0);
        let cell = vec2<f32>(modulo(i, 2.0), 3.0 - floor(i / 2.0));
        let f = shop_panel(s, i32(floor(c * 0.125)), cell);
        patina = f.paint;
        sheet = f.sheet;
        let light = display_light(s, patina, 0.19 + night * 0.86, c);
        (*s).emissive += light;
        glass = f;
        share = 1.0;
        shown = light;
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
        aged(s, 0.2, 0.0, 0.006, &patina, &sheet);
    } else if c == 65.0 {
        // Shop frames and rails: paint on metal.
        let w = wall_of(s, tile_place(s), 9.0, 0.35);
        let r = rim(s);
        round_off(s, w, r, 0.006);
        (*s).emissive += (*s).color * night * 0.115;
        painted(s, w, r);
        (*s).metal = 0.15;
        sheet = vec3<f32>(0.0, 0.0, (*s).rough);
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
        aged(s, 0.4, 0.55, 0.004, &patina, &sheet);
    } else if c == 28.0 {
        patina = scan(SCAN_TILES, tex, dx, dy) * vec3<f32>(3.2, 6.0, 11.0) + 0.13;
        sheet = finish_at(9, tex, dx, dy);
        sheet = vec3<f32>(sheet.xy * 0.67, sheet.z);
        aged(s, 0.5, 0.45, 0.0, &patina, &sheet);
    } else if c == 31.0 {
        // The sign sheet is stored top row first, so v runs the other way.
        let turn = vec2<f32>(1.0, -1.0);
        patina = textureSampleGrad(local_map, clamp_sampler, vec2<f32>(tex.x, 1.0 - tex.y), dx * turn, dy * turn).rgb;
        // A box with a printed face: a lip of metal round it and, by night, tubes
        // behind, brighter in the middle than in the corners.
        let w = wall_of(s, tile_place(s), 9.0, 0.3);
        let r = rim(s);
        let lip = (1.0 - smoothstep(0.018, 0.02 + w.px, r.near)) * (1.0 - smoothstep(0.01, 0.04, w.px));
        let shade = smoothstep(0.02, 0.05, r.near);
        let tubes = 0.72 + 0.36 * smoothstep(0.0, 0.3, r.near) + 0.05 * cos(r.ends.x * 21.0) * (1.0 - smoothstep(0.02, 0.06, w.px));
        patina = mix(patina * (0.8 + 0.2 * shade), vec3<f32>(0.05, 0.052, 0.055), lip);
        (*s).emissive += patina * (0.12 + night * 1.02 * tubes) * (1.0 - lip);
        sheet = vec3<f32>(0.0, 0.0, mix(0.34, 0.42, lip));
        round_off(s, w, r, 0.012);
        (*s).shine = 0.75;
    } else {
        // Mouldings, sills, balconies and everything else that was modelled.
        if (*s).made == 1.0 {
            let w = wall_of(s, tile_place(s), 9.0, 0.45);
            let r = rim(s);
            round_off(s, w, r, 0.005);
            painted(s, w, r);
            sheet = vec3<f32>(0.0, 0.0, (*s).rough);
        } else {
            // Steps and sills would show the whole sky.
            if (*s).normal.y > 0.7 { (*s).shine = 0.4; }
            aged(s, 0.5, 1.0, 0.012, &patina, &sheet);
        }
    }
    var exposure = 0.18 + 0.72 * max(0.0, (*s).normal.y);
    if c >= 64.0 && c <= 66.0 { exposure = 0.025; }
    let damp = settings.rain * exposure;
    (*s).rough = clamp(sheet.z * (1.0 - damp * 0.49), 0.094, 1.0);
    (*s).slope = sheet.xy * (1.0 - damp * 0.36);
    (*s).color *= patina * (1.0 - damp * 0.21);
    // Plaster has grain and glass has none: rooms are found by the flat wall.
    let grained = (*s).normal;
    (*s).normal = flat_wall;
    var clear = 0.0;
    if c > 0.5 && c < 12.5 { clear = photo_glass(s, i32(c) - 1, shown, opening); }
    else { clear = put_glass(s, glass, share, shown); }
    (*s).normal = normalize(mix(grained, flat_wall, clear));
}
