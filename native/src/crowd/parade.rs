//! People to look at while nobody simulates any. `ZS_CROWD=row` lines a dozen
//! up on the pavement beside the taxi, `ZS_CROWD=street` spreads 88 about, a
//! number that many.
use super::{Crowd, CrowdSet, person};
use crate::{Args, drive::Town, sky::Mood};
use bevy::prelude::*;
use std::sync::Arc;
use zuta_sim::{
    Surface,
    figure::{Activity, Dodge, Figure, Habit, Hand, Hold, Look, Ride},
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
    // ZS_POUR=1.2 has the rain start, or with -1.2 stop, so many seconds in.
    let pour: f64 = std::env::var("ZS_POUR").ok().and_then(|v| v.parse().ok()).unwrap_or(0.);
    crowd.wet = if pour == 0. { mood.rain as f64 } else { ((crowd.clock > pour.abs()) == (pour > 0.)) as u8 as f64 };
    let people = parade.0.get_or_insert_with(|| {
        let mode = std::env::var("ZS_CROWD").unwrap_or_default();
        if mode == "life" { return alive(&args, &town) }
        let count = if mode == "street" { Some(88) } else { mode.parse().ok() };
        count.map_or_else(|| row(&args, &town), |n| street(&args, &town, n))
    });
    for a in people.iter_mut() {
        a.phase += a.pace * dt / a.look.stride;
        a.x += a.heading.sin() * a.pace * dt;
        a.z -= a.heading.cos() * a.pace * dt;
        // Back and forth, eight seconds a way: they stop, turn and walk off again.
        let (t, was) = ((crowd.clock + 1.5) % 8., (crowd.clock + 1.5 - dt) % 8.);
        if a.cruise() > 0. {
            if t < was { a.pace = 0.; a.heading += std::f64::consts::PI }
            a.pace = if t < 1. { 0. } else { (a.pace + dt * 3.1).min(a.cruise()) };
        }
        if a.delivery.is_none_or(|r| r.thrown.is_none()) { a.y = town.roads.ground(a.x, a.z, a.y).y }
        if let Some(s) = &mut a.activity
            && s.right.hold == Hold::Talk { s.speech = 0.5 + 0.5 * (crowd.clock * 8.7 + a.look.seed).sin() }
        if let Some(d) = &mut a.dodge { d.age = 0.3 }
    }
    // ZS_KNOCK=2 has someone in the line-up of ZS_CROWD=life fall after so many seconds.
    if let Some(age) = std::env::var("ZS_KNOCK").ok().and_then(|v| v.parse::<f64>().ok()).map(|t| crowd.clock - t).filter(|t| *t > 0.)
        && let Some(a) = people.iter_mut().find(|a| a.id == 18) {
        a.pace = 0.;
        a.activity = holds(Hold::Free, Hold::Free);
        a.fall = Some(Thrown { age, pitch: 1.45 * (age * 2.).min(1.), flat: (age * 2.).min(1.), ..default() });
    }
    crowd.figures.clone_from(people);
}

trait Cruise { fn cruise(&self) -> f64; }
/// The parade keeps the speed someone walks at where nobody else looks.
impl Cruise for Figure { fn cruise(&self) -> f64 { self.activity.map_or(0., |s| s.timer) } }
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
    add(1.2, 2., 0., who(330, anyone), &|a| walks(a, 1.2));
    add(5.2, 2.4, 180., who(371, anyone), &|a| { walks(a, 1.35); a.phase = 0.3 });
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

fn walks(a: &mut Figure, pace: f64) {
    a.pace = pace;
    if let Some(s) = &mut a.activity { s.timer = pace }
}
/// For a look at how they move: eight who walk by at all speeds, and eight who
/// stand about with what they carry, in front of the pavement's wall.
fn alive(args: &Args, town: &Town) -> Vec<Figure> {
    let given = |name: &str, or: f64| std::env::var(name).ok().and_then(|v| v.parse().ok()).unwrap_or(or);
    let (side, forward) = (given("ZS_SIDE", 7.), (args.at.z as f64).to_radians());
    let mut out: Vec<Figure> = vec![];
    for i in 0..16u32 {
        let walker = i < 8;
        let look = who(700 + 60 * i, |l| match i {
            0 => l.habit == Habit::Bag, 1 => l.elder && l.habit == Habit::None, 2 => l.habit == Habit::Coffee, 3 => l.habit == Habit::Text,
            4 | 9 => person::hooded(l) && l.colors[13 * 4 + 3] > 0. && l.habit == Habit::None, 5 | 10 => l.colors[31 * 4 + 3] > 0., 6 => l.elder && l.habit == Habit::Bag,
            8 => l.habit == Habit::Bag, 11 => l.habit == Habit::Call, 12 => l.habit == Habit::Text,
            _ => l.habit == Habit::None,
        });
        let (ahead, off) = if walker { (1.3 * i as f64, if i % 2 == 0 { 0. } else { 1. }) } else { (1.25 * (i - 8) as f64, 3.) };
        let (x, y, z) = beside(args, town, ahead, side + off);
        let habit = look.habit;
        let mut a = Figure {
            id: i as u64 + 1, x, y, z, look,
            heading: forward + if walker { std::f64::consts::PI * (i % 2) as f64 } else { -1.57 + 0.5 * (i as f64).sin() },
            phase: i as f64 * 0.17, ..default()
        };
        a.activity = match habit {
            Habit::Bag => holds(Hold::Free, Hold::Bag), Habit::Coffee => holds(Hold::Free, Hold::Coffee),
            Habit::Text => holds(Hold::Text, Hold::Free), Habit::Call => holds(Hold::Call, Hold::Free), _ => holds(Hold::Free, Hold::Free),
        };
        if walker { walks(&mut a, [1.25, 0.8, 1.35, 1.1, 1.6, 1.2, 0.85, 2.6][i as usize]) }
        out.push(a);
    }
    // Two friends who walk, and two who talk.
    for i in 0..4u32 {
        let (second, talk) = (i % 2, i > 1);
        let look = who(1700 + 60 * i, |l| l.habit == Habit::None && !person::hooded(l));
        let (ahead, off) = if talk { (11. + 0.8 * second as f64, 3.) } else { (11., 0.67 * second as f64) };
        let (x, y, z) = beside(args, town, ahead, side + off);
        let heading = forward + std::f64::consts::PI * if talk { second as f64 } else { 1. };
        let mut a = Figure { id: i as u64 + 17, party: 1 + i as u64 / 2, x, y, z, look, heading, phase: 0.3 * i as f64, ..default() };
        a.activity = holds(if i == 2 { Hold::Talk } else { Hold::Free }, Hold::Free);
        if !talk { walks(&mut a, 1.15) }
        out.push(a);
    }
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
        let pace = if walks { 0.95 + 0.6 * r[2] } else { 0. };
        out.push(Figure {
            id: i as u64 + 1, x, y, z,
            heading: if walks { way } else { r[2] * 6.28 },
            phase: r[1] * 5.,
            pace,
            look,
            activity: holds(holding, Hold::Free).map(|s| Activity { timer: pace, ..s }),
            ..default()
        });
    }
    info!("{} people about", out.len());
    out
}
