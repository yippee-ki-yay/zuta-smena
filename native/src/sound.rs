//! What the driver hears. zuta_sim::sound decides how loud everything is and
//! mixes it. Here it is only wired to the game and to the speakers: a single
//! source that plays for ever, since the engine's own players can neither
//! follow an engine speed smoothly nor filter a noise.
use crate::{
    city::baked,
    drive::{Taxi, Town, View, drive, public},
    sky::Mood,
};
use bevy::{
    audio::{AddAudioSource, ChannelCount, SampleRate, Source},
    prelude::*,
};
use std::{
    sync::{Arc, Mutex},
    time::Duration,
};
use zuta_sim::{
    roads::profiles::{branko_roof, is_in_tunnel},
    sound::{
        bank::Bank,
        levels::{Ear, breathe},
        mixer::{Desk, FRAMES, Mixer},
    },
};

/// The usual rate of a Mac. For any other the engine converts.
const RATE: u32 = 48_000;

#[derive(Asset, TypePath)]
struct Street {
    bank: Arc<Bank>,
    desk: Arc<Mutex<Desk>>,
}
impl Decodable for Street {
    type Decoder = Tape;
    fn decoder(&self) -> Tape {
        Tape { mixer: Mixer::new(self.bank.clone(), self.desk.clone(), RATE), block: [0.; 2 * FRAMES], at: 2 * FRAMES }
    }
}

/// Hands the mixer's blocks to the sound thread one sample at a time.
struct Tape {
    mixer: Mixer,
    block: [f32; 2 * FRAMES],
    at: usize,
}
impl Iterator for Tape {
    type Item = f32;
    fn next(&mut self) -> Option<f32> {
        if self.at == self.block.len() {
            self.mixer.block(&mut self.block);
            self.at = 0;
        }
        self.at += 1;
        Some(self.block[self.at - 1])
    }
}
impl Source for Tape {
    fn current_span_len(&self) -> Option<usize> {
        None
    }
    fn channels(&self) -> ChannelCount {
        ChannelCount::new(2).unwrap()
    }
    fn sample_rate(&self) -> SampleRate {
        SampleRate::new(RATE).unwrap()
    }
    fn total_duration(&self) -> Option<Duration> {
        None
    }
}

#[derive(Resource)]
struct Sound {
    desk: Arc<Mutex<Desk>>,
    ear: Ear,
}

/// Needs the default plugins to be there already.
pub fn plugin(app: &mut App) {
    app.add_audio_source::<Street>()
        .add_systems(Startup, setup)
        .add_systems(Update, listen.after(drive));
}

fn setup(mut commands: Commands, mut streets: ResMut<Assets<Street>>) {
    let bank = Bank::load(&public().join("audio"), &baked().join("sound"));
    for file in &bank.missing {
        warn!("No sound from {}", file.display());
    }
    let desk = Arc::new(Mutex::new(Desk::default()));
    // ONCE, because LOOP would keep every sample it has played.
    commands.spawn((AudioPlayer(streets.add(Street { bank: Arc::new(bank), desk: desk.clone() })), PlaybackSettings::ONCE));
    commands.insert_resource(Sound { desk, ear: Ear::default() });
}

fn listen(
    time: Res<Time>,
    keys: Res<ButtonInput<KeyCode>>,
    taxi: Res<Taxi>,
    town: Res<Town>,
    view: Res<View>,
    mood: Res<Mood>,
    (switches, grip, mut clicks): (Res<crate::switches::Switches>, Res<crate::driver::Grip>, Local<crate::switches::Clicks>),
    sound: ResMut<Sound>,
) {
    let Sound { desk, ear } = sound.into_inner();
    let s = &taxi.state;
    // R puts the car back on the street.
    if keys.just_pressed(KeyCode::KeyR) {
        ear.moved();
    }
    // A tunnel and the slab of Brankov most keep the rain off.
    let rain = if is_in_tunnel(&town.roads, s.x, s.y, s.z) { 0. } else { mood.rain as f64 * (1. - branko_roof(s.x, s.y, s.z, 0.)) };
    let mut desk = desk.lock().unwrap();
    ear.listen(time.delta_secs_f64(), s, view.cabin, rain, &mut desk);
    clicks.listen(&switches, grip.shed, view.cabin, &mut desk);
    breathe(grip.lungs[0] as f64, grip.lungs[1] as f64, view.cabin, &mut desk);
}
