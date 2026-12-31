//! The street is drawn smaller than the window and scaled up. A Retina window
//! has more pixels than the eye needs in motion, and every light, reflection
//! and shadow is paid for by the pixel.
use crate::{Args, sky::Quality};
use bevy::{
    anti_alias::contrast_adaptive_sharpening::ContrastAdaptiveSharpening,
    camera::{RenderTarget, ShadowLodOrigin, visibility::RenderLayers},
    image::ImageSampler,
    prelude::*,
    render::render_resource::{Extent3d, TextureFormat},
    ui::{IsDefaultUiCamera, widget::NodeImageMode},
};

#[derive(Resource)]
pub struct Screen(Handle<Image>);

fn size(window: &Window, scale: f32) -> UVec2 {
    (window.physical_size().as_vec2() * scale).as_uvec2().max(UVec2::ONE)
}

pub fn open(camera: &mut EntityCommands, args: &Args, window: &Window, images: &mut Assets<Image>) {
    let s = size(window, args.quality.scale(args.scale));
    let mut film = Image::new_target_texture(s.x, s.y, TextureFormat::Rgba8UnormSrgb, None);
    film.sampler = ImageSampler::linear();
    let film = images.add(film);
    camera.insert((
        Camera { order: -1, ..default() },
        RenderTarget::Image(film.clone().into()),
        ShadowLodOrigin,
        ContrastAdaptiveSharpening { sharpening_strength: 0.4, ..default() },
    ));
    let mut commands = camera.commands();
    // This camera only shows the picture and the words on top of it.
    commands.spawn((Camera2d, Msaa::Off, RenderLayers::none(), IsDefaultUiCamera));
    commands.spawn((
        ImageNode { image: film.clone(), image_mode: NodeImageMode::Stretch, ..default() },
        Node { position_type: PositionType::Absolute, width: percent(100), height: percent(100), ..default() },
        GlobalZIndex(-1),
    ));
    commands.insert_resource(Screen(film));
}

/// Follow the quality, and the window when it is resized or moves to another display.
pub fn fit(
    args: Res<Args>,
    quality: Res<Quality>,
    window: Query<Ref<Window>>,
    screen: Option<Res<Screen>>,
    mut images: ResMut<Assets<Image>>,
) {
    let (Some(screen), Ok(window)) = (screen, window.single()) else { return };
    if !window.is_changed() && !quality.is_changed() { return }
    let s = size(&window, quality.scale(args.scale));
    if images.get(&screen.0).is_some_and(|i| i.size() != s)
        && let Some(mut image) = images.get_mut(&screen.0)
    {
        image.resize(Extent3d { width: s.x, height: s.y, depth_or_array_layers: 1 });
    }
}
