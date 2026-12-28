//! The measurements of the eight cars, from src/cars/shape.ts and anchors.json.
use super::types::Chassis;
use serde::Deserialize;
use std::collections::BTreeMap;
use std::sync::LazyLock;

pub type Xyz = [f64; 3];

/// One wiper and the pane it follows.
#[derive(Clone, Debug, PartialEq, Deserialize)]
pub struct Sweep {
    pub rear: bool,
    /// Up the glass, and out of it.
    pub along: Xyz,
    pub normal: Xyz,
    /// Height of the pane over its own plane, as a polynomial in the distance from the centre line and up the glass.
    pub fit: Vec<f64>,
    /// Swept band, measured from the pivot, and the angle of a stroke.
    pub reach: [f64; 2],
    pub turn: f64,
    pub pivot: Xyz,
}
#[derive(Clone, Debug, PartialEq, Deserialize)]
pub struct Mirror { pub x: f64, pub y: f64, pub z: f64, pub yaw: f64, pub out: f64, pub w: f64, pub h: f64 }
#[derive(Clone, Debug, PartialEq, Deserialize)]
pub struct Lamp { pub x: f64, pub y: f64, pub z: f64 }
/// Instruments: the panel, two dials (x, y, radius) in it and the display between them.
#[derive(Clone, Debug, PartialEq, Deserialize)]
pub struct Cluster {
    pub look: String,
    pub at: Vec<f64>,
    pub size: Vec<f64>,
    pub dials: Vec<Vec<f64>>,
    pub middle: Vec<f64>,
    pub needle: String,
}
#[derive(Clone, Debug, PartialEq, Deserialize)]
pub struct Screen { pub kind: String, pub at: Vec<f64>, pub size: Vec<f64>, pub tilt: f64, pub yaw: f64 }

/// The measurements of a car that the game fits lamps, shadows, wipers and
/// Žika's parts to. They are in cabin metres: the driver's seat, wheel and
/// pedals are in the same place in every car, and the body is around them.
/// scripts/cars writes them next to each model.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Shape {
    pub id: String,
    /// Height of the cabin floor over the Yugo's, and the middle of the axles behind the Yugo's.
    pub lift: f64,
    pub shift: f64,
    pub wheelbase: f64,
    pub track: f64,
    pub radius: f64,
    pub rim: f64,
    pub tyre_width: f64,
    pub nose: f64,
    pub stern: f64,
    pub half: f64,
    pub hinge: Xyz,
    /// Half the width of the cabin at the door card.
    pub wide: f64,
    pub belt: f64,
    pub bonnet: f64,
    pub roof: f64,
    pub sign: Xyz,
    pub plate: Xyz,
    pub mirror: Mirror,
    pub head: Lamp,
    pub lamp: Lamp,
    pub exhaust: Option<Xyz>,
    pub mask: Xyz,
    /// Distance of the bumpers at a few widths.
    pub front: Vec<[f64; 2]>,
    pub back: Vec<[f64; 2]>,
    /// Rearmost surface by height, at 0, .15, .3, .45 and .6 m from the middle.
    pub tail: Vec<(f64, Vec<f64>)>,
    /// Centre line of the glasshouse from the bonnet to the tail, and its edge.
    pub crown: Vec<Xyz>,
    pub rails: Vec<Xyz>,
    pub screen_top: Xyz,
    pub back_top: Xyz,
    pub back_base: Xyz,
    /// A separate boot, and not a tailgate.
    pub boot: bool,
    pub wipers: Vec<Sweep>,
    /// The Yugo has its own.
    #[serde(default)]
    pub cluster: Option<Cluster>,
    /// Displays elsewhere on the dash.
    #[serde(default)]
    pub screens: Vec<Screen>,
    /// Colour of the light along the dash and the doors.
    #[serde(default)]
    pub ambient: Option<String>,
}

/// The eight cars, the first taxi first.
pub const CARS: [&str; 8] = ["yugo", "octavia", "cactus", "p408", "rav4", "giulia", "a6", "eclass"];

