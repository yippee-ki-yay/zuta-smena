//! Time of day, weather, and every light in the street.
use crate::{air::{self, Air, Outdoors}, city::Lights, material::CityMaterial};
use bevy::{
    anti_alias::taa::TemporalAntiAliasing,
    camera::Exposure,
    core_pipeline::tonemapping::Tonemapping,
    light::{
        Atmosphere, AtmosphereEnvironmentMapLight, CascadeShadowConfig, CascadeShadowConfigBuilder, DirectionalLightShadowMap,
        GeneratedEnvironmentMapLight, ShadowFilteringMethod,
        atmosphere::ScatteringMedium, light_consts::lux,
    },
    pbr::{
        AtmosphereSettings, ContactShadows, ScreenSpaceAmbientOcclusion,
        ScreenSpaceAmbientOcclusionQualityLevel, ScreenSpaceReflections,
    },
    post_process::{bloom::Bloom, effect_stack::Vignette, motion_blur::MotionBlur},
    prelude::*,
};

/// The state of the sky. Change it and everything follows.
#[derive(Resource, Clone, Copy, PartialEq, Debug)]
pub struct Mood {
    /// Height of the sun in degrees.
    pub sun: f32,
    pub azimuth: f32,
    /// 0 dry, 1 pouring.
    pub rain: f32,
    /// 0 daylight, 1 all lamps lit.
    pub night: f32,
    /// Exposure of the camera, smaller is brighter.
    pub ev: f32,
}
impl Mood {
    pub fn named(name: &str) -> Self {
        let (sun, azimuth, night, ev) = match name {
            "day" => (38., 215., 0., 13.4),
            "evening" => (13., 296., 0.45, 11.3),
            "night" => (-16., 290., 1., 2.6),
            _ => (-6.2, 290., 1., 4.9),
        };
        Self { sun, azimuth, night, ev, rain: 0. }
    }
}

/// How much the picture may cost. G steps through them,
/// `--quality` names the first.
#[derive(Resource, Clone, Copy, PartialEq, Debug)]
pub enum Quality {
    Light,
    High,
    Ultra,
}
impl Quality {
    pub fn named(name: &str) -> Self {
        match name {
            "light" => Self::Light,
            "ultra" => Self::Ultra,
            _ => Self::High,
        }
    }
    /// How finely the street is drawn, `--scale` being the middle.
    pub fn scale(self, middle: f32) -> f32 {
        (middle * [0.84, 1., 1.3][self as usize]).min(1.)
    }
}

#[derive(Component)]
pub struct Sun;
#[derive(Component)]
pub struct StreetLamp;
#[derive(Component)]
pub struct ShopGlow;
#[derive(Component)]
pub struct Eye;

const LAMPS: usize = 90;
const WINDOWS: usize = 45;
/// Lamps beyond this distance only show their glowing glass.
const LAMP_RANGE: f32 = 210.;
const WINDOW_RANGE: f32 = 75.;

pub fn camera(mood: &Mood) -> impl Bundle {
    (
        (
            Eye,
            Camera3d::default(),
            Projection::Perspective(PerspectiveProjection {
                fov: 52f32.to_radians(),
                near: 0.08,
                far: 6000.,
                ..default()
            }),
            Msaa::Off,
            TemporalAntiAliasing::default(),
            Exposure { ev100: mood.ev },
            Tonemapping::TonyMcMapface,
            Bloom { intensity: 0.18, ..Bloom::NATURAL },
            MotionBlur { shutter_angle: 0.3, samples: 2 },
            Vignette { intensity: 0.32, radius: 0.85, smoothness: 1.6, ..default() },
            Outdoors,
        ),
        (
            // The history of past frames smooths the few samples.
            ScreenSpaceAmbientOcclusion {
                quality_level: ScreenSpaceAmbientOcclusionQualityLevel::Medium,
                ..default()
            },
            ShadowFilteringMethod::Temporal,
            ScreenSpaceReflections {
                min_perceptual_roughness: 0.0..0.0,
                max_perceptual_roughness: 0.42..0.58,
                thickness: 0.6,
                linear_steps: 10,
                linear_march_exponent: 1.6,
                bisection_steps: 4,
                use_secant: true,
                edge_fadeout: 0.0..0.12,
            },
            ContactShadows::default(),
            AtmosphereSettings {
                transmittance_lut_samples: 20,
                multiscattering_lut_samples: 10,
                aerial_view_lut_max_distance: 6000.,
                ..default()
            },
            // Houses hide a good part of the sky from the street.
            AtmosphereEnvironmentMapLight { size: UVec2::splat(64), intensity: 0.76, ..default() },
            DistanceFog::default(),
        ),
    )
}

