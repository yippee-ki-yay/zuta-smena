//! The shift: takes keys to the dispatcher, keeps the books on this computer,
//! and brings a taxi back that has left the road. From src/main.ts.
use crate::{
    Args,
    crowd::Crowd,
    drive::{Taxi, Town, View},
    passenger::{self, Fare},
    street::Street,
};
use bevy::prelude::*;
use std::path::PathBuf;
use zuta_sim::{
    car::VehicleState,
    people::Pickup,
    roads::{inside, js::Random},
    taxi::{
        Duty, Out, ShiftBook, Signals, TaxiShift, banter::held_up, catalogue::rsd, dispatch::{SHIFT_START, here}, ledger::REBUILD_PRICE, sale::PumpSale, words::open_only,
    },
    traffic::Answer,
};

#[derive(Resource)]
pub struct Work {
    pub shift: TaxiShift,
    /// A line on the glass, and how long it stays.
    pub note: (String, f32),
    /// The street the taxi is on.
    pub place: String,
    pub radio: bool,
    pub horn: bool,
    /// The last good stretch of road: x, y, z, heading.
    safe: [f64; 4],
    rolled: f64, sunk: f64, snap: f64, over: f32,
    abroad: bool, warned: bool,
}
impl Work {
    pub fn say(&mut self, words: impl Into<String>, seconds: f32) { self.note = (words.into(), seconds) }
    /// The wreck has settled and the driver can choose what to do.
    pub fn done_for(&self) -> bool { self.shift.wrecked() && self.over > 1.8 }
}
/// Where this system keeps what a game saves.
fn save_file() -> Option<PathBuf> {
    let at = |name: &str| std::env::var_os(name).filter(|v| !v.is_empty()).map(PathBuf::from);
    let folder = if cfg!(target_os = "windows") { at("APPDATA")?.join("Zuta Smena") }
        else if cfg!(target_os = "macos") { at("HOME")?.join("Library/Application Support/Zuta Smena") }
        else { at("XDG_DATA_HOME").or_else(|| Some(at("HOME")?.join(".local/share")))?.join("zuta-smena") };
    Some(folder.join("shift.json"))
}
pub fn open(mut commands: Commands, args: Res<Args>, town: Res<Town>, mut taxi: ResMut<Taxi>, mut fare: ResMut<Fare>, mut crowd: ResMut<Crowd>) {
    let built = town.tiles.clone();
    // No calls to streets that have no houses yet.
    open_only(move |s| built.contains(&((s.x / 512.).floor() as i32, (s.z / 512.).floor() as i32)));
    let seed = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(1, |d| (d.as_nanos() % 0xffff_fffe) as i64 + 1);
    // Pictures and tries on other streets leave the saved shift alone.
    let own = args.shot.is_none() && args.at == Args::START;
    let (seed, file) = if own { (seed, save_file()) } else { (1, None) };
    let book = file.map_or_else(|| ShiftBook::new(seed), |f| ShiftBook::open(&f, seed));
    let shift = TaxiShift::new(book, Random::new(seed));
    let s = &taxi.state;
    let mut work = Work {
        safe: [s.x, s.y, s.z, s.heading], shift, note: default(), place: String::new(), radio: false, horn: false, rolled: 0., sunk: 0., snap: 0., over: 0., abroad: false, warned: false,
    };
    if args.at == Args::START {
        begin(&mut work, &mut taxi, &town);
        if let Ok(scene) = std::env::var("ZS_WORK") { rehearse(&scene, &mut work, &mut taxi, &town, &mut fare, &mut crowd) }
    }
    commands.insert_resource(work);
}
/// Mila's kerb on the first day, afterwards the last stop.
fn begin(work: &mut Work, taxi: &mut Taxi, town: &Town) {
    let t = &mut work.shift;
    let (x, z, h) = t.resume_stop().filter(|_| t.book.rides > 0).map_or(SHIFT_START, |p| (p.x, p.z, p.heading));
    taxi.put(town, x, town.roads.land.at(x, z), z, h);
    if t.book.rides > 0 { t.resume(&town.roads, here(&taxi.state)) } else { t.first() }
    work.safe = [x, taxi.state.y, z, h];
}
/// `ZS_WORK=boarding:1.5` plays Mila's ride up to there, for a picture.
fn rehearse(scene: &str, work: &mut Work, taxi: &mut Taxi, town: &Town, fare: &mut Fare, crowd: &mut Crowd) {
    let (name, after) = scene.split_once(':').unwrap_or((scene, "0"));
    let after: f64 = after.parse().unwrap_or(0.);
    let want = match name { "pickup" => Duty::Pickup, "boarding" => Duty::Boarding, "riding" => Duty::Riding, "leaving" => Duty::Leaving, "receipt" => Duty::Receipt, "wrecked" => Duty::Wrecked, _ => Duty::Offer };
    if let Some(who) = std::env::var("ZS_CAST").ok().and_then(|w| zuta_sim::taxi::cast::role(&w)) {
        (work.shift.fare.cast, work.shift.fare.name, work.shift.fare.female, work.shift.fare.intro) = (Some(who.id), who.name, who.female, false);
    }
    let t = &mut work.shift;
    if want != Duty::Offer { t.accept(&town.roads, here(&taxi.state)); }
    if want == Duty::Wrecked { t.drown() }
    for _ in 0..12_000 {
        if work.shift.stage == want && work.shift.elapsed >= after { break }
        let to = match work.shift.stage { Duty::Pickup if want != Duty::Pickup => Some(work.shift.fare.pickup), Duty::Riding if want != Duty::Riding => Some(work.shift.fare.drop), _ => None };
        if let Some(p) = to { taxi.put(town, p.x, town.roads.land.at(p.x, p.z), p.z, p.heading) }
        let s = taxi.state.clone();
        work.shift.update(&town.roads, 1. / 60., &s, fare.approaching(), &Signals::default());
        passenger::step(1. / 60., town, taxi, work, fare, crowd);
    }
    work.shift.out.clear();
}

