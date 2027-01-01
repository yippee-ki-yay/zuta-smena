//! The stalk and the switches beside the wheel: indicators, hazard lights,
//! headlights and their double flash, and what they light.
//! From src/driver/switchgear.ts and src/driver/road-controls.ts.
use crate::{car::Bit, drive::{self, Yugo}, sky::Mood, trim::Trim, work::Work};
use bevy::prelude::*;
use std::f32::consts::PI;
use zuta_sim::sound::{bank::Reel, mixer::{Desk, Hit}};

fn smooth(x: f32, a: f32, b: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn damp(x: f32, to: f32, k: f32, dt: f32) -> f32 { x + (to - x) * (1. - (-k * dt).exp()) }

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum Button { #[default] Turn, Lights, Hazards }

/// What the left hand works, and what it sets going.
#[derive(Clone, Debug)]
pub struct Switchgear {
    /// -1 left, 1 right, 2 both, 0 off.
    pub signal: i32,
    /// The relay is closed and the lamps are on.
    pub lit: bool,
    /// What the hand is at, how far it is there, and which way it pushes the stalk.
    pub which: Button,
    pub reach: f32,
    pub way: f32,
    /// How stalk and rockers are turned.
    pub stalk: Vec2,
    pub dipper: f32,
    pub hazard: f32,
    /// Which way the rocker of the headlights is pressed.
    pub dip: bool,
    elapsed: f32,
    button: Button,
    pending: Option<Button>,
    stroke: f32,
    contact: f32,
    leading: bool,
    turned: bool,
    clock: f32,
    side: f32,
}
impl Default for Switchgear {
    fn default() -> Self {
        Self {
            signal: 0, lit: false, which: Button::Turn, reach: 0., way: 0., stalk: Vec2::ZERO, dipper: 0., hazard: 0., dip: false, elapsed: 30.,
            button: Button::Turn, pending: None, stroke: 0., contact: 0., leading: false, turned: false, clock: 0., side: 0.,
        }
    }
}
impl Switchgear {
    pub fn operating(&self) -> bool { self.pending.is_some() || self.stroke > 0. }
    pub fn press(&mut self, button: Button) { (self.pending, self.button, self.elapsed) = (Some(button), button, 0.) }
    /// The same way again switches it off.
    pub fn select(&mut self, way: i32) {
        self.signal = if self.signal == way { 0 } else { way };
        self.side = if self.signal == 2 { 0. } else { self.signal as f32 };
        (self.turned, self.clock, self.lit) = (false, 0., false);
        self.press(if way == 2 { Button::Hazards } else { Button::Turn });
    }
    pub fn headlights(&mut self, on: bool) {
        self.dip = on;
        self.press(Button::Lights);
    }
    /// Does the lamp on this side burn, -1 or 1?
    pub fn burns(&self, side: i32) -> bool { self.lit && (self.signal == 2 || self.signal == side) }
    /// Something new can come at any point of a reach. The hand is drawn back
    /// before it goes elsewhere, the lamps answer at once.
    fn advance(&mut self, dt: f32, hold: bool) {
        if !hold && self.stroke == 0. && let Some(next) = self.pending.take() {
            (self.which, self.way, self.contact, self.leading) = (next, self.side, 0., true);
        }
        let duration = if self.which == Button::Turn { 0.278 } else { 0.298 };
        if hold || self.pending.is_some() { self.leading = false }
        if self.leading {
            self.stroke = (self.stroke + dt / duration).min(1.);
            if self.stroke == 1. { self.contact += dt }
            if self.contact >= 0.076 { self.leading = false }
        } else {
            self.stroke = (self.stroke - dt / if hold || self.pending.is_some() { 0.254 } else { duration + 0.116 }).max(0.);
        }
        self.reach = smooth(self.stroke, 0., 1.);
    }
    /// `hold`: the left hand is wanted elsewhere. `high`: the main beam is pulled.
    pub fn update(&mut self, dt: f32, steer: f32, speed: f32, high: bool, hold: bool) {
        if self.signal.abs() == 1 {
            // The wheel throws the stalk back on its way out of the bend.
            let into = steer * self.signal as f32;
            if into > 0.132 && speed.abs() > 1.25 { self.turned = true }
            if self.turned && into < 0.045 { (self.signal, self.side, self.turned) = (0, 0., false) }
        }
        self.elapsed += dt;
        let arm = self.button == Button::Turn;
        let clicked = self.elapsed > if arm { 0.114 } else { 0.257 };
        self.advance(dt, hold);
        self.stalk.x = damp(self.stalk.x, if high { 0.115 } else { 0. }, 26., dt);
        if clicked || !arm { self.stalk.y = damp(self.stalk.y, -self.side * 0.155, 33., dt) }
        if self.button != Button::Lights || clicked { self.dipper = damp(self.dipper, if self.dip { 0.312 } else { 0. }, 34., dt) }
        self.hazard = if self.which == Button::Hazards && clicked { 0.32 * self.reach } else { 0. };
        if self.signal != 0 && clicked { self.clock += dt }
        self.lit = self.signal != 0 && self.clock > 0. && self.clock % 0.723 < 0.356;
    }
}

/// One pull is two flashes, which the headlights leave gaps between.
#[derive(Clone, Copy, Debug)]
struct Flash { time: f32, high: bool, dark: bool, started: bool }
impl Flash {
    fn step(&mut self, dt: f32, pull: bool) {
        self.time += dt;
        self.started = false;
        if self.time >= 0.8 - 1e-6 {
            self.started = pull;
            self.time = if !pull { f32::INFINITY } else if self.time < 1.6 { (self.time - 0.8).max(0.) } else { 0. };
        }
        let t = self.time + 1e-6;
        self.high = t < 0.2 || (0.4..0.6).contains(&t);
        self.dark = !self.high && t < 0.8;
    }
}

#[derive(Resource)]
pub struct Switches {
    pub gear: Switchgear,
    /// The player's own choice, until the sky would choose the same.
    lights: Option<bool>,
    flash: Flash,
    /// Held still for a picture.
    pub still: bool,
}
impl Default for Switches {
    fn default() -> Self {
        Self { gear: default(), lights: None, flash: Flash { time: f32::INFINITY, high: false, dark: false, started: false }, still: false }
    }
}
impl Switches {
    fn wanted(mood: &Mood) -> bool { mood.night > 0.3 || mood.rain > 0.3 }
    /// Are lamps and dials on?
    pub fn lit(&self, mood: &Mood) -> bool { self.lights.unwrap_or(Self::wanted(mood)) }
    /// How strong the headlights burn: 0 off, 1 dipped, more for the main beam.
    pub fn beam(&self, mood: &Mood) -> f32 {
        if self.flash.high { 3.37 } else if self.flash.dark || !self.lit(mood) { 0. } else { 1. }
    }
    pub fn high(&self) -> bool { self.flash.high }
    /// The moment others see the flash and may make room.
    pub fn flashed(&self) -> bool { self.flash.started }
    /// Into the flash at once, for a picture.
    pub fn pull(&mut self, dt: f32, pull: bool) {
        self.flash.step(dt, pull);
        if self.flash.started { self.gear.press(Button::Turn) }
    }
}

#[derive(Component)]
struct Amber(i32);

pub fn plugin(app: &mut App) {
    app.init_resource::<Switches>().add_systems(Update, (press.before(drive::drive), fit, show.after(drive::animate)));
}

pub fn press(
    time: Res<Time>,
    keys: Res<ButtonInput<KeyCode>>,
    pads: Query<&Gamepad>,
    mood: Res<Mood>,
    mut work: ResMut<Work>,
    mut switches: ResMut<Switches>,
    mut lost: Local<bool>,
) {
    let s = &mut *switches;
    if s.still { return }
    let tap = |key, button| keys.just_pressed(key) || pads.iter().any(|p| p.just_pressed(button));
    for (way, key, button) in [(-1, KeyCode::Comma, GamepadButton::DPadLeft), (1, KeyCode::Period, GamepadButton::DPadRight), (2, KeyCode::Slash, GamepadButton::DPadDown)] {
        if tap(key, button) { s.gear.select(way) }
    }
    // A wreck blinks until the taxi is back on the road.
    if *lost != work.shift.wrecked() {
        *lost = !*lost;
        if *lost != (s.gear.signal == 2) { s.gear.select(2) }
    }
    if keys.just_pressed(KeyCode::KeyL) {
        let on = !s.lit(&mood);
        s.lights = Some(on);
        s.gear.headlights(on);
        work.say(if on { "Headlights on" } else { "Headlights off" }, 1.6);
    }
    if s.lights == Some(Switches::wanted(&mood)) { s.lights = None }
    if !s.gear.operating() { s.gear.dip = s.lit(&mood) }
    let pull = keys.pressed(KeyCode::KeyE) || pads.iter().any(|p| p.pressed(GamepadButton::DPadUp));
    s.pull(time.delta_secs(), pull && !*lost);
}

/// What the indicators throw on the street at night. They cast no shadows, so
/// they may be hidden, and cost nothing until they blink.
fn fit(mut commands: Commands, cars: Query<Entity, Added<Yugo>>) {
    for car in &cars {
        for (side, z) in [(-1, -1.84f32), (1, -1.84), (-1, 1.76), (1, 1.76)] {
            let x = side as f32;
            commands.spawn((
                Amber(side),
                SpotLight { color: Color::linear_rgb(1., 0.36, 0.02), intensity: 0., range: 7., inner_angle: 0.5, outer_angle: 1.4, ..default() },
                Transform::from_xyz(x * 0.68, 0.6, z).looking_to(Vec3::new(x * 0.8, -0.55, z.signum()), Vec3::Y),
                Visibility::Hidden,
                ChildOf(car),
            ));
        }
    }
}

/// Turn the stalk and the rockers, and light the lamps.
fn show(
    switches: Res<Switches>,
    mood: Res<Mood>,
    mut bits: Query<(&Bit, &mut Transform, &MeshMaterial3d<Trim>)>,
    mut looks: ResMut<Assets<Trim>>,
    mut ambers: Query<(&Amber, &mut SpotLight, &mut Visibility)>,
    mut beams: Query<&mut Transform, (With<drive::Beam>, Without<Bit>)>,
    mut last: Local<Option<([bool; 2], [f32; 4])>>,
) {
    let g = &switches.gear;
    // The main beam looks at the horizon, the dipped one at the road.
    for mut beam in &mut beams {
        let way = Vec3::new(beam.translation.x.signum() * 0.03, if switches.high() { 0.01 } else { -0.085 }, -1.);
        let turn = Transform::default().looking_to(way, Vec3::Y).rotation;
        if beam.rotation != turn { beam.rotation = turn }
    }
    let now = ([g.burns(-1), g.burns(1)], [g.stalk.x, g.stalk.y, g.dipper, g.hazard]);
    if *last == Some(now) && !mood.is_changed() { return }
    let blink = last.is_none_or(|l| l.0 != now.0) || mood.is_changed();
    for (bit, mut place, look) in &mut bits {
        let (side, colour, strength) = match bit.name.as_str() {
            "Stalk" => { place.rotation = Quat::from_euler(EulerRot::XYZ, 0., g.stalk.x, g.stalk.y); continue }
            "Dipper" => { place.rotation = Quat::from_rotation_x(g.dipper); continue }
            "SignalL" => (now.0[0], [1., 0.18, 0.004], 6.),
            "SignalR" => (now.0[1], [1., 0.18, 0.004], 6.),
            "ArrowL" => (now.0[0], [0.09, 1., 0.19], 1.5),
            "ArrowR" => (now.0[1], [0.09, 1., 0.19], 1.5),
            "Hazard" => { place.rotation = Quat::from_rotation_x(g.hazard); (now.0[0] && now.0[1], [0.78, 0.015, 0.004], 0.42) }
            _ => continue,
        };
        if !blink { continue }
        if let Some(mut look) = looks.get_mut(&look.0) {
            let glow = &mut look.extension.facts.glow;
            *glow = (Vec3::from(colour) * if side { strength } else { 0. }).extend(glow.w);
        }
    }
    if blink {
        for (Amber(side), mut light, mut shown) in &mut ambers {
            let on = now.0[(*side > 0) as usize] && mood.night > 0.3;
            light.intensity = if on { 4. * PI * 4. } else { 0. };
            shown.set_if_neq(if on { Visibility::Inherited } else { Visibility::Hidden });
        }
    }
    *last = Some(now);
}

/// The relay, the stalk and the ash, as src/audio/cabin.ts has them.
#[derive(Default)]
pub struct Clicks { lit: bool, high: bool, reach: f32, shed: bool }
impl Clicks {
    pub fn listen(&mut self, s: &Switches, shed: bool, cabin: bool, desk: &mut Desk) {
        let g = &s.gear;
        let mut hit = |level: f64, rate, pan, delay| desk.play(Hit { reel: Reel::Click, level: level * if cabin { 1. } else { 0.23 }, rate, pan, delay });
        if shed && !self.shed { hit(0.036, 2.16, -0.65, 0.) }
        if s.high() != self.high { if self.high { hit(0.082, 1.35, -0.24, 0.) } else { hit(0.116, 1.71, -0.24, 0.) } }
        if g.lit != self.lit {
            let (level, rate, after) = if g.lit { (0.24, 1.39, 1.77) } else { (0.174, 1.12, 1.37) };
            hit(level, rate, -0.187, 0.);
            hit(0.077, after, -0.153, 0.012);
        }
        if g.reach > 0.89 && self.reach <= 0.89 { hit(0.25, 1.82, -0.48, 0.) }
        *self = Self { lit: g.lit, high: s.high(), reach: g.reach, shed };
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn the_player_overrules_the_lights_until_the_sky_agrees() {
        let (day, night) = (Mood::named("day"), Mood::named("night"));
        let mut s = Switches::default();
        assert!(!s.lit(&day) && s.lit(&night) && s.beam(&night) == 1.);
        s.lights = Some(false);
        assert!(!s.lit(&night) && s.beam(&night) == 0.);
        assert!(s.gear.reach == 0. && !s.gear.operating());
    }
    #[test]
    fn one_pull_is_two_flashes() {
        let (mut s, night) = (Switches::default(), Mood::named("night"));
        let (mut rises, mut was, mut told) = (0, 1., 0);
        for i in 0..120 {
            s.pull(1. / 60., i == 0);
            let beam = s.beam(&night);
            if beam > 1. && was <= 1. { rises += 1 }
            (was, told) = (beam, told + s.flashed() as i32);
        }
        assert_eq!((rises, told, was), (2, 1, 1.));
    }
    #[test]
    fn a_bend_switches_the_indicator_off() {
        let mut g = Switchgear::default();
        g.select(1);
        let mut blinks = 0;
        for i in 0..300 {
            let was = g.lit;
            g.update(1. / 60., if (60..180).contains(&i) { 0.2 } else { 0. }, 5., false, false);
            blinks += (g.lit && !was) as i32;
            assert!(i >= 180 || g.signal == 1);
        }
        assert_eq!((g.signal, g.lit, g.reach, blinks), (0, false, 0., 5));
    }
}
