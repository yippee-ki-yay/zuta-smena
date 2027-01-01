//! Driving: input, the car's physics on the real roads, its moving parts,
//! its lights, and the camera behind it.
use crate::{Args, car::Bit, city::baked, passenger::Fare, sky::{Eye, Mood}, street::Street, switches::Switches, trim::Trim, work::Work};
use bevy::prelude::*;
use serde::Deserialize;
use std::{collections::HashMap, f32::consts::PI, sync::Arc};
use zuta_sim::{
    Collider, Movable, Nearby, Shape, Surface,
    car::{DriveInput, Physics, VehicleState},
    roads::{
        Roads, TaxiGround,
        profiles::{branko_roof, is_in_tunnel},
    },
    town::Walk,
};

#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
enum Stored {
    Wall { x1: f64, z1: f64, x2: f64, z2: f64, y: f64, height: f64, thickness: Option<f64> },
    Pole { x: f64, z: f64, y: f64, height: f64, radius: f64, bed: Option<f64>, mass: Option<f64>, snap: Option<f64>, bounce: Option<f64> },
    Box { x: f64, z: f64, y: f64, height: f64, width: f64, length: f64, heading: f64, mass: Option<f64>, snap: Option<f64>, bounce: Option<f64> },
}

const CELL: f64 = 12.;
type Covers = HashMap<(i32, i32), Vec<u8>>;
/// Everything that stands still, and what the ground is made of.
#[derive(Default)]
pub struct Walls {
    all: Vec<Collider>,
    cells: HashMap<(i32, i32), Vec<u32>>,
    covers: Arc<Covers>,
    walks: Vec<Walk>,
}
fn sample(covers: &Covers, x: f64, z: f64) -> Option<u8> {
    let tile = covers.get(&((x / 512.).floor() as i32, (z / 512.).floor() as i32))?;
    Some(tile[(z.rem_euclid(512.) as usize) * 512 + x.rem_euclid(512.) as usize])
}
impl Walls {
    fn add(&mut self, stored: Stored) {
        let at = |x, z, mass, snap, bounce| Movable { x, z, mass, snap, bounce, vx: 0., vz: 0., spin: 0. };
        let (y, height, shape, lo, hi) = match stored {
            Stored::Wall { x1, z1, x2, z2, y, height, thickness } => (
                y, height,
                Shape::Wall { x1, z1, x2, z2, thickness },
                (x1.min(x2), z1.min(z2)), (x1.max(x2), z1.max(z2)),
            ),
            Stored::Pole { x, z, y, height, radius, bed, mass, snap, bounce } => {
                let r = radius.max(bed.unwrap_or(0.) * 1.5);
                (y, height, Shape::Pole { at: at(x, z, mass, snap, bounce), radius, bed }, (x - r, z - r), (x + r, z + r))
            }
            Stored::Box { x, z, y, height, width, length, heading, mass, snap, bounce } => {
                let r = width.hypot(length) * 0.5;
                (y, height, Shape::Box { at: at(x, z, mass, snap, bounce), width, length, heading }, (x - r, z - r), (x + r, z + r))
            }
        };
        let id = self.all.len() as u32;
        self.all.push(Collider { id: id as u64, y, height, shape });
        let cell = |v: f64| (v / CELL).floor() as i32;
        for i in cell(lo.0)..=cell(hi.0) {
            for j in cell(lo.1)..=cell(hi.1) {
                self.cells.entry((i, j)).or_default().push(id);
            }
        }
    }
    /// Take away something that has been knocked over.
    fn knock(&mut self, id: u32) {
        for cell in self.cells.values_mut() {
            cell.retain(|i| *i != id);
        }
    }
    fn near(&self, x: f64, z: f64, radius: f64) -> Vec<u32> {
        let cell = |v: f64| (v / CELL).floor() as i32;
        let mut ids = vec![];
        for i in cell(x - radius)..=cell(x + radius) {
            for j in cell(z - radius)..=cell(z + radius) {
                ids.extend(self.cells.get(&(i, j)).into_iter().flatten());
            }
        }
        ids.sort_unstable();
        ids.dedup();
        ids
    }
    /// How far a camera can move from `a` toward `b` before a wall, 0 to 1.
    fn clear(&self, a: Vec3, b: Vec3) -> f32 {
        let (d, mut best) = (b - a, 1f32);
        for id in self.near(a.x as f64, a.z as f64, d.length() as f64 + 1.) {
            let c = &self.all[id as usize];
            let Shape::Wall { x1, z1, x2, z2, .. } = c.shape else { continue };
            let (ex, ez) = ((x2 - x1) as f32, (z2 - z1) as f32);
            let (px, pz) = (x1 as f32 - a.x, z1 as f32 - a.z);
            let cross = d.x * ez - d.z * ex;
            if cross.abs() < 1e-6 {
                continue;
            }
            let t = (px * ez - pz * ex) / cross;
            let u = (px * d.z - pz * d.x) / cross;
            let y = a.y + d.y * t;
            if (0. ..1.).contains(&u) && t > 0. && t < best && y > c.y as f32 && y < (c.y + c.height) as f32 {
                best = t;
            }
        }
        let long = d.length().max(0.3);
        if best < 1. { (best - 0.37 / long).max(0.1 / long) } else { 1. }
    }
}
impl Nearby for Walls {
    fn nearby(&self, x: f64, z: f64, radius: f64, out: &mut Vec<Collider>) {
        out.extend(self.near(x, z, radius).into_iter().map(|i| self.all[i as usize].clone()));
    }
}

