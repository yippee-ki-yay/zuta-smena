//! Faces and clothes, all from one seed. From `look` in src/people/ensemble.ts
//! and `jacket` in src/people/rider.ts, always as outside New Year mode.
use crate::figure::{Habit, Look};
use crate::roads::js::Random;
use Outfit::*;

/// The surfaces of src/people/model.ts. Each has four numbers in `Look::colors`:
/// linear colour and whether it is worn.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(usize)]
pub enum Fabric {
    Skin, Nose, Lips, Hair, Eyes, Whites, Top, Trousers, Shoe, Sole,
    Zip, Sleeve, Band, Hoodie, Backpack, Buckle, Glasses, Lens, Hat,
    Beard, Shirt, Bag, Phone, Earrings, Belt, ChestPatch, Tag, LongHair, TiedHair, Pattern, Glove,
    Drape, Collar, Lapel, Scarf, Brim, Fold, Boot, Cuff, Shopper, Cup, Screen, Mouth, Tie,
    Tip, Bobble,
    /// Not surfaces, but each person's tailoring. Belly, trouser cut, jacket volume, hem.
    Build,
    /// Face width, jaw, hair length, baldness.
    Shape,
    /// Top, trousers, finish, whether it is a dress or skirt.
    Style,
    /// Speech, right and left finger curl, light from a phone screen.
    Act,
}
pub const FABRICS: usize = Fabric::Act as usize + 1;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Outfit { Tee, Knit, Hoodie, Shirt, Puffer, Coat, Blazer, Track, Leather, Dress, Skirt }

const SKIN_TONES: [u32; 12] = [
    0xb97450, 0xe4a47e, 0xe1aa83, 0xdd9972, 0xdca883, 0xcf8866, 0xf0bb95, 0xc58b65, 0xb57554, 0xe3b592,
    0x925434, 0xd49c7b,
];
const KNITS: [u32; 27] = [
    0xf2eee6, 0xded8c4, 0x3c4659, 0x2b3340, 0x24282e, 0x607483, 0x9fa98b, 0xedebe9, 0x376d91, 0xc59f74,
    0x726457, 0x1e3c52, 0x813c39, 0x8d9eac, 0x596451, 0x185359, 0x974032, 0xcd9b53, 0x632d42, 0x19516a,
    0x507374, 0xa7a6a2, 0xaf6955, 0x513742, 0xb2c4ce, 0x8b5e62, 0xa68f74,
];
const SHIRTS: [u32; 9] = [
    0xf1f0ec, 0xe4e9ee, 0xb9cbdc, 0x8ea9c4, 0xd9cfc0, 0x39465a, 0x7e8c7a, 0xe3c9c4, 0x5c2f36,
];
const COATS: [u32; 10] = [
    0xb08a61, 0x8a6b4c, 0x2a2d33, 0x3a4250, 0x5b5a58, 0x8b8984, 0x6d2f33, 0x2f4a43, 0xc9bda9, 0x73604f,
];
const PUFFERS: [u32; 9] = [
    0x23262b, 0x2f3b52, 0x53603f, 0x8d2f2b, 0xb98a34, 0x3f6f7d, 0xc9c5bc, 0x5d4657, 0x1f4a45,
];
const LEATHERS: [u32; 4] = [
    0x211e1d, 0x3b2620, 0x54382a, 0x26282d,
];
const SUITS: [u32; 6] = [
    0x2b3345, 0x33353a, 0x59595a, 0x4d4338, 0x3c4a5d, 0x7c6d5b,
];
const TRACKS: [u32; 6] = [
    0x1c2230, 0x20242a, 0x7a1f28, 0x1f3f73, 0x2d4b3b, 0x5a5d61,
];
const DENIMS: [u32; 7] = [
    0x2c435f, 0x33547a, 0x4f7095, 0x7796b2, 0x26303f, 0x23262b, 0x9db0bf,
];
const CHINOS: [u32; 9] = [
    0x4b5154, 0x414244, 0x565f4c, 0x8d7d6f, 0xa08a6c, 0x333039, 0x2a2c30, 0x363c4a, 0x5a4a3c,
];
const DRESSES: [u32; 9] = [
    0x7c2f3a, 0x2d3a57, 0x34453c, 0xb4694d, 0xc9a9a0, 0x26262b, 0x586f8a, 0xc4a25b, 0x6f4a63,
];
const TIGHTS: [u32; 3] = [
    0x201f23, 0x2b2529, 0x3c3230,
];
const HAIR_COLORS: [u32; 16] = [
    0x2b2019, 0x3a271d, 0x4a3023, 0x6b442a, 0x30221d, 0x241c1a, 0x5e4027, 0x7c5835, 0x8f452c, 0xb8925f,
    0x54403a, 0x2a2220, 0x3a271a, 0x8b8784, 0xb9b2ab, 0xc9a468,
];
const ACCENTS: [u32; 7] = [
    0xf8f5f3, 0x24252c, 0xc88d35, 0xd24830, 0x62766b, 0x29446b, 0x604232,
];
const SCARVES: [u32; 7] = [
    0x9c2f2c, 0xd8cbb4, 0x3b4a63, 0x6f7a68, 0xc29a4b, 0x57555a, 0x7d4a58,
];
const SHOES: [u32; 10] = [
    0xd5c8b7, 0xf2eeed, 0x593e2d, 0x262228, 0x202328, 0x282a37, 0xededee, 0xebe1d6, 0x39312c, 0x1f3445,
];
const SMART: [u32; 4] = [
    0x2a211e, 0x4a3023, 0x1f1e20, 0x65432d,
];
const MENSWEAR: [(Outfit, f64); 9] = [
    (Tee, 0.12), (Knit, 0.16), (Hoodie, 0.17), (Shirt, 0.13), (Puffer, 0.13), (Coat, 0.09), (Blazer, 0.08),
    (Track, 0.06), (Leather, 0.06),
];
const WOMENSWEAR: [(Outfit, f64); 11] = [
    (Tee, 0.10), (Knit, 0.14), (Hoodie, 0.08), (Shirt, 0.07), (Puffer, 0.12), (Coat, 0.17), (Blazer, 0.08),
    (Track, 0.02), (Leather, 0.06), (Dress, 0.08), (Skirt, 0.08),
];
const HABITS: [(Habit, f64); 7] = [
    (Habit::Call, 0.12), (Habit::Text, 0.17), (Habit::Photo, 0.025), (Habit::Coffee, 0.075), (Habit::Bag, 0.10),
    (Habit::Pocket, 0.13), (Habit::None, 0.38),
];
fn weighted<T: Copy>(list: &[(T, f64)], mut roll: f64) -> T {
    for &(item, share) in list {
        roll -= share;
        if roll < 0. { return item }
    }
    list[list.len() - 1].0
}

