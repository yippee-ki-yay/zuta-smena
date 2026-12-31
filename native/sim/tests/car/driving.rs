//! The driving tests of the web game, with their tolerances.
use std::cell::RefCell;
use std::collections::BTreeSet;
use std::f64::consts::PI;
use std::rc::Rc;
use zuta_sim::car::math::{hypot, vec3, Quat, Vec3};
use zuta_sim::car::powertrain::{DT, FRONT_WEIGHT, GRAVITY, HALF_BASE, HALF_TRACK, MASS, RADIUS};
use zuta_sim::car::tyre::{Patch, Tyre};
use zuta_sim::car::*;
use zuta_sim::*;

struct Land<F>(F);
impl<F: Fn(f64, f64) -> GroundHit> Ground for Land<F> { fn ground(&self, x: f64, z: f64, _: f64) -> GroundHit { self.0(x, z) } }
struct Near<F>(F);
impl<F: Fn(f64, f64, f64) -> Vec<Collider>> Nearby for Near<F> {
    fn nearby(&self, x: f64, z: f64, r: f64, out: &mut Vec<Collider>) { out.extend(self.0(x, z, r)) }
}

fn on(y: f64, surface: Surface) -> GroundHit { GroundHit { y, surface, grip: 1.0, pothole: None, dip: 0.0 } }
fn road(y: f64) -> GroundHit { on(y, Surface::Road) }
fn level(_: f64, _: f64) -> GroundHit { road(0.0) }
fn wet(_: f64, _: f64) -> GroundHit { GroundHit { grip: 0.72, ..road(0.0) } }

