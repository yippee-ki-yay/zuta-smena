//! What the driver's hands do: hold and re-grip the wheel, change gear, sound
//! the horn, turn the radio's knobs, pull the hand brake, work the stalk, smoke.
//! From src/driver.ts and src/driver/{drag-poses,smoking}.ts, in the car's frame.
use super::{
    arm::{self, Arm, Joint, carpus},
    smooth,
};
use crate::switches::{Button, Switchgear};
use bevy::prelude::*;
use std::f32::consts::PI;

/// The hub of the steering wheel.
pub const HUB: Vec3 = Vec3::new(-0.344, 0.735, -0.299);
const REST: f32 = 0.482;
const LEVER: Vec3 = Vec3::new(0., 0.434, -0.167);
const VOLUME: Vec3 = Vec3::new(-0.079, 0.451, -0.367);
const BRAKE: Vec3 = Vec3::new(0., 0.44, 0.197);
/// The wheel leans toward the driver.
pub fn rake() -> Quat { Quat::from_rotation_x(-0.488) }
fn turn(x: f32, y: f32, z: f32) -> Quat { Quat::from_euler(EulerRot::YXZ, y, x, z) }
fn mix(a: f32, b: f32, t: f32) -> f32 { a + (b - a) * t }
fn damp(x: f32, to: f32, k: f32, dt: f32) -> f32 { mix(x, to, 1. - (-k * dt).exp()) }
fn arch(t: f32) -> f32 { (PI * t).sin() }

/// Where the lever stands in a gear: first and second to the left, and so on.
fn gate(gear: i32) -> (f32, f32) {
    let bank = match gear { 0 => 0., -1 => -0.32, 1 | 2 => 0.21, 3 | 4 => -0.045, _ => -0.28 };
    (match gear { 0 => 0., 1 | 3 | 5 => -0.265, _ => 0.25 }, bank)
}

/// A hand, with how much of each pose is in it: open, stick, dial, flat,
/// pointing, cigarette, horn, thumb over a spoke. The rest grips the rim.
#[derive(Clone, Copy, Debug)]
pub struct Hand { pub sign: f32, pub at: Vec3, pub turn: Quat, pub mix: [f32; 8] }

