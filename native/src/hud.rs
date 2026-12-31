//! The few words on the glass: speed, gear and how fast frames come.
use crate::{Args, drive::Taxi};
use bevy::prelude::*;

#[derive(Component)]
pub struct Speed;
#[derive(Component)]
pub struct Pace;

pub fn setup(mut commands: Commands, args: Res<Args>) {
    if args.shot.is_some() && !args.window {
        return;
    }
    commands.spawn((
        Speed,
        Text::default(),
        TextFont { font_size: FontSize::Px(44.), ..default() },
        TextColor(Color::srgb(1., 0.83, 0.32)),
        Node { position_type: PositionType::Absolute, right: px(34), bottom: px(26), ..default() },
    ));
    commands.spawn((
        Pace,
        Text::default(),
        TextFont { font_size: FontSize::Px(13.), ..default() },
        TextColor(Color::srgba(1., 1., 1., 0.65)),
        Node { position_type: PositionType::Absolute, left: px(16), top: px(12), ..default() },
    ));
}

pub fn write(
    time: Res<Time<Real>>,
    taxi: Res<Taxi>,
    mut speed: Query<&mut Text, (With<Speed>, Without<Pace>)>,
    mut pace: Query<&mut Text, (With<Pace>, Without<Speed>)>,
    mut mean: Local<f32>,
    mut since: Local<f32>,
) {
    *mean += (time.delta_secs() - *mean) * 0.05;
    *since += time.delta_secs();
    if *since < 0.1 {
        return;
    }
    *since = 0.;
    let s = &taxi.state;
    let gear = match s.gear {
        -1 => "R".into(),
        0 => "N".into(),
        g => g.to_string(),
    };
    for mut t in &mut speed {
        t.0 = format!("{:.0} km/h  {gear}", s.speed.abs() * 3.6);
    }
    for mut t in &mut pace {
        t.0 = format!(
            "{:.0} fps\nWASD drive  Space handbrake  C cabin  B look back\nT time of day  Y rain  R back to the street  drag to look",
            1. / mean.max(1e-4)
        );
    }
}
