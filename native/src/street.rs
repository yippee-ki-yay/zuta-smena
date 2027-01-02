//! The life of the streets: zuta_sim moves cars and people, this hands them
//! what the taxi does and hands the pictures where everyone is.
use crate::{
    Args,
    crowd::{Crowd, CrowdSet},
    drive::{Taxi, Town, drive},
    passenger,
    work::{self, Work},
    fleet::{Fleet, ShowFleet, StreetClock},
    sky::Mood,
};
use bevy::prelude::*;
use zuta_sim::{gap::Pedestrian, people::{PEOPLE, People}, traffic::{Reply, Signals, Traffic, car_id}};

#[derive(Resource)]
pub struct Street {
    pub traffic: Traffic,
    pub people: People,
    /// The people as the drivers see them, kept to spare an allocation.
    afoot: Vec<Pedestrian>,
    /// The taxi has just been put somewhere, so the streets fill anew.
    pub fresh: bool,
    /// It has not moved since, and nobody honks at it yet.
    settled: bool,
    /// How a car answered the horn.
    pub reply: Option<Reply>,
}

pub fn plugin(app: &mut App) {
    // `--without cars` and `--without people` leave the streets to the other.
    let without = &app.world().resource::<Args>().without;
    let (mut traffic, mut people) = (Traffic::new(), People::new());
    if without.contains("cars") {
        traffic.density = 0.;
    }
    if without.contains("people") {
        people.density = 0.;
    }
    app.insert_resource(Street { traffic, people, afoot: vec![], fresh: true, settled: true, reply: None })
        .init_resource::<passenger::Fare>()
        .add_systems(Update, (live, work::work, passenger::live).chain().after(drive).in_set(CrowdSet::Fill).before(ShowFleet));
}

fn live(
    time: Res<Time>,
    town: Res<Town>,
    taxi: Res<Taxi>,
    mood: Res<Mood>,
    (work, switches): (Res<Work>, Res<crate::switches::Switches>),
    street: ResMut<Street>,
    mut fleet: ResMut<Fleet>,
    mut crowd: ResMut<Crowd>,
    mut clock: ResMut<StreetClock>,
) {
    let Street { traffic, people, afoot, fresh, settled, reply } = street.into_inner();
    let (roads, walls, s, dt) = (&town.roads, &town.walls, &taxi.state, time.delta_secs_f64());
    if std::mem::take(fresh) {
        traffic.reset(roads, walls, s);
        people.reset(roads, walls, s, traffic.cars());
        *settled = true;
    }
    for hit in s.impacts.iter().filter(|h| h.id.is_some_and(|id| id >= PEOPLE)) {
        let what = if car_id(hit.id.unwrap()).is_some() { "car" } else { "person" };
        debug!("Hit a {what} at {:.1} m/s, it goes off at {:.1}", hit.speed, hit.vx.hypot(hit.vz));
    }
    traffic.impacts(&s.impacts);
    people.impacts(&s.impacts);
    *settled = work.shift.locked() || *settled && s.speed.abs() <= 2.;
    afoot.clear();
    people.crossing_users(afoot);
    // The native taxi has no blue light yet.
    *reply = traffic.update(dt, roads, walls, s, afoot, Signals { horn: work.horn, flash: switches.flashed(), waiting: *settled, ..default() });
    people.glances.clear();
    people.glances.extend(traffic.cars().iter().enumerate().map(|(i, a)| (a.id, traffic.glance(i))).filter(|g| g.1 != 0.));
    (people.lively, people.rain) = (true, mood.rain as f64);
    people.update(dt, roads, walls, s, traffic.cars(), traffic.clock, work.horn, switches.flashed());

    clock.0 = traffic.clock;
    if std::env::var_os("ZS_FLEET").is_none() {
        fleet.cars.clear();
        fleet.cars.extend_from_slice(traffic.cars());
    }
    if std::env::var_os("ZS_CROWD").is_none() {
        crowd.figures.clear();
        crowd.figures.extend(people.figures().cloned());
        (crowd.clock, crowd.wet) = (traffic.clock, mood.rain as f64);
    }
}