struct Limb {
    hand: Hand,
    joint: Joint,
    guiding: f32,
    grip: f32,
    regrip: f32,
    spin: f32,
    free: f32,
    lifted: f32,
    from: f32,
    to: f32,
    turn: Quat,
}
impl Limb {
    fn new(sign: f32) -> Self {
        let hand = Hand { sign, at: HUB, turn: Quat::IDENTITY, mix: [0.; 8] };
        Self { hand, joint: default(), guiding: 0., grip: REST, regrip: -1., spin: 0., free: 0., lifted: 0., from: REST, to: REST, turn: Quat::IDENTITY }
    }
    fn busy(&self) -> bool { self.regrip >= 0. || self.free > 0.02 }
    /// Hold the rim, and take another bite when the wrist can turn no further.
    fn steer(&mut self, dt: f32, delta: f32, angle: f32, away: bool, can_open: bool, hurry: bool) {
        let (sign, prior) = (self.hand.sign, self.grip);
        let omega = if dt > 0. && !away { sign * (delta / dt).clamp(-7.45, 7.45) } else { 0. };
        let limit = dt * if omega.abs() < 1e-3 { 91. } else { 76. };
        self.spin += (omega - self.spin).clamp(-limit, limit);
        let step = self.spin * dt;
        let mut release = 0.;
        if away {
            // Something new can interrupt the swing. The fingers stay open.
            release = (self.free - 5. * dt).max(0.);
            self.grip = damp(self.grip, REST, 6.15, dt);
            self.regrip = -1.;
        } else if self.regrip < 0. {
            let (top, bottom, low) = if sign < 0. { (0.855, -0.585, -0.552) } else { (0.925, -0.478, -0.45) };
            self.grip = (self.grip + step).clamp(bottom, top);
            if can_open && ((self.grip > top - 0.022 && step > 0.) || (self.grip < low && step < 0.)) {
                self.from = self.grip;
                self.to = if step > 0. { -0.313 } else if sign < 0. { 0.8 } else { 0.86 };
                self.regrip = 0.;
            } else if step.abs() < 1e-3 && angle.abs() < 0.16 {
                self.grip = damp(self.grip, REST, 7., dt);
            }
        } else {
            self.regrip += dt / if hurry { 0.25 } else { 0.339 };
            let t = smooth(self.regrip, 0., 1.);
            self.grip = mix(self.from, self.to, t);
            release = arch(t);
            if self.regrip >= 1. { (self.regrip, self.spin) = (-1., 0.) }
        }
        self.turn = rake() * Quat::from_rotation_z(sign * self.grip);
        self.hand.at = HUB + self.turn * Vec3::new(sign * 0.172, 0., 0.);
        self.hand.turn = self.turn * Quat::from_rotation_x(0.062) * Quat::from_rotation_y(-0.074 * sign);
        (self.free, self.lifted) = (release, 0.);
        self.clear_rim(smooth(release, 0.06, 0.82), false);
        self.shape(smooth(release, 0., 0.36), 0., 0., 0.);
        // The thumb lets go while a spoke passes under it or the rim slides through.
        let a = if sign < 0. { PI } else { 0. } + sign * self.grip - angle;
        let edge = smooth((a + 0.445).cos().max(-(a - 0.445).cos()), 0.9f32.cos(), 0.59f32.cos());
        let slip = (delta - sign * (self.grip - prior)).abs() / dt.max(0.001);
        let speed = delta.abs() / dt.max(0.001);
        let goal = smooth(slip, 0.6, 4.25).max(0.66 * smooth(speed, 3.1, 7.5));
        self.guiding = edge.max(self.guiding + (goal - self.guiding).clamp(-6.4 * dt, 11. * dt));
    }
    fn shape(&mut self, loose: f32, stick: f32, dial: f32, open: f32) {
        self.hand.mix = [loose, stick, dial, open, 0., 0., 0., 0.];
    }
    /// Off the rubber, straight away from it at the present grip.
    fn clear_rim(&mut self, amount: f32, pressing: bool) {
        let lift = amount - self.lifted;
        if lift <= 0. { return }
        self.lifted = amount;
        let (way, roll) = if pressing {
            (Vec3::new(-0.026, 0., 0.048), 0.24)
        } else if self.hand.sign < 0. {
            let high = smooth(self.grip, -0.38, 0.29);
            (Vec3::new(-0.01, -0.02, mix(0.038, 0.024, high)), mix(0.18, 0.45, high))
        } else {
            (Vec3::new(0.028, 0., 0.048), 0.)
        };
        self.hand.turn *= Quat::from_rotation_y(roll * lift);
        self.hand.at += self.turn * way * lift;
    }
    fn release(&mut self, amount: f32, weight: f32) -> f32 {
        self.clear_rim(smooth(amount, 0.015, if self.hand.sign < 0. { 0.21 } else { 0.29 }) * weight, false);
        self.hand.mix[0].max(smooth(amount, 0., 0.125))
    }
    fn horn_time(&self) -> f32 { 0.234 + 0.078 * smooth(REST - self.grip, 0.105, 1.05) + 0.045 * smooth(self.grip, 0.63, 1.092) }
    /// Two fingers on the horn in the middle of the wheel.
    fn press(&mut self, push: f32) {
        if push == 0. { return }
        let peel = push * 0.56;
        self.clear_rim(smooth(peel, 0.015, 0.21), true);
        let open = self.hand.mix[0].max(smooth(peel, 0., 0.125));
        let (across, extend, press) = (smooth(push, 0.16, 0.79), smooth(push, 0.25, 0.73), smooth(push, 0.79, 1.));
        let goal = HUB + rake() * Vec3::new(-0.02862, -0.0193, 0.08952 - 0.006 * press);
        self.hand.at = self.hand.at.lerp(goal, across) + Vec3::new(-0.038, 0.014, 0.027) * arch(across);
        self.hand.turn = self.hand.turn.slerp(turn(0.215, -0.132, -1.105), smooth(push, 0.035, 0.784));
        self.shape(open * (1. - extend), 0., 0., 0.);
        self.hand.mix[6] = extend;
    }
    /// To the end of the stalk, or to the rockers beside the dials.
    fn switch(&mut self, e: &Switchgear) {
        let d = e.reach;
        if d == 0. { return }
        let open = self.release(d, 1.);
        // Round the wheel from outside. The fingers reach behind the rim.
        let (goal, face) = if e.which == Button::Turn {
            (Vec3::new(-0.576, 0.7 + e.way * 0.023, -0.314), Quat::from_rotation_y(-0.5))
        } else {
            let x = if e.which == Button::Lights { -0.622 } else { -0.57 };
            (Vec3::new(x, 0.703, -0.358 + 0.011 * (1. - d)), Quat::from_rotation_z(-0.147))
        };
        let reach = smooth(d, 0.18, 1.);
        self.hand.at = self.hand.at.lerp(goal, reach) + Vec3::new(-0.057, 0., 0.041) * arch(reach);
        self.hand.turn = self.hand.turn.slerp(face, reach);
        self.shape(open, 0., 0., 0.);
    }
    fn arm(&mut self, cabin: bool, dt: f32) -> Arm {
        let closed = 1. - self.hand.mix[..7].iter().sum::<f32>();
        self.hand.mix[7] = self.guiding * closed.max(0.);
        arm::arm(&mut self.joint, &self.hand, cabin, dt)
    }
}

