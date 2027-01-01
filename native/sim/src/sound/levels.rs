//! How loud everything is, from the state of the car. Ports of tyres.ts and
//! brakes.ts, and of what mix.ts and cabin.ts do once a frame.
use super::{bank::{Reel, RPM}, mixer::{Bed, Desk, Hit, Voice}};
use crate::{
    Surface,
    car::{Gear, Impact, Transmission, VehicleState, math::{clamp, cos, hypot, pow, sign, sin, unit}, powertrain::{FRONT_WEIGHT, GRAVITY, MASS}},
};
use std::f64::consts::{PI, SQRT_2};

const WEIGHT: f64 = MASS * GRAVITY;
fn roughness(surface: Surface) -> f64 {
    match surface { Surface::Road => 0.12, Surface::Paving => 0.46, Surface::Grass => 0.89, Surface::Water => 1. }
}
fn fade(x: f64) -> f64 {
    let u = unit(x);
    u * u * (3. - 2. * u)
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct TyreSound {
    pub roughness: f64, pub rolling: f64, pub tread: f64,
    pub scrub_level: f64, pub scrub_hz: f64,
    pub front_level: f64, pub rear_level: f64,
    pub front_pan: f64, pub rear_pan: f64,
    pub front_rate: f64, pub rear_rate: f64,
}

/// Contact sound of this moment. The mixer adds the attack and release.
pub fn tyre_sound(s: &VehicleState, speed: f64) -> TyreSound {
    let (mut load, mut rough, mut rotation) = (0., 0., 0.);
    let (mut front, mut rear, mut front_side, mut rear_side, mut total) = (0., 0., 0., 0., 0.);
    let (mut front_pitch, mut rear_pitch, mut scrub, mut colour) = (0., 0., 0., 0.);
    let touching = if s.grounded { 4 } else { 0 };
    for i in 0..touching {
        let normal = s.wheel_load[i];
        if normal <= 0. { continue }
        let surface = s.wheel_surfaces[i];
        let tread = s.wheel_speeds[i].abs();
        load += normal;
        rough += normal * roughness(surface);
        rotation += normal * f64::min(speed + 4., tread);
        if surface != Surface::Road && surface != Surface::Paving { continue }

        // Steering at walking pace is quiet. A spinning driven wheel can
        // still make noise before the car itself has started to move.
        let moving = fade((f64::max(speed, tread) - 1.3) / 4.8);
        if moving == 0. { continue }
        let wet = unit((1. - s.wheel_grip[i]) / 0.28);
        // A little rollback on a hill doesn't change the sound of a launch.
        let direction = if s.speed.abs() < 0.6 { s.wheel_speeds[i] } else { s.speed };
        let ratio = s.slip_ratios[i] * sign(direction);
        let demand = hypot(s.slip_angles[i] / 0.14, ratio / 0.13) / (1. - 0.2 * wet);
        let rub = fade((demand - 0.36) / 0.7);
        let is_front = i < 2;
        let pressure = normal / (WEIGHT * if is_front { FRONT_WEIGHT } else { 1. - FRONT_WEIGHT });
        // Rubber sings at the limit before it lets go: the braked tyres in a
        // threshold stop and the loaded outside tyre in a bend. Rain hushes
        // both to a hiss. In the low gears the engine carries the wheels
        // round against the brakes and the threshold comes at less slip, so a
        // pedal stamped to the floor is heard from the first of it.
        let stamped = fade((s.brake - 0.62) / 0.3) * unit((2. * pressure - 0.7) / 0.3);
        let haul = fade((-ratio - 0.062 + 0.045 * stamped) / 0.05);
        let lean = unit(2. * pressure - 1.) * fade((demand - 0.6) / 0.5);
        let howl = 0.5 * f64::max(haul, lean) * (1. - 0.6 * wet);
        let slide = f64::max(f64::max(s.skids[i], fade((demand - 1.) / 1.45)), howl);
        // Ignore the inaudible tail of the solver's skid decay.
        if rub + slide < 0.001 { continue }

        // Speed and slip have to agree. A slow inside tyre in a tight bend
        // isn't a locked wheel.
        let lock = fade((-ratio - 0.18) / 0.7) * fade((0.85 - tread / f64::max(1., speed)) / 0.7);
        let spin = fade((ratio - 0.1) / 0.35) * fade((tread - s.speed.abs()) / 5.);
        let intensity = moving * (rub * 0.115 + slide * 0.885);
        // Share the dry level first, so locking all four wheels or crossing
        // onto a wet street still softens the recording.
        total += pressure * intensity * intensity;
        let squeal = intensity * (1. - wet * (0.31 - 0.08 * spin) - 0.21 * lock);
        let energy = pressure * squeal * squeal;
        let side = if i % 2 == 1 { energy } else { -energy };
        let pitch = (if is_front { 0.71 } else { 0.6 }) + slide * 0.19 + 0.13 * unit(speed / 37.)
            + spin * (0.1 + 0.21 * unit(tread / 25.)) - lock * 0.135;
        if is_front {
            front += energy;
            front_side += side;
            front_pitch += energy * pitch;
        } else {
            rear += energy;
            rear_side += side;
            rear_pitch += energy * pitch;
        }

        // Tyre blocks scrub audibly before the pitched recording takes over.
        // Lock-up brings the lower, coarser sliding sound back to the fore.
        let rubbing = moving * rub * (1. - 0.38 * slide + 0.72 * lock);
        let friction = pressure * (rubbing * rubbing);
        scrub += friction;
        colour += friction * ((if is_front { 1020. } else { 750. }) + 360. * spin - 245. * lock + 180. * wet);
    }
    let share = |part: f64, whole: f64, none: f64| if whole != 0. { part / whole } else { none };
    let rolling = share(rotation, load, 0.);
    let power = f64::max(1., total);
    TyreSound {
        roughness: share(rough, load, 0.),
        rolling: f64::sqrt(unit((0.28 * speed + 0.72 * rolling) / 37.) * unit(load / WEIGHT)),
        tread: unit(rolling / 37.),
        scrub_level: 0.22 * f64::sqrt(unit(scrub)),
        scrub_hz: share(colour, scrub, 900.),
        // Equal-power sharing leaves room for both axles sliding at once.
        front_level: 0.252 * f64::sqrt(front / power),
        rear_level: 0.252 * f64::sqrt(rear / power),
        front_pan: 0.43 * share(front_side, front, 0.),
        rear_pan: 0.36 * share(rear_side, rear, 0.),
        front_rate: share(front_pitch, front, 0.71),
        rear_rate: share(rear_pitch, rear, 0.6),
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BrakeSound { pub rush_level: f64, pub rush_hz: f64, pub squeal_level: f64, pub squeal_hz: f64 }

/// Pads and shoes of a worn Yugo. Only a turning wheel rubs: once a tyre
/// locks, its brake falls silent and the rubber takes over. The handbrake
/// cable clamps the drums without any pedal pressure, so it makes neither.
pub fn brake_sound(s: &VehicleState) -> BrakeSound {
    let pedal = unit(s.brake);
    let [discs, drums] = [0, 2].map(|i| (s.wheel_speeds[i].abs() + s.wheel_speeds[i + 1].abs()) / 2.);
    // The front discs do most of the stopping and make most of the rush.
    let turning = 0.74 * discs + 0.26 * drums;
    // Glazed rear shoes stick and slip once the drums have slowed to a
    // walk, so they squeal over the last metres of a stop and no earlier.
    let creep = fade(drums / 0.45) * fade((5. - drums) / 2.5);
    BrakeSound {
        rush_level: 0.5 * pedal * f64::sqrt(pedal * unit(turning / 28.)) * fade(turning / 1.2),
        rush_hz: 430. + 17. * f64::min(turning, 36.),
        squeal_level: 0.06 * creep * fade((pedal - 0.08) / 0.6),
        // The note sags a little as the drum comes to rest.
        squeal_hz: 1400. + 70. * f64::min(drums, 5.),
    }
}

/// Seconds the wipers take over the glass and back, at the slowest.
const SWEEP: f64 = 1.54;

/// The driver at his cigarette: a narrow hiss as he draws, a lower and softer
/// one as he blows out. Both 0 to 1.
pub fn breathe(inhale: f64, breath: f64, cabin: bool, desk: &mut Desk) {
    let voice = desk.bed(Bed::Breath);
    voice.level = if cabin { 1. } else { 0.105 } * (0.103 * inhale + 0.169 * breath);
    voice.hz = 795. + 907. * inhale + 316. * breath;
}

/// What must be remembered from one frame to the next.
#[derive(Default)]
pub struct Ear {
    clock: f64,
    /// None when the car was put somewhere else since the last frame.
    gear: Option<Gear>,
    travel: [f64; 4],
    /// No thump and no crash before these times.
    bump_after: f64,
    crash_after: f64,
    /// Place of the wipers in their round, 0 at rest.
    wiper: f64,
}
impl Ear {
    /// Call when the car is put back on the road: neither the drop onto its
    /// springs nor the change of gear is to be heard.
    pub fn moved(&mut self) { self.gear = None }

    /// Hear one frame of the drive. `rain` is what falls on this very car, 0 to 1.
    pub fn listen(&mut self, dt: f64, s: &VehicleState, cabin: bool, rain: f64, desk: &mut Desk) {
        self.clock += dt;
        if self.gear.is_none() { self.travel = s.travel }
        (desk.goal.outside, desk.goal.outside_hz) = if cabin { (0.66, 2130.) } else { (1., 15800.) };
        self.engine(s, cabin, desk);
        self.surfaces(s, desk);
        let strongest = s.impacts.iter().filter(|h| h.energy > 0.).reduce(|a, b| if b.energy > a.energy { b } else { a });
        if let Some(hit) = strongest { self.collision(hit, desk) }
        self.rain(dt, s.speed.abs(), cabin, rain, desk);
    }

    fn engine(&mut self, s: &VehicleState, cabin: bool, desk: &mut Desk) {
        let changed = self.gear.replace(s.gear).is_some_and(|gear| gear != s.gear);
        if changed && (s.speed.abs() > 1. || s.transmission != Transmission::Auto) {
            desk.play(Hit { reel: Reel::Metal, level: if cabin { 0.14 } else { 0.065 }, rate: 1.35, pan: 0.15, delay: 0.234 });
            desk.play(Hit { reel: Reel::Knock, level: if cabin { 0.16 } else { 0.1 }, rate: 1.8, pan: 0.1, delay: 0.41 });
        }
        let idle_hunt = 9. * sin(5.44 * self.clock) + 7. * sin(9.33 * self.clock);
        // Low enough to hear a stalling clutch pull the idle down.
        let rpm = clamp(s.rpm + idle_hunt, 425., 6800.);
        let rev = unit((rpm - 880.) / 5100.);
        // Not the pedal: this one knows the cut at a gear change.
        let load = unit(s.engine_load);
        let level = if s.stalled { 0. } else { (0.18 + 0.147 * f64::sqrt(rev) + 0.2 * load) * if cabin { 0.81 } else { 1. } * 0.56 };
        desk.goal.intake_hz = (1450. + 2200. * rev + 1400. * load) * if cabin { 0.57 } else { 1. };
        // Playing faster keeps the firing order whole. Only the two
        // recordings next to this speed are heard.
        for (i, base) in RPM.into_iter().enumerate() {
            let next = if rpm < base { i.checked_sub(1) } else { Some(i + 1) }.and_then(|i| RPM.get(i));
            let distance = next.map_or(0., |next| unit((rpm / base).ln() / (next / base).ln()));
            let voice = &mut desk.goal.beds[Bed::Idle as usize + i];
            voice.rate = rpm / base;
            voice.level = cos(distance * PI / 2.) * level;
        }
    }

    fn surfaces(&mut self, s: &VehicleState, desk: &mut Desk) {
        let speed = hypot(s.vx, s.vz);
        let v = unit(speed / 37.);
        let t = tyre_sound(s, speed);
        let b = brake_sound(s);
        let mut set = |bed: Bed, level: f64, rate: f64| {
            let voice = desk.bed(bed);
            (voice.level, voice.rate) = (level, rate);
        };
        set(Bed::Road, (0.41 + t.roughness * 0.26) * t.rolling, 0.57 + t.tread * 0.92);
        set(Bed::Rattle, t.roughness * t.rolling * 0.75, 0.38 + t.tread * 1.37);
        set(Bed::Wind, pow(v, 1.67) * 0.51, 0.73 + 0.41 * v);
        set(Bed::City, 0.118 - t.rolling * 0.058, 1.);
        set(Bed::Scrub, t.scrub_level, 0.65 + 0.81 * v);
        // The panner halves the power at the centre.
        set(Bed::FrontSkid, t.front_level * SQRT_2, t.front_rate);
        set(Bed::RearSkid, t.rear_level * SQRT_2, t.rear_rate);
        set(Bed::Pads, b.rush_level, 1.);
        set(Bed::Shoe1, b.squeal_level * 0.56, b.squeal_hz);
        set(Bed::Shoe2, b.squeal_level * 0.44, b.squeal_hz * 1.009);
        desk.bed(Bed::Scrub).hz = t.scrub_hz;
        desk.bed(Bed::Pads).hz = b.rush_hz;
        desk.bed(Bed::FrontSkid).pan = t.front_pan;
        desk.bed(Bed::RearSkid).pan = t.rear_pan;

        let (mut jolt, mut side) = (0., 0.);
        for i in 0..4 {
            let compression = s.travel[i] - self.travel[i];
            if compression > jolt {
                jolt = compression;
                side = if i % 2 == 1 { 1. } else { -1. };
            }
        }
        self.travel = s.travel;
        if self.clock <= self.bump_after { return }
        let (level, rate, side) = if let Some(hole) = s.pothole {
            (0.07 + 0.15 * hole.size, 1.5 - 0.3 * hole.size, hole.side)
        } else if jolt > 0.046 && speed > 1. && s.grounded {
            (clamp(jolt * 2.2, 0.06, 0.25), 1.39, side)
        } else {
            return;
        };
        self.bump_after = self.clock + 0.14;
        desk.play(Hit { reel: Reel::Knock, level, rate, pan: side * 0.36, delay: 0. });
    }

    fn collision(&mut self, hit: &Impact, desk: &mut Desk) {
        if self.clock < self.crash_after { return }
        self.crash_after = self.clock + 0.082;
        let pan = clamp(hit.local_x * 0.64, -0.65, 0.65);
        let e = unit(hit.energy);
        // No two blows sound quite the same.
        let rate = 0.92 + 0.14 * cos(self.clock * 33.8).abs();
        desk.play(Hit { reel: Reel::Knock, level: 0.13 + 0.93 * f64::sqrt(e), rate: rate * (1.31 - 0.49 * e), pan, delay: 0. });
        desk.play(Hit { reel: Reel::Metal, level: 0.09 + 0.71 * f64::sqrt(e), rate: rate * (1.34 - 0.47 * e), pan, delay: 0.011 });
        if e > 0.24 {
            desk.play(Hit { reel: Reel::Glass, level: unit((e - 0.24) * 1.42), rate: rate * 0.95, pan, delay: 0.006 });
        }
    }

    fn rain(&mut self, dt: f64, speed: f64, cabin: bool, rain: f64, desk: &mut Desk) {
        // Light rain leaves a longer rest between two sweeps. A sweep that
        // has begun is finished under a roof.
        let (was, wiping) = (self.wiper, rain > 0.078);
        if wiping || was > 0. {
            self.wiper += dt * (0.93 + f64::min(1., speed * 0.018));
            let round = if wiping { SWEEP + 0.175 + 3.62 * (1. - rain) * (1. - rain) } else { SWEEP };
            if self.wiper >= round { self.wiper = 0. }
        }
        // The blades turn round at the far side, and come to rest.
        if [SWEEP / 2., SWEEP].iter().any(|turn| self.wiper >= *turn && was < *turn) {
            desk.play(Hit { reel: Reel::Click, level: 0.114 * if cabin { 1. } else { 0.23 }, rate: 0.44, pan: -0.037, delay: 0. });
        }
        let sweep = sin(PI * 2. * f64::min(self.wiper / SWEEP, 1.)).abs();
        *desk.bed(Bed::Wiper) =
            Voice { level: if cabin { 0.205 } else { 0.122 } * sweep, rate: 0.243 + 0.332 * sweep, hz: 376. + 422. * sweep, pan: 0. };
        let moving = unit(speed / 20.);
        desk.bed(Bed::Wash).level = rain * (0.144 + moving * 0.093);
        desk.bed(Bed::Drops).level = rain * (if cabin { 0.257 } else { 0.153 } + moving * 0.12);
    }
}