impl zuta_sim::town::Town for Walls {
    fn sample(&self, x: f64, z: f64) -> Option<u8> {
        sample(&self.covers, x, z)
    }
    fn obstacles(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) {
        self.nearby(x, z, r, out);
    }
    fn walks(&self) -> &[Walk] {
        &self.walks
    }
}
/// What the taxi can run into: the city, its traffic and its people.
struct InTheWay<'a>(&'a Walls, &'a Street);
impl Nearby for InTheWay<'_> {
    fn nearby(&self, x: f64, z: f64, radius: f64, out: &mut Vec<Collider>) {
        self.0.nearby(x, z, radius, out);
        self.1.traffic.colliders(x, z, radius, out);
        self.1.people.colliders(x, z, radius, out);
    }
}

#[derive(Resource)]
pub struct Town {
    pub roads: Roads,
    pub walls: Walls,
    /// The squares of 512 m that have houses.
    pub tiles: std::collections::HashSet<(i32, i32)>,
}
#[derive(Resource)]
pub struct Taxi {
    pub physics: Physics,
    pub state: VehicleState,
    /// What the driver asks for, eased for the keyboard.
    input: DriveInput,
}
impl Taxi {
    pub fn handbrake(&self) -> bool { self.input.handbrake }
    /// Stand it exactly here.
    pub fn put(&mut self, town: &Town, x: f64, y: f64, z: f64, heading: f64) {
        self.physics.reset(x, y, z, heading, 0., &TaxiGround(&town.roads));
        self.state = self.physics.render_state();
    }
}

#[derive(Resource, Default)]
pub struct View {
    pub cabin: bool,
    yaw: f32,
    /// Where the player looks, relative to straight ahead.
    orbit: Vec2,
    /// Seconds until the view swings back after a drag.
    hold: f32,
    pitch: f32,
    zoom: f32,
    ready: bool,
}
impl View {
    /// Straight behind the car, wherever it now is.
    pub fn again(&self) -> View { View { cabin: self.cabin, zoom: 1., ..default() } }
}
#[derive(Component)]
pub struct Yugo;
/// A headlight. Never hide it, only dim it: a hidden spot light with shadows
/// hangs the graphics chip in Bevy 0.20.1.
#[derive(Component)]
pub struct Beam;
#[derive(Component)]
pub struct TailGlow;

/// Road data travels with the shipped app. In the project the game's own is used.
pub fn public() -> std::path::PathBuf {
    let own = baked().join("public");
    if own.join("trams").exists() { own } else { baked().join("../../public") }
}