/// The corners of the two fingers that hold the cigarette, in all nine poses.
pub type Grips = [[Vec3; 4]; 9];
/// How far the filter slides through the fingers on the way to the lips.
fn setback(draw: f32) -> f32 { 0.0112 + 0.014 * smooth(draw, 0.18, 0.72) }
/// Where the cigarette is held and which way it points, in the hand's frame.
fn held(grips: &Grips, hand: &Hand) -> (Vec3, Vec3) {
    let rim = 1. - hand.mix.iter().sum::<f32>();
    let p = |k: usize| hand.mix.iter().zip(&grips[1..]).fold(grips[0][k] * rim, |p, (w, g)| p + g[k] * *w);
    let (anchor, tip) = (p(0).lerp(p(1), 0.5), p(2).lerp(p(3), 0.5));
    let scale = Vec3::new(hand.sign, 1., 1.);
    (anchor * scale, ((anchor - tip).normalize() + Vec3::new(0.19, 0.152, 0.105)).normalize() * scale)
}

const ASH_AT: f32 = 3.32;
const DONE: f32 = 4.46;
/// A quiet moment: now and then a pull and a flick of the ash.
#[derive(Default)]
pub struct Smoking {
    delay: f32,
    cycle: usize,
    quiet: f32,
    elapsed: Option<f32>,
    abort: f32,
    withdraw: f32,
    last: f32,
    fired: bool,
    /// Draw, flick, snap, inhale, breath and glance as they were when interrupted.
    was: [f32; 6],
    now: [f32; 6],
    still: bool,
    /// How far his window is down, 0 to 1.
    pub window: f32,
    pub shed: bool,
}
impl Smoking {
    fn away(&self) -> bool { self.now[0] + self.now[1] > 1e-5 }
    pub fn inhale(&self) -> f32 { self.now[3] }
    pub fn breath(&self) -> f32 { self.now[4] }
    /// How far he looks out of the window. Only a car at rest lets him.
    pub fn glance(&self, speed: f32) -> f32 { self.now[5] * (1. - smooth(speed.abs(), 0.18, 1.04)) }
    pub fn flick(&self) -> f32 { self.now[1] }
    fn finish(&mut self, complete: bool) {
        self.delay = if complete || self.fired { self.cycle += 1; [41., 56., 35., 48., 62., 39., 53.][(self.cycle - 1) % 7] } else { 11.5 };
        (self.quiet, self.elapsed, self.withdraw, self.abort, self.now, self.fired) = (0., None, 0., 0., [0.; 6], false);
    }
    fn update(&mut self, dt: f32, speed: f32, steer: f32, urgent: bool, busy: bool) {
        self.shed = false;
        if dt <= 0. { return }
        self.gesture(dt, speed, steer, urgent, busy);
        // He winds the window down ahead of the hand and up after it, a little
        // slower. It stays down until the hand is clear, whatever happens.
        let lower = self.elapsed.is_some_and(|t| self.withdraw == 0. && (1.02..4.22).contains(&t) || self.now[1] > 0.037);
        self.window = (self.window + dt * if lower { 1.32 } else { -1.04 }).clamp(0., 1.);
    }
    fn gesture(&mut self, dt: f32, speed: f32, steer: f32, urgent: bool, busy: bool) {
        let v = speed.abs();
        let change = (speed - self.last).abs() / dt;
        self.last = speed;
        let quiet = !urgent && !busy && v < 13.6 && steer.abs() < 0.033 && change < 1.8;
        self.quiet = if quiet { self.quiet + dt } else { 0. };
        if self.elapsed.is_none() {
            self.delay -= dt;
            if self.delay <= 0. && self.quiet > if v < 0.35 { 0.85 } else { 2.25 } { (self.elapsed, self.still) = (Some(0.), v < 0.25) }
        }
        let Some(t) = self.elapsed else { return };
        if self.withdraw == 0. && (urgent || steer.abs() > 0.066 || v > 16.6 || change > 4.) {
            self.withdraw = (0.1 + 0.235 * (self.now[0] + self.now[1])).clamp(0.14, 0.335);
            (self.abort, self.was) = (0., self.now);
        }
        if self.withdraw > 0. {
            self.abort += dt;
            let left = 1. - smooth(self.abort, 0., self.withdraw);
            self.now = self.was.map(|w| w * left);
            if left == 0. { self.finish(false) }
            return;
        }
        let t = t + dt;
        self.elapsed = Some(t);
        let swing = smooth(t, 2.06, 2.92);
        self.now = [
            smooth(t, 0., 0.88) * (1. - swing),
            swing * (1. - smooth(t, 3.72, DONE)),
            -0.6 * smooth(t, 2.995, 3.205) + 1.6 * smooth(t, 3.205, ASH_AT) - 1.2 * smooth(t, 3.356, 3.506) + 0.2 * smooth(t, 3.506, 3.68),
            smooth(t, 0.846, 1.17) * (1. - smooth(t, 1.804, 2.135)),
            smooth(t, 2.383, 2.695) * (1. - smooth(t, 3.058, 3.837)),
            if self.still { smooth(t, 2.14, 2.97) * (1. - smooth(t, 3.37, DONE)) } else { 0. },
        ];
        if !self.fired && t >= ASH_AT { (self.now[2], self.shed, self.fired) = (1., true, true) }
        if t >= DONE { self.finish(true) }
    }
}
fn smoke(limb: &mut Limb, grips: &Grips, [draw, flick, snap, inhale, ..]: [f32; 6], cabin: bool) {
    if draw + flick <= 0. { return }
    let total = (draw + flick).min(1.);
    let window = flick / (draw + flick);
    let release = limb.release(total, 1.);
    // The fingers uncurl before the hand passes over the rim.
    let reach = ((total - 0.13) / 0.87).clamp(0., 1.);
    let (sweep, transfer) = (arch(reach), arch(window));
    let pinch = reach * (1. - window * (0.17 + 0.1 * snap));
    let relax = if cabin { 0. } else { 0.79 * smooth(draw, 0.63, 0.99) };
    limb.shape(release * (1. - pinch) + relax * 0.5, 0., 0., relax * 0.5);
    limb.hand.mix[5] = pinch - relax;
    let to = |x, y, z| turn(x, y, z) * Quat::from_rotation_y(-PI / 2.);
    // From the seat the hand stays low and to the left of the road.
    let (lips, face) = if cabin { (Vec3::new(-0.442, 0.929, -0.057), to(0.19, 1.03, 0.82)) } else { (Vec3::new(-0.344, 1.048, 0.024), to(-0.24, -0.06, 0.36)) };
    let pull = if cabin { inhale } else { 0. };
    let face = face.slerp(to(0.64, 1.06, 1.32), pull);
    let out = turn(1.09 - snap * 0.06, 0.39 + snap * 0.1, 0.23 + snap * 0.22).slerp(face, 1. - window);
    limb.hand.turn = limb.hand.turn.slerp(out, reach);
    let (anchor, shaft) = held(grips, &limb.hand);
    let mut goal = lips.lerp(Vec3::new(-0.4, 0.938, 0.059), pull) - face * (anchor - shaft * setback(draw));
    let arc = |t: f32| 18. * t * (1. - t).powi(6);
    if window > 0. {
        // The flick turns about the wrist.
        let hinge = carpus(&limb.hand).0 - limb.hand.at;
        goal = goal.lerp(Vec3::new(-0.654 - 0.007 * snap, 0.944 - 0.002 * snap, 0.018 - 0.002 * snap) - hinge, window);
        goal.z -= transfer * 0.008 + arc(window) * 0.024;
    }
    let over = arc(reach) * (1. - window);
    limb.hand.at = limb.hand.at.lerp(goal, reach)
        + Vec3::new(
            sweep * mix(0.012, 0.14 * sweep, window) - over * 0.008,
            over * 0.014 - sweep * mix(0.016, 0.028, window),
            over * 0.012 + sweep * mix(-0.006, 0.06, window),
        );
}

