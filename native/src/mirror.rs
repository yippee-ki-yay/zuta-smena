//! Two repairs to the engine's screen space reflections, made in its shader as
//! it loads. It marched a ray for every pixel, even for the sky and for walls
//! far too rough to mirror anything, and added the sky's light to those twice.
//! And one stray bright sample per pixel left wet streets grainy.
use bevy::{prelude::*, shader::{Shader, Source}};

const REPAIRS: [(&str, &str); 2] = [
    (
        "    var min_fade: f32;",
        "    if (frag_coord.z == 0.0 || perceptual_roughness > ssr_settings.max_perceptual_roughness) { return fragment; }\n    var min_fade: f32;",
    ),
    (
        "sample_specular_brdf(V_tangent, roughness, F0, urand, N_tangent)",
        "sample_specular_brdf(V_tangent, roughness * 0.55, F0, urand, N_tangent)",
    ),
];

pub fn repair(mut news: MessageReader<AssetEvent<Shader>>, mut shaders: ResMut<Assets<Shader>>) {
    for event in news.read() {
        let AssetEvent::Added { id } = event else { continue };
        if !shaders.get(*id).is_some_and(|s| s.path.ends_with("bevy_pbr/ssr.wesl")) {
            continue;
        }
        let Some(mut shader) = shaders.get_mut(*id) else { continue };
        let Source::Wesl(text) = &shader.source else { continue };
        let mut text = text.to_string();
        for (old, new) in REPAIRS {
            if !text.contains(old) {
                warn!("The engine's reflection shader has changed; repair no longer fits: {old}");
            }
            text = text.replacen(old, new, 1);
        }
        shader.source = Source::Wesl(text.into());
        info!("Reflection shader repaired");
    }
}