/// A car with a road and obstacles of its own.
struct Car { p: Physics, ground: Box<dyn Ground>, near: Box<dyn Nearby> }
impl Car {
    fn new(ground: impl Fn(f64, f64) -> GroundHit + 'static, near: impl Fn(f64, f64, f64) -> Vec<Collider> + 'static) -> Car {
        let mut c = Car { p: Physics::new(), ground: Box::new(Land(ground)), near: Box::new(Near(near)) };
        c.reset(0.0, 0.0, 0.0, 0.0, 0.0);
        c
    }
    fn free(ground: impl Fn(f64, f64) -> GroundHit + 'static) -> Car { Car::new(ground, |_, _, _| vec![]) }
    fn among(objects: Vec<Collider>) -> Car { Car::new(level, move |_, _, _| objects.clone()) }
    /// dynamics.test.ts drives with the manual gearbox.
    fn manual(ground: impl Fn(f64, f64) -> GroundHit + 'static) -> Car {
        let mut c = Car::free(ground);
        c.p.set_transmission(Transmission::Manual);
        c.kmh(0.0);
        c
    }
    fn reset(&mut self, x: f64, y: f64, z: f64, heading: f64, speed: f64) { self.p.reset(x, y, z, heading, speed, &*self.ground) }
    fn kmh(&mut self, v: f64) { self.reset(0.0, 0.0, 0.0, 0.0, v / 3.6) }
    fn step(&mut self, dt: f64, input: &DriveInput) -> &VehicleState { self.p.step(dt, input, 0.0, &*self.ground, &*self.near) }
    fn run(&mut self, seconds: f64, input: DriveInput, hz: f64) -> &VehicleState {
        for _ in 0..(seconds * hz + 0.5).floor() as usize { self.step(1.0 / hz, &input); }
        &self.p.state
    }
    fn s(&self) -> &VehicleState { &self.p.state }
}

const COAST: DriveInput = DriveInput { digital_steer: false, direct_steer: false, digital_pedals: false, clutch: 0.0, throttle: 0.0, brake: 0.0, steer: 0.0,
    handbrake: false, drift: false, nitro: false, brake_only: false };
const GAS: DriveInput = DriveInput { throttle: 1.0, ..COAST };
const STOP: DriveInput = DriveInput { brake: 1.0, brake_only: true, ..COAST };
/// The base inputs of dynamics.test.ts, and the same from a keyboard.
const HANDS: DriveInput = DriveInput { brake_only: true, ..COAST };
const KEYS: DriveInput = DriveInput { digital_steer: true, digital_pedals: true, ..HANDS };

#[track_caller]
fn close(x: f64, target: f64, tolerance: f64) { assert!((x - target).abs() < tolerance, "{x} should be within {tolerance} of {target}") }
macro_rules! holds { ($($x:expr),+ ; $c:expr) => { assert!($c, "{} with {}", stringify!($c), [$(format!("{} = {:?}", stringify!($x), $x)),+].join(", ")) } }

// physics.test.ts

#[test]
fn the_tuned_903_cc_taxi_reaches_100_kmh_in_about_17_5_s_and_tops_out_near_148_kmh() {
    let mut c = Car::free(level);
    c.reset(9800.0, 0.0, -5350.0, 0.0, 0.0);
    let mut gears = vec![];
    let mut sprint = 0.0;
    for i in 0..60 * 40 {
        let s = c.step(1.0 / 60.0, &GAS);
        if !gears.contains(&s.gear) { gears.push(s.gear) }
        if s.speed * 3.6 >= 100.0 && sprint == 0.0 { sprint = (i + 1) as f64 / 60.0 }
        holds!(s.rpm; s.rpm > 800.0 && s.rpm < 6350.0);
    }
    close(sprint, 17.5, 1.0);
    assert_eq!(gears, [1, 2, 3, 4]);
    let s = c.run(130.0, GAS, 30.0);
    close(s.speed * 3.6, 148.0, 2.0);
    close(s.x, 9800.0, 0.01);
    holds!(s.z; s.z < -10000.0);
    close(s.y, 0.0, 0.01);
}

#[test]
fn fixed_step_steering_and_gear_changes_are_independent_of_the_render_rate() {
    let mut c = Car::free(level);
    let samples = [20.0, 30.0, 60.0, 90.0, 144.0].map(|hz| {
        c.reset(11.0, 0.0, -88.0, 0.4, 0.0);
        c.run(7.0, GAS, hz);
        c.run(1.0, DriveInput { steer: -0.52, throttle: 0.35, ..COAST }, hz);
        let s = c.run(1.0, COAST, hz);
        [s.x, s.y, s.z, s.speed, s.roll, s.heading, s.rpm]
    });
    for sample in samples { for (v, first) in sample.iter().zip(samples[0]) { close(*v, first, 0.0001) } }
}

#[test]
fn steering_turns_in_the_correct_direction_and_transfers_load_to_the_outer_wheels() {
    let mut c = Car::free(level);
    for side in [1.0, -1.0] {
        c.reset(0.0, 0.0, 0.0, 0.0, 11.0);
        let s = c.run(1.0, DriveInput { steer: side, throttle: 0.5, ..COAST }, 60.0);
        holds!(s.x, s.heading, s.steer; side * s.x > 1.5 && side * s.heading > 0.4 && side * s.steer > 0.0);
        holds!(s.travel; (s.travel[0] - s.travel[1]) * side > 0.03 && s.travel.iter().all(|d| d.abs() < 0.11));
        close(c.run(1.5, COAST, 60.0).steer, 0.0, 0.0001);
    }
}

#[test]
fn footbrake_pitches_the_body_forward_and_needs_more_distance_off_road() {
    let mut dry = Car::free(level);
    let mut grass = Car::free(|_, _| on(0.0, Surface::Grass));
    for c in [&mut dry, &mut grass] {
        c.reset(0.0, 0.0, 0.0, 0.0, 18.0);
        let s = c.run(0.35, STOP, 60.0);
        holds!(s.travel; s.travel[0] > 0.0 && s.travel[2] < 0.0 && s.braking);
        close(c.run(5.0, STOP, 60.0).speed, 0.0, 0.01);
    }
    let (dry, grass) = (dry.s().z, grass.s().z);
    holds!(dry, grass; dry < -16.0 && dry > -22.0 && grass < 1.4 * dry);
}

#[test]
fn a_held_brake_pauses_at_a_stop_before_reversing_a_fresh_press_reverses_at_once_then_throttle_selects_first() {
    let mut c = Car::free(level);
    c.reset(0.0, 0.0, 0.0, 0.0, 7.0);
    let brake = DriveInput { brake: 1.0, ..COAST };
    let s = c.run(0.4, brake, 60.0);
    holds!(s.speed, s.gear; s.speed > 0.0 && s.braking && s.gear == 1);
    let stopping = |c: &mut Car| {
        c.reset(0.0, 0.0, 0.0, 0.0, 7.0);
        for _ in 0..180 { if c.s().speed <= 0.1 { break } c.run(1.0 / 60.0, brake, 60.0); }
        c.run(0.8, brake, 60.0).clone()
    };
    let s = stopping(&mut c);
    close(s.speed, 0.0, 0.01);
    assert!(s.gear == 1 && s.braking);
    assert_eq!(c.run(0.3, brake, 60.0).gear, -1);
    assert_eq!(stopping(&mut c).gear, 1);
    c.run(0.1, COAST, 60.0);
    assert_eq!(c.run(0.1, brake, 60.0).gear, -1);
    // Held for the driver, as during boarding, the pause starts over afterwards.
    c.reset(0.0, 0.0, 0.0, 0.0, 0.0);
    c.run(3.0, STOP, 60.0);
    assert_eq!(c.run(0.8, brake, 60.0).gear, 1);
    let s = c.run(2.0, brake, 60.0);
    holds!(s.speed, s.gear; s.speed < -1.0 && s.gear == -1 && !s.braking);
    let s = c.run(2.0, GAS, 60.0);
    holds!(s.speed, s.gear; s.speed > 0.8 && s.gear == 1);
}

#[test]
fn easing_a_trigger_off_within_the_pause_never_selects_reverse() {
    let mut c = Car::free(level);
    c.reset(0.0, 0.0, 0.0, 0.0, 7.0);
    c.run(1.4, DriveInput { brake: 1.0, ..COAST }, 60.0);
    close(c.s().speed, 0.0, 0.05);
    let mut brake = 1.0;
    while brake > 0.0 {
        assert_eq!(c.run(1.0 / 60.0, DriveInput { brake, ..COAST }, 60.0).gear, 1);
        brake -= 0.03;
    }
    close(c.run(1.0, COAST, 60.0).speed, 0.0, 0.01);
}

#[test]
fn the_rear_handbrake_induces_a_recoverable_slide_with_rear_tyre_skids() {
    let mut c = Car::free(level);
    c.reset(0.0, 0.0, 0.0, 0.0, 14.0);
    c.run(0.35, DriveInput { steer: 1.0, ..COAST }, 60.0);
    let s = c.run(0.5, DriveInput { steer: 1.0, handbrake: true, ..COAST }, 60.0);
    holds!(s.skids, s.heading; s.skids[2] > 0.8 && s.skids[3] > 0.8 && s.heading > 0.55);
    let s = c.run(4.0, STOP, 60.0);
    close(s.speed, 0.0, 0.03);
    assert!(s.grounded);
}

#[test]
fn hills_follow_road_grade_resist_acceleration_and_hold_a_stationary_car() {
    let hill = |x: f64, z: f64| road(80.0 + 0.04 * x - 0.12 * z);
    let mut c = Car::free(hill);
    c.reset(0.0, 80.0, 0.0, 0.0, 0.0);
    let s = c.run(12.0, COAST, 60.0);
    close(s.x, 0.0, 0.01);
    close(s.z, 0.0, 0.01);
    let s = c.run(5.0, GAS, 60.0);
    holds!(s.y, s.vy, s.speed; s.y > 81.0 && s.vy > 0.3 && s.speed > 6.0 && s.speed < 11.0);
    close(s.y, hill(s.x, s.z).y, 0.02);
    let z = c.run(4.0, STOP, 60.0).z;
    close(c.run(5.0, COAST, 60.0).z, z, 0.01);
}

#[test]
fn one_sided_kerb_lifts_the_correct_corner_without_launching_the_vehicle() {
    let mut c = Car::free(|x, z| if x > 0.0 && z < -4.0 { on(0.13, Surface::Paving) } else { road(0.0) });
    c.reset(0.0, 0.0, 0.0, 0.0, 10.0);
    let mut peak = 0.0f64;
    for _ in 0..120 {
        let s = c.step(1.0 / 120.0, &COAST);
        peak = peak.max(s.travel[1] - s.travel[0]);
        holds!(s.y, s.grounded; s.grounded && s.y < 0.21);
    }
    holds!(peak; peak > 0.07);
}

#[test]
fn a_new_bridge_height_cannot_bury_the_car_and_a_drop_preserves_real_airtime_and_a_hard_landing() {
    let mut c = Car::free(|_, z| road(if z > -8.0 { 0.0 } else if z > -27.0 { 7.0 } else { 4.0 }));
    c.reset(0.0, 0.0, 0.0, 0.0, 20.0);
    let (mut airtime, mut landings) = (0.0, 0);
    for _ in 0..240 {
        let s = c.step(1.0 / 60.0, &COAST);
        if s.z < -12.0 && s.z > -23.0 { close(s.y, 7.0, 0.05) }
        if !s.grounded { airtime += 1.0 / 60.0 }
        landings += s.impacts.iter().filter(|h| h.id.is_none() && h.energy > 0.0).count();
    }
    holds!(airtime; airtime > 0.38 && airtime < 1.2);
    assert_eq!(landings, 1);
    close(c.s().y, 4.0, 0.04);
}

fn wall(id: u64, x1: f64, x2: f64, z: f64) -> Collider {
    Collider { id, y: -1.0, height: 4.0, shape: Shape::Wall { x1, z1: z, x2, z2: z, thickness: None } }
}
fn at(x: f64, z: f64, mass: Option<f64>) -> Movable { Movable { x, z, mass, snap: None, bounce: None, vx: 0.0, vz: 0.0, spin: 0.0 } }

#[test]
fn thin_walls_and_poles_stop_a_fast_car_even_at_a_low_frame_rate() {
    let pole = Collider { id: 77, y: 0.0, height: 3.0, shape: Shape::Pole { at: at(0.0, -8.0, None), radius: 0.055, bed: None } };
    for object in [wall(8, -100.0, 100.0, -8.0), pole] {
        let id = object.id;
        let mut c = Car::among(vec![object]);
        c.reset(0.0, 0.0, 0.0, 0.0, 37.0);
        let mut impacts = vec![];
        for _ in 0..10 {
            let s = c.step(1.0 / 15.0, &COAST);
            impacts.extend_from_slice(&s.impacts);
            holds!(s.z; s.z > -6.6);
        }
        assert_eq!(impacts.len(), 1);
        let hit = impacts[0];
        assert_eq!(hit.id, Some(id));
        holds!(hit; hit.speed > 35.0 && hit.energy > 0.9 && hit.impulse > 23000.0);
        close(hit.local_z, -1.763, 0.1);
        close(hit.z, -8.0, 0.4);
        holds!(c.s().speed; c.s().speed.abs() < 7.0);
    }
}

#[test]
fn a_glancing_impact_keeps_tangential_speed_and_does_less_damage_than_a_head_on_collision() {
    let mut c = Car::among(vec![wall(8, -100.0, 100.0, -8.0)]);
    let mut drive = |angle: f64| {
        c.reset(0.0, 0.0, -4.0, angle, 24.0);
        for _ in 0..150 {
            let s = c.step(1.0 / 60.0, &COAST);
            if let Some(hit) = s.impacts.first() { return (*hit, s.vx) }
        }
        panic!("Missed the wall");
    };
    let (frontal, _) = drive(0.0);
    let (scrape, vx) = drive(1.35);
    holds!(frontal.energy, scrape.energy; frontal.energy > 3.0 * scrape.energy && scrape.energy > 0.05);
    holds!(scrape.local_x, vx; scrape.local_x.abs() > 0.55 && vx > 15.0);
}

#[test]
fn pushing_a_wall_does_not_repeatedly_trigger_damage_and_reversing_frees_the_car() {
    let mut c = Car::among(vec![wall(8, -100.0, 100.0, -8.0)]);
    // The stronger engine can shove the car back against the wall once after
    // the rebound. That tap is below the damage floor and nothing follows it.
    let (mut hard, mut soft, mut last) = (0, 0, 0);
    for i in 0..360 {
        for hit in &c.step(1.0 / 60.0, &GAS).impacts {
            if hit.energy > 0.014 { hard += 1 } else { soft += 1 }
            last = i;
        }
    }
    holds!(hard, soft, last; hard == 1 && soft <= 1 && last < 180);
    close(c.s().z, -6.18, 0.06);
    let z = c.run(2.0, DriveInput { brake: 1.0, ..COAST }, 60.0).z;
    holds!(z; z > -4.0);
}

#[test]
fn contacts_move_parked_cars_spin_offset_traffic_and_yield_to_much_lighter_street_props() {
    let objects = Rc::new(RefCell::new(Vec::<Collider>::new()));
    let seen = objects.clone();
    let mut c = Car::new(level, move |_, _, _| seen.borrow().clone());
    let mut hit = |object: Collider| {
        *objects.borrow_mut() = vec![object];
        c.reset(0.0, 0.0, 0.0, 0.0, 16.0);
        for _ in 0..100 {
            let s = c.step(1.0 / 60.0, &COAST);
            if let Some(h) = s.impacts.first() { return (*h, s.speed, s.vz) }
        }
        panic!("No moving-object contact");
    };
    let parked = |id, x, vz| Collider { id, y: 0.0, height: 1.44,
        shape: Shape::Box { at: Movable { vz, ..at(x, -9.0, Some(1275.0)) }, width: 1.7, length: 4.3, heading: 0.0 } };
    let (push, speed, vz) = hit(parked(1, 0.0, 0.0));
    holds!(push.vz, speed; push.vz < -4.0 && speed < 7.0);
    close(1275.0 * push.vz + 775.0 * vz, -16.0 * 775.0, 400.0);
    let (head_on, ..) = hit(parked(2, 0.88, 10.0));
    holds!(head_on; head_on.speed > 24.0 && head_on.energy > push.energy && head_on.spin.abs() > 0.08);
    let (bin, speed, _) = hit(Collider { id: 3, y: 0.0, height: 1.0, shape: Shape::Pole { at: at(0.0, -7.0, Some(30.0)), radius: 0.18, bed: None } });
    holds!(bin, speed; bin.vz < -10.0 && bin.energy < push.energy && speed > 14.0);
}

// dynamics-contacts.test.ts

struct Crash { hits: Vec<Impact>, speed: f64, heading: f64, z: f64 }
fn crash(c: &mut Car, hz: f64, speed: f64, heading: f64, z: f64, x: f64) -> Crash {
    c.reset(x, 0.0, z, heading, speed);
    let mut hits = vec![];
    for _ in 0..hz as usize { hits.extend_from_slice(&c.step(1.0 / hz, &COAST).impacts) }
    Crash { hits, speed: c.s().speed, heading: c.s().heading, z: c.s().z }
}

#[test]
fn a_segmented_streamed_barrier_gives_the_same_glancing_slide_as_an_uninterrupted_wall() {
    let mut pieces: Vec<(f64, f64)> = (0..240).map(|i| i as f64 * 0.5 - 60.0).map(|x| (x, x + 0.5)).collect();
    for p in pieces.iter_mut().step_by(2) { *p = (p.1, p.0) }
    let list: Vec<Collider> = pieces.iter().enumerate().rev().map(|(i, p)| wall(i as u64, p.0, p.1, -8.0)).collect();
    let mut streamed = Car::new(level, move |x, _, r| list.iter().filter(|w| match w.shape {
        Shape::Wall { x1, x2, .. } => x + r >= x1.min(x2) && x - r <= x1.max(x2),
        _ => false,
    }).cloned().collect());
    let mut solid = Car::among(vec![wall(9999, -60.0, 60.0, -8.0)]);
    for angle in [1.0, 1.3, 1.48] {
        let reference = crash(&mut solid, 120.0, 25.0, angle, -6.0, 0.0);
        holds!(reference.speed; reference.speed > 13.0 && !reference.hits.is_empty());
        for hz in [10.0, 30.0, 60.0, 144.0] {
            let run = crash(&mut streamed, hz, 25.0, angle, -6.0, 0.0);
            close(run.speed, reference.speed, 0.2);
            close(run.heading, reference.heading, 0.035);
            assert_eq!(run.hits.len(), reference.hits.len());
            for (h, r) in run.hits.iter().zip(&reference.hits) {
                close(h.energy, r.energy, 0.02);
                let p = pieces[h.id.unwrap() as usize];
                holds!(h.x, p; h.x >= p.0.min(p.1) && h.x <= p.0.max(p.1));
            }
        }
    }
}

#[test]
fn a_solid_strike_bounces_the_cab_clear_while_parking_taps_and_high_speed_rebounds_stay_limited() {
    let mut c = Car::among(vec![wall(1, -12.0, 12.0, -8.0)]);
    for (speed, min, max) in [(1.0, 0.0, 0.2), (10.0, 2.0, 3.0), (37.0, 4.0, 7.0)] {
        c.reset(0.0, 0.0, -5.8, 0.0, speed);
        let (mut rebound, mut strikes) = (0.0f64, 0);
        for _ in 0..120 {
            let s = c.step(1.0 / 120.0, &COAST);
            rebound = rebound.max(s.vz);
            strikes += s.impacts.len();
        }
        assert_eq!(strikes, 1);
        holds!(speed, rebound; rebound >= min && rebound < max);
        if speed >= 10.0 { holds!(c.s().z; c.s().z > -5.0) }
    }
}

#[test]
fn one_head_on_strike_at_a_seam_has_one_damage_report_and_no_artificial_yaw() {
    let (x, z) = (8356.0, -5250.0);
    let mut c = Car::among(vec![wall(7, x - 12.0, x, z - 8.0), wall(8, x + 12.0, x, z - 8.0)]);
    for offset in [0.0, -0.31, 0.31] {
        let run = crash(&mut c, 20.0, 16.0, 0.0, z, x + offset);
        assert_eq!(run.hits.len(), 1);
        let h = run.hits[0];
        holds!(h.energy, run.heading, h.local_x; h.energy > 0.55 && h.energy < 0.95 && run.heading.abs() < 0.04 && h.local_x.abs() < 0.12);
        if offset != 0.0 { assert_eq!(h.id, Some(if offset > 0.0 { 8 } else { 7 })) }
        close(h.x, x + offset, 0.12);
    }
}

#[test]
fn joining_wall_sections_keeps_doorways_overhead_beams_corners_and_thin_barriers_intact() {
    let beam = Collider { y: 2.6, ..wall(4, -1.2, 1.2, -8.0) };
    let shape = |id, x1, z1, x2, z2, thickness| Collider { id, y: -1.0, height: 4.0, shape: Shape::Wall { x1, z1, x2, z2, thickness } };
    let mut c = Car::among(vec![wall(1, -18.0, -4.0, -8.0), wall(2, -4.0, -1.2, -8.0), wall(3, 1.2, 14.0, -8.0), beam,
        shape(5, 1.2, -8.0, 1.2, -23.0, None), shape(6, -1.2, -20.0, 1.2, -20.0, Some(0.04))]);
    let through = crash(&mut c, 10.0, 37.0, 0.0, 0.0, 0.0);
    assert_eq!(through.hits.iter().map(|h| h.id).collect::<Vec<_>>(), [Some(6)]);
    holds!(through.z, through.hits; through.z > -18.6 && through.hits[0].impulse > 30.0 * MASS);
    let corner = crash(&mut c, 60.0, 8.0, PI / 2.0, -12.0, -3.0);
    assert_eq!(corner.hits[0].id, Some(5));
}

#[test]
fn an_oblique_hit_reports_its_solver_impulse_once_even_with_many_physics_ticks_in_a_frame() {
    let mut c = Car::among(vec![wall(1, -100.0, 100.0, -8.0)]);
    let hit = crash(&mut c, 120.0, 20.0, 0.02, -4.0, 0.0).hits[0];
    holds!(hit.impulse; hit.impulse > 18.0 * MASS && hit.impulse < 25.0 * MASS);
    for hz in [10.0, 15.0, 30.0, 60.0, 144.0] {
        let run = crash(&mut c, hz, 20.0, 0.02, -4.0, 0.0);
        assert_eq!(run.hits.len(), 1);
        close(run.hits[0].impulse, hit.impulse, 1.0);
        close(run.hits[0].energy, hit.energy, 1e-4);
    }
}

#[test]
fn a_long_frame_preserves_separate_front_and_rear_strikes_as_the_car_rotates() {
    let mut c = Car::among(vec![wall(1, -100.0, 100.0, -8.0)]);
    let normal = crash(&mut c, 120.0, 24.0, 1.0, -6.0, 0.0).hits;
    let stalled = crash(&mut c, 4.0, 24.0, 1.0, -6.0, 0.0).hits;
    holds!(normal; normal.len() >= 2 && normal[0].local_z < -1.0 && normal[1].local_z > 1.0);
    assert_eq!(stalled.len(), normal.len());
    for (a, b) in stalled.iter().zip(&normal) {
        close(a.energy, b.energy, 0.001);
        close(a.local_z, b.local_z, 0.01);
    }
}

#[test]
fn glancing_impacts_at_either_front_corner_preserve_rotation_and_the_separate_rear_strike() {
    let mut c = Car::among(vec![wall(1, -100.0, 100.0, -8.0)]);
    for side in [1.0, -1.0] { for speed in [16.0, 23.0, 24.0, 25.0, 26.0, 29.0, 36.0] { for hz in [4.0, 60.0, 144.0] {
        let run = crash(&mut c, hz, speed, side, -6.0, 0.0);
        holds!(speed, hz, side, run.hits; run.hits.len() == 2);
        let (front, rear) = (run.hits[0], run.hits[1]);
        holds!(speed, hz, side, front, rear; front.local_z < -1.5 && rear.local_z > 1.4 && front.energy > rear.energy && rear.energy > 0.025);
        holds!(speed, hz, side, run.heading; side * run.heading > 1.42 && side * run.heading < 1.78);
        holds!(speed, hz, side, run.speed; run.speed > 0.62 * speed && run.speed < 0.75 * speed);
    } } }
}

#[test]
fn the_continuous_face_of_a_long_barrier_follows_the_car_and_stops_at_the_real_endpoint() {
    let mut c = Car::among(vec![wall(1, -260.0, 238.0, -8.0)]);
    for hz in [4.0, 60.0, 144.0] {
        let beside = crash(&mut c, hz, 36.0, 1.48, -6.0, 194.0);
        assert_eq!(beside.hits.len(), 1);
        holds!(beside.hits, beside.speed; beside.hits[0].x > 203.0 && beside.hits[0].x < 211.0 && beside.speed > 31.0);
        let beyond = crash(&mut c, hz, 36.0, 1.48, -6.0, 234.0);
        holds!(beyond.hits, beyond.z; beyond.hits.is_empty() && beyond.z < -8.0);
    }
}

#[test]
fn traffic_receives_the_reported_impulse_without_counting_old_contacts_as_fresh_transfers() {
    #[derive(Clone, Copy)]
    struct Target { x: f64, z: f64, heading: f64, vx: f64, vz: f64, spin: f64 }
    let target = Rc::new(RefCell::new(Target { x: 0.0, z: -9.0, heading: 0.0, vx: 0.0, vz: 0.0, spin: 0.0 }));
    let seen = target.clone();
    let mut c = Car::new(level, move |_, _, _| {
        let t = *seen.borrow();
        vec![Collider { id: 555, y: 0.11, height: 1.27, shape: Shape::Box { width: 1.7, length: 4.3, heading: t.heading,
            at: Movable { vx: t.vx, vz: t.vz, spin: t.spin, ..at(t.x, t.z, Some(1275.0)) } } }]
    });
    for (v, incoming, offset) in [(7.0, 0.0, 0.0), (15.0, 15.0, 0.0), (26.0, 10.0, 0.55)] {
        for hz in [12.0, 30.0, 60.0, 120.0, 144.0] {
            *target.borrow_mut() = Target { x: offset, z: -9.0, heading: 0.0, vx: 0.0, vz: incoming, spin: 0.0 };
            c.reset(0.0, 0.0, 0.0, 0.0, v);
            let (mut impulse, mut strikes) = (0.0, 0);
            for _ in 0..hz as usize {
                let s = c.step(1.0 / hz, &COAST);
                let mut t = target.borrow_mut();
                for h in &s.impacts {
                    if h.energy > 0.0 { strikes += 1 }
                    impulse += h.impulse;
                    (t.vx, t.vz, t.spin) = (h.vx, h.vz, h.spin);
                }
                t.x += t.vx / hz;
                t.z += t.vz / hz;
                t.heading += t.spin / hz;
            }
            let t = *target.borrow();
            let momentum = 1275.0 * hypot(t.vx, t.vz - incoming);
            assert_eq!(strikes, 1);
            // A small tangential component is expected for an offset hit.
            holds!(v, hz, impulse, momentum; momentum > 2000.0 && (impulse - momentum).abs() < 0.04 * momentum);
            if offset != 0.0 { holds!(t.spin; t.spin.abs() > 0.05) }
        }
    }
}

#[test]
fn a_tipping_bin_keeps_its_id_but_its_fallen_rim_extends_further_into_the_lane() {
    let size = Rc::new(RefCell::new((0.91, 0.263)));
    let seen = size.clone();
    let mut c = Car::new(level, move |_, _, _| {
        let (height, radius) = *seen.borrow();
        vec![Collider { id: 12, y: 0.0, height, shape: Shape::Pole { at: at(1.08, -5.0, Some(26.0)), radius, bed: None } }]
    });
    assert_eq!(crash(&mut c, 60.0, 9.0, 0.0, 0.0, 0.0).hits.len(), 0);
    c.reset(0.0, 0.0, 0.0, 0.0, 9.0);
    c.step(1.0 / 60.0, &COAST);
    *size.borrow_mut() = (0.53, 0.41);
    let mut hits = vec![];
    for _ in 0..36 { hits.extend_from_slice(&c.step(1.0 / 60.0, &COAST).impacts) }
    holds!(hits; hits[0].id == Some(12) && hits[0].local_x > 0.55 && hits[0].energy > 0.0 && hits[0].energy < 0.1);
}

// dynamics.test.ts

const DEG: f64 = 180.0 / PI;
fn beta(s: &VehicleState) -> f64 { f64::atan2(s.side_speed, f64::max(0.8, s.speed.abs())) * DEG }
fn within(x: f64, target: f64, delta: f64) { assert!((x - target).abs() <= delta, "{x} differs from {target} by more than {delta}") }

#[test]
fn the_tread_solve_conserves_angular_impulse_and_shares_grip_between_axes() {
    let mut wheel = Tyre::default();
    let patch = |vx, vy, load| Patch { front: true, vx, vy, grip: 0.92, load, rest: 2100.0, resistance: 0.0, brake: 0.0, lever: 0.0, digital: false };
    for v in [-19.0, -0.3, 0.0, 0.3, 19.0] { for load in [0.0, 160.0, 2100.0, 8500.0] { for side in [-3.0, 0.0, 0.4] {
        for force in [-4600.0, -780.0, 0.0, 600.0, 4400.0] {
            wheel.reset(v);
            wheel.prepare(patch(v, side, load));
            let predicted = wheel.predict(force);
            wheel.predict(-force);
            assert_eq!(wheel.tread, v);
            wheel.finish(force);
            assert_eq!(wheel.tread, predicted);
            let impulse = (force - wheel.fx) * DT;
            within(((wheel.tread - v) * 0.455) / (RADIUS * RADIUS), impulse, 0.0001);
            holds!(wheel; hypot(wheel.fx, wheel.fy) <= load * 0.92 * 1.081 && wheel.fy * side <= 0.0 && wheel.fx * (wheel.tread - v) >= 0.0);
        }
    } } }
    let mut lateral = |torque| {
        wheel.reset(14.0);
        wheel.prepare(patch(14.0, 2.0, 2100.0));
        wheel.finish(torque);
        wheel.fy.abs()
    };
    let (free, driven) = (lateral(0.0), lateral(4500.0));
    holds!(free, driven; free > 1.4 * driven);
}

#[test]
fn a_stationary_brake_holds_in_both_directions_and_never_drives_a_wheel_backwards() {
    let mut wheel = Tyre::default();
    for direction in [-1.0, 1.0] {
        let v = 14.0 * direction;
        wheel.reset(v);
        let mut last = 14.0;
        for _ in 0..60 {
            wheel.prepare(Patch { front: false, vx: v, vy: 0.0, grip: 0.92, load: 1500.0, rest: 1500.0, resistance: 0.014, brake: 0.0, lever: 1.0, digital: false });
            wheel.finish(0.0);
            holds!(wheel.tread, last; wheel.tread * direction >= 0.0 && wheel.tread * direction <= last);
            last = wheel.tread.abs();
        }
        assert_eq!(wheel.tread, 0.0);
        assert_eq!(wheel.slip_ratio, -direction);
        holds!(wheel.skid; wheel.skid > 0.95);
    }
}

#[test]
fn the_parking_circle_and_wheel_speeds_follow_the_front_steered_geometry() {
    let mut c = Car::manual(level);
    c.kmh(4.0);
    // Open the clutch so that the engine cannot pull the car out of the test.
    let s = c.run(0.52, DriveInput { steer: 1.0, clutch: 1.0, ..HANDS }, 120.0);
    let w = s.wheel_speeds;
    holds!(w, s.wheel_roll; w[0] > w[1] && w[2] > w[3] && w[0] > w[2] && s.wheel_roll[0] > s.wheel_roll[1]);
    let radius = (2.0 * HALF_BASE) / s.steer.tan();
    within(2.0 * hypot(radius + HALF_TRACK, 2.0 * HALF_BASE) + 0.145, 10.0, 0.38);
    let s = c.run(0.7, DriveInput { clutch: 1.0, ..HANDS }, 120.0);
    within(s.steer, 0.0, 1e-4);
    within(s.yaw_rate, 0.0, 0.005);
}

#[test]
fn the_taxi_keeps_its_full_turning_circle_at_a_crawl_in_both_directions() {
    let mut c = Car::manual(level);
    for speed in [-11.0, -4.0, 4.0, 11.0] { for steer in [-1.0, 1.0] {
        c.kmh(speed);
        let s = c.run(98.0 * DT, DriveInput { steer, clutch: 1.0, ..KEYS }, 120.0);
        // Use the driven path, including the effect of slip, to estimate
        // the outside edge of the front tyre at maximum steering lock.
        let radius = (steer * s.speed) / s.yaw_rate;
        within(2.0 * hypot(radius + HALF_TRACK, 2.0 * HALF_BASE) + 0.145, 10.0, 0.32);
        holds!(s.slip; s.slip < 0.01);
    } }
}

#[test]
fn short_steering_taps_trim_a_lane_and_a_held_input_can_still_take_a_tight_turn() {
    let mut c = Car::manual(level);
    let keys = DriveInput { throttle: 0.32, ..KEYS };
    for v in [30.0, 50.0, 90.0] { for steer in [-1.0, 1.0] {
        // A tenth of a second is a nudge within the lane. Half as long again
        // moves the car over by about a third of its width.
        for (tap, least, most) in [(0.1, 0.15, 0.36), (0.15, 0.42, 0.78)] {
            c.kmh(v);
            c.run(tap, DriveInput { steer, ..keys }, 120.0);
            let s = c.run(1.5 - tap, keys, 120.0);
            holds!(tap, v, s.x; s.x * steer > least && s.x * steer < most);
            within(s.steer, 0.0, 1e-5);
            within(s.yaw_rate, 0.0, 0.003);
        }
    } }
    c.kmh(30.0);
    let s = c.run(1.0, DriveInput { steer: 1.0, ..KEYS }, 120.0);
    holds!(s.heading, s.lateral_g; s.heading > 0.62 && s.lateral_g > 0.6);
}

#[test]
fn a_held_key_turns_the_nose_in_within_a_quarter_of_a_second_at_any_road_speed() {
    let mut c = Car::manual(level);
    // Yaw rate in rad/s a quarter of a second after the key goes down, and
    // the share of the eventual peak it has reached by then.
    for (v, early) in [(30.0, 0.42), (50.0, 0.26), (90.0, 0.155)] { for steer in [-1.0, 1.0] {
        c.kmh(v);
        let held = DriveInput { steer, throttle: 0.32, ..KEYS };
        let quick = c.run(0.25, held, 120.0).yaw_rate * steer;
        holds!(v, quick; quick > early);
        let mut peak = quick;
        for _ in 0..150 { peak = peak.max(c.run(DT, held, 120.0).yaw_rate * steer) }
        holds!(quick, peak, c.s().slip; quick > 0.4 * peak && c.s().slip < 0.5);
        // Letting go straightens the wheels almost at once.
        within(c.run(0.2, DriveInput { throttle: 0.32, ..KEYS }, 120.0).steer, 0.0, 0.01);
    } }
    // Town corners use the grip that is there. At 20 km/h the taxi turns
    // inside a 5.2 m radius without scrubbing the front tyres.
    c.kmh(20.0);
    for _ in 0..240 {
        let throttle = (0.2 + (20.0 / 3.6 - c.s().speed) * 0.9).clamp(0.0, 1.0);
        c.run(DT, DriveInput { steer: 1.0, throttle, ..KEYS }, 120.0);
    }
    let s = c.s();
    let radius = s.speed / s.yaw_rate;
    holds!(radius, s.skids; radius < 5.2 && radius > 4.5 && s.skids[0] < 0.05 && s.skids[1] < 0.05);
}

#[test]
fn a_fast_two_key_lane_change_settles_without_a_second_slide() {
    let mut c = Car::manual(level);
    let keys = DriveInput { throttle: 0.23, ..KEYS };
    for v in [50.0, 90.0] {
        c.kmh(v);
        c.run(60.0 * DT, DriveInput { steer: 1.0, ..keys }, 120.0);
        c.run(64.0 * DT, DriveInput { steer: -1.0, ..keys }, 120.0);
        let s = c.run(2.5, keys, 120.0);
        holds!(v, s.x, s.heading, s.side_speed, s.yaw_rate; s.x > 2.3 && s.x < 3.5 && (s.heading * DEG).abs() < 4.0
            && s.side_speed.abs() < 0.08 && s.yaw_rate.abs() < 0.01);
    }
}

#[test]
fn braking_while_turning_transfers_load_scrubs_the_inside_front_and_keeps_the_rear_planted() {
    let mut c = Car::manual(level);
    for sign in [-1.0, 1.0] {
        c.kmh(70.0);
        let (mut max_slip, mut locked) = (0.0f64, 0.0f64);
        for i in 0..560 {
            let s = c.run(DT, DriveInput { steer: if i < 210 { sign * 0.55 } else { 0.0 }, brake: if i < 36 { 0.0 } else { 0.51 }, ..HANDS }, 120.0);
            max_slip = max_slip.max(beta(s).abs());
            locked = locked.min(s.slip_ratios[if sign == 1.0 { 1 } else { 0 }]);
            if i == 70 {
                holds!(s.longitudinal_g, s.lateral_g; s.longitudinal_g < -0.36 && s.lateral_g * sign > 0.3);
                holds!(s.wheel_load; s.wheel_load[0] + s.wheel_load[1] > MASS * GRAVITY * (FRONT_WEIGHT + 0.05)
                    && (s.wheel_load[0] - s.wheel_load[1]) * sign > 900.0);
            }
        }
        let turned = c.s().heading * DEG * sign;
        holds!(locked, max_slip, turned; locked < -0.65 && max_slip < 8.0 && turned > 20.0 && turned < 48.0);
        within(c.s().speed, 0.0, 0.02);
    }
}

#[test]
fn a_binary_brake_can_be_held_on_a_split_surface_without_spinning_around() {
    let mut c = Car::manual(|x, _| on(0.0, if x < 0.0 { Surface::Grass } else { Surface::Road }));
    c.kmh(60.0);
    assert_eq!(c.s().wheel_surfaces, [Surface::Grass, Surface::Road, Surface::Grass, Surface::Road]);
    let mut peak = 0.0f64;
    for _ in 0..540 { peak = peak.max(beta(c.run(DT, DriveInput { brake: 1.0, ..KEYS }, 120.0)).abs()) }
    let s = c.s();
    within(s.speed, 0.0, 0.01);
    holds!(peak, s.heading, s.x; peak < 9.0 && s.heading.abs() < 0.4 && s.x > 0.2 && s.x < 2.0);
}

#[test]
fn braking_distances_grow_in_rain_with_lock_up_at_full_trigger_pressure() {
    for kmh in [50.0, 100.0] {
        let [dry, rain] = [level as fn(f64, f64) -> GroundHit, wet].map(|surface| {
            let mut c = Car::manual(surface);
            c.kmh(kmh);
            let s = c.run(6.0, DriveInput { brake: 1.0, ..KEYS }, 120.0);
            within(s.speed, 0.0, 0.01);
            -s.z
        });
        let (least, most) = if kmh == 50.0 { (11.0, 16.0) } else { (43.0, 54.0) };
        holds!(dry, rain; dry > least && dry < most && rain > dry * 1.2 && rain < dry * 1.5);
    }
    let mut c = Car::manual(wet);
    c.kmh(80.0);
    let s = c.run(0.55, DriveInput { brake: 1.0, ..HANDS }, 120.0);
    holds!(s.speed, s.wheel_speeds, s.slip_ratios; s.speed > 12.0 && s.wheel_speeds[0] < 1.0 && s.slip_ratios[0] < -0.9);
    let s = c.run(0.6, HANDS, 120.0);
    holds!(s.wheel_speeds, s.slip_ratios; s.wheel_speeds[0] > 10.0 && s.slip_ratios[0] > -0.12);
}

#[test]
fn wet_grass_spins_the_lightly_loaded_front_wheel_and_the_gearbox_follows_the_differential_carrier() {
    let mut c = Car::manual(|x, _| if x < 0.0 { GroundHit { grip: 0.78, ..on(0.0, Surface::Grass) } } else { road(0.0) });
    let s = c.run(4.0, DriveInput { throttle: 1.0, ..HANDS }, 120.0);
    let [left, right, back_left, back_right] = s.wheel_speeds;
    holds!(s.wheel_speeds; left > right + 2.0 && (back_left - back_right).abs() < 0.2);
    holds!(s.wheel_roll, s.slip_ratios; s.wheel_roll[0] > s.wheel_roll[1] + 0.8 && s.slip_ratios[0] > 0.2 && s.slip_ratios[1] < 0.08);
    within(s.rpm, ((left + right) * 0.5 * (43.0 / 12.0) * (64.0 / 17.0) * 30.0) / (PI * RADIUS), 0.5);
    holds!(s.rpm, s.skids; s.rpm > 3200.0 && s.skids[0] > 0.75);
    assert_eq!(s.wheel_grip, [0.78, 1.0, 0.78, 1.0]);
}

#[test]
fn the_handbrake_locks_the_rear_pair_and_opposite_lock_and_throttle_can_catch_the_slide() {
    let mut c = Car::manual(level);
    let mut slide = |counter: f64, hold: f64| {
        c.kmh(50.0);
        c.run(0.35, DriveInput { steer: 1.0, ..HANDS }, 120.0);
        let s = c.run(hold, DriveInput { steer: 1.0, handbrake: true, ..HANDS }, 120.0);
        let w = s.wheel_speeds;
        holds!(w, s.slip_ratios; w[0] > 6.0 && w[1] > 6.0 && w[2] < 0.05 && w[3] < 0.05 && s.slip_ratios[2] < -0.95 && s.slip_ratios[3] < -0.95);
        holds!(s.yaw_rate, beta(s); s.yaw_rate > 1.0 && beta(s) < -10.0);
        c.run(0.04, DriveInput { steer: counter, ..HANDS }, 120.0);
        c.run(0.36, DriveInput { steer: counter, throttle: 0.58, ..HANDS }, 120.0);
        c.run(2.75, DriveInput { throttle: 0.58, ..HANDS }, 120.0).clone()
    };
    let s = slide(-0.6, 0.5);
    let caught = s.heading * DEG;
    holds!(caught, beta(&s), s.yaw_rate; caught > 42.0 && caught < 80.0 && beta(&s).abs() < 1.0 && s.yaw_rate.abs() < 0.05);
    holds!(s.speed, s.skids; s.speed > 9.0 && s.skids.iter().all(|k| *k < 0.01));
    let released = slide(0.0, 0.5).heading * DEG;
    holds!(released, caught; released > caught + 18.0);
    let long = slide(-0.6, 0.7).heading * DEG;
    holds!(long; long > 120.0);
}

#[test]
fn a_held_handbrake_drifts_at_the_angle_steered_instead_of_spinning_and_releases_into_line() {
    let mut c = Car::free(level);
    let lever = DriveInput { handbrake: true, drift: true, ..KEYS };
    for kmh in [40.0, 60.0, 90.0] { for throttle in [0.0, 1.0] { for side in [1.0, -1.0] {
        c.kmh(kmh);
        c.run(0.25, DriveInput { steer: side, throttle, ..KEYS }, 120.0);
        let (mut least, mut most) = (90.0f64, 0.0f64);
        for i in 0..180 {
            let slide = -side * beta(c.run(DT, DriveInput { steer: side, throttle, ..lever }, 120.0));
            most = most.max(slide);
            if i > 72 { least = least.min(slide) }
        }
        holds!(kmh, throttle, side, least, most; least > 14.0 && most < 42.0);
        let s = c.s();
        holds!(kmh, throttle, side, s.heading, s.skids; s.heading * side * DEG > 35.0 && s.skids[2] > 0.8 && s.skids[3] > 0.8);
        let s = c.run(1.5, DriveInput { throttle: 1.0, ..KEYS }, 120.0);
        holds!(kmh, throttle, side, beta(s), s.yaw_rate; beta(s).abs() < 2.0 && s.yaw_rate.abs() < 0.05);
    } } }
    // Without steering the lever still locks the rear axle and stops the car in line.
    c.kmh(60.0);
    let s = c.run(0.6, lever, 120.0);
    holds!(s.wheel_speeds, s.heading; s.wheel_speeds[2] < 0.05 && s.wheel_speeds[3] < 0.05 && s.heading.abs() < 0.01);
    // The footbrake on top leaves the lever to the player, who can spin it around.
    c.kmh(50.0);
    c.run(0.25, DriveInput { steer: 1.0, ..KEYS }, 120.0);
    let s = c.run(1.5, DriveInput { steer: 1.0, brake: 1.0, ..lever }, 120.0);
    holds!(s.heading; s.heading * DEG > 70.0);
}

#[test]
fn light_throttle_creeps_a_short_key_tap_nudges_forward_and_an_uphill_launch_has_minimal_rollback() {
    let mut c = Car::manual(level);
    let s = c.run(2.0, DriveInput { throttle: 0.15, ..HANDS }, 120.0);
    holds!(s.z, s.speed; -s.z > 0.1 && -s.z < 1.0 && s.speed < 0.9);
    c.kmh(0.0);
    let s = c.run(0.2, DriveInput { throttle: 1.0, ..KEYS }, 120.0);
    holds!(s.speed; s.speed > 0.12);
    let s = c.run(3.0, HANDS, 120.0);
    within(s.speed, 0.0, 0.012);
    holds!(s.z; -s.z > 0.04 && -s.z < 0.4);
    let mut hill = Car::manual(|_, z| road(-0.11 * z));
    let mut rollback = 0.0f64;
    for _ in 0..180 { rollback = rollback.max(hill.run(DT, DriveInput { throttle: 1.0, ..KEYS }, 120.0).z) }
    holds!(rollback, hill.s().speed; rollback < 0.055 && hill.s().speed > 1.0);
}

#[test]
fn the_stock_four_speed_manual_accelerates_through_the_gears_and_lifts_for_shifts() {
    let mut c = Car::manual(level);
    let (mut elapsed, mut peak, mut changes, mut lift) = (0.0, 0.0f64, 0, false);
    for i in 0..26 * 120 {
        let s = c.s();
        if s.rpm >= 5780.0 && !s.shifting && s.gear > 0 && s.gear < 4 {
            changes += 1;
            let next = s.gear + 1;
            assert_eq!(c.p.shift(next, 0.0), Ok(()));
        }
        let s = c.run(DT, DriveInput { throttle: 1.0, ..HANDS }, 120.0);
        if s.shifting && s.engine_load < 0.04 && s.clutch > 0.8 { lift = true }
        if elapsed == 0.0 && s.speed * 3.6 > 100.0 { elapsed = (i + 1) as f64 * DT }
        peak = peak.max(s.longitudinal_g);
    }
    within(elapsed, 17.55, 0.65);
    holds!(lift, c.s().gear, changes, peak; lift && c.s().gear == 4 && changes == 3 && peak < 0.36 && peak > 0.18);
}

#[test]
fn a_rider_compresses_the_springs_changes_acceleration_and_unloads_without_a_persistent_pull() {
    let mut c = Car::manual(level);
    let brake = DriveInput { brake: 1.0, ..HANDS };
    let gas = DriveInput { throttle: 1.0, ..KEYS };
    let base = c.run(0.6, brake, 120.0).y;
    let stop = |c: &mut Car| {
        c.kmh(80.0);
        -c.run(6.0, DriveInput { brake: 1.0, ..KEYS }, 120.0).z
    };
    let light_stop = stop(&mut c);
    c.kmh(0.0);
    let light_speed = c.run(4.0, gas, 120.0).speed;
    c.kmh(0.0);
    for _ in 0..3 {
        let mut peak = 0.0f64;
        for i in 1..=72 {
            c.p.set_passenger(i as f64 / 72.0);
            let s = c.run(DT, brake, 120.0);
            peak = peak.max(s.travel[3] - s.travel[2]);
            assert!(s.impacts.is_empty());
        }
        c.run(1.3, brake, 120.0);
        assert_eq!(c.p.mass(), MASS + 70.0);
        let s = c.s();
        holds!(peak, s.y, base; peak > 0.002 && s.y < base - 0.007 && s.y > base - 0.015);
        within(s.wheel_load.iter().sum(), c.p.mass() * GRAVITY, 2.0);
        within(s.travel[0], s.travel[1], 0.0001);
        holds!(s.travel; s.travel[3] > s.travel[0]);
        let speed = c.run(4.0, gas, 120.0).speed;
        holds!(speed, light_speed; speed < light_speed * 0.96 && speed > light_speed * 0.88);
        let loaded_stop = stop(&mut c);
        holds!(loaded_stop, light_stop; loaded_stop > light_stop && loaded_stop < light_stop * 1.1);
        c.kmh(0.0);
        c.p.set_transmission(Transmission::Auto);
        let s = c.run(17.0, gas, 120.0);
        holds!(s.z, s.x; -s.z > 180.0 && s.x.abs() < 0.15);
        c.p.set_transmission(Transmission::Manual);
        c.kmh(0.0);
        for i in (0..=71).rev() {
            c.p.set_passenger(i as f64 / 72.0);
            c.run(DT, brake, 120.0);
        }
        c.run(1.3, brake, 120.0);
        assert_eq!(c.p.mass(), MASS);
        within(c.s().y, base, 0.0002);
        within(c.s().wheel_load.iter().sum(), MASS * GRAVITY, 2.0);
    }
}

#[test]
fn assisted_downshifts_blip_the_throttle_and_full_clutch_mode_leaves_it_to_the_driver() {
    let mut c = Car::manual(level);
    c.kmh(58.0);
    assert_eq!(c.s().gear, 3);
    let start = c.s().rpm;
    assert_eq!(c.p.shift(2, 0.0), Ok(()));
    let s = c.run(0.16, HANDS, 120.0);
    holds!(s.engine_load, s.rpm, start; s.engine_load > 0.5 && s.rpm > start + 210.0);
    let s = c.run(0.65, HANDS, 120.0);
    holds!(s.rpm, start; s.rpm > start + 650.0 && !s.shifting);
    c.p.set_transmission(Transmission::Clutch);
    c.kmh(58.0);
    assert_eq!(c.p.shift(2, 1.0), Ok(()));
    let s = c.run(0.16, DriveInput { clutch: 1.0, ..HANDS }, 120.0);
    holds!(s.engine_load, s.rpm, start; s.engine_load == 0.0 && s.rpm < start);
}

#[test]
fn a_quick_dip_unloads_the_wheel_before_the_hub_follows_the_road_and_rebound_settles() {
    let mut c = Car::manual(|x, z| road(if x > 0.0 && -z > 4.0 && -z < 4.55 { -0.052 } else { 0.0 }));
    c.kmh(43.2);
    let (mut unloaded, mut lowest, mut peak) = (false, 0.0f64, 0.0f64);
    for _ in 0..250 {
        let s = c.run(DT, HANDS, 120.0);
        if s.wheel_load[1] == 0.0 {
            unloaded = true;
            assert_eq!(s.skids[1], 0.0);
            holds!(s.wheel_load, s.grounded; s.wheel_load[0] > 0.0 && s.grounded);
        }
        lowest = lowest.min(s.travel[1]);
        peak = peak.max(s.wheel_load[1]);
    }
    holds!(unloaded, lowest, peak; unloaded && lowest < -0.015 && lowest > -0.049 && peak > 3000.0 && peak < 7000.0);
    holds!(c.s().vy, c.s().yaw_rate; c.s().vy.abs() < 0.01 && c.s().yaw_rate.abs() < 0.01);
}

#[test]
fn airborne_wheels_freewheel_while_driven_fronts_rev_and_resetting_clears_all_the_wheel_memory() {
    let mut c = Car::manual(level);
    c.reset(0.0, 5.0, 0.0, 0.0, 6.0);
    let s = c.run(0.46, DriveInput { throttle: 1.0, ..HANDS }, 120.0);
    assert!(!s.grounded);
    assert_eq!(s.wheel_load, [0.0; 4]);
    holds!(s.wheel_speeds, s.speed; s.wheel_speeds[0] > s.speed + 1.0 && s.wheel_speeds[1] > s.speed + 1.0);
    within(s.wheel_speeds[2], 6.0, 1e-5);
    assert_eq!(s.skids, [0.0; 4]);
    c.run(0.3, DriveInput { handbrake: true, steer: 1.0, ..HANDS }, 120.0);
    c.kmh(36.0);
    let s = c.s();
    for list in [s.wheel_roll, s.slip_angles, s.slip_ratios, s.skids, s.travel] { assert_eq!(list, [0.0; 4]) }
    assert_eq!(s.wheel_speeds, [10.0; 4]);
    within(s.wheel_load.iter().sum(), MASS * GRAVITY, 0.02);
    for n in [s.steer, s.yaw_rate, s.side_speed, s.engine_load, s.longitudinal_g, s.lateral_g] { within(n, 0.0, 1e-5) }
    assert!(s.impacts.is_empty());
    let s = c.run(0.2, HANDS, 120.0);
    holds!(s.wheel_speeds, s.braking; !s.braking && s.wheel_speeds.iter().all(|w| *w > 9.0));
}

#[test]
fn wheel_rotation_brake_modulation_and_suspension_replay_identically_with_slow_and_fast_frames() {
    let mut c = Car::manual(wet);
    let mut replay = |hz: f64| {
        c.kmh(52.0);
        c.run(0.5, DriveInput { throttle: 1.0, steer: -1.0, ..KEYS }, hz);
        c.run(0.5, DriveInput { steer: 1.0, brake: 1.0, ..KEYS }, hz);
        c.run(0.5, DriveInput { throttle: 1.0, handbrake: true, ..KEYS }, hz);
        let s = c.run(1.0, DriveInput { throttle: 1.0, ..KEYS }, hz);
        let mut all = vec![s.x, s.z, s.speed, s.rpm, s.steer, s.yaw_rate, s.lateral_g, s.longitudinal_g];
        for list in [s.wheel_speeds, s.wheel_roll, s.wheel_load, s.travel, s.skids] { all.extend(list) }
        all
    };
    let reference = replay(120.0);
    for hz in [4.0, 20.0, 24.0, 30.0, 60.0, 90.0, 144.0] {
        for (a, b) in replay(hz).iter().zip(&reference) { within(*a, *b, 1e-5) }
    }
}

// physics-pose.test.ts

#[test]
fn display_motion_is_smooth_across_refresh_rates_long_frames_and_origin_changes() {
    let mut c = Car::free(level);
    let coast = DriveInput { clutch: 1.0, ..COAST };
    for hz in [45, 60, 75, 90, 120, 144, 165, 240] {
        c.reset(810.0, 0.0, 935.0, 0.0, 29.0);
        c.step(DT, &coast);
        let pose = c.p.render_state();
        let (mut z, mut wheel, mut resets, mut last) = (pose.z, pose.wheel_roll[0], 0, c.s().z);
        for i in 0..hz * 5 {
            let dt = if i % 17 == 0 { 0.038 } else { 1.0 / hz as f64 };
            let s = c.step(dt, &coast);
            let (v, now) = (s.speed, s.z);
            let pose = c.p.render_state();
            if last == now { resets += 1 }
            last = now;
            holds!(hz, z, pose.z, v; ((z - pose.z) / dt - v).abs() < 0.045);
            holds!(hz, pose.z, now; pose.z >= now - 0.00001 && pose.z < now + 29.0 * DT + 0.001);
            holds!(hz, pose.wheel_roll, wheel; pose.wheel_roll[0] > wheel);
            z = pose.z;
            wheel = pose.wheel_roll[0];
        }
        holds!(z; z < 800.0);
        if hz > 120 { holds!(resets; resets > 1) }
    }
}

#[test]
fn the_camera_follows_the_shortest_rotation_across_the_compass_seam_and_snaps_on_recovery() {
    let mut c = Car::free(level);
    c.reset(0.0, 0.0, 0.0, PI - 0.12, 10.0);
    let mut last = c.p.render_state().heading;
    for _ in 0..180 {
        c.step(1.0 / 165.0, &DriveInput { clutch: 1.0, steer: 0.6, ..COAST });
        let pose = c.p.render_state();
        let f = math::vec3(0.0, 0.0, -1.0).rotate(pose.quaternion);
        holds!(pose.heading; (f64::atan2(f.x, -f.z) - pose.heading).abs() < 1e-9);
        holds!(pose.heading, last; (pose.heading - last).sin() >= -0.0001 && (pose.heading - last).cos() > 0.998);
        last = pose.heading;
    }
    holds!(last; last < -2.0);
    c.reset(4000.0, 0.0, 1300.0, 1.3, 0.0);
    let reset = c.p.render_state();
    assert_eq!((reset.x, reset.z, reset.roll, reset.steer), (4000.0, 1300.0, 0.0, 0.0));
    holds!(reset.heading; (reset.heading - 1.3).abs() < 0.0001);
}

/// Not in the web tests: each of the eight bodies clears the road and stands level.
#[test]
fn every_car_fits_on_the_road_and_settles_level() {
    let mut c = Car::free(level);
    let mut seen = BTreeSet::new();
    for id in CARS {
        let chassis = chassis_of(shape_of(id));
        c.p.fit(&chassis);
        c.kmh(0.0);
        let s = c.run(2.0, STOP, 120.0);
        holds!(id, s.y, s.travel, s.z; s.grounded && s.y.abs() < 0.02 && s.z.abs() < 0.02 && s.impacts.is_empty());
        seen.insert(format!("{chassis:?}"));
    }
    assert_eq!(seen.len(), 8);
}

// righting.test.ts

fn drop(c: &mut Car, angle: f64, axis: Vec3, velocity: Vec3) {
    c.reset(0.0, 0.0, 0.0, 0.0, 0.0);
    c.p.toss(1.5, Quat::from_axis_angle(axis, angle), velocity, Vec3::ZERO);
}
fn upright(s: &VehicleState) -> f64 { Vec3::UP.rotate(s.quaternion).y }
const X: Vec3 = vec3(1.0, 0.0, 0.0);
const Z: Vec3 = vec3(0.0, 0.0, 1.0);

#[test]
fn a_taxi_on_its_roof_or_either_side_lies_still_then_rolls_back_onto_its_wheels_where_it_is() {
    let mut c = Car::free(level);
    for (angle, axis) in [(PI / 2.0, Z), (-PI / 2.0, Z), (PI, Z), (PI - 0.4, Z), (PI + 0.4, Z), (PI, X), (2.6, X)] {
        drop(&mut c, angle, axis, Vec3::ZERO);
        let s = c.run(1.4, COAST, 60.0);
        let up = upright(s);
        holds!(angle, axis, up; if angle.abs() == PI / 2.0 { up.abs() < 0.1 } else { up < -0.5 });
        let (x, z) = (s.x, s.z);
        let (mut low, mut high, mut hurt, mut flagged) = (f64::INFINITY, 0.0f64, 0.0, false);
        for _ in 0..300 {
            let s = c.step(1.0 / 60.0, &COAST);
            flagged |= s.overturned;
            low = low.min(s.y);
            high = high.max(s.y);
            hurt += s.impacts.iter().map(|i| i.energy).sum::<f64>();
        }
        let s = c.s();
        holds!(angle, axis, upright(s); flagged && !s.overturned && s.grounded && upright(s) > 0.99);
        holds!(angle, axis, s.x, s.z; hypot(s.x - x, s.z - z) < 3.0);
        holds!(angle, axis, s.y, low, high; s.y.abs() < 0.05 && low > -0.12 && high < 2.2);
        assert_eq!(hurt, 0.0, "{angle} takes no damage");
        let s = c.run(3.0, GAS, 60.0);
        holds!(angle, axis, s.speed; s.speed > 4.0);
    }
}

#[test]
fn every_car_in_the_yard_gets_back_on_its_wheels() {
    let mut c = Car::free(level);
    for id in CARS {
        c.p.fit(&chassis_of(shape_of(id)));
        for angle in [PI, PI / 2.0, -PI / 2.0] {
            drop(&mut c, angle, Z, Vec3::ZERO);
            let s = c.run(7.0, COAST, 60.0);
            holds!(id, angle, upright(s), s.y; !s.overturned && upright(s) > 0.99 && s.y.abs() < 0.05);
        }
    }
}

#[test]
fn a_car_still_sliding_or_written_off_is_not_touched() {
    let mut c = Car::free(level);
    drop(&mut c, PI / 2.0, Z, vec3(0.0, 0.0, -22.0));
    for _ in 0..180 {
        let s = c.step(1.0 / 60.0, &COAST);
        holds!(upright(s); !s.overturned && upright(s).abs() < 0.1);
    }
    let s = c.run(5.0, COAST, 60.0);
    holds!(upright(s); s.grounded && upright(s) > 0.99);
    for (angle, low, high) in [(PI, -1.1, -0.9), (PI / 2.0, -0.1, 0.1)] {
        drop(&mut c, angle, Z, Vec3::ZERO);
        c.p.kill_engine();
        let s = c.run(8.0, COAST, 60.0);
        holds!(angle, upright(s); upright(s) > low && upright(s) < high && !s.overturned);
    }
    // The next car starts afresh.
    drop(&mut c, PI, Z, Vec3::ZERO);
    let s = c.run(7.0, COAST, 60.0);
    holds!(upright(s); upright(s) > 0.99);
}