/// The Zastava, whose own fittings are written into the game.
pub static YUGO: LazyLock<Shape> = LazyLock::new(|| Shape {
    id: "yugo".into(), lift: 0.0, shift: 0.0, wheelbase: 2.15, track: 1.32, radius: 0.275, rim: 0.1675, tyre_width: 0.145,
    nose: -1.785, stern: 1.73, half: 0.77, hinge: [0.73, 0.605, -0.648], wide: 0.70, belt: 0.884, bonnet: 0.86, roof: 1.375,
    sign: [0.0, 1.51, 0.262], plate: [0.0, 0.601, 1.66],
    mirror: Mirror { x: 0.865, y: 0.945, z: -0.494, yaw: 0.28, out: 0.042, w: 0.065, h: 0.038 },
    head: Lamp { x: 0.575, y: 0.58, z: -1.76 }, lamp: Lamp { x: 0.602, y: 0.6, z: 1.663 },
    exhaust: Some([-0.322, 0.184, 1.688]), mask: [0.246, 0.609, 1.6546],
    front: vec![[0.0, -1.785], [0.3, -1.785], [0.6, -1.779], [0.75, -1.735]],
    back: vec![[0.0, 1.73], [0.6, 1.728], [0.75, 1.717]],
    tail: vec![], crown: vec![], rails: vec![],
    screen_top: [0.0, 1.33, -0.27], back_top: [0.0, 1.34, 1.2], back_base: [0.0, 0.9, 1.6], boot: false, wipers: vec![],
    cluster: None, screens: vec![], ambient: None,
});
/// The other seven, as scripts/cars measured them.
static TABLE: LazyLock<BTreeMap<String, Shape>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../../../src/cars/anchors.json")).expect("anchors.json has the shape of a car")
});
/// The Yugo for anything unknown.
pub fn shape_of(id: &str) -> &'static Shape { TABLE.get(id).unwrap_or(&YUGO) }

/// How much bigger the taxi is than the Yugo that traffic, trams, passengers
/// and falling signposts were first measured against. All zero for the Yugo.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cab {
    pub longer: f64,
    pub wider: f64,
    pub taller: f64,
    /// Further to the bumpers from the middle of the axles.
    pub ahead: f64,
    pub behind: f64,
    /// The same bumpers seen from the cabin, and the axles' middle there.
    pub nose: f64,
    pub tail: f64,
    pub shift: f64,
    pub lift: f64,
    pub half_base: f64,
    pub half_track: f64,
    /// The passenger's door, outwards and forwards of the Yugo's.
    pub door: f64,
    pub hinge: f64,
    /// Its handle, along the door and up, from where the Yugo's is.
    pub grip: f64,
    pub raise: f64,
    /// The engine against the Yugo's: how deep it runs, and how much of it is heard.
    pub pitch: f64,
    pub loud: f64,
}
impl Default for Cab {
    fn default() -> Self {
        Cab {
            longer: 0.0, wider: 0.0, taller: 0.0, ahead: 0.0, behind: 0.0, nose: 0.0, tail: 0.0, shift: 0.0, lift: 0.0,
            half_base: 1.075, half_track: 0.66, door: 0.0, hinge: 0.0, grip: 0.0, raise: 0.0, pitch: 1.0, loud: 1.0,
        }
    }
}
fn engine(id: &str) -> (f64, f64) {
    match id {
        "eclass" => (0.76, 0.55), "a6" => (0.78, 0.6), "rav4" => (0.88, 0.6), "giulia" => (0.82, 1.05),
        "p408" => (0.95, 0.7), "octavia" => (0.9, 0.95), "cactus" => (1.06, 0.8),
        _ => (1.0, 1.0),
    }
}
/// Door handles of the bought cars: metres behind the front axle, and above the road.
fn handle(id: &str) -> Option<(f64, f64)> {
    Some(match id {
        "eclass" => (1.52, 0.80), "a6" => (1.52, 0.775), "rav4" => (1.40, 0.93), "giulia" => (1.50, 0.765),
        "p408" => (1.42, 0.815), "octavia" => (1.36, 0.775), "cactus" => (1.38, 0.86),
        _ => return None,
    })
}
impl Cab {
    pub fn measure(s: &Shape) -> Cab {
        let yugo = &*YUGO;
        let nose = s.nose - yugo.nose;
        let tail = s.stern - yugo.stern;
        let (pitch, loud) = engine(&s.id);
        let handle = handle(&s.id);
        Cab {
            shift: s.shift, lift: s.lift, nose, tail, ahead: -(nose - s.shift), behind: tail - s.shift,
            // The others see a box about the axles, as long as the longer end asks for.
            longer: if s.id == yugo.id { 0.0 } else { 2.0 * f64::max(s.shift - s.nose, s.stern - s.shift) - 3.5 },
            wider: 2.0 * (s.half - yugo.half),
            taller: s.roof + s.lift - yugo.roof,
            half_base: s.wheelbase / 2.0, half_track: s.track / 2.0,
            door: s.hinge[0] - yugo.hinge[0], hinge: s.hinge[2] - yugo.hinge[2],
            pitch, loud,
            grip: handle.map_or(0.0, |h| s.shift - s.wheelbase / 2.0 + h.0 - s.hinge[2] - 0.963),
            raise: handle.map_or(0.0, |h| h.1 - s.lift - 0.808),
        }
    }
}