/// What the car and the player ask of the hands in one picture.
#[derive(Clone, Copy, Default)]
pub struct Asked {
    pub dt: f32,
    pub speed: f32,
    /// Front wheels and steering wheel, radians.
    pub steer: f32,
    pub wheel: f32,
    pub gear: i32,
    pub horn: bool,
    pub handbrake: bool,
    pub braking: bool,
    pub shifting: bool,
    /// The main beam is pulled.
    pub high: bool,
    /// No time for a smoke: a rider at the door or paying, a wreck, a knock, a dead engine.
    pub busy: bool,
    pub cabin: bool,
}
#[derive(Clone, Copy, PartialEq, Debug)]
enum Act { Shift(i32), Volume(f32) }
impl Act { fn shift(self) -> bool { matches!(self, Act::Shift(_)) } }

pub struct Driver {
    left: Limb,
    right: Limb,
    grips: Grips,
    pub smoking: Smoking,
    /// The steering wheel as the hands turn it.
    pub column: f32,
    pub lever: Quat,
    pub volume: f32,
    pub handbrake: f32,
    lean: (f32, f32),
    was: (f32, f32),
    gear: i32,
    now: Option<Act>,
    next: Option<Act>,
    elapsed: f32,
    knob: [f32; 4],
    held: f32,
    push: f32,
    stroke: f32,
    brake: f32,
    brake_hold: f32,
    brake_reach: f32,
}
/// Everything the picture needs.
#[derive(Clone)]
pub struct Figure { pub hands: [Hand; 2], pub arms: [Arm; 2], pub cigarette: (Vec3, Quat) }

