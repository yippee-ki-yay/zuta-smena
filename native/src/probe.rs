//! What each part of the picture costs. One part is switched off at a time
//! within one run, between two stretches with everything on, so a warm chip or
//! a busy Mac disturbs every part alike.
use crate::{Args, city::Weight, shot::Film, sky::{self, Eye, Mood, Sun}};
use bevy::{
    core_pipeline::prepass::DepthPrepass,
    light::AtmosphereEnvironmentMapLight,
    pbr::{ContactShadows, ScreenSpaceAmbientOcclusion, ScreenSpaceReflections},
    post_process::{bloom::Bloom, motion_blur::MotionBlur},
    prelude::*,
    render::view::screenshot::{Screenshot, save_to_disk},
};
use std::{collections::BTreeMap, time::Instant};

/// `--probe all`, or a few of these separated by commas. `night` and
/// `headlight shadows` can be named too.
const ALL: &str = "mirrors,ssr,ssao,contact,sky,bloom,air,blur,shadows,lights,beyond 300 m,\
    ROLE_BUILDING,ROLE_STREET,ROLE_GROUND,landmark,plain,tree";
/// Frames to settle, then frames to time.
const REST: usize = 14;
const TIMED: usize = 24;
const ROUNDS: usize = 4;

#[derive(Default)]
pub struct Run {
    frame: usize,
    last: Option<Instant>,
    times: Vec<f64>,
    over: bool,
    base: f64,
    off: f64,
    saved: BTreeMap<String, Vec<f64>>,
}

#[allow(clippy::type_complexity)]
pub fn probe(
    mut commands: Commands,
    args: Res<Args>,
    mut mood: ResMut<Mood>,
    mut run: Local<Run>,
    eye: Single<(Entity, &GlobalTransform), With<Eye>>,
    mut sun: Single<&mut DirectionalLight, With<Sun>>,
    mut pieces: Query<(&Weight, &GlobalTransform, &mut Visibility), (Without<SpotLight>, Without<RectLight>)>,
    mut lights: Query<&mut Visibility, (Or<(With<SpotLight>, With<RectLight>)>, Without<crate::drive::Beam>)>,
    mut beams: Query<&mut SpotLight, With<crate::drive::Beam>>,
    film: Option<Res<Film>>,
    saved: Query<(), With<Screenshot>>,
    mut mirrors: ResMut<crate::rearview::Mirrors>,
    mut exit: MessageWriter<AppExit>,
) {
    let Some(list) = &args.probe else { return };
    let now = Instant::now();
    let ms = run.last.replace(now).map_or(0., |t| (now - t).as_secs_f64() * 1000.);
    run.frame += 1;
    if run.over {
        if saved.is_empty() {
            exit.write(AppExit::Success);
        }
        return;
    }
    // The town loads and its shaders compile first.
    let Some(frame) = run.frame.checked_sub(90) else { return };
    let (step, inside) = (frame / (REST + TIMED), frame % (REST + TIMED));
    if inside >= REST {
        run.times.push(ms);
    }
    if inside != 0 || step == 0 {
        return;
    }
    let mut times = std::mem::take(&mut run.times);
    times.sort_by(f64::total_cmp);
    let middle = times[times.len() / 2];
    let names: Vec<_> = if list == "all" { ALL } else { list }.split(',').collect();
    // Odd stretches have one part off, even ones everything on.
    let part = |step: usize| names[(step - 1) / 2 % names.len()];
    if (step - 1) % 2 == 1 {
        run.off = middle;
    } else {
        if step > 2 {
            let gain = (run.base + middle) / 2. - run.off;
            // The first round compiles new shaders.
            if (step - 2) / 2 >= names.len() {
                run.saved.entry(part(step - 2).into()).or_default().push(gain);
            }
        }
        run.base = middle;
        run.saved.entry("everything on".into()).or_default().push(middle);
    }
    if step > 2 * names.len() * ROUNDS {
        for (name, all) in &mut run.saved {
            all.sort_by(f64::total_cmp);
            info!("{name:14} {:6.2} ms   {:.1} to {:.1}", all[all.len() / 2], all[0], all[all.len() - 1]);
        }
        // What was measured, to see that every part came back.
        let (film, path) = (film.as_ref().unwrap(), args.shot.clone().unwrap());
        commands.spawn(film.picture()).observe(save_to_disk(path));
        run.over = true;
        return;
    }
    let (off, name) = (step % 2 == 1, part(step));
    info!("step {step}: {middle:.2} ms, next {}", if off { name } else { "everything on" });
    let mut camera = commands.entity(eye.0);
    let effect = ["ssr", "ssao", "contact", "sky", "bloom", "air", "blur"].contains(&name);
    if !off && effect {
        camera.insert(sky::camera(&mood));
        // Sets the new camera's fog and exposure.
        mood.set_changed();
    }
    if off && effect {
        match name {
            "ssr" => drop(camera.remove::<ScreenSpaceReflections>()),
            "ssao" => drop(camera.remove::<ScreenSpaceAmbientOcclusion>()),
            "contact" => drop(camera.remove::<ContactShadows>()),
            "sky" => drop(camera.remove::<AtmosphereEnvironmentMapLight>()),
            "bloom" => drop(camera.remove::<Bloom>()),
            "air" => drop(camera.remove::<crate::air::Outdoors>()),
            "blur" => drop(camera.remove::<MotionBlur>()),
            _ => {}
        }
        camera.insert(DepthPrepass);
    }
    // Only from the cabin. Drawn every frame while timing.
    mirrors.off = off && name == "mirrors";
    sun.shadow_maps_enabled = mood.sun > 0. && !(off && name == "shadows");
    for (weight, place, mut shown) in &mut pieces {
        let far = place.translation().distance(eye.1.translation()) > 300.;
        let hide = off && (weight.0.starts_with(name) || name == "beyond 300 m" && far);
        shown.set_if_neq(if hide { Visibility::Hidden } else { Visibility::Inherited });
    }
    // What T does in the game: by day every lamp goes out.
    if name == "night" {
        let rain = mood.rain;
        *mood = Mood { rain, ..Mood::named(if off { "day" } else { "night" }) };
    }
    if name == "headlight shadows" {
        for mut beam in &mut beams {
            beam.shadow_maps_enabled = !off;
        }
    }
    // Not the headlights: hiding a spot light while its shadows are on hangs
    // the graphics chip in Bevy 0.20.1. Switch its shadows off or dim it.
    if name == "lights" && mood.night > 0. {
        for mut shown in &mut lights {
            shown.set_if_neq(if off { Visibility::Hidden } else { Visibility::Inherited });
        }
    }
}