/// `Color.setHex` of three.js, constants included.
pub fn linear(hex: u32) -> [f64; 3] {
    [16, 8, 0].map(|k| {
        let c = (hex >> k & 255) as f64 / 255.;
        if c < 0.04045 { c * 0.0773993808 } else { (c * 0.9478672986 + 0.0521327014).powf(2.4) }
    })
}
/// The colours of one person while they are being chosen.
struct Dye(Vec<f32>);
impl Dye {
    fn set(&mut self, i: Fabric, hex: u32, scale: f64, show: bool) {
        let k = i as usize * 4;
        for (n, c) in linear(hex).into_iter().enumerate() { self.0[k + n] = (c * scale) as f32 }
        self.0[k + 3] = show as u8 as f32;
    }
    fn four(&mut self, i: Fabric, v: [f64; 4]) {
        for (n, c) in v.into_iter().enumerate() { self.0[i as usize * 4 + n] = c as f32 }
    }
    fn copy(&mut self, from: Fabric, to: Fabric, show: bool) {
        let (a, b) = (from as usize * 4, to as usize * 4);
        self.0.copy_within(a..a + 3, b);
        self.0[b + 3] = show as u8 as f32;
    }
    fn hide(&mut self, i: Fabric) { self.0[i as usize * 4 + 3] = 0. }
    fn worn(&self, i: Fabric) -> bool { self.0[i as usize * 4 + 3] != 0. }
}

