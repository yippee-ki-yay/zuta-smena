//! Žuta Smena for the desktop: macOS, Windows and Linux.
// No console window beside the game on Windows.
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]
mod air;
mod car;
mod city;
mod crowd;
mod drive;
mod driver;
mod edges;
mod fleet;
mod fronts;
mod gloss;
mod grove;
mod hud;
mod ink;
mod markers;
mod marks;
mod material;
mod mirror;
mod passenger;
mod probe;
mod rain;
mod rearview;
mod rooms;
mod screen;
mod shot;
mod sky;
mod sound;
mod street;
mod switches;
mod trim;
mod wind;
mod work;

use bevy::{
    pbr::DefaultOpaqueRendererMethod, prelude::*, window::PresentMode,
};
use material::CityMaterial;

/// Command line switches, mostly for taking pictures and measuring.
#[derive(Resource, Clone, Debug)]
pub struct Args {
    /// Write a picture here and quit.
    pub shot: Option<String>,
    pub size: UVec2,
    /// World x, z, heading in degrees.
    pub at: Vec3,
    /// Camera distance. 0 sits in the driver's seat.
    pub back: f32,
    pub time: String,
    pub rain: f32,
    pub frames: u32,
    /// Take the picture from a real window, words and all.
    pub window: bool,
    /// Size of the street picture against the window, 1 for every pixel.
    pub scale: f32,
    /// Seconds of full throttle before a picture.
    pub gas: f32,
    /// Turn the camera round the car by so many degrees.
    pub orbit: f32,
    /// Leave out these effects, separated by commas.
    pub without: String,
    /// Time what each part of the picture costs, then quit.
    pub probe: Option<String>,
    pub quality: sky::Quality,
}
impl Default for Args {
    fn default() -> Self {
        Self {
            shot: None,
            size: UVec2::new(1920, 1200),
            at: Self::START,
            back: 5.95,
            time: "dusk".into(),
            rain: 1.,
            frames: 240,
            window: false,
            scale: 0.667,
            gas: 0.,
            orbit: 0.,
            without: String::new(),
            probe: None,
            quality: sky::Quality::High,
        }
    }
}
impl Args {
    /// Mila's kerb, where every new shift begins.
    pub const START: Vec3 = Vec3::new(792.042, 204.236, -50.163);
    fn read() -> Self {
        let mut a = Self::default();
        let mut words = std::env::args().skip(1);
        while let Some(word) = words.next() {
            let value = words.next().unwrap_or_default();
            let list = || value.split(',').map(|v| v.parse::<f32>().unwrap()).collect::<Vec<_>>();
            match word.as_str() {
                "--shot" => a.shot = Some(value),
                "--size" => a.size = UVec2::new(list()[0] as u32, list()[1] as u32),
                "--at" => a.at = Vec3::new(list()[0], list()[1], list()[2]),
                "--back" => a.back = list()[0],
                "--time" => a.time = value,
                "--rain" => a.rain = list()[0],
                "--frames" => a.frames = (list()[0] as u32).max(2),
                "--window" => a.window = list()[0] > 0.,
                "--scale" => a.scale = list()[0].clamp(0.3, 1.),
                "--gas" => a.gas = list()[0],
                "--orbit" => a.orbit = list()[0],
                "--without" => a.without = value,
                "--quality" => a.quality = sky::Quality::named(&value),
                "--probe" => a.probe = Some(value),
                other => eprintln!("Unknown switch {other}"),
            }
        }
        a
    }
}

fn main() {
    let args = Args::read();
    let mut app = App::new();
    let assets = AssetPlugin {
        file_path: match city::baked().parent() {
            Some(d) => d.join("assets").to_string_lossy().into_owned(),
            None => "assets".into(),
        },
        ..default()
    };
    if args.shot.is_some() && !args.window {
        shot::plugins(&mut app, assets);
    } else {
        app.add_plugins(DefaultPlugins.set(assets).set(WindowPlugin {
            primary_window: Some(Window {
                title: "Žuta Smena".into(),
                resolution: (1440, 900).into(),
                present_mode: PresentMode::AutoVsync,
                ..default()
            }),
            ..default()
        }));
    }
    if args.shot.is_none() {
        app.add_plugins(sound::plugin);
    }
    let mut mood = sky::Mood::named(&args.time);
    mood.rain = args.rain;
    app.insert_resource(args.quality).add_plugins(air::AirPlugin);
    app.insert_resource(args).add_plugins((fleet::plugin, fronts::plugin, crowd::plugin, street::plugin, mirror::plugin, rearview::plugin));
    app.insert_resource(DefaultOpaqueRendererMethod::deferred())
        .insert_resource(ClearColor(Color::BLACK))
        .insert_resource(mood)
        .init_resource::<city::Lights>()
        .add_plugins((MaterialPlugin::<CityMaterial>::default(), rain::plugin, wind::plugin, trim::plugin, driver::plugin, switches::plugin))
        .add_systems(Startup, (clusters, city::load, drive::load, edges::level, work::open, sky::setup, start, hud::setup, markers::setup).chain())
        .add_systems(
            Update,
            (drive::drive, drive::animate, drive::watch, drive::seat, sky::choose, sky::follow_mood, sky::refine, sky::rest_sky, sky::light_street, hud::write, hud::phone).chain(),
        )
        .add_systems(Update, markers::update.after(drive::watch).after(crowd::CrowdSet::Fill))
        .add_systems(Last, work::close)
        .add_systems(Update, (shot::take, city::let_go, probe::probe.before(drive::drive), screen::fit))
        .run();
}

/// `--without clusters` sorts the lights on the processor.
fn clusters(args: Res<Args>, mut settings: ResMut<bevy::light::cluster::GlobalClusterSettings>) {
    if args.without.contains("clusters") {
        settings.gpu_clustering = None;
    }
}

fn start(
    mut commands: Commands,
    args: Res<Args>,
    mood: Res<sky::Mood>,
    window: Query<&Window>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut trims: ResMut<Assets<trim::Trim>>,
    mut images: ResMut<Assets<Image>>,
) {
    let cloth = trim::Cloth::load(&mut images);
    let yugo = car::spawn(&mut commands, &mut meshes, &mut materials, &mut trims, &cloth, "yugo");
    commands.entity(yugo).insert(drive::Yugo);
    drive::lights(&mut commands, yugo);
    let mut camera = commands.spawn((sky::camera(&mood), Transform::default()));
    shot::aim(&mut camera, &args, &mut images);
    if let Ok(window) = window.single() {
        screen::open(&mut camera, &args, window, &mut images);
    }
}
