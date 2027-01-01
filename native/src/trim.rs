//! What every part of the taxi is made of: one material for paint, chrome,
//! rubber, lamps, seats and dashboard, see `trim.wesl`, and for the panes,
//! see `pane.wesl`. And the wipers, which keep the panes clear.
use crate::{drive::Taxi, fleet::picture, gloss::Sheen, sky::Mood};
use bevy::{
    image::ImageAddressMode,
    mesh::VertexAttributeValues,
    pbr::{ExtendedMaterial, MaterialExtension},
    prelude::*,
    render::render_resource::{AsBindGroup, ShaderType},
    shader::ShaderRef,
};

/// Mirrors `Trim` in `trim_types.wesl`.
#[derive(ShaderType, Clone, Copy, Debug, Default, PartialEq)]
pub struct Facts {
    pub sheen: Sheen,
    pub pivot: Vec4,
    pub glow: Vec4,
    pub spill: Vec4,
    pub gauge: Vec4,
    pub wipe: Vec4,
}
#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
pub struct Finish {
    #[uniform(100)]
    pub facts: Facts,
    #[texture(101, dimension = "2d_array")]
    #[sampler(102)]
    coats: Handle<Image>,
    #[texture(103)]
    grain: Handle<Image>,
    #[texture(104, dimension = "2d_array")]
    #[sampler(105)]
    dials: Handle<Image>,
}
impl MaterialExtension for Finish {
    fn deferred_fragment_shader() -> ShaderRef { "shaders/trim.wesl".into() }
    // Only the panes are drawn after the light.
    fn fragment_shader() -> ShaderRef { "shaders/pane.wesl".into() }
}
pub type Trim = ExtendedMaterial<StandardMaterial, Finish>;

/// The number of a part's finish in `trim.wesl`, none for the driver himself.
pub fn kind(part: &str) -> Option<u32> {
    Some(match part.trim_start_matches("Door") {
        "Driver" => return None,
        "Lacquer" => 0,
        "Glass" | "Lens" => 1,
        "Chrome" => 2,
        "Rubber" | "Wiper0" | "Wiper1" | "Wiper2" => 3,
        "WheelFL" | "WheelFR" | "WheelRL" | "WheelRR" => 4,
        "Headlamps" => 5,
        "Stop" | "Reverse" | "SignalL" | "SignalR" => 6,
        "TaxiLamp" => 7,
        "Cabin" => 8,
        "Steering" | "HornPad" | "Gearstick" => 9,
        "Seatcloth" => 10,
        "Mirrors" => 12,
        "Speed" | "Tach" | "Dials" | "ArrowL" | "ArrowR" | "Ambient" => 13,
        "SpeedFace" | "TachFace" => 14,
        "Display" => 15,
        "Knees" => 16,
        // Stalks, knobs, switches, the key.
        _ => 11,
    })
}

/// The pictures that all parts share.
pub struct Cloth {
    coats: Handle<Image>,
    grain: Handle<Image>,
    dials: Handle<Image>,
}
impl Cloth {
    pub fn load(images: &mut Assets<Image>) -> Self {
        let mut get = |name| images.add(picture(name, ImageAddressMode::Repeat, 4));
        Self { coats: get("fleet/finish.zst1"), grain: get("cars/grain.zst1"), dials: get("cars/dials.zst1") }
    }
    pub fn cut(&self, base: StandardMaterial, kind: u32, pivot: Vec3, bought: bool) -> Trim {
        let glow = base.emissive.to_vec3().extend(bought as u32 as f32);
        let facts = Facts { pivot: pivot.extend(kind as f32), glow, ..default() };
        let (coats, grain, dials) = (self.coats.clone(), self.grain.clone(), self.dials.clone());
        Trim { base, extension: Finish { facts, coats, grain, dials } }
    }
}

pub fn plugin(app: &mut App) {
    app.add_plugins(MaterialPlugin::<Trim>::default())
        .add_systems(Update, (follow.after(crate::sky::follow_mood), sweep.after(crate::drive::drive)));
}
fn follow(mood: Res<Mood>, mut trims: ResMut<Assets<Trim>>) {
    if !mood.is_changed() { return }
    for (_, m) in trims.iter_mut() { m.extension.facts.sheen = Sheen::of(&mood) }
}