pub fn setup(mut commands: Commands, mut mediums: ResMut<Assets<ScatteringMedium>>) {
    commands.spawn(Atmosphere::earth(mediums.add(ScatteringMedium::earth(256, 256))));
    commands.spawn((
        Sun,
        DirectionalLight {
            illuminance: lux::RAW_SUNLIGHT,
            contact_shadows_enabled: true,
            ..default()
        },
        cascades(false),
        Transform::default(),
    ));
    for _ in 0..LAMPS {
        commands.spawn((
            StreetLamp,
            SpotLight {
                intensity: 0.,
                radius: 0.12,
                outer_angle: 1.36,
                inner_angle: 0.55,
                ..default()
            },
            Transform::from_rotation(Quat::from_rotation_x(-std::f32::consts::FRAC_PI_2)),
            Visibility::Hidden,
        ));
    }
    for _ in 0..WINDOWS {
        commands.spawn((
            ShopGlow,
            RectLight { intensity: 0., range: 12., height: 1.7, ..default() },
            Transform::default(),
            Visibility::Hidden,
        ));
    }
}

pub fn refine(
    keys: Res<ButtonInput<KeyCode>>,
    mut quality: ResMut<Quality>,
    mut work: ResMut<crate::work::Work>,
    mut maps: ResMut<DirectionalLightShadowMap>,
    mut eyes: Query<(&mut ScreenSpaceAmbientOcclusion, &mut ScreenSpaceReflections, &mut MotionBlur), With<Eye>>,
    mut sun: Query<&mut CascadeShadowConfig, With<Sun>>,
) {
    if keys.just_pressed(KeyCode::KeyG) {
        *quality = [Quality::High, Quality::Ultra, Quality::Light][*quality as usize];
        work.say(format!("{:?} graphics", *quality), 1.6);
    }
    if !quality.is_changed() { return }
    let ultra = *quality == Quality::Ultra;
    maps.size = if ultra { 4096 } else { 2048 };
    for mut c in &mut sun { *c = cascades(ultra) }
    for (mut shade, mut mirror, mut blur) in &mut eyes {
        use ScreenSpaceAmbientOcclusionQualityLevel::{High, Low, Medium};
        let level = *quality as usize;
        shade.quality_level = [Low, Medium, High][level];
        mirror.linear_steps = [8, 10, 18][level];
        blur.samples = [0, 2, 4][level];
    }
}
fn cascades(ultra: bool) -> CascadeShadowConfig {
    CascadeShadowConfigBuilder {
        num_cascades: if ultra { 4 } else { 3 },
        minimum_distance: 0.3,
        maximum_distance: if ultra { 320. } else { 160. },
        first_cascade_far_bound: 12.,
        overlap_proportion: 0.15,
    }
    .build()
}

/// T steps through the day, Y turns the rain on and off.
pub fn choose(keys: Res<ButtonInput<KeyCode>>, mut mood: ResMut<Mood>, mut step: Local<usize>) {
    if keys.just_pressed(KeyCode::KeyT) {
        *step += 1;
        let rain = mood.rain;
        *mood = Mood { rain, ..Mood::named(["dusk", "night", "day", "evening"][*step % 4]) };
    }
    if keys.just_pressed(KeyCode::KeyY) {
        mood.rain = if mood.rain > 0. { 0. } else { 1. };
    }
}

