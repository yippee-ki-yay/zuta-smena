//! People to look at while nobody simulates any. `ZS_CROWD=row` lines a dozen
//! up on the pavement beside the taxi, `ZS_CROWD=street` spreads 88 about, a
//! number that many.
use super::{Crowd, CrowdSet};
use crate::{Args, drive::Town, sky::Mood};
use bevy::prelude::*;
use std::sync::Arc;
use zuta_sim::{
    Surface,
    figure::{Activity, Dodge, Figure, Hand, Hold, Look, Ride},
    look::{courier, look},
    tumble::Thrown,
};

#[derive(Resource, Default)]
struct Parade(Option<Vec<Figure>>);

pub fn plugin(app: &mut App) {
    if std::env::var("ZS_CROWD").is_ok() {
        app.init_resource::<Parade>().add_systems(Update, march.in_set(CrowdSet::Fill));
    }
}

/// The first seed from `from` on whose look fits.
fn who(from: u32, fits: impl Fn(&Look) -> bool) -> Arc<Look> {
    Arc::new((from..).map(|s| look(s as f64)).find(|l| fits(l)).unwrap())
}

fn march(time: Res<Time>, args: Res<Args>, mood: Res<Mood>, town: Res<Town>, mut parade: ResMut<Parade>, mut crowd: ResMut<Crowd>) {
    let dt = time.delta_secs_f64();
    crowd.clock += dt;
    crowd.wet = mood.rain as f64;
    let people = parade.0.get_or_insert_with(|| {
        let mode = std::env::var("ZS_CROWD").unwrap_or_default();
        let count = if mode == "street" { Some(88) } else { mode.parse().ok() };
        count.map_or_else(|| row(&args, &town), |n| street(&args, &town, n))
    });
    for a in people.iter_mut() {
        a.phase += a.pace * dt / a.look.stride;
        a.x += a.heading.sin() * a.pace * dt;
        a.z -= a.heading.cos() * a.pace * dt;
        // Back and forth, eight seconds a way.
        if a.pace > 0. && (crowd.clock / 8.).floor() != ((crowd.clock - dt) / 8.).floor() { a.heading += std::f64::consts::PI }
        if a.delivery.is_none_or(|r| r.thrown.is_none()) { a.y = town.roads.ground(a.x, a.z, a.y).y }
        if let Some(s) = &mut a.activity
            && s.right.hold == Hold::Talk { s.speech = 0.5 + 0.5 * (crowd.clock * 8.7 + a.look.seed).sin() }
        if let Some(d) = &mut a.dodge { d.age = 0.3 }
    }
    crowd.figures.clone_from(people);
}

fn holds(right: Hold, left: Hold) -> Option<Activity> {
    Some(Activity { right: Hand { hold: right, weight: 1. }, left: Hand { hold: left, weight: 1. }, ..default() })
}
/// A place beside the taxi: metres ahead of it and to its right.
fn beside(args: &Args, town: &Town, ahead: f64, side: f64) -> (f64, f64, f64) {
    let (s, c) = (args.at.z as f64).to_radians().sin_cos();
    let (x, z) = (args.at.x as f64 + s * ahead + c * side, args.at.y as f64 - c * ahead + s * side);
    (x, town.roads.ground(x, z, town.roads.land.at(x, z)).y, z)
}