fn lerp(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * f64::min(1.0, f64::max(0.0, t)) }
/// Value at x in a table of [x, value] rows.
pub fn read(rows: &[[f64; 2]], x: f64) -> f64 {
    let mut i = 1;
    while i < rows.len() - 1 && x > rows[i][0] { i += 1 }
    let ([a, p], [b, q]) = (rows[i - 1], rows[i]);
    lerp(p, q, (x - a) / (b - a))
}
/// Height of the roof or the glass, off the centre line.
pub fn top(s: &Shape, x: f64, z: f64) -> f64 {
    let at = |line: &[Xyz], k: usize| read(&line.iter().map(|p| [p[2], p[k]]).collect::<Vec<_>>(), z);
    let edge = at(&s.rails, 0);
    let fall = at(&s.crown, 1) - at(&s.rails, 1);
    let u = f64::min(1.4, x.abs() / edge);
    at(&s.crown, 1) - fall * (u * u)
}
const WIDTHS: [f64; 5] = [0.0, 0.15, 0.3, 0.45, 0.6];
/// Rearmost point of body, lid or rear window.
pub fn rear(s: &Shape, x: f64, y: f64) -> f64 {
    let row = |k: usize| read(&std::array::from_fn::<_, 5, _>(|i| [WIDTHS[i], s.tail[k].1[i]]), x.abs());
    let mut i = 1;
    while i < s.tail.len() - 1 && y > s.tail[i].0 { i += 1 }
    lerp(row(i - 1), row(i), (y - s.tail[i - 1].0) / (s.tail[i].0 - s.tail[i - 1].0))
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Perch { pub lid: bool, pub z: f64, pub y: f64 }
/// Where a spoiler stands: the end of the roof on a tailgate, the edge of the lid on a boot.
pub fn perch(s: &Shape) -> Perch {
    let lid = s.boot || s.stern - s.back_base[2] > 0.2;
    if !lid {
        let z = s.back_top[2] - 0.03;
        return Perch { lid, z, y: top(s, 0.0, z) };
    }
    // The top edge of the lid, just before it drops to the lamps.
    let edge = s.tail.iter().rfind(|r| r.0 < s.back_base[1] - 0.004).expect("a boot has an edge");
    Perch { lid, z: edge.1[0] - 0.03, y: lerp(edge.0, s.back_base[1], 0.03 / (edge.1[0] - s.back_base[2])) }
}
/// The body as the physics meets it, from the middle of the axles at road level.
pub fn chassis_of(s: &Shape) -> Chassis {
    Chassis {
        half_base: s.wheelbase / 2.0, half_track: s.track / 2.0, front: s.nose - s.shift + 0.022, back: s.stern - s.shift - 0.02,
        half: s.half, belt: s.belt + s.lift - 0.06, roof: s.roof + s.lift, roof_front: s.screen_top[2] - s.shift,
        roof_back: s.back_top[2] - s.shift - 0.12,
    }
}