/// Apply a changed mood to the sun, the camera and the city's materials.
pub fn follow_mood(
    mood: Res<Mood>,
    quality: Res<Quality>,
    mut sun: Single<(&mut Transform, &mut DirectionalLight), With<Sun>>,
    mut eyes: Query<(&mut Exposure, &mut DistanceFog), With<Eye>>,
    mut ambient: ResMut<GlobalAmbientLight>,
    mut city: ResMut<Assets<CityMaterial>>,
) {
    if !mood.is_changed() && !quality.is_changed() {
        return;
    }
    let (up, round) = (mood.sun.to_radians(), mood.azimuth.to_radians());
    let to_sun = Vec3::new(round.sin() * up.cos(), up.sin(), -round.cos() * up.cos());
    *sun.0 = Transform::default().looking_to(-to_sun, Vec3::Y);
    sun.1.shadow_maps_enabled = mood.sun > 0.;
    sun.1.contact_shadows_enabled = mood.sun > 0.;
    sun.1.illuminance = lux::RAW_SUNLIGHT * (1. - 0.55 * mood.rain);
    // The air of the engine is clean. Dust over a city makes low sun gold.
    let gold = (1. - (mood.sun - 5.).abs() / 20.).max(0.) * (mood.sun > 0.) as u8 as f32;
    sun.1.color = Color::linear_rgb(1., 1. - 0.36 * gold, 1. - 0.7 * gold);
    // Haze over a lit city: the sky never gets fully dark above Belgrade.
    ambient.color = Color::srgb(0.5, 0.63, 0.98);
    ambient.brightness = 1.1 * mood.night;
    for (mut exposure, mut fog) in &mut eyes {
        exposure.ev100 = mood.ev;
        let seen = 2600. - 1900. * mood.rain;
        *fog = DistanceFog {
            color: if mood.night > 0.5 {
                Color::linear_rgb(0.005, 0.0052, 0.0075)
            } else {
                Color::linear_rgb(0.42, 0.47, 0.54)
            },
            falloff: FogFalloff::Exponential { density: 1. / seen },
            ..default()
        };
    }
    for (_, m) in city.iter_mut() {
        let settings = &mut m.settings;
        settings.rain = mood.rain;
        settings.night = mood.night;
        settings.plain = (*quality == Quality::Light) as u8 as f32;
        settings.sun = to_sun;
        settings.sheen = crate::gloss::Sheen::of(&mood);
    }
}

/// The light of the sky is filtered anew only when the sky changes, and for a
/// few frames each second in case a shader was late. Every frame would cost
/// 2.6 ms of the 16.7 for the same result.
pub fn rest_sky(
    mut commands: Commands,
    args: Res<crate::Args>,
    mood: Res<Mood>,
    eye: Single<(Entity, Option<&GeneratedEnvironmentMapLight>), (With<Eye>, With<AtmosphereEnvironmentMapLight>)>,
    mut kept: Local<Option<GeneratedEnvironmentMapLight>>,
    mut frame: Local<u32>,
    mut awake: Local<u32>,
) {
    *frame += 1;
    if *frame % 60 == 0 {
        *awake = (*awake).max(3);
    }
    if mood.is_changed() {
        *awake = (*awake).max(20);
    }
    if *frame == 1 {
        *awake = 200;
    }
    // For comparing: never rest.
    if args.without.contains("rest") {
        *awake = 2;
    }
    *awake = awake.saturating_sub(1);
    match (eye.1, *awake > 0) {
        (Some(filter), false) => {
            *kept = Some(filter.clone());
            commands.entity(eye.0).remove::<GeneratedEnvironmentMapLight>();
        }
        (None, true) => {
            if let Some(filter) = kept.take() {
                commands.entity(eye.0).insert(filter);
            }
        }
        _ => {}
    }
}

