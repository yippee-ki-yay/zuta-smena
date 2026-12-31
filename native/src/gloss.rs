//! What the paint of cars mirrors, see `gloss.wesl`.
use crate::sky::Mood;
use bevy::{
    pbr::{ExtendedMaterial, MaterialExtension},
    prelude::*,
    render::render_resource::{AsBindGroup, ShaderType},
    shader::ShaderRef,
};

/// Mirrors `Sheen` in `gloss.wesl`. Colours are as they appear in the picture.
#[derive(ShaderType, Clone, Copy, Debug, Default, PartialEq)]
pub struct Sheen { high: Vec4, low: Vec4, wall: Vec4, lamp: Vec4 }
impl Sheen {
    pub fn of(mood: &Mood) -> Self {
        let v = Vec3::new;
        let deep = mood.night > 0.99 && mood.ev < 4.;
        let (high, low, wall, lamp) = if deep {
            (v(0.012, 0.018, 0.04), v(0.075, 0.055, 0.045), v(0.035, 0.028, 0.024), v(9., 6.2, 3.6))
        } else if mood.night > 0.9 {
            (v(0.17, 0.16, 0.26), v(1.05, 0.5, 0.26), v(0.1, 0.08, 0.075), v(5., 3.4, 2.))
        } else if mood.night > 0.2 {
            (v(0.36, 0.42, 0.62), v(1.7, 1.02, 0.58), v(0.3, 0.22, 0.16), Vec3::ZERO)
        } else {
            (v(0.24, 0.42, 0.8), v(1.15, 1.2, 1.25), v(0.3, 0.27, 0.23), Vec3::ZERO)
        };
        // Rain clouds are one grey sheet.
        let grey = |c: Vec3| c.lerp(Vec3::splat(c.dot(v(0.21, 0.72, 0.07))) * 0.7, 0.7 * mood.rain);
        let high = high.lerp(low * 0.5, 0.6 * mood.rain);
        Self {
            high: grey(high).extend(mood.night),
            low: grey(low).extend(mood.rain),
            wall: wall.extend(0.42 + 0.3 * mood.rain),
            lamp: lamp.extend(0.),
        }
    }
}

#[derive(Asset, AsBindGroup, TypePath, Clone, Debug, Default)]
pub struct Gloss {
    #[uniform(100)]
    pub sheen: Sheen,
}
impl MaterialExtension for Gloss {
    fn deferred_fragment_shader() -> ShaderRef { "shaders/lacquer.wesl".into() }
}
pub type Lacquer = ExtendedMaterial<StandardMaterial, Gloss>;

pub fn plugin(app: &mut App) {
    app.add_plugins(MaterialPlugin::<Lacquer>::default()).add_systems(Update, follow.after(crate::sky::follow_mood));
}
fn follow(mood: Res<Mood>, mut paints: ResMut<Assets<Lacquer>>) {
    if !mood.is_changed() { return }
    for (_, m) in paints.iter_mut() { m.extension.sheen = Sheen::of(&mood) }
}