pub fn load(mut commands: Commands, args: Res<Args>) {
    let mut roads = Roads::load_for_driving(&public()).expect("road data");
    let mut walls = Walls::default();
    let mut covers = Covers::new();
    let mut files: Vec<_> = std::fs::read_dir(baked().join("tiles")).unwrap().flatten().map(|e| e.path()).collect();
    // Always in the same order, so that every start brings the same street.
    files.sort();
    for path in files {
        let name = path.file_name().unwrap().to_str().unwrap();
        let bytes = || std::fs::read(&path).unwrap();
        if let Some(key) = name.strip_suffix(".surface.bin") {
            let (x, z) = key.split_once('_').unwrap();
            covers.insert((x.parse().unwrap(), z.parse().unwrap()), bytes());
        } else if name.ends_with(".walls.json") {
            for w in serde_json::from_slice::<Vec<Stored>>(&bytes()).expect("walls") {
                walls.add(w);
            }
        } else if name.ends_with(".walks.json") {
            walls.walks.extend(serde_json::from_slice::<Vec<Walk>>(&bytes()).expect("walks"));
        }
    }
    if walls.walks.is_empty() {
        warn!("No footways: run tools/bake-walks.mts");
    }
    let tiles = covers.keys().copied().collect();
    walls.covers = Arc::new(covers);
    let covers = walls.covers.clone();
    roads.cover = Some(Box::new(move |x, z| {
        Some(match sample(&covers, x, z)? {
            3 => Surface::Water,
            2 | 5 => Surface::Grass,
            _ => Surface::Paving,
        })
    }));
    let (x, z, heading) = (args.at.x as f64, args.at.y as f64, (args.at.z as f64).to_radians());
    let y = roads.ground(x, z, roads.land.at(x, z)).y;
    let mut physics = Physics::new();
    physics.reset(x, y, z, heading, 0., &TaxiGround(&roads));
    info!("{} roads, {} obstacles, the taxi stands at {y:.2} m", roads.roads.len(), walls.all.len());
    let state = physics.render_state();
    commands.insert_resource(Taxi { physics, state, input: DriveInput { digital_steer: true, ..default() } });
    commands.insert_resource(Town { roads, walls, tiles });
    commands.insert_resource(View { cabin: args.back == 0., zoom: 1., orbit: Vec2::new(args.orbit.to_radians(), 0.), ..default() });
}

pub fn lights(commands: &mut Commands, car: Entity) {
    for side in [-1., 1.] {
        commands.spawn((
            Beam,
            SpotLight {
                color: Color::srgb_u8(255, 236, 198),
                intensity: 0.,
                range: 85.,
                radius: 0.07,
                inner_angle: 0.16,
                outer_angle: 0.56,
                ..default()
            },
            Transform::from_xyz(side * 0.52, 0.62, -1.86).looking_to(Vec3::new(side * 0.03, -0.085, -1.), Vec3::Y),
            ChildOf(car),
        ));
        commands.spawn((
            TailGlow,
            SpotLight {
                color: Color::srgb(1., 0.05, 0.02),
                intensity: 0.,
                range: 9.,
                inner_angle: 0.6,
                outer_angle: 1.35,
                ..default()
            },
            // Behind the glass, facing back, so the paint stays yellow.
            Transform::from_xyz(side * 0.55, 0.62, 1.8).looking_to(Vec3::new(0., -0.25, 1.), Vec3::Y),
            ChildOf(car),
        ));
    }
}