/// The nearest lamps and shop windows hold the real lights. Each fades in
/// with distance, so nothing pops as the taxi drives by.
#[allow(clippy::type_complexity)]
pub fn light_street(
    mood: Res<Mood>,
    lights: Res<Lights>,
    eye: Single<&GlobalTransform, With<Eye>>,
    mut lamps: Query<(&mut SpotLight, &mut Transform, &mut Visibility), (With<StreetLamp>, Without<ShopGlow>)>,
    mut shops: Query<(&mut RectLight, &mut Transform, &mut Visibility), (With<ShopGlow>, Without<StreetLamp>)>,
    mut air: ResMut<Air>,
    mut last: Local<Option<Vec3>>,
) {
    let at = eye.translation();
    if last.is_some_and(|p| p.distance_squared(at) < 4.) && !mood.is_changed() {
        return;
    }
    *last = Some(at);
    let haze = air::haze(&mood);
    let mut glowing = 0;
    let nearest = |points: &mut Vec<(f32, usize)>, n: usize| {
        points.sort_unstable_by(|a, b| a.0.total_cmp(&b.0));
        points.truncate(n);
    };
    let mut close: Vec<_> = (lights.lamps.iter().enumerate())
        .map(|(i, l)| (l.at.distance(at), i))
        .filter(|(d, _)| *d < LAMP_RANGE)
        .collect();
    nearest(&mut close, LAMPS);
    let edge = if close.len() == LAMPS { close.last().unwrap().0 } else { LAMP_RANGE };
    let mut close = close.into_iter();
    for (mut light, mut place, mut shown) in &mut lamps {
        let Some((d, i)) = close.next().filter(|_| mood.night > 0.01) else {
            shown.set_if_neq(Visibility::Hidden);
            continue;
        };
        let lamp = &lights.lamps[i];
        let fade = ((edge - d) / (edge * 0.2)).clamp(0., 1.) * mood.night;
        light.intensity = 95_000. * fade * (lamp.reach / 20.).powi(2);
        light.range = lamp.reach * 1.55;
        light.color = if lamp.warm { Color::srgb_u8(255, 178, 102) } else { Color::srgb_u8(255, 232, 200) };
        place.translation = lamp.at - Vec3::Y * 0.12;
        if glowing < air::LAMPS {
            // The last ones on the list fade, so that none pops up.
            let last = ((air::LAMPS - glowing) as f32 / 6.).min(1.);
            let c = light.color.to_linear().to_vec3() * light.intensity / (4. * std::f32::consts::PI) * haze * last;
            (air.lamps[glowing * 2], air.lamps[glowing * 2 + 1]) = (place.translation.extend(light.range), c.extend(0.));
            glowing += 1;
        }
        shown.set_if_neq(Visibility::Inherited);
    }
    air.count.x = glowing as f32;
    let mut close: Vec<_> = (lights.windows.iter().enumerate())
        .map(|(i, w)| (w.at.distance(at), i))
        .filter(|(d, _)| *d < WINDOW_RANGE)
        .collect();
    nearest(&mut close, WINDOWS);
    let edge = if close.len() == WINDOWS { close.last().unwrap().0 } else { WINDOW_RANGE };
    let mut close = close.into_iter();
    for (mut light, mut place, mut shown) in &mut shops {
        let Some((d, i)) = close.next().filter(|_| mood.night > 0.01) else {
            shown.set_if_neq(Visibility::Hidden);
            continue;
        };
        let w = &lights.windows[i];
        let fade = ((edge - d) / (edge * 0.25)).clamp(0., 1.) * mood.night;
        light.width = w.half * 2.;
        light.intensity = 2600. * w.strength / 0.32 * w.half * fade;
        light.color = if w.warm { Color::srgb_u8(255, 206, 150) } else { Color::srgb_u8(214, 230, 255) };
        *place = Transform::from_translation(w.at + w.out * 0.08).looking_to(w.out, Vec3::Y);
        shown.set_if_neq(Visibility::Inherited);
    }
}