fn pressed(keys: &ButtonInput<KeyCode>, pads: &Query<&Gamepad>, list: &[KeyCode], button: GamepadButton) -> bool {
    keys.any_just_pressed(list.iter().copied()) || pads.iter().any(|p| p.just_pressed(button))
}
#[allow(clippy::too_many_arguments)]
pub fn work(
    time: Res<Time>,
    keys: Res<ButtonInput<KeyCode>>,
    pads: Query<&Gamepad>,
    town: Res<Town>,
    fare: Res<Fare>,
    mood: Res<crate::sky::Mood>,
    mut taxi: ResMut<Taxi>,
    mut street: ResMut<Street>,
    mut view: ResMut<View>,
    mut work: ResMut<Work>,
) {
    let (work, dt, roads) = (&mut *work, time.delta_secs_f64(), &town.roads);
    work.note.1 = (work.note.1 - dt as f32).max(0.);
    use KeyCode::*;
    let (accept, skip) = (pressed(&keys, &pads, &[Enter, NumpadEnter], GamepadButton::North), pressed(&keys, &pads, &[Backspace], GamepadButton::East));
    let at = here(&taxi.state);
    if work.shift.wrecked() {
        work.over += dt as f32;
        if work.done_for() && accept { back_to_work(work, &mut taxi, &town, &mut street, &mut view) }
        return;
    }
    work.over = 0.;
    if keys.just_pressed(KeyK) {
        work.radio = !work.radio;
        work.say(if work.radio { "Radio on" } else { "Radio off" }, 1.6);
    }
    if keys.just_pressed(KeyF) && !work.shift.locked() { repair(work, &taxi.state) }
    let t = &mut work.shift;
    if keys.just_pressed(Digit9) && !t.press() && t.stage == Duty::Riding && t.act.as_ref().is_some_and(|a| a.open()) { work.note = ("Let him get over the last one".into(), 2.) }
    let t = &mut work.shift;
    if (accept || skip) && !t.locked() {
        let mut lost = false;
        match (t.stage, accept) {
            (_, false) if t.active() => t.cancel(),
            (Duty::Offer, false) => lost = !t.offer(roads, at),
            (_, false) => t.off(),
            (Duty::Offer, true) => { t.accept(roads, at); }
            (Duty::Missed, true) if t.fare.intro => { begin(work, &mut taxi, &town); work.shift.accept(roads, here(&taxi.state)); (street.fresh, *view) = (true, view.again()) }
            (Duty::Missed, true) if !t.deserted() => { t.stage = Duty::Offer; t.accept(roads, at); }
            _ if t.active() => {}
            _ => if t.outside { work.say("No fares on the old map · Drive back to the taxi zone", 3.) } else { lost = !t.offer(roads, at) }
        }
        if lost { work.say("No calls right now · Try again", 2.) }
    }

    // ---- what the last frame did ----
    let s = taxi.state.clone();
    let reply = street.reply.take();
    if work.shift.stage == Duty::Riding && !work.shift.locked() && !work.shift.walkout {
        let (cars, minds) = (street.traffic.cars(), street.traffic.minds());
        let earned = work.shift.passes.update(dt, &s, cars, |i| minds[i].crashed, reply.as_ref());
        if earned > 0 { work.say(format!("Clean pass · +{earned} RSD tip"), 1.6) }
    }
    if street.people.struck > 0 && work.shift.drop_tip() { work.say("You hit a pedestrian · no tip for this ride", 2.6) }
    let before = work.shift.stage;
    let signals = Signals {
        radio: work.radio, horn: work.horn, collecting: false, stuck: held_up(&s, street.traffic.cars()),
        retort: reply.is_some_and(|r| r.kind == Answer::Retort), rain: mood.rain > 0.1, night: mood.night > 0.6,
    };
    work.shift.charm = work.shift.book.perks().tips;
    work.shift.update(roads, dt, &s, fare.approaching(), &signals);
    // Nothing plays sounds and voices yet, and the captions keep their own time.
    for o in work.shift.out.drain(..) { if let Out::Say { lines, .. } = o { debug!("Said in the cab: {lines:?}") } }
    if work.shift.stage == Duty::Receipt && before != Duty::Receipt {
        let t = &mut work.shift;
        let saved = t.book.just_saved();
        // Žika fills the bottle once there is a shop. Until then every fare does.
        t.book.nitro = t.book.nitro_size();
        t.book.flush(true);
        if t.bakshish > 0 {
            let words = format!("Bakšiš! {} leaves {} on top{}", t.fare.name, rsd(t.bakshish), if saved { " · Saved" } else { "" });
            work.say(words, 2.9);
        } else if saved { work.say("Saved · Get rekt and you start again from here", 3.6) }
    }
    if let Some(why) = work.shift.book.trouble.take() {
        warn!("The shift could not be saved: {why}");
        work.say("The shift could not be saved on this computer", 4.);
    }
    let p = match work.shift.stage {
        Duty::Offer | Duty::Pickup | Duty::Boarding => Some((work.shift.fare.pickup.x, work.shift.fare.pickup.z, work.shift.fare.pickup.heading)),
        Duty::Leaving => work.shift.passenger().map(|p| (p.x, p.z, p.heading)),
        _ => work.shift.via().filter(|_| work.shift.keys()).map(|v| (v.x, v.z, v.heading)),
    };
    street.people.pickup = p.map(|(x, z, heading)| Pickup { x, z, heading });
    if work.shift.wrecked() { taxi.physics.kill_engine(); return }
    keep_on_the_road(work, &mut taxi, &town, &mut street, &mut view, &s, dt);
}
/// Until there are pumps to pull up at, the mechanic comes to the taxi. His prices are theirs.
fn repair(work: &mut Work, s: &VehicleState) {
    let b = &mut work.shift.book;
    if b.damage == 0 { return work.say("Nothing to repair", 2.) }
    if s.speed.abs() > 0.6 { return work.say("Stop first for repairs", 2.) }
    let Some(mut sale) = PumpSale::start(b, true) else { return work.say("Not enough cash for repairs", 2.) };
    while !sale.run(b, 1.) {}
    let paid = sale.paid;
    sale.close(b);
    let how = if b.damage > 0 { format!("Repaired to {}%", b.condition()) } else { "Car repaired".into() };
    work.say(format!("{how} · −{}", rsd(paid)), 2.6);
}
fn keep_on_the_road(work: &mut Work, taxi: &mut Taxi, town: &Town, street: &mut Street, view: &mut View, s: &VehicleState, dt: f64) {
    let roads = &town.roads;
    work.snap -= dt;
    if work.snap <= 0. {
        work.snap = 0.19;
        let hit = roads.snap(s.x, s.z, 38., Some(s.y), false, Some(s.heading));
        let name = hit.as_ref().map(|h| roads.road(h.seg).name.to_string()).filter(|n| !n.is_empty()).unwrap_or("Beograd".into());
        if name != work.place { work.place = name }
        if work.abroad != !inside(s.x, s.z, if work.abroad { 30. } else { 0. }) {
            work.abroad = !work.abroad;
            if work.abroad { work.say("Old map · No fares here, and the streets are less accurate", 4.2) } else { work.say("Back in the taxi zone", 2.6) }
        }
        if work.warned && inside(s.x, s.z, 185.) { work.warned = false }
        if !work.warned && !work.abroad && work.shift.active() && !inside(s.x + s.vx * 6., s.z + s.vz * 6., 0.) { work.warned = true; work.say("Taxi zone ends ahead", 3.) }
        if hit.is_some_and(|h| { let r = roads.road(h.seg); !r.tunnel && r.idx >= 2 }) && s.surface == zuta_sim::Surface::Road && s.grounded && (s.x - work.safe[0]).hypot(s.z - work.safe[2]) > 30. {
            work.safe = [s.x, s.y, s.z, s.heading];
        }
    }
    work.sunk = if s.surface == zuta_sim::Surface::Water { work.sunk + dt } else { 0. };
    if work.sunk > 0.78 { work.shift.drown(); taxi.physics.kill_engine(); return }
    // The taxi rolls back onto its wheels by itself. Wedged in where it
    // cannot, it goes back to the last street it was driven on.
    let lying = work.rolled;
    work.rolled = if s.overturned { work.rolled + dt } else { 0. };
    if lying < 0.7 && work.rolled >= 0.7 { work.say("Rolled over · Back on your wheels in a moment", 2.6) }
    if work.rolled > 10. || s.y < 58. {
        return_to_road(work, taxi, town, street, view);
        work.say("Back on the road", 2.);
    }
}
fn return_to_road(work: &mut Work, taxi: &mut Taxi, town: &Town, street: &mut Street, view: &mut View) {
    let [x, y, z, h] = work.safe;
    taxi.put(town, x, y, z, h);
    (work.rolled, work.sunk, street.fresh, *view) = (0., 0., true, view.again());
    work.shift.relocated(&town.roads, here(&taxi.state));
}
/// A life first, then the workshop if the cash covers it, or else from the last save.
fn back_to_work(work: &mut Work, taxi: &mut Taxi, town: &Town, street: &mut Street, view: &mut View) {
    let roads = &town.roads;
    let (life, rebuild) = (work.shift.book.can_revive(), work.shift.book.can_rebuild());
    if life || rebuild {
        return_to_road(work, taxi, town, street, view);
        let at = here(&taxi.state);
        if life { work.shift.revive(roads, at); work.say("Back on the road", 2.6) } else { work.shift.rebuild(roads, at); work.say(format!("Car rebuilt · −{}", rsd(REBUILD_PRICE)), 2.6) }
        return;
    }
    let (x, z, h) = work.shift.saved_stop().map_or(SHIFT_START, |p| (p.x, p.z, p.heading));
    taxi.put(town, x, roads.land.at(x, z), z, h);
    (work.safe, work.rolled, work.sunk, street.fresh, *view) = ([x, taxi.state.y, z, h], 0., 0., true, view.again());
    work.shift.restart(roads, here(&taxi.state));
}
/// Write what has trickled away before the window closes.
pub fn close(mut work: ResMut<Work>, mut leaving: MessageReader<AppExit>) {
    if leaving.read().next().is_some() { work.shift.book.flush(true) }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{drive, fleet, sky::Mood};
    use KeyCode::{Backspace, Enter, KeyF, KeyK};

    fn game() -> App {
        let mut app = App::new();
        app.add_plugins(MinimalPlugins)
            .insert_resource(bevy::time::TimeUpdateStrategy::ManualDuration(std::time::Duration::from_micros(16_667)))
            .insert_resource(Args { time: "day".into(), rain: 0., ..default() })
            .insert_resource(Mood::named("day"))
            .init_resource::<ButtonInput<KeyCode>>()
            .init_resource::<fleet::Fleet>()
            .init_resource::<fleet::StreetClock>()
            .init_resource::<Crowd>()
            .init_resource::<crate::switches::Switches>()
            .add_systems(Startup, (drive::load, open).chain())
            .add_systems(Update, (crate::switches::press, drive::drive).chain())
            .add_systems(Last, close);
        crate::street::plugin(&mut app);
        app.world_mut().spawn((drive::Yugo, Transform::default()));
        app.update();
        app
    }
    fn seconds(app: &mut App, t: f64) {
        for _ in 0..(t * 60.) as usize {
            app.update();
            app.world_mut().resource_mut::<ButtonInput<KeyCode>>().clear();
        }
    }
    fn press(app: &mut App, key: KeyCode) {
        let mut keys = app.world_mut().resource_mut::<ButtonInput<KeyCode>>();
        keys.release(key);
        keys.clear();
        keys.press(key);
        seconds(app, 0.05);
        app.world_mut().resource_mut::<ButtonInput<KeyCode>>().release(key);
    }
    fn stage(app: &App) -> Duty { app.world().resource::<Work>().shift.stage }
    /// The road is another test's business.
    fn go_to_the_stop(app: &mut App) {
        app.world_mut().resource_scope(|w, mut taxi: Mut<Taxi>| {
            let (town, work) = (w.resource::<Town>(), w.resource::<Work>());
            let p = work.shift.target().expect("somewhere to go");
            taxi.put(town, p.x, town.roads.land.at(p.x, p.z), p.z, p.heading);
        });
        app.world_mut().resource_mut::<Street>().fresh = true;
    }
    fn ride(app: &mut App) {
        press(app, Enter);
        assert_eq!(stage(app), Duty::Pickup);
        go_to_the_stop(app);
        let mut open = 0f32;
        for _ in 0..90 {
            seconds(app, 0.25);
            open = open.max(app.world().resource::<Fare>().door);
            if stage(app) == Duty::Riding { break }
        }
        assert_eq!(stage(app), Duty::Riding);
        assert!(open > 0.95, "the door opened to {open}");
        assert!(app.world().resource::<Crowd>().rider.is_some());
        assert_eq!(app.world().resource::<Fare>().weight(), 1.);
        // Some riders want to stop on the way.
        for _ in 0..12 {
            go_to_the_stop(app);
            for _ in 0..60 {
                seconds(app, 0.25);
                if stage(app) == Duty::Receipt { break }
            }
            if stage(app) == Duty::Receipt { break }
        }
        assert_eq!(stage(app), Duty::Receipt);
    }

    #[test]
    fn a_shift_from_the_first_call_to_the_next_day() {
        let home = std::env::temp_dir().join(format!("zuta-smena-test-{}", std::process::id()));
        for name in ["XDG_DATA_HOME", "HOME", "APPDATA"] { unsafe { std::env::set_var(name, &home) } }
        let file = save_file().unwrap();
        let mut app = game();
        assert_eq!(stage(&app), Duty::Offer);
        assert_eq!(app.world().resource::<Work>().shift.fare.name, "Mila");
        // Declined and called back.
        press(&mut app, Enter);
        press(&mut app, Backspace);
        assert_ne!(stage(&app), Duty::Pickup);
        press(&mut app, Enter);
        press(&mut app, KeyK);
        assert!(app.world().resource::<Work>().radio);
        // The stalk and the headlights. The same key again switches off.
        let signal = |app: &App| app.world().resource::<crate::switches::Switches>().gear.signal;
        for (key, way) in [(KeyCode::Comma, -1), (KeyCode::Period, 1), (KeyCode::Slash, 2), (KeyCode::Slash, 0)] {
            press(&mut app, key);
            assert_eq!(signal(&app), way);
        }
        for on in [true, false] {
            press(&mut app, KeyCode::KeyL);
            assert_eq!(app.world().resource::<crate::switches::Switches>().lit(&Mood::named("day")), on);
        }
        drop(app);
        let _ = std::fs::remove_dir_all(&home);

        let mut app = game();
        for n in 1..=3 {
            ride(&mut app);
            assert_eq!(app.world().resource::<Work>().shift.book.rides, n);
            press(&mut app, Enter);
            assert_eq!(stage(&app), Duty::Offer);
        }
        let saved = app.world().resource::<Work>().shift.book.dinars;
        assert!(saved > 0 && file.exists());

        // The mechanic takes his money and mends the car.
        app.world_mut().resource_mut::<Work>().shift.book.damage = 300;
        press(&mut app, KeyF);
        let book = &app.world().resource::<Work>().shift.book;
        assert!(book.condition() == 100 && book.dinars < saved);

        // A write-off, with neither a life nor the money: back to the third ride.
        app.world_mut().resource_mut::<Work>().shift.drown();
        seconds(&mut app, 0.1);
        assert_eq!((stage(&app), signal(&app)), (Duty::Wrecked, 2));
        press(&mut app, Enter);
        assert_eq!(stage(&app), Duty::Wrecked, "not before the wreck has settled");
        seconds(&mut app, 2.);
        assert!(app.world().resource::<Work>().done_for());
        press(&mut app, Enter);
        assert_eq!(stage(&app), Duty::Offer);
        let book = &app.world().resource::<Work>().shift.book;
        assert_eq!((book.rides, book.condition()), (3, 100));
        seconds(&mut app, 0.1);
        assert_eq!(signal(&app), 0, "the hazard lights go off with the wreck");

        // The window closes. The next start goes on from there.
        app.world_mut().write_message(AppExit::Success);
        app.update();
        drop(app);
        let app = game();
        let work = app.world().resource::<Work>();
        assert_eq!(work.shift.book.rides, 3);
        assert!(work.shift.book.dinars > 0);
        let at = work.shift.resume_stop().expect("the last stop");
        let s = &app.world().resource::<Taxi>().state;
        assert!((s.x - at.x).hypot(s.z - at.z) < 3., "the taxi waits at the last stop");
        drop(app);
        let _ = std::fs::remove_dir_all(&home);
    }
}