fn row(args: &Args, town: &Town) -> Vec<Figure> {
    // The first strip of paving to the right of the taxi, or ZS_SIDE metres out.
    let given = std::env::var("ZS_SIDE").ok().and_then(|v| v.parse().ok());
    let side = given.unwrap_or_else(|| (4..80).map(|i| i as f64 * 0.25).find(|s| (0..5).all(|k| {
        let (x, _, z) = beside(args, town, k as f64 * 3., *s + 0.5);
        town.roads.ground(x, z, town.roads.land.at(x, z)).surface == Surface::Paving
    })).unwrap_or(4.) + 1.);
    info!("The row stands {side} m to the right");
    let forward = (args.at.z as f64).to_radians();
    let mut out: Vec<Figure> = vec![];
    // Facing the street, or a camera behind them with ZS_TURN=180.
    let round: f64 = std::env::var("ZS_TURN").ok().and_then(|v| v.parse().ok()).unwrap_or(0.);
    let mut add = |ahead: f64, off: f64, turn: f64, look: Arc<Look>, dress: &dyn Fn(&mut Figure)| {
        let (x, y, z) = beside(args, town, ahead, side + off);
        let mut a = Figure { id: out.len() as u64 + 1, x, y, z, heading: forward + (turn + round).to_radians(), look, ..default() };
        a.activity = Some(Activity::default());
        dress(&mut a);
        out.push(a);
    };
    let anyone = |_: &Look| true;
    add(0., 0.6, -90., who(3, |l| l.female && l.colors[31 * 4 + 3] > 0.), &|_| {});
    add(1., 0.6, -100., who(40, |l| !l.female), &|a| a.activity = holds(Hold::Text, Hold::Free));
    // A pair in conversation.
    add(2.1, 0.5, 0., who(90, |l| l.female), &|a| a.activity = holds(Hold::Talk, Hold::Free));
    add(2.95, 0.5, 180., who(130, |l| !l.female), &|a| a.activity = holds(Hold::Cross, Hold::Cross));
    add(3.9, 0.6, -80., who(160, |l| l.female), &|a| a.activity = holds(Hold::Free, Hold::Coffee));
    add(4.8, 0.6, -100., who(200, |l| l.habit == zuta_sim::figure::Habit::Bag), &|a| a.activity = holds(Hold::Call, Hold::Bag));
    add(5.7, 0.6, -90., who(240, |l| !l.female && l.colors[14 * 4 + 3] > 0.), &|a| a.activity = holds(Hold::Strap, Hold::Free));
    add(6.6, 0.6, -90., who(290, |l| l.habit == zuta_sim::figure::Habit::Pocket), &|a| a.activity = holds(Hold::Pocket, Hold::Pocket));
    add(1.2, 2., 0., who(330, anyone), &|a| a.pace = 1.2);
    add(5.2, 2.4, 180., who(371, anyone), &|a| (a.pace, a.phase) = (1.35, 0.3));
    add(7.8, 0., -90., who(400, |l| !l.female), &|a| a.dodge = Some(Dodge { roll: false, age: 0.3, ..default() }));
    add(9., 1.4, 90., who(440, anyone), &|a| {
        a.fall = Some(Thrown { age: 2., pitch: 1.45, flat: 1., ..default() });
        a.y += 0.05;
    });
    for (ahead, motor) in [(-1.6f64, false), (-3.2, true)] {
        let mut l = look(11377. + 721. * ahead.abs().floor());
        courier(&mut l, motor);
        add(ahead, -1.6, -40., Arc::new(l), &|a| {
            a.activity = None;
            a.delivery = Some(Ride { motor, pedal: 0.9, ..default() });
        });
    }
    // A cyclist knocked off. Only the cranks show where the bicycle lies.
    let ((x, y, z), (u, v, w)) = (beside(args, town, 4., -0.6), beside(args, town, 4., 0.8));
    let mut l = look(4000.);
    courier(&mut l, false);
    let thrown = Some(Thrown { age: 2., pitch: 1.45, flat: 1., ..default() });
    out.push(Figure {
        id: 99, x, y: y + 0.05, z, heading: forward, look: Arc::new(l),
        delivery: Some(Ride { pitch: 1.45, pedal: 0.9, thrown, machine: Some([u, v + 0.12, w, forward, 0., 1.45]), ..default() }),
        ..default()
    });
    out
}

fn street(args: &Args, town: &Town, count: usize) -> Vec<Figure> {
    let mut out = vec![];
    let step = [0.7548776662, 0.5698402910, 0.3819660113];
    for i in 0..2000u32 {
        if out.len() == count { break }
        let r = step.map(|s: f64| (0.5 + s * i as f64).fract());
        // Denser nearby, as the web game keeps them.
        let (ahead, off) = (-12. + 100. * r[0] * r[0].sqrt(), (r[1] - 0.5) * 44.);
        let (x, y, z) = beside(args, town, ahead, off);
        if town.roads.ground(x, z, y).surface != Surface::Paving { continue }
        let look = Arc::new(look(500. + i as f64 * 37.));
        let walks = i % 4 != 0;
        let way = (args.at.z as f64).to_radians() + if r[2] < 0.5 { 0. } else { std::f64::consts::PI };
        let holding = [Hold::Free, Hold::Text, Hold::Call, Hold::Talk][i as usize / 4 % 4];
        out.push(Figure {
            id: i as u64 + 1, x, y, z,
            heading: if walks { way } else { r[2] * 6.28 },
            phase: r[1] * 5.,
            pace: if walks { 0.95 + 0.6 * r[2] } else { 0. },
            look,
            activity: holds(holding, Hold::Free),
            ..default()
        });
    }
    info!("{} people about", out.len());
    out
}
