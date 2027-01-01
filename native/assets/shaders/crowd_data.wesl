// What src/crowd.rs writes for every frame, in one buffer.

/// x of the first entry is how wet clothes are. Then the finish of each garment
/// (layer, roughness, metal, relief), then 131 entries for each person: 13 bones
/// of three rows, the same a frame ago, the wardrobe and what they are doing. Last the dark patches
/// under feet, three entries each.
@group(constants::MATERIAL_BIND_GROUP) @binding(0) var<storage, read> crowd: array<vec4<f32>>;
const PEOPLE: u32 = 48u;
const ROW: u32 = 131u;
const PAST: u32 = 39u;
const WARDROBE: u32 = 78u;
const PATCHES: u32 = PEOPLE + ROW * 176u;
/// The taxi's own rider: hands now and a frame ago, then
/// mouth, blink, gaze; grip, aboard, belt; there, glint, frame, night.
const OWN: u32 = PATCHES + 176u * 9u;

fn wardrobe(row: u32, part: u32) -> vec4<f32> {
    return crowd[PEOPLE + row * ROW + WARDROBE + part];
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
/// From src/crowd/life.rs. Mouth, blink, and where the eyes turn to the left and up.
const FACE: u32 = 50u;
/// Hood up, no umbrella overhead, umbrella open, light from a phone.
const WEATHER: u32 = 51u;
/// How far the left and right elbow and knee are bent, 1 at a right angle.
const BENT: u32 = 52u;

/// smoothstep that may also run downwards, as in GLSL.
fn ramp(a: f32, b: f32, v: f32) -> f32 {
    let t = saturate((v - a) / (b - a));
    return t * t * (3.0 - 2.0 * t);
}