fn wants(keys: &ButtonInput<KeyCode>, pads: &Query<&Gamepad>, args: &Args, now: f32, was: bool) -> DriveInput {
    let k = |list: &[KeyCode]| keys.any_pressed(list.iter().copied()) as u8 as f64;
    use KeyCode::*;
    let mut d = DriveInput {
        // The stick stays the steering until a key takes over.
        digital_steer: was,
        digital_pedals: true,
        throttle: k(&[KeyW, ArrowUp]),
        brake: k(&[KeyS, ArrowDown]),
        steer: k(&[KeyD, ArrowRight]) - k(&[KeyA, ArrowLeft]),
        handbrake: keys.pressed(Space),
        // Held in a corner it keeps the slide at an angle instead of spinning the car.
        drift: true,
        nitro: keys.pressed(ShiftLeft),
        ..default()
    };
    let turn = d.steer;
    d.digital_steer |= turn != 0.;
    for pad in pads {
        let raw = pad.left_stick().x as f64;
        let stick = raw.signum() * ((raw.abs() - 0.124) / 0.876).clamp(0., 1.);
        let (gas, brake) = (
            pad.get(GamepadButton::RightTrigger2).unwrap_or(0.) as f64,
            pad.get(GamepadButton::LeftTrigger2).unwrap_or(0.) as f64,
        );
        if stick != 0. {
            d.steer = (d.steer + stick).clamp(-1., 1.);
            d.digital_steer = turn != 0.;
        }
        if gas.max(brake) > 0.03 {
            d.digital_pedals = d.brake > 0. || (d.throttle > 0. && brake <= 0.03);
            d.throttle = d.throttle.max(gas);
            d.brake = d.brake.max(brake);
        }
        d.handbrake |= pad.pressed(GamepadButton::South);
    }
    // Pictures can ask for a few seconds of driving first.
    if now < args.gas {
        d.throttle = 1.;
    }
    d
}

pub fn drive(
    time: Res<Time>,
    args: Res<Args>,
    keys: Res<ButtonInput<KeyCode>>,
    pads: Query<&Gamepad>,
    mood: Res<Mood>,
    town: ResMut<Town>,
    taxi: ResMut<Taxi>,
    mut street: ResMut<Street>,
    mut view: ResMut<View>,
    mut work: ResMut<Work>,
    fare: Res<Fare>,
    mut root: Single<&mut Transform, With<Yugo>>,
) {
    let (taxi, town) = (taxi.into_inner(), town.into_inner());
    town.roads.wet = mood.rain as f64;
    taxi.input = wants(&keys, &pads, &args, time.elapsed_secs(), taxi.input.digital_steer);
    work.horn = keys.pressed(KeyCode::KeyH) || pads.iter().any(|p| p.pressed(GamepadButton::LeftThumb));
    if work.shift.wrecked() || work.shift.locked() {
        // Nobody drives off while the rider is at the door.
        taxi.input = DriveInput { brake: if work.shift.wrecked() { 0.4 } else { 1. }, clutch: 1., brake_only: true, ..taxi.input.clone() };
        (taxi.input.throttle, taxi.input.steer, taxi.input.handbrake, taxi.input.nitro) = (0., 0., false, false);
    } else if work.shift.walkout {
        // The rider wants out. The taxi comes to a stop, and the wheel stays with the player.
        (taxi.input.throttle, taxi.input.brake, taxi.input.clutch) = (0., taxi.input.brake.max(0.55), 1.);
        (taxi.input.brake_only, taxi.input.nitro) = (true, false);
    }
    taxi.physics.set_passenger(fare.weight());
    if keys.just_pressed(KeyCode::KeyR) && !work.shift.locked() && !work.shift.wrecked() {
        // Back onto the nearest street, facing the way the car pointed.
        let s = &taxi.state;
        if let Some(p) = town.roads.place(s.x, s.z, Some(s.heading), false, Some(s.y)) {
            taxi.physics.reset(p.x, p.y, p.z, p.heading, 0., &TaxiGround(&town.roads));
            street.fresh = true;
            *view = view.again();
            let at = zuta_sim::navigation::Position { x: p.x, y: p.y, z: p.z, heading: p.heading };
            work.shift.relocated(&town.roads, at);
        }
    }
    taxi.physics.step(time.delta_secs_f64(), &taxi.input, work.shift.book.nitro, &TaxiGround(&town.roads), &InTheWay(&town.walls, &street));
    if taxi.physics.nitro_used > 0. { work.shift.book.spend_nitro(taxi.physics.nitro_used) } else { work.shift.book.flush(false) }
    taxi.state = taxi.physics.render_state();
    for hit in &taxi.state.impacts {
        if let Some(id) = hit.id.filter(|_| hit.vx != 0. || hit.vz != 0.) {
            if id < town.walls.all.len() as u64 {
                town.walls.knock(id as u32);
                street.people.gone(id);
            }
        }
    }
    let s = &taxi.state;
    root.translation = Vec3::new(s.x as f32, s.y as f32, s.z as f32);
    root.rotation = facing(s);
}