impl Driver {
    pub fn new(grips: Grips) -> Self {
        let lean = gate(1);
        Self {
            left: Limb::new(-1.), right: Limb::new(1.), grips, smoking: Smoking { delay: 6.6, ..default() }, column: 0.,
            lever: Quat::from_euler(EulerRot::XYZ, lean.0, 0., lean.1), volume: 0., handbrake: 0., lean, was: lean, gear: 1, now: None, next: None,
            elapsed: 0., knob: [0.; 4], held: 0., push: 0., stroke: 0.234, brake: 0., brake_hold: 0., brake_reach: 0.,
        }
    }
    /// How far the horn is pushed in, 0 to 1.
    pub fn horn(&self) -> f32 { smooth(self.push, 0.79, 1.) }
    fn begin(&mut self, act: Act) {
        (self.was, self.now, self.elapsed) = (self.lean, Some(act), 0.);
        if let Act::Volume(v) = act { self.knob = [self.volume, knob(v), 0.398, 0.79] }
    }
    fn request(&mut self, act: Act) {
        match self.now {
            None => return self.begin(act),
            // Another gear while the hand still holds the lever.
            Some(Act::Shift(_)) if act.shift() && self.elapsed < 0.591 => {
                if self.elapsed > 0.308 { (self.was, self.elapsed) = (self.lean, 0.308) }
                self.now = Some(act);
                return;
            }
            _ => {}
        }
        // Gears come before the radio.
        if act.shift() || !self.next.is_some_and(Act::shift) { self.next = Some(act) }
    }
    /// The player turned the radio up or off.
    pub fn radio(&mut self, level: f32) { self.request(Act::Volume(level)) }

