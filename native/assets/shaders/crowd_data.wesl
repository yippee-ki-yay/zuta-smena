// What src/crowd.rs writes for every frame, in one buffer.

/// The first entry is how wet clothes are, how bright the glint in an eye, the
/// number of the frame and how dark it is. Then the finish of each garment
/// (layer, roughness, metal, relief) and, in the last of the head, how low the
/// sun is. Then 146 entries for each person: 13 bones of three rows, the same a
/// frame ago, the wardrobe, and from MORE on what src/crowd/person.rs adds to
/// it. Then the dark patches under feet, three entries each.
@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<storage, read> crowd: array<vec4<f32>>;
const PEOPLE: u32 = 48u;
const ROW: u32 = 146u;
const PAST: u32 = 39u;
const WARDROBE: u32 = 78u;
const PATCHES: u32 = PEOPLE + ROW * 176u;
/// Whoever is drawn finely, the taxi's rider first: hands now and a frame ago,
/// then mouth, blink, gaze; grip, aboard, belt; there.
const OWN: u32 = PATCHES + 176u * 9u;
const OWN_ROW: u32 = 15u;

fn wardrobe(row: u32, part: u32) -> vec4<f32> {
    return crowd[PEOPLE + row * ROW + select(WARDROBE + part, MORE + part - 50u, part >= 50u)];
}

/// What the web game's wardrobe lacks. Eight garments from number 50 on, then
/// the traits below.
const MORE: u32 = 128u;
/// Colour and cut of the hair.
const HAIRDO: u32 = 58u;
/// Age from 0 young to 1 old, beard, grey hairs, whether it is a woman.
const AGE: u32 = 59u;
/// Nose, its width, chin, cheeks; space between the eyes, their size, lips, neck.
const FACE_A: u32 = 60u;
const FACE_B: u32 = 61u;
/// Colour of the eyes, and the number of who is drawn finely.
const IRIS: u32 = 62u;
/// Layer, roughness, metal and relief of top and trousers.
const TOP_CLOTH: u32 = 63u;
const LEG_CLOTH: u32 = 64u;
/// How far left and right elbow, knee and hip are bent. Then how much of the
/// simple body shows, and how far the head is pressed by a hood.
const LEFT: u32 = 65u;
const RIGHT: u32 = 66u;
/// How wet the rain has got them, of what it could: less under an umbrella.
/// Then for the painted eyes: how far shut, and where they look.
const WEATHER: u32 = 67u;
/// Garments from here on are haircuts. The first eight are for women.
const CUTS: u32 = 64u;
const NO_CUT: u32 = 31u;

/// Colour and presence of a garment, old, new or hair.
fn garment(row: u32, part: u32) -> vec4<f32> {
    if part < CUTS { return wardrobe(row, part); }
    let hair = wardrobe(row, HAIRDO);
    return vec4(hair.rgb, f32(u32(hair.a + 0.5) == part - CUTS));
}
/// Which of the old surfaces a new one is like.
fn alike(part: u32) -> u32 {
    if part >= CUTS { return HAIR; }
    if part == BEARD { return HAIR; }
    if part < 50u { return part; }
    if part == HOOD_UP { return HOODIE; }
    if part == KERCHIEF { return 34u; }
    if part == SMART || part == 54u { return 8u; }
    if part == SMART_SOLE || part == 55u { return 9u; }
    return HAIR;
}

// The surfaces of sim/src/look.rs.
const SKIN: u32 = 0u;
const NOSE: u32 = 1u;
const LIPS: u32 = 2u;
const HAIR: u32 = 3u;
const EYES: u32 = 4u;
const WHITES: u32 = 5u;
const TOP: u32 = 6u;
const TROUSERS: u32 = 7u;
const ZIP: u32 = 10u;
const SLEEVE: u32 = 11u;
const HOODIE: u32 = 13u;
const BACKPACK: u32 = 14u;
const BUCKLE: u32 = 15u;
const HAT: u32 = 18u;
const BRIM: u32 = 35u;
const FOLD: u32 = 36u;
const SHOE: u32 = 8u;
const SOLE: u32 = 9u;
const BOOT: u32 = 37u;
const GLASSES: u32 = 16u;
const LENS: u32 = 17u;
const BEARD: u32 = 19u;
const SHIRT: u32 = 20u;
const BAG: u32 = 21u;
const CHEST_PATCH: u32 = 25u;
const TAG: u32 = 26u;
const LONG_HAIR: u32 = 27u;
const TIED_HAIR: u32 = 28u;
const PATTERN: u32 = 29u;
const GLOVE: u32 = 30u;
const DRAPE: u32 = 31u;
const COLLAR: u32 = 32u;
const LAPEL: u32 = 33u;
const CUFF: u32 = 38u;
const SCREEN: u32 = 41u;
const MOUTH: u32 = 42u;
const TIE: u32 = 43u;
const BUILD: u32 = 46u;
const SHAPE: u32 = 47u;
const STYLE: u32 = 48u;
const ACT: u32 = 49u;
const HOOD_UP: u32 = 50u;
const KERCHIEF: u32 = 51u;
const SMART: u32 = 52u;
const SMART_SOLE: u32 = 53u;

/// smoothstep that may also run downwards, as in GLSL.
fn ramp(a: f32, b: f32, v: f32) -> f32 {
    let t = saturate((v - a) / (b - a));
    return t * t * (3.0 - 2.0 * t);
}