/// Every draw comes in the order of the original, and only when it does there.
pub fn look(seed: f64) -> Look {
    use Fabric as F;
    let mut random = Random::new(seed as i64);
    let mut rng = || random.next();
    macro_rules! pick { ($p:expr) => {{ let p = $p; p[(rng() * p.len() as f64) as usize] }} }
    let mut data = Dye(vec![0.; FABRICS * 4]);

    let female = rng() < 0.5;
    let hair = pick!(HAIR_COLORS);
    let skin = pick!(SKIN_TONES);
    let outfit = if female { weighted(&WOMENSWEAR, rng()) } else { weighted(&MENSWEAR, rng()) };
    let is = |kinds: &[Outfit]| kinds.contains(&outfit);
    let (gown, skirt, coat) = (is(&[Dress]), is(&[Skirt]), is(&[Coat]));
    let jacket = is(&[Puffer, Coat, Blazer, Leather]);
    let long = coat && rng() < 0.62;
    let top = match outfit {
        Coat => pick!(COATS), Puffer => pick!(PUFFERS), Leather => pick!(LEATHERS), Blazer => pick!(SUITS),
        Track => pick!(TRACKS), Shirt => pick!(SHIRTS), Dress => pick!(DRESSES), _ => pick!(KNITS),
    };
    let open = is(&[Puffer, Leather]) && rng() < 0.55 || is(&[Track]) && rng() < 0.3;
    let suit = is(&[Blazer]) && rng() < 0.5;
    let denim = !suit && !is(&[Track]) && rng() < 0.52;
    let legs = if gown || skirt { pick!(TIGHTS) }
        else if suit || is(&[Track]) { top }
        else if denim { pick!(DENIMS) } else { pick!(CHINOS) };
    let under = if is(&[Blazer]) || coat && rng() < 0.4 { pick!(SHIRTS) }
        else if jacket || is(&[Track]) { pick!(KNITS) }
        else if rng() < 0.66 { top } else { pick!(ACCENTS) };
    let sleeve = !is(&[Tee]) && !(is(&[Dress, Shirt]) && rng() < 0.3);
    let hood = is(&[Hoodie]) || is(&[Puffer]) && rng() < 0.3;
    let winter = jacket && !is(&[Blazer]);
    let beanie = winter && rng() < 0.24 || is(&[Hoodie]) && rng() < 0.1;
    let cap = !beanie && !is(&[Coat, Blazer, Dress, Skirt]) && rng() < 0.13;
    let scarf = !open && rng() < if coat { 0.42 } else if is(&[Puffer, Leather, Knit]) { 0.15 } else { 0. };
    let backpack = !is(&[Blazer, Dress]) && !coat && rng() < if female { 0.2 } else { 0.3 };
    let glasses = rng() < 0.20;
    let mut habit = weighted(&HABITS, rng());
    if habit == Habit::Pocket && !winter && !is(&[Hoodie, Track]) { habit = Habit::None }
    if habit == Habit::None && backpack && rng() < 0.22 { habit = Habit::Strap }
    let phone = habit == Habit::Call;

    data.set(F::Skin, skin, 1., true);
    data.set(F::Nose, skin, 0.91, true);
    data.set(F::Eyes, 0x322725, 1., true);
    data.set(F::Whites, 0xdbc7b2, 1., true);
    data.set(F::Hair, hair, 1., true);
    data.set(F::Lips, if female { 0x974439 } else { 0x844a3d }, 1., true);
    data.set(F::Mouth, 0x35100f, 1., true);
    data.set(F::Top, top, 1., true);
    data.set(F::Sleeve, top, 0.975, sleeve);
    data.set(F::Shirt, under, 0.92, true);
    let (collar, crisp) = if is(&[Blazer]) { (under, 0.98) } else { (top, 1.03) };
    data.set(F::Collar, collar, crisp, is(&[Shirt, Blazer, Coat, Track, Leather]) || is(&[Puffer]) && !hood);
    data.set(F::Lapel, top, 1.1, is(&[Blazer]) || coat && !scarf);
    let tie = pick!([0x6e2630, 0x27395c, 0x3b3b40, 0x5d5a35]);
    data.set(F::Tie, tie, 1., suit && !female && rng() < 0.6);
    data.set(F::Scarf, pick!(SCARVES), 1., scarf);
    let zip = if rng() < 0.5 { 0x4d4b48 } else { 0xd9d5ca };
    data.set(F::Zip, zip, 0.88, !open && (is(&[Puffer, Track, Leather]) || is(&[Hoodie]) && rng() < 0.6));
    data.set(F::Hoodie, top, 0.94, hood);
    data.set(F::Trousers, legs, 1., true);
    data.set(F::Cuff, legs, if denim && rng() < 0.35 { 1.7 } else { 0.93 }, !gown && !skirt);
    let drape = if skirt { pick!([&CHINOS[..], &DRESSES[..]].concat()) } else { top };
    data.set(F::Drape, drape, if skirt { 1. } else { 0.96 }, gown || skirt || coat);
    let boot = (gown || skirt || female && coat) && rng() < 0.6 || !female && coat && rng() < 0.25;
    data.set(F::Shoe, if suit || coat || boot { pick!(SMART) } else { pick!(SHOES) }, 1., true);
    data.copy(F::Shoe, F::Boot, boot);
    data.set(F::Sole, if suit || coat || boot { 0x2b2421 } else { 0xeae3da }, if rng() < 0.78 { 0.88 } else { 0.16 }, true);
    data.set(F::Belt, 0x49332b, 1., true);
    data.set(F::Band, 0x2a2e37, 0.85, rng() < 0.58);
    data.set(F::Backpack, pick!([0x27313d, 0x3e342d, 0x982a25, 0x4b4a39, 0x1e1f24]), 0.95, backpack);
    data.set(F::Buckle, 0x74766d, 1., backpack);
    data.set(F::Tag, pick!(ACCENTS), 0.88, backpack);
    data.set(F::Glasses, 0x212125, 1., glasses);
    data.set(F::Lens, if rng() < 0.55 { 0x31383d } else { 0x56453c }, 1., glasses);
    let crown = if beanie { pick!(SCARVES) } else { pick!(ACCENTS) };
    data.set(F::Hat, crown, 1., cap || beanie);
    data.set(F::Brim, crown, 0.94, cap);
    data.set(F::Fold, crown, 0.93, beanie);
    data.set(F::Beard, hair, 0.93, !female && rng() < 0.39);
    data.set(F::Earrings, 0xefcb74, 1., female && !beanie && rng() < 0.55);
    let bag = pick!([0x482b22, 0x976047, 0x6f312b, 0x1d2021]);
    data.set(F::Bag, bag, 1., female && !backpack && rng() < 0.5);
    let patch = pick!(ACCENTS);
    data.set(F::ChestPatch, patch, 1., is(&[Tee, Track, Puffer]) && rng() < 0.45);
    data.set(F::Phone, 0x151519, 1., phone);
    data.set(F::Screen, 0xc4d8ef, 1., false);
    data.set(F::Shopper, pick!([0xb98f62, 0xece8e0, 0x9e2e2b, 0x2f5a4c, 0x2a2c31]), 1., habit == Habit::Bag);
    data.set(F::Cup, 0xf0ebe2, 1., false);

    let scale = if female { 0.91 } else { 0.96 } + rng() * 0.104;
    let elder = rng() < 0.17;
    let heavy = (rng() * 1.5 - 0.62).max(0.) * if elder { 1.25 } else { 1. };
    let width = if female { 0.875 } else { 0.90 } + rng() * 0.085 + heavy * 0.04;
    if elder {
        for id in [F::Hair, F::Beard] {
            let show = data.worn(id);
            data.set(id, pick!([0x9b9792, 0xbdb8b0, 0x77736f]), 1., show);
        }
    }
    let loose = if female { rng() < 0.63 } else { !cap && !beanie && rng() < 0.5 };
    data.copy(F::Hair, F::LongHair, loose);
    data.copy(F::Hair, F::TiedHair, !loose && !beanie);
    // The weaves are 1 one wide band, 2 Breton stripes, 3 a check.
    let weave = if is(&[Tee, Knit]) { if rng() < 0.36 { if rng() < 0.5 { 1. } else { 2. } } else { 0. } }
        else if is(&[Shirt]) && rng() < 0.42 || coat && rng() < 0.16 { 3. } else { 0. };
    let pattern = if coat { pick!([0x3b3330, 0x2b2f38]) }
        else { pick!([0xe1dacf, 0xece6df, 0xb1b4ad, 0x23334a, 0x842924, 0x363d47]) };
    data.set(F::Pattern, pattern, 0.86, true);
    data.0[F::Pattern as usize * 4 + 3] = weave;
    let bald = !female && !cap && !beanie && rng() < if elder { 0.4 } else { 0.09 };
    if bald { data.hide(F::LongHair) }
    let cut = if gown || skirt { -0.0065 } else if is(&[Track]) { 0.006 } else if suit { 0.003 }
        else if female { if rng() < 0.5 { -0.005 } else { rng() * 0.015 } } else { -0.002 + rng() * 0.012 };
    let volume = if is(&[Puffer]) { 0.024 } else if coat { 0.013 } else if is(&[Leather, Blazer, Track]) { 0.009 }
        else if is(&[Hoodie]) { 0.007 } else { rng() * 0.004 };
    // Fraction of the full drape: thigh-length skirt to a coat below the knee.
    let hem = if gown { 0.72 + rng() * 0.28 } else if skirt { 0.62 + rng() * 0.4 }
        else if long { 0.86 + rng() * 0.16 } else { 0.52 + rng() * 0.12 };
    data.four(F::Build, [heavy, cut, volume, hem]);
    data.four(F::Shape, [
        0.965 + rng() * 0.085,
        if female { -1. + rng() * 0.7 } else { -0.3 + rng() * 1.3 },
        if female { if rng() < 0.36 { 0.42 } else { 0.8 + rng() * 0.45 } } else { 1. },
        if bald { 1. } else if cap || beanie { 2. } else { 0. },
    ]);
    // Tops are plain 0, blazer 1, open 2 or buttoned 3, trousers plain 0, denim
    // 1 or track 2, the cloth knit 0, puffer 1, leather 2 or wool 3.
    data.four(F::Style, [
        if is(&[Blazer]) || coat && !scarf { 1. } else if open { 2. } else if is(&[Shirt]) { 3. } else { 0. },
        if denim && !gown && !skirt { 1. } else if is(&[Track]) { 2. } else { 0. },
        if is(&[Puffer]) { 1. } else if is(&[Leather]) { 2. } else if coat || is(&[Blazer]) { 3. } else { 0. },
        if gown || skirt { 1. } else { 0. },
    ]);
    data.four(F::Act, [0., 0.3, 0.3, 0.]);
    data.set(F::Tip, 0xb0141d, 1., false);
    data.set(F::Bobble, 0xf4f1ea, 1., false);
    Look { seed, female, scale, width, stride: 1.32 * scale, phone, habit, elder, colors: data.0 }
}