pub fn facing(s: &VehicleState) -> Quat {
    let q = &s.quaternion;
    Quat::from_xyzw(q.x as f32, q.y as f32, q.z as f32, q.w as f32).normalize()
}

const WHEELS: [&str; 4] = ["WheelFL", "WheelFR", "WheelRL", "WheelRR"];
const RADIUS: f32 = 0.275;
const BASE: f32 = 2.15;

/// Turn the wheels, the steering wheel and the needles.
pub fn animate(
    taxi: Res<Taxi>,
    mood: Res<Mood>,
    work: Res<Work>,
    fare: Res<Fare>,
    (grip, switches): (Res<crate::driver::Grip>, Res<Switches>),
    mut bits: Query<(&Bit, &mut Transform, Option<&MeshMaterial3d<Trim>>)>,
    mut looks: ResMut<Assets<Trim>>,
    mut beams: Query<&mut SpotLight, (With<Beam>, Without<TailGlow>)>,
    mut tails: Query<&mut SpotLight, (With<TailGlow>, Without<Beam>)>,
    mut last: Local<Option<(bool, bool, bool, bool, u32)>>,
    (mut shown, mut beat, time): (Local<Option<[i32; 4]>>, Local<i32>, Res<Time>),
) {
    let s = &taxi.state;
    let (lit, beam) = (switches.lit(&mood), switches.beam(&mood));
    let bend = (s.steer as f32).tan();
    let axis = Vec3::new(0., 0.488f32.sin(), 0.488f32.cos());
    let column = Quat::from_axis_angle(axis, grip.column);
    let state = (lit, s.braking, s.gear < 0, work.shift.free(), beam.to_bits());
    let relight = last.replace(state) != Some(state) || mood.is_changed();
    let sign = if work.shift.free() { 0.78 + 0.72 * mood.night } else { 0.055 };
    // The display counts a few times a second, or the antialiasing would show
    // one number through the next.
    let now = (time.elapsed_secs() * 4.4) as i32;
    let speed = match *shown { Some([speed, ..]) if *beat == now => speed, _ => (s.speed.abs() * 3.6).round() as i32 };
    *beat = now;
    let figures = [speed, s.gear as i32, taxi.input.handbrake as i32, (4. - s.speed.abs() * 1.4).clamp(0., 4.) as i32];
    let changed = shown.replace(figures) != Some(figures);
    for (bit, mut place, look) in &mut bits {
        // What the display shows, the brake lamp, and wheels that blur as they turn.
        if changed
            && matches!(bit.name.as_str(), "Display" | "TachFace" | "WheelFL" | "WheelFR" | "WheelRL" | "WheelRR")
            && let Some(mut m) = look.and_then(|l| looks.get_mut(&l.0))
        {
            let [speed, gear, brake, still] = figures.map(|v| v as f32);
            let gauge = &mut m.extension.facts.gauge;
            (gauge.z, gauge.w) = (1. - still / 4., brake);
            if bit.name == "Display" { (gauge.x, gauge.y) = (speed.min(999.), gear) }
        }
        if let Some(i) = WHEELS.iter().position(|w| *w == bit.name) {
            let left = i & 1 == 0;
            // The inner wheel follows the smaller circle.
            let angle = if i < 2 { (BASE * bend).atan2(BASE - bit.rest.translation.x * bend) } else { 0. };
            let spin = (s.wheel_roll[i] % std::f64::consts::TAU) as f32;
            place.translation.y = RADIUS + s.travel[i] as f32;
            place.rotation = Quat::from_euler(
                EulerRot::YXZ,
                if left { PI } else { 0. } - angle,
                if left { spin } else { -spin },
                0.,
            );
            continue;
        }
        match bit.name.as_str() {
            name if name.starts_with("Door") => {
                let open = Quat::from_rotation_y(1.04 * fare.door);
                if place.rotation != open { place.rotation = open }
            }
            "Steering" => place.rotation = column,
            "HornPad" => (place.rotation, place.translation) = (column, bit.rest.translation - axis * 0.0056 * grip.horn),
            "Gearstick" => place.rotation = grip.lever,
            "Handbrake" => place.rotation = Quat::from_rotation_x(grip.handbrake),
            "Volume" => place.rotation = Quat::from_rotation_z(grip.volume),
            "Speed" => place.rotation = Quat::from_rotation_z(2.3 - 4.6 * (s.speed.abs() as f32 * 3.6 / 160.).min(1.)),
            "Tach" => place.rotation = Quat::from_rotation_z(2.3 - 4.6 * (s.rpm as f32 / 7000.).min(1.)),
            name if relight => {
                // Colours as they appear in the picture.
                let glow = match name {
                    "Stop" => Some(([1., 0.005, 0.001], if s.braking { 5. } else if lit { 1.1 } else { 0.01 })),
                    "Headlamps" => Some(([1., 0.79, 0.44], if beam > 0. { 9. * beam.min(2.9) } else { 0.02 })),
                    "Reverse" => Some(([1., 0.91, 0.79], if s.gear < 0 { 3. } else { 0. })),
                    "Dials" => Some(([1., 0.47, 0.15], if lit { 0.5 } else { 0.05 })),
                    "SpeedFace" | "TachFace" => Some(([1.; 3], if lit { 0.5 } else { 0.62 })),
                    "Display" => Some(([1.; 3], if lit { 0.7 } else { 0.95 })),
                    "TaxiLamp" => Some(([1., 0.86, 0.55], sign)),
                    _ => None,
                };
                if let (Some((c, k)), Some(mut m)) = (glow, look.and_then(|l| looks.get_mut(&l.0))) {
                    let own = &mut m.extension.facts.glow;
                    *own = Vec4::new(c[0] * k, c[1] * k, c[2] * k, own.w);
                }
            }
            _ => {}
        }
    }
    if relight {
        // What the lamps throw on the car itself.
        let spill = Vec4::new(sign, if s.braking { 1. } else if lit { 0.3 } else { 0. }, lit as u32 as f32, if lit { 0.3 + 0.7 * mood.night } else { 0. });
        for (_, m) in looks.iter_mut() { m.extension.facts.spill = spill }
        for mut light in &mut beams {
            light.intensity = 260_000. * beam;
            light.shadow_maps_enabled = lit;
        }
        for mut tail in &mut tails {
            tail.intensity = if s.braking && lit { 150. } else if lit { 30. } else { 0. };
        }
    }
}