/// A wiper arm. Its axle stands on the rake of the pane, and the rubber
/// follows the bow of the glass. From src/wipers.ts.
#[derive(Component)]
pub struct Blade {
    places: Vec<Vec3>,
    normals: Vec<Vec3>,
    back: bool,
}
impl Blade {
    pub fn of(part: &str, floats: &[f32]) -> Option<Self> {
        let back = match part { "Wiper0" | "Wiper1" => false, "Wiper2" => true, _ => return None };
        let v = |at: usize| floats.chunks_exact(12).map(|f| Vec3::from_slice(&f[at..at + 3])).collect();
        Some(Self { places: v(0), normals: v(3), back })
    }
    /// The arm `stroke` of the way across, 0 at rest.
    fn bend(&self, axle: Vec3, stroke: f32) -> (Vec<[f32; 3]>, Vec<[f32; 3]>) {
        let (rise, bow, turn) = if self.back { (0.756f32, 0.041, 2.18) } else { (0.708, 0.061, 1.549) };
        let other = (1. - rise * rise).sqrt();
        let (up, out, hand) = if self.back { (Vec3::new(0., rise, -other), Vec3::new(0., other, rise), 1.) } else { (Vec3::new(0., rise, other), Vec3::new(0., other, -rise), -1.) };
        let high = |x: f32, v: f32| -bow * (x / (0.72 - v * 0.16).max(0.54)).powi(2);
        let angle = stroke * turn;
        let (s, c) = (angle.sin() * hand, angle.cos());
        let spin = Quat::from_axis_angle(out, angle);
        let places = self.places.iter().map(|p| {
            let v = up.dot(*p);
            let (u, w) = (p.x * c - v * s, v * c + p.x * s);
            (spin * *p + out * (high(axle.x + u, w) - high(axle.x + p.x, v))).to_array()
        });
        (places.collect(), self.normals.iter().map(|n| (spin * *n).to_array()).collect())
    }
}

/// Seconds that one stroke there and back takes.
const STROKE: f32 = 1.54;
struct Motor { cycle: f32, last: f32, wet: f32 }
impl Default for Motor {
    fn default() -> Self { Self { cycle: 0., last: 5., wet: 0. } }
}
fn sweep(
    time: Res<Time>,
    mood: Res<Mood>,
    taxi: Res<Taxi>,
    blades: Query<(&Blade, &Mesh3d, &Transform)>,
    panes: Query<(&crate::car::Bit, &MeshMaterial3d<Trim>)>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut trims: ResMut<Assets<Trim>>,
    mut motor: Local<Motor>,
) {
    let (rain, dt, m) = (mood.rain, time.delta_secs(), &mut *motor);
    if rain == 0. && m.wet == 0. && m.cycle == 0. { return }
    let to = rain.sqrt();
    // The first look at a wet street finds the panes wet already.
    m.wet = if time.elapsed_secs() < 0.5 { to } else { m.wet + (to - m.wet) * (1. - (-dt * if to > m.wet { 2.3 } else { 0.81 }).exp()) };
    if rain == 0. && m.wet < 0.003 { m.wet = 0. }
    let moving = m.cycle > 0. && m.cycle < STROKE;
    let wiping = rain > 0.078;
    let pace = taxi.state.speed.abs() as f32;
    if wiping || m.cycle > 0. {
        m.cycle += dt * (0.93 + (pace * 0.018).min(1.));
        // Light rain leaves a longer rest between strokes.
        if m.cycle >= STROKE && !wiping {
            (m.last, m.cycle) = (5., 0.);
        } else if m.cycle >= STROKE + 0.175 + 3.62 * (1. - rain).powi(2) {
            (m.last, m.cycle) = (m.cycle, 0.);
        }
    }
    if moving || m.cycle > 0. && m.cycle < STROKE {
        let stroke = 0.5 - 0.5 * (std::f32::consts::TAU * (m.cycle / STROKE).min(1.)).cos();
        for (blade, mesh, at) in &blades {
            let Some(mut mesh) = meshes.get_mut(&mesh.0) else { continue };
            let (places, normals) = blade.bend(at.translation, stroke);
            mesh.insert_attribute(Mesh::ATTRIBUTE_POSITION, VertexAttributeValues::Float32x3(places));
            mesh.insert_attribute(Mesh::ATTRIBUTE_NORMAL, VertexAttributeValues::Float32x3(normals));
        }
    }
    for (bit, look) in &panes {
        if matches!(bit.name.as_str(), "Glass" | "DoorGlass") && let Some(mut look) = trims.get_mut(&look.0) {
            look.extension.facts.wipe = Vec4::new(m.cycle, m.last, m.wet, (pace / 23.).min(1.));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn a_wiper_at_rest_lies_as_it_was_built_and_sweeps_over_the_glass() {
        let floats: Vec<f32> = [[0., 0., 0.], [-0.36, 0.05, 0.05]].iter().flat_map(|p| [p[0], p[1], p[2], 0., 1., 0., 1., 1., 1., 1., 0., 0.]).collect();
        let blade = Blade::of("Wiper0", &floats).unwrap();
        let axle = Vec3::new(-0.22, 0.89, -0.71);
        let (rest, _) = blade.bend(axle, 0.);
        assert!((Vec3::from(rest[1]) - Vec3::new(-0.36, 0.05, 0.05)).length() < 1e-5);
        let (up, _) = blade.bend(axle, 1.);
        assert!(up[1][1] > 0.15, "the blade stands up the glass: {:?}", up[1]);
        assert!(Blade::of("Rubber", &floats).is_none());
    }
    #[test]
    fn only_the_driver_has_no_finish() {
        assert_eq!(kind("Driver"), None);
        assert_eq!(kind("DoorLacquer"), Some(0));
        assert_eq!(kind("DoorGlass"), Some(1));
        assert_eq!(kind("Hazard"), Some(11));
    }
}