/// Dress someone as a courier: Wolt blue on a scooter, Glovo yellow on a bicycle.
pub fn courier(a: &mut Look, motor: bool) {
    use Fabric as F;
    (a.width, a.scale, a.phone) = (1., 1., false);
    let mut data = Dye(std::mem::take(&mut a.colors));
    for layer in [
        F::Backpack, F::Buckle, F::Tag, F::Hat, F::Bag, F::Phone, F::ChestPatch, F::LongHair, F::TiedHair, F::Hoodie,
        F::Band, F::Earrings, F::Glasses, F::Lens, F::Pattern, F::Drape, F::Collar, F::Lapel, F::Scarf, F::Brim,
        F::Fold, F::Boot, F::Shopper, F::Cup, F::Screen, F::Tie, F::Tip, F::Bobble,
    ] { data.hide(layer) }
    data.four(F::Build, [0., 0.002, 0.004, 1.]);
    data.four(F::Style, [0.; 4]);
    data.four(F::Act, [0.; 4]);
    let dark = a.seed % 5. == 2.;
    let brand = |d, m, g| if dark { d } else if motor { m } else { g };
    data.set(F::Top, brand(0x1b2c32, 0x04a7cb, 0xffbc17), 1., true);
    data.set(F::Sleeve, brand(0x25373d, 0x0085ac, 0xf4ad0c), 1., true);
    data.set(F::Shirt, 0x273038, 1., true);
    data.set(F::Glove, 0x252c30, 1., true);
    // Where the hand holds the bar, and that it holds one at all.
    data.0[F::Glove as usize * 4 + 3] = if a.female { 0.205 } else { 0.221 };
    data.set(F::Zip, 0x303236, 1., true);
    let k = (a.seed % 4.) as usize;
    data.set(F::Trousers, [0x273344, 0x262629, 0x455770, 0x384441][k], 1., true);
    data.set(F::Cuff, [0x243040, 0x232326, 0x405268, 0x343f3c][k], 1., true);
    a.colors = data.0;
}
