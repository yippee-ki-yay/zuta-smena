//! Pictures and timings without a window.
use crate::Args;
use bevy::{
    app::ScheduleRunnerPlugin,
    camera::RenderTarget,
    prelude::*,
    render::view::screenshot::{Screenshot, save_to_disk},
    render::{
        Render, RenderApp, RenderPlugin, RenderSystems,
        render_resource::{PollType, TextureFormat},
        renderer::{RenderDevice, RenderQueue},
    },
    ui::IsDefaultUiCamera,
    window::ExitCondition,
    winit::WinitPlugin,
};
use std::{
    sync::{Arc, atomic::{AtomicU64, Ordering}},
    time::{Duration, Instant},
};

#[derive(Resource)]
pub struct Film(Handle<Image>);
impl Film {
    pub fn picture(&self) -> Screenshot {
        Screenshot::image(self.0.clone())
    }
}

pub fn plugins(app: &mut App, assets: AssetPlugin) {
    app.add_plugins(
        DefaultPlugins
            .set(assets)
            .set(WindowPlugin {
                primary_window: None,
                exit_condition: ExitCondition::DontExit,
                ..default()
            })
            // Off the Mac shaders compile beside the frames, and a picture taken
            // before they are ready is black.
            .set(RenderPlugin { synchronous_pipeline_compilation: true, ..default() })
            .disable::<WinitPlugin>(),
    )
    // The same picture every time, however fast the frames come.
    .insert_resource(bevy::time::TimeUpdateStrategy::ManualDuration(Duration::from_micros(16_667)))
    .add_plugins(ScheduleRunnerPlugin::run_loop(Duration::ZERO));
    app.sub_app_mut(RenderApp).add_systems(Render, keep_pace.in_set(RenderSystems::Cleanup));
}

/// With no window nothing holds the frames back: they would pile up by the
/// hundred before the graphics chip, gigabytes of them, and every timing would
/// be that of the processor alone. One frame may wait, as in a window.
fn keep_pace(device: Res<RenderDevice>, queue: Res<RenderQueue>, mut sent: Local<u64>, done: Local<Arc<AtomicU64>>) {
    *sent += 1;
    let mark = done.clone();
    queue.on_submitted_work_done(move || {
        mark.fetch_add(1, Ordering::Relaxed);
    });
    while *sent > done.load(Ordering::Relaxed) + 1 {
        let _ = device.poll(PollType::Poll);
        std::thread::sleep(Duration::from_micros(100));
    }
}

pub fn aim(camera: &mut EntityCommands, args: &Args, images: &mut Assets<Image>) {
    for name in args.without.split(',') {
        match name {
            "ssr" => drop(camera.remove::<bevy::pbr::ScreenSpaceReflections>()),
            "ssao" => drop(camera.remove::<bevy::pbr::ScreenSpaceAmbientOcclusion>()),
            "contact" => drop(camera.remove::<bevy::pbr::ContactShadows>()),
            "sky" => drop(camera.remove::<bevy::light::AtmosphereEnvironmentMapLight>()),
            "bloom" => drop(camera.remove::<bevy::post_process::bloom::Bloom>()),
            "air" => drop(camera.remove::<crate::air::Outdoors>()),
            "blur" => drop(camera.remove::<bevy::post_process::motion_blur::MotionBlur>()),
            _ => {}
        }
    }
    if args.shot.is_none() || args.window {
        return;
    }
    let film = images.add(Image::new_target_texture(
        args.size.x,
        args.size.y,
        TextureFormat::Rgba8UnormSrgb,
        None,
    ));
    camera.insert((RenderTarget::Image(film.clone().into()), IsDefaultUiCamera));
    camera.commands().insert_resource(Film(film));
}

pub fn take(
    mut commands: Commands,
    args: Res<Args>,
    film: Option<Res<Film>>,
    mut frame: Local<u32>,
    mut began: Local<Option<Instant>>,
    mut film_step: Local<Option<u32>>,
    seen: Query<(&ViewVisibility, &crate::city::Weight, &GlobalTransform, &bevy::camera::primitives::Aabb, Has<bevy::light::NotShadowCaster>)>,
    eye: Single<&GlobalTransform, With<crate::sky::Eye>>,
    saved: Query<(), With<Screenshot>>,
    mut exit: MessageWriter<AppExit>,
) {
    let Some(path) = args.shot.clone().filter(|_| args.probe.is_none()) else { return };
    *frame += 1;
    // Lets a long run be timed from outside, see tools/cost.py.
    if args.frames >= 100_000 && *frame % 10 == 0 {
        println!("frame {}", *frame);
    }
    // Shaders compile during the first half; time only the second.
    if *frame == args.frames / 2 {
        *began = Some(Instant::now());
    }
    if *frame == args.frames {
        let n = args.frames - args.frames / 2;
        let ms = began.unwrap().elapsed().as_secs_f64() * 1000. / n as f64;
        info!("{ms:.2} ms a frame at {}x{}", args.size.x, args.size.y);
        // Thousands of triangles by kind, within 60, 150, 300, 600 m and beyond.
        let mut sums = std::collections::BTreeMap::<&str, [usize; 6]>::new();
        for (v, w, place, extent, quiet) in &seen {
            if v.get() {
                let far = place.transform_point(extent.center.into()).distance(eye.translation());
                let row = sums.entry(w.0).or_default();
                row[[60., 150., 300., 600.].iter().filter(|d| far > **d).count()] += w.1;
                row[5] += if quiet { 0 } else { w.1 };
            }
        }
        for (name, row) in sums {
            info!("{name:14} {:?} casting {}", &row[..5].iter().map(|n| n / 1000).collect::<Vec<_>>(), row[5] / 1000);
        }
        commands
            .spawn(film.as_ref().map_or_else(Screenshot::primary_window, |f| f.picture()))
            .observe(save_to_disk(path.clone()));
    }
    // A film: one picture in every so many frames, once the first have settled.
    let every = *film_step.get_or_insert_with(|| std::env::var("ZS_FILM").ok().and_then(|v| v.parse().ok()).unwrap_or(0u32));
    let past = frame.saturating_sub(30);
    if every > 0 && *frame < args.frames && past > 0 && past % every == 0 && let Some(film) = &film {
        let mut name = std::path::PathBuf::from(&path);
        name.set_extension(format!("{:04}.png", past / every));
        commands.spawn(film.picture()).observe(save_to_disk(name));
    }
    // Saving runs beside the frames. Quit once the picture is there.
    if *frame > args.frames
        && (saved.is_empty() && *frame > args.frames + 5 || *frame > args.frames + 2000)
    {
        exit.write(AppExit::Success);
    }
}