/// The driver's own head must not fill the cabin view.
pub fn seat(view: Res<View>, mut bits: Query<(&Bit, &mut Visibility)>) {
    for (bit, mut shown) in &mut bits {
        if bit.name == "Driver" {
            shown.set_if_neq(if view.cabin { Visibility::Hidden } else { Visibility::Inherited });
        }
    }
}

pub fn watch(
    time: Res<Time>,
    args: Res<Args>,
    keys: Res<ButtonInput<KeyCode>>,
    mouse: Res<ButtonInput<MouseButton>>,
    motion: Res<bevy::input::mouse::AccumulatedMouseMotion>,
    pads: Query<&Gamepad>,
    taxi: Res<Taxi>,
    (town, grip): (Res<Town>, Res<crate::driver::Grip>),
    mut view: ResMut<View>,
    mut eye: Single<(&mut Transform, &mut Projection), With<Eye>>,
) {
    let (s, dt) = (&taxi.state, time.delta_secs());
    if keys.just_pressed(KeyCode::KeyC) {
        view.cabin = !view.cabin;
        (view.orbit, view.hold) = (Vec2::ZERO, 0.);
    }
    if mouse.pressed(MouseButton::Left) {
        view.orbit += motion.delta * Vec2::new(-0.006, 0.004);
        if !view.cabin {
            // Within half a turn, so that the way back is the short one.
            view.orbit.x = view.orbit.x.sin().atan2(view.orbit.x.cos());
        }
        view.hold = 2.1;
    } else {
        view.hold = (view.hold - dt).max(0.);
        let mut look = Vec2::ZERO;
        for pad in &pads {
            look = Vec2::new(-pad.right_stick().x * PI, -pad.right_stick().y * 0.6);
        }
        if look != Vec2::ZERO || (view.hold == 0. && s.speed.abs() > 1.4 && args.orbit == 0.) {
            view.orbit = view.orbit.lerp(look, 1. - (-dt * 3.4).exp());
        }
    }
    let back = keys.pressed(KeyCode::KeyB);
    let car = Vec3::new(s.x as f32, s.y as f32, s.z as f32);
    let body = facing(s);
    let quick = (s.speed.abs() as f32 / 45.).min(1.);
    if view.cabin {
        view.orbit = view.orbit.clamp(Vec2::new(-1.84, -0.53), Vec2::new(1.84, 1.09));
        eye.0.translation = car + body * Vec3::from(COCKPIT);
        // Standing still he watches the ash go out of the window, unless the player looks around.
        let glance = if view.hold == 0. && !back && view.orbit.length() < 0.095 { grip.glance } else { 0. };
        eye.0.rotation = body
            * Quat::from_rotation_y(view.orbit.x + 0.493 * glance + if back { PI } else { 0. })
            * Quat::from_rotation_x(-0.209 - 0.131 * glance - view.orbit.y);
    } else {
        view.orbit.y = view.orbit.y.clamp(-0.16, 0.81);
        let to = s.heading as f32 + if back { PI } else { 0. };
        let slack = (to - view.yaw).sin().atan2((to - view.yaw).cos());
        view.yaw = if view.ready { view.yaw + slack * (1. - (-dt * if back { 15. } else { 6.35 }).exp()) } else { to };
        let spin = view.yaw - view.orbit.x;
        let lean = (body * Vec3::NEG_Z).y;
        view.pitch = if view.ready { view.pitch + (lean - view.pitch) * (1. - (-dt * 10.).exp()) } else { lean };
        // Stay below the roof of a tunnel and of Brankov most.
        let top = if is_in_tunnel(&town.roads, s.x, s.y, s.z) {
            0.315
        } else {
            1.16 - 0.68 * branko_roof(s.x, s.y, s.z, 11.) as f32
        };
        let rise = (0.231 + view.orbit.y - view.pitch * view.orbit.x.cos() * 0.8).clamp(0.06, top);
        let range = (if args.shot.is_some() { args.back } else { 5.95 }) + 1.1 * quick;
        let focus = car + Vec3::Y * 1.05;
        let dir = Vec3::new(-spin.sin() * rise.cos(), rise.sin(), spin.cos() * rise.cos());
        let free = town.walls.clear(focus, focus + dir * range);
        view.zoom = free.min(view.zoom + dt * 1.3);
        let mut at = focus + dir * range * view.zoom;
        if view.zoom < 0.37 {
            // With a wall right behind, look down over the roof instead.
            at.y += 3.45 * (1. - view.zoom / 0.37);
        }
        let floor = town.roads.ground(at.x as f64, at.z as f64, s.y).y as f32;
        if floor - car.y < 3. {
            at.y = at.y.max(floor + 0.64);
        }
        *eye.0 = Transform::from_translation(at).looking_at(focus, Vec3::Y);
        eye.0.rotate_local_x(0.065);
    }
    view.ready = true;
    if let Projection::Perspective(p) = &mut *eye.1 {
        p.fov = if view.cabin { 65f32 + 5. * quick } else { 45.7 + 11. * quick }.to_radians();
    }
}
/// The driver's eyes.
pub const COCKPIT: [f32; 3] = [-0.344, 1.105, 0.232];