    pub fn update(&mut self, s: &Asked, e: &mut Switchgear) -> Figure {
        let dt = s.dt.clamp(0., 0.095);
        if s.gear != self.gear {
            self.request(Act::Shift(s.gear));
            self.gear = s.gear;
        }
        // The wheel springs back slightly faster than hands turn it.
        let mut angle = self.column;
        if dt > 0. {
            let back = s.wheel * angle <= 0. || s.wheel.abs() < angle.abs();
            let step = if back { 10.45 } else { 7.45 } * dt;
            angle += (s.wheel - angle).clamp(-step, step);
        }
        let delta = angle - self.column;
        self.column = angle;
        self.brake_hold = if s.handbrake { 0.31 } else { (self.brake_hold - dt).max(0.) };
        let urgent = s.horn || e.operating() || s.handbrake || s.shifting || s.busy || s.gear < 0 || self.now.is_some() || self.brake > 0.001
            || (s.braking && s.speed.abs() > 1.) || delta.abs() > dt * 1.4;
        let busy = self.push > 0.001 || self.held > 0. || self.next.is_some() || angle.abs() > 0.31;
        self.smoking.update(dt, s.speed, s.steer, urgent, busy);
        let smoking = self.smoking.away();
        if s.horn { self.held = self.held.max(if self.push < 0.8 { self.left.horn_time() + 0.09 } else { 0.095 }) }
        // One hand at a time leaves the rim.
        let (wait_right, wait_left) = (self.right.busy(), self.left.busy() || smoking);
        self.brake = (self.brake + if self.brake_hold > 0. { 3.58 } else { -3.19 } * dt).clamp(0., 1.);
        self.handbrake = 0.336 * smooth(self.brake, 0.618, 1.);
        e.update(dt, s.steer, s.speed, s.high, wait_right || smoking || self.push > 0.045 || self.held > 0.);
        let free = !wait_right && !smoking && e.reach < 0.06;
        if !s.horn && free { self.held = (self.held - dt).max(0.) }
        if self.push == 0. { self.stroke = self.left.horn_time() }
        self.push = (self.push + dt * if self.held > 0. && free { 1. / self.stroke } else { -3.02 }).clamp(0., 1.);
        let goal = if wait_left || self.now.is_some() { 0. } else { self.brake };
        self.brake_reach += (goal - self.brake_reach).clamp(-3.26 * dt, 3.58 * dt);
        let left_busy = smoking || self.push > 0. || e.reach > 0.01;
        let right_busy = self.now.is_some() || self.brake_reach > 0.1;
        let (left_queued, right_queued) = (left_busy || self.held > 0. || e.operating(), right_busy || self.brake > 0.);
        self.left.steer(dt, delta, angle, left_busy && !wait_right, !right_queued && !wait_right, right_queued);
        let can = !left_queued && !self.left.busy();
        self.right.steer(dt, delta, angle, right_busy && !wait_left, can, left_queued);
        self.left.switch(e);
        self.left.press(self.push);
        smoke(&mut self.left, &self.grips, self.smoking.now, s.cabin);
        if self.brake_reach > 0. {
            self.pull_brake();
        } else if let Some(act) = self.now.filter(|_| !wait_left || self.elapsed > 0.) {
            self.handle(act, dt);
        }
        (self.left.joint.draw, self.left.joint.flick) = (self.smoking.now[0], self.smoking.now[1]);
        let arms = [self.left.arm(s.cabin, dt), self.right.arm(s.cabin, dt)];
        let hand = self.left.hand;
        let (at, axis) = held(&self.grips, &hand);
        let axis = hand.turn * axis;
        let cigarette = (hand.at + hand.turn * at - axis * setback(self.smoking.now[0]), Quat::from_rotation_arc(Vec3::Y, axis));
        Figure { hands: [hand, self.right.hand], arms, cigarette }
    }
    fn pull_brake(&mut self) {
        let d = smooth(self.brake_reach, 0.123, 0.917);
        let open = self.right.release(self.brake_reach, 1.);
        let goal = BRAKE + Quat::from_rotation_x(self.handbrake) * Vec3::new(0., 0.054, -0.189) + Vec3::Y * 0.016;
        let h = &mut self.right.hand;
        h.at = h.at.lerp(goal, d) + Vec3::new(0., 0.025, 0.07) * arch(d);
        h.turn = h.turn.slerp(Quat::from_rotation_z(1.58), d);
        self.right.shape(open * (1. - d * d), d * d, 0., 0.);
    }
    /// The right hand on the gear lever, or on the radio's left knob.
    fn handle(&mut self, act: Act, dt: f32) {
        self.elapsed += dt * if !act.shift() && self.next.is_some_and(Act::shift) { 1.21 } else { 1. };
        let t = self.elapsed;
        let (goal, face, reach, grip);
        match act {
            Act::Shift(gear) => {
                reach = smooth(t, 0., 0.315) * (1. - smooth(t, 0.593, 0.926));
                grip = smooth(t, 0.219, 0.315) * (1. - smooth(t, 0.53, 0.676));
                let (fore, bank) = gate(gear);
                self.lean.0 = self.was.0 * (1. - smooth(t, 0.292, 0.378)) + fore * smooth(t, 0.394, 0.507);
                self.lean.1 = mix(self.was.1, bank, smooth(t, 0.351, 0.442));
                self.lever = Quat::from_euler(EulerRot::XYZ, self.lean.0, 0., self.lean.1);
                goal = LEVER + self.lever * Vec3::new(0., 0.13, 0.041) + Vec3::Y * 0.007;
                face = Quat::from_rotation_z(1.28 - 0.19 * self.lean.0);
            }
            Act::Volume(_) => {
                reach = smooth(t, 0., 0.382) * (1. - smooth(t, 0.892, 1.338));
                grip = smooth(t, 0.277, 0.391) * (1. - smooth(t, 0.84, 0.961));
                let [from, to, begin, end] = self.knob;
                let twist = smooth(t, begin, end);
                self.volume = mix(from, to, twist);
                face = Quat::from_rotation_y(-0.55) * Quat::from_rotation_z(1.47 + (to - from).clamp(-0.71, 0.71) * (twist - 0.5));
                goal = VOLUME + Vec3::Z * 0.019 - face * Vec3::new(-0.018, 0.065, -0.06);
            }
        }
        let open = self.right.release(reach, 1.);
        // Speed comes and goes without a peak halfway.
        let u = ((reach - 0.13) / 0.87).clamp(0., 1.);
        let (a, k) = (0.155, 1. / (1. - 0.155));
        let reach = if u < a { u * u * k / (2. * a) } else if u > 1. - a { 1. - (1. - u).powi(2) * k / (2. * a) } else { (u - a * 0.5) * k };
        let lift = arch(reach);
        let h = &mut self.right.hand;
        // Between the right knee and the lever on the way to the radio.
        h.at = h.at.lerp(goal, reach)
            + if act.shift() { Vec3::new(0.047, 0.043, 0.109) } else { Vec3::new(mix(0.055, -0.01, smooth(reach, 0.32, 0.96)), 0.078, 0.065) } * lift;
        h.turn = h.turn.slerp(face, reach);
        let (stick, dial) = if act.shift() { (grip, 0.) } else { (0., grip) };
        self.right.shape((open - grip).max(0.), stick, dial, 0.);
        if t >= if act.shift() { 0.94 } else { 1.37 } {
            self.now = None;
            if let Some(next) = self.next.take() { self.begin(next) }
        }
    }
}
fn knob(level: f32) -> f32 { if level == 0. { 0. } else { -(0.61 + level * 3.1) } }
