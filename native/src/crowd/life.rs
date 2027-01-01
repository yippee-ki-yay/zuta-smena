//! What of a person lasts from one picture to the next: where the feet stand,
//! where the weight rests, what head and eyes turn to, how a bag swings and
//! whether an umbrella is up. The simulation says where everyone goes; nothing
//! here changes that by more than a few centimetres.
use super::pose::{self, ANKLE, BONES, CHEST, HEAD, Pose, smooth};
use bevy::{math::{Affine3A, Quat, Vec2, Vec3, Vec3Swizzles}, platform::collections::HashMap};
use std::f32::consts::{PI, TAU};
use zuta_sim::{
    Collider, Shape,
    figure::{Activity, Figure, Habit, Hold},
    look::Fabric,
    town::Town,
};

/// The same number between 0 and 1 for the same person and question.
pub fn chance(seed: f32, n: f32) -> f32 {
    let v = ((seed % 977.) * 12.9898 + n * 78.233).sin() * 43758.547;
    v - v.floor()
}
/// Wanders between -1 and 1: stays a while, then moves over within `share` of `period`.
fn drift(clock: f64, seed: f32, n: f32, period: f32, share: f32) -> f32 {
    let t = clock / period as f64 + chance(seed, n) as f64 * 7.;
    let (i, f) = (t.floor(), t.fract() as f32);
    let at = |k: f64| chance(seed, n + 1. + (k % 512.) as f32 * 1.37) * 2. - 1.;
    at(i - 1.) + (at(i) - at(i - 1.)) * smooth(0., share, f)
}
/// The shorter way round.
pub fn turn(a: f32, b: f32) -> f32 { (b - a + PI).rem_euclid(TAU) - PI }
/// A spring without overshoot, exact for any step.
fn spring(x: &mut f32, v: &mut f32, goal: f32, rate: f32, dt: f32) {
    let (d, fall) = (*x - goal, (-rate * dt).exp());
    let t = (*v + rate * d) * dt;
    *v = (*v - rate * t) * fall;
    *x = goal + (d + t) * fall;
}
fn ahead(yaw: f32) -> Vec2 { Vec2::new(yaw.sin(), -yaw.cos()) }
fn right(yaw: f32) -> Vec2 { Vec2::new(yaw.cos(), yaw.sin()) }
fn over(p: Vec2, y: f32) -> Vec3 { Vec3::new(p.x, y, p.y) }

/// How this person moves, all from their looks.
#[derive(Clone, Copy, Default, Debug)]
pub struct Manner {
    pub seed: f32, pub scale: f32, pub elder: f32,
    /// How far the arms swing, and how much further the left one.
    pub swing: f32, pub uneven: f32,
    pub sway: f32, pub stoop: f32,
    /// Metres of a full cycle at an easy walk.
    stride: f32,
    /// Half the distance between standing feet, one ahead of the other, toes out.
    wide: f32, split: f32, splay: f32,
}
impl Manner {
    fn of(a: &Figure) -> Self {
        let l = &*a.look;
        let (seed, scale, elder) = (l.seed as f32, l.scale as f32, l.elder as u8 as f32);
        let r = |n| chance(seed, n);
        Self {
            seed, scale, elder,
            swing: (0.20 + 0.24 * r(20.)) * (1. - 0.45 * elder),
            uneven: 0.3 * (r(21.) - 0.5),
            sway: (if l.female { 1.15 } else { 0.9 }) * (0.8 + 0.4 * r(22.)),
            stoop: elder * (0.07 + 0.12 * r(23.)) + 0.05 * (r(24.) - 0.4),
            stride: l.stride as f32 * (0.96 + 0.1 * r(25.)) * (1. - 0.15 * elder),
            wide: (if l.female { 0.082 } else { 0.105 }) + 0.05 * r(26.) * r(27.),
            split: 0.12 * (r(28.) - 0.5),
            splay: 0.08 + 0.14 * r(29.),
        }
    }
    /// Metres of a cycle at this speed: longer and quicker steps, both.
    fn cycle(&self, speed: f32) -> f32 { self.stride * (speed / 1.28).sqrt().clamp(0.45, 1.5) }
}

/// A foot on the ground stays where it is. Only a foot in the air moves.
#[derive(Clone, Copy, Default, Debug)]
pub struct Foot {
    /// The ground under the ankle, in the world.
    pub at: Vec3,
    pub yaw: f32,
    /// Toes up or, below zero, the heel.
    pub pitch: f32,
    pub lift: f32,
    /// How far through the air, or below zero on the ground.
    pub air: f32,
    from: Vec3, from_yaw: f32, span: f32,
}
/// Something to do with idle hands while standing about.
#[derive(Clone, Copy, PartialEq, Eq, Default, Debug)]
pub enum Idle { #[default] None, Cross, Watch, Hips, Hair }

/// What a face does, for the shader.
#[derive(Clone, Copy, Default, Debug)]
pub struct Face { pub mouth: f32, pub blink: f32, /** To the left and up, radians. */ pub gaze: Vec2 }

#[derive(Clone, Default)]
pub struct Life {
    seen: u64,
    pub dt: f32,
    pub manner: Manner,
    /// Where the simulation had them, and how fast they went there.
    was: Vec3, way: Vec2,
    /// From there to where they are drawn: a sudden stop or kerb is taken up here.
    off: Vec3, slip: Vec3,
    pub yaw: f32, spin: f32,
    pub speed: f32, pub gain: f32,
    /// 0 standing, 1 in full stride.
    pub amp: f32,
    pub phase: f32,
    walking: bool,
    pub feet: [Foot; 2],
    pub hip: f32,
    /// Seconds since the last step.
    still: f32,
    pub head: f32, head_spin: f32,
    pub face: Face,
    pub idle: (Idle, f32),
    /// 1 fully in the rain without cover: shoulders up, chin down.
    pub huddle: f32,
    pub shelter: Shelter,
    /// The side of the hand for an umbrella.
    pub side: f32,
    /// How long it has rained on them, or not.
    spell: f32, raining: bool,
    /// The arm with the umbrella is up, and the umbrella is open.
    pub raise: f32, pub open: f32,
    pub hood: f32,
    /// Which way the shaft leans, in the world, and how much higher it is held.
    pub tilt: Vec2, pub higher: f32,
    push: Vec2, want_higher: f32,
    /// A bag: its middle, its speed, and where the hand was.
    bag: [Vec3; 3], bag_known: bool,
    pub place: Vec3,
}
#[derive(Clone, Copy, PartialEq, Eq, Default, Debug)]
pub enum Shelter { #[default] Nothing, Umbrella, Hood }

/// What goes on around everybody.
#[derive(Clone, Copy, Default)]
pub struct Around { pub clock: f64, pub rain: f32, /** Where the taxi is. */ pub taxi: Option<Vec3> }

/// Where the umbrella's canopy is above the hand, and how far it reaches.
pub const CANOPY: f32 = 0.85;
pub const REACH: f32 = 0.53;
/// How far forward of the body a foot lands, as a share of the ground it then holds.
const FRONT: f32 = 0.42;
fn hold_share(speed: f32, elder: f32) -> f32 { 0.62 + 0.05 * elder - 0.24 * smooth(1.7, 3., speed) }

/// Which hand an umbrella goes in: the one without a phone, a cup or a bag.
pub fn umbrella_side(a: &Figure) -> f32 {
    if matches!(a.look.habit, Habit::Call | Habit::Text | Habit::Photo | Habit::Strap) { -1. } else { 1. }
}

impl Life {
    fn begin(&mut self, a: &Figure, now: &Around) {
        let m = Manner::of(a);
        *self = Life { manner: m, yaw: a.heading as f32, head: a.head_turn as f32, hip: 0.92, ..Default::default() };
        let root = Vec3::new(a.x as f32, a.y as f32, a.z as f32);
        self.was = root;
        self.place = root;
        self.speed = if a.fall.is_some() || a.dodge.is_some() { 0. } else { a.pace as f32 };
        self.way = ahead(self.yaw) * self.speed;
        self.walking = self.speed > 0.25;
        self.amp = (self.speed / 1.1).clamp(0., 1.);
        self.phase = a.phase.fract() as f32;
        self.still = if self.walking { 0. } else { 9. };
        let hold = hold_share(self.speed, m.elder);
        for k in 0..2 {
            let side = k as f32 * 2. - 1.;
            let f = (self.phase + 0.5 * k as f32).fract();
            self.feet[k] = Foot { at: self.rest(a, root, side), yaw: self.yaw + side * m.splay, air: -1., ..Default::default() };
            if self.walking {
                let l = m.cycle(self.speed);
                let on = |s: f32| ground(a, root, root.xz() + ahead(self.yaw) * s + right(self.yaw) * side * 0.062 * m.scale);
                let foot = &mut self.feet[k];
                foot.yaw = self.yaw + side * 0.07;
                if f < hold { foot.at = on((FRONT * hold - f) * l) }
                else {
                    foot.from = on((FRONT * hold - f) * l);
                    foot.from_yaw = foot.yaw;
                    foot.span = 1. - hold;
                    foot.air = (f - hold) / foot.span;
                }
            }
        }
        let r = chance(m.seed, 41.);
        let hooded = a.look.colors[Fabric::Hoodie as usize * 4 + 3] > 0.;
        self.side = umbrella_side(a);
        self.shelter = if a.delivery.is_some() { Shelter::Nothing } else if hooded && r < 0.75 { Shelter::Hood }
            else if r < 0.58 + 0.25 * m.elder { Shelter::Umbrella } else { Shelter::Nothing };
        // Whoever comes into view has been out in it for a while.
        self.raining = now.rain > 0.25;
        self.spell = 99.;
        if self.raining {
            match self.shelter { Shelter::Umbrella => (self.raise, self.open) = (1., 1.), Shelter::Hood => self.hood = 1., _ => self.huddle = 1. }
        }
    }
    /// Where a foot belongs while standing.
    fn rest(&self, a: &Figure, root: Vec3, side: f32) -> Vec3 {
        let m = &self.manner;
        ground(a, root, root.xz() + (right(self.yaw) * side * m.wide + ahead(self.yaw) * (side * m.split + 0.02)) * m.scale)
    }

    fn step(&mut self, a: &Figure, now: &Around, dt: f32) {
        let sim = Vec3::new(a.x as f32, a.y as f32, a.z as f32);
        let off_feet = a.fall.is_some() || a.delivery.is_some();
        if sim.distance(self.was) > 1.5 || self.manner.seed != a.look.seed as f32 { self.begin(a, now) }
        self.dt = dt;
        if dt > 0. {
            // ---- where they are ----
            // A change of speed within one frame becomes a push that a spring
            // takes up again, and so does a kerb. Steady walking has no lag.
            let gone = sim - self.was;
            let mut way = gone.xz() / dt;
            let limit = if a.dodge.is_some() { 9. } else { 4. };
            if way.length() > limit {
                // Put somewhere else, not walked.
                let real = way.clamp_length_max(a.pace as f32);
                self.off -= over((way - real) * dt, 0.);
                way = real;
            }
            self.slip += over(self.way - way, 0.);
            if (gone.y - a.slope as f32 * gone.xz().length()).abs() > 0.035 { self.off.y -= gone.y }
            self.way = way;
            self.was = sim;
            for (k, rate) in [(0, 7.), (1, 9.), (2, 7.)] { spring(&mut self.off[k], &mut self.slip[k], 0., rate, dt) }
            self.off = self.off.clamp_length_max(0.45);
            if off_feet { (self.off, self.slip) = default() }
            let quick = a.dodge.is_some() || a.alarm > 0.9;
            let goal = self.yaw + turn(self.yaw, a.heading as f32);
            spring(&mut self.yaw, &mut self.spin, goal, if quick { 18. } else if self.walking { 9. } else { 5.5 }, dt);
        }
        let root = sim + self.off;
        let moved = self.way + self.slip.xz();
        let speed = if a.dodge.is_some() || off_feet { 0. } else { moved.length() };
        if dt > 0. {
            self.gain += ((speed - self.speed) / dt - self.gain).clamp(-60., 60.) * (1. - (-9. * dt).exp());
            self.gain = self.gain.clamp(-5., 5.);
        }
        self.speed = speed;
        self.place = root;
        self.amp += ((speed / 1.1).clamp(0., 1.) - self.amp) * (1. - (-9. * dt).exp());
        if off_feet { self.still = 0.; self.walking = false; self.feet = [-1., 1f32].map(|s| Foot { at: self.rest(a, root, s), yaw: self.yaw, air: -1., ..Default::default() }) }
        else { self.walk(a, root, moved, dt) }
        self.look(a, root, now, dt);
        self.weather(a, now, dt);
    }

    fn walk(&mut self, a: &Figure, root: Vec3, moved: Vec2, dt: f32) {
        let (m, speed) = (self.manner, self.speed);
        let hold = hold_share(speed, m.elder);
        let fast = ahead(self.yaw);
        let way = moved.normalize_or(fast);
        if !self.walking && speed > 0.22 {
            // The foot further back goes first, the other one is under the body.
            self.walking = true;
            let behind = |k: usize| (self.feet[k].at - root).xz().dot(way) + if self.feet[k].air >= 0. { -9. } else { 0. };
            let k = (behind(1) < behind(0)) as usize;
            self.phase = (hold + 0.1 - 0.5 * k as f32).rem_euclid(1.);
            if self.feet[k].air < 0. { self.feet[k].leave(0.9 - hold) }
        } else if self.walking && speed < 0.16 { self.walking = false }
        self.still = if self.walking { 0. } else { self.still + dt };
        let cycle = m.cycle(speed);
        let step = if self.walking { speed * dt / cycle } else { 0. };
        self.phase = (self.phase + step).fract();
        let toes = (speed / 1.1).clamp(0., 1.) * (1. - 0.3 * m.elder);
        for k in 0..2 {
            let side = k as f32 * 2. - 1.;
            let other = self.feet[1 - k];
            let rest = self.rest(a, root, side);
            let f = (self.phase + 0.5 * k as f32).fract();
            let foot = &mut self.feet[k];
            let mut pitch = 0.;
            if self.walking {
                let far = (foot.at - root).xz().length() > 0.56 * m.scale.max(0.9) * (1. + 0.4 * smooth(1.7, 3., speed));
                if foot.air < 0. && (f >= hold && f < hold + 0.28 || far && other.air < 0.) {
                    foot.leave(if f >= hold { (1. - f).max(0.22) } else { 0.36 });
                }
                if foot.air >= 0. {
                    foot.air += step / foot.span.max(0.1);
                    let left = (1. - foot.air).max(0.) * foot.span;
                    let to = root.xz() + way * (left + FRONT * hold) * cycle + right(self.yaw) * side * 0.062 * m.scale;
                    foot.fly(ground(a, root, to), self.yaw + side * 0.07, 0.03 + 0.05 * toes * (1. - 0.4 * m.elder) + 0.1 * smooth(1.8, 3.2, speed));
                    pitch = toes * (-0.62 * (1. - smooth(0., 0.55, foot.air)) + 0.25 * smooth(0.55, 0.97, foot.air));
                } else {
                    let t = f / hold;
                    pitch = if f < hold { toes * (0.25 * (1. - smooth(0., 0.17, t)) - 0.62 * smooth(0.56, 1., t)) } else { 0.25 * toes };
                }
            } else if foot.air >= 0. {
                foot.air += dt / 0.36;
                foot.fly(rest, self.yaw + side * m.splay, 0.035);
            } else {
                // Shuffle round when the body has turned away over the feet.
                let wrong = (foot.at - rest).xz().length() + 0.24 * turn(foot.yaw, self.yaw + side * m.splay).abs();
                let allowed = if self.still > 0.5 && self.spin.abs() < 0.2 { 0.05 } else { 0.10 };
                if wrong > allowed && other.air < 0. { foot.leave(0.36) }
            }
            foot.pitch += (pitch - foot.pitch).clamp(-13. * dt, 13. * dt);
        }
    }

    fn look(&mut self, a: &Figure, root: Vec3, now: &Around, dt: f32) {
        let (m, clock) = (self.manner, now.clock);
        // The simulation turns the head from where it thinks the body faces.
        let mut want = turn(self.yaw, a.heading as f32 + a.head_turn as f32);
        let busy = a.activity.is_some_and(|s| matches!(s.right.hold, Hold::Text | Hold::Photo) && s.right.weight > 0.4);
        let mut up = 0.;
        if let Some(t) = now.taxi && !busy && a.delivery.is_none() && a.fall.is_none() {
            // A taxi close by is worth a look now and then.
            let to = t + Vec3::Y * 1.1 - root;
            let d = to.xz().length();
            let bearing = turn(self.yaw, to.x.atan2(-to.z));
            let t = clock / 7.3 + chance(m.seed, 30.) as f64 * 9.;
            let keen = chance(m.seed, 31. + (t.floor() % 512.) as f32) < 0.55 && t.fract() < 0.1 + 0.2 * chance(m.seed, 32.) as f64;
            if keen && d > 1.5 && d < 15. && bearing.abs() < 1.35 {
                want = bearing;
                up = ((to.y - 1.6 * m.scale) / d).atan();
            }
        }
        let want = want.clamp(-1.3, 1.3);
        if dt > 0. { spring(&mut self.head, &mut self.head_spin, want.clamp(-1.09, 1.09) * 0.92, 9.5, dt) }
        // The eyes get there first, and never rest on one point for long.
        let dart = Vec2::new(drift(clock, m.seed, 50., 1.3, 0.04), drift(clock, m.seed, 90., 1.9, 0.04));
        let mut gaze = Vec2::new(-(want - self.head), up) + dart * Vec2::new(0.13, 0.05);
        if busy { gaze = Vec2::new(0.05 * drift(clock, m.seed, 130., 0.5, 0.2), -0.24) }
        let gaze = gaze.clamp(Vec2::new(-0.5, -0.3), Vec2::new(0.5, 0.25));
        self.face.gaze += (gaze - self.face.gaze) * (1. - (-28. * dt).exp());
        let every = 2.7 + 2.9 * chance(m.seed, 33.);
        let t = clock / every as f64 + chance(m.seed, 34.) as f64;
        let since = ((t.fract() as f32) - 0.7 * chance(m.seed, 35. + (t.floor() % 512.) as f32)) * every;
        self.face.blink = smooth(0., 0.06, since) * (1. - smooth(0.09, 0.2, since));
        if a.fall.is_some_and(|f| f.up < 0.2) { self.face.blink = 1. }
        self.face.mouth = a.activity.map_or(0., |s| s.speech as f32);
        if a.alarm > 0.5 { self.face.mouth = self.face.mouth.max(0.6 * smooth(0.5, 0.9, a.alarm as f32)) }
    }

    fn weather(&mut self, a: &Figure, now: &Around, dt: f32) {
        let m = self.manner;
        let rain = now.rain > 0.25;
        if rain != self.raining { (self.raining, self.spell) = (rain, 0.) }
        self.spell += dt;
        let upright = a.fall.is_none() && a.dodge.is_none() && a.delivery.is_none();
        // Some notice the first drops, some wait and see.
        let wet = if self.spell > 0.4 + if rain { 5. } else { 9. } * chance(m.seed, 42.) { rain } else { !rain };
        let reach = |v: &mut f32, on: bool, up: f32, down: f32| *v = if on { (*v + dt * up).min(1.) } else { (*v - dt * down).max(0.) };
        let up = wet && self.shelter == Shelter::Umbrella && upright;
        let (raise, open) = (self.raise, self.open);
        reach(&mut self.open, up && raise > 0.85, 1.9, if upright { 1.6 } else { 9. });
        reach(&mut self.raise, up || open > 0.05 && upright, 1.5, if upright { 1.4 } else { 9. });
        reach(&mut self.hood, wet && self.shelter == Shelter::Hood && a.fall.is_none(), 1.1, 1.1);
        reach(&mut self.huddle, wet && self.shelter == Shelter::Nothing && a.delivery.is_none() && upright, 0.9, 0.7);

        // Idle hands, when the simulation has nothing for them.
        let free = a.activity.is_some_and(|s| [s.right, s.left].iter().all(|h| h.hold == Hold::Free || h.weight < 0.01));
        let t = now.clock / 8.5 + chance(m.seed, 60.) as f64 * 5.;
        let (f, r) = (t.fract() as f32, chance(m.seed, 61. + (t.floor() % 512.) as f32));
        let band = a.look.colors[Fabric::Band as usize * 4 + 3] > 0.;
        let want = if !free || self.still < 1.2 || !upright || a.alarm > 0.2 || self.raise > 0. || f < 0.08 { Idle::None }
            else if r < 0.28 && f < 0.88 { Idle::Cross }
            else if r < 0.45 && f < 0.36 && band { Idle::Watch }
            else if r < 0.62 && f < 0.8 { Idle::Hips }
            else if r < 0.70 && f < 0.26 { Idle::Hair } else { Idle::None };
        let hurry = if self.walking { 2. } else { 1. };
        if self.idle.0 != want {
            reach(&mut self.idle.1, false, 0., 2.1 * hurry);
            if self.idle.1 == 0. { self.idle.0 = want }
        } else if want != Idle::None { reach(&mut self.idle.1, true, 1.7, 0.) }

        // The shaft leans a little into the walk, and away from what is near.
        let lean = self.way * 0.06 + self.push;
        let goal = lean.clamp_length_max(0.36);
        self.tilt += (goal - self.tilt) * (1. - (-4. * dt).exp());
        self.higher += (self.want_higher - self.higher) * (1. - (-3.5 * dt).exp());
    }
}
impl Foot {
    fn leave(&mut self, span: f32) { (self.from, self.from_yaw, self.span, self.air) = (self.at, self.yaw, span, 0.) }
    fn fly(&mut self, to: Vec3, yaw: f32, lift: f32) {
        if self.air >= 1. {
            (self.at, self.yaw, self.lift, self.air) = (to, yaw, 0., -1.);
            return;
        }
        let t = smooth(0., 0.98, self.air);
        self.at = self.from.lerp(to, t);
        // Up a kerb first, down from one last.
        let climb = if to.y > self.from.y { smooth(0., 0.55, self.air) } else { smooth(0.45, 1., self.air) };
        self.at.y = self.from.y + (to.y - self.from.y) * climb;
        self.yaw = self.from_yaw + turn(self.from_yaw, yaw) * t;
        self.lift = lift * (PI * self.air).sin();
    }
}
fn ground(a: &Figure, root: Vec3, p: Vec2) -> Vec3 {
    over(p, a.y as f32 + a.slope as f32 * (p - root.xz()).dot(ahead(a.heading as f32)))
}

/// Where an ankle is and how the foot is turned, in the frame of a body with
/// this place, heading and scale: over the heel or the toes, whichever is down.
pub fn ankle(l: &Life, k: usize, scale: Vec3, slope: f32) -> (Vec3, Quat) {
    let f = &l.feet[k];
    let at = Quat::from_rotation_y(l.yaw) * (f.at - l.place) / scale;
    let heel = if f.pitch > 0. { 0.07 } else { -0.175 };
    let flat = Quat::from_rotation_y(-turn(l.yaw, f.yaw));
    let roll = Quat::from_rotation_x(f.pitch);
    let pivot = Vec3::new(0., 0., heel);
    let arm = pivot + roll * (Vec3::Y * ANKLE - pivot);
    (at + flat * arm + Vec3::Y * f.lift / scale.y, flat * Quat::from_rotation_x(f.pitch + slope))
}

/// Something in a hand or on a head, drawn by `carried.rs`.
#[derive(Clone, Copy, Debug)]
pub struct Item {
    pub who: u64, pub what: What, pub at: Affine3A, pub open: f32,
    pub seed: f32, pub color: [f32; 3], pub away: f32,
}
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub enum What { Umbrella, Bag, Hood }
/// What the wardrobe has to leave out, because it is drawn apart.
#[derive(Clone, Copy, Default)]
pub struct Apart { pub bag: bool, pub hood: bool }

/// Everybody who can be seen.
#[derive(bevy::prelude::Resource, Default)]
pub struct Lives {
    all: HashMap<u64, Life>,
    frame: u64, clock: f64,
    pub dt: f32,
    pub items: Vec<Item>,
    /// Canopies and bare heads: whose, where, how wide, and whether open.
    crowns: Vec<(u64, Vec3, f32, bool)>,
    near: Vec<Collider>,
}
/// Metres to where a bag hangs and swings by itself. Further off it is part of the body.
const SWINGS: f32 = 34.;
impl Lives {
    pub fn begin(&mut self, clock: f64) {
        self.dt = if self.frame == 0 { 0. } else { (clock - self.clock).clamp(0., 0.1) as f32 };
        (self.clock, self.frame) = (clock, self.frame + 1);
        self.items.clear();
        self.crowns.clear();
        let now = self.frame;
        self.all.retain(|_, l| l.seen + 1 >= now);
    }
    pub fn pose(&mut self, a: &Figure, now: &Around) -> Pose {
        let (frame, dt) = (self.frame, self.dt);
        let l = self.all.entry(a.id).or_default();
        if l.seen + 1 != frame || l.seen == 0 { l.begin(a, now); }
        l.seen = frame;
        l.step(a, now, dt);
        pose::pose(a, now.clock, l)
    }
    /// Hang everything on the finished pose. `place` is that of the body.
    pub fn carry(&mut self, a: &Figure, how: &Pose, place: Affine3A, away: f32, town: Option<&dyn Town>) -> Apart {
        let mut out = Apart::default();
        let Some(l) = self.all.get_mut(&a.id) else { return out };
        let (m, dt, frame) = (l.manner, self.dt, self.frame);
        let color = |f: Fabric| { let c = &a.look.colors[f as usize * 4..]; [c[0], c[1], c[2]] };
        let mut item = |what, at, open, color| self.items.push(Item { who: a.id, what, at, open, seed: m.seed, color, away });
        if a.delivery.is_some() { return out }
        let hand = |s: f32| (place * how.bones[if s < 0. { pose::L_BICEP } else { pose::R_BICEP } + 1])
            .transform_point3(Vec3::new(s * (pose::arm_x(a.look.female) - 0.028), 0.764, -0.066));
        let head = (place * how.bones[HEAD]).transform_point3(Vec3::new(0., 1.79, 0.));
        if l.raise > 0.25 {
            let grip = hand(l.side);
            let up = shaft(l);
            let q = Quat::from_rotation_arc(Vec3::Y, up) * Quat::from_rotation_y(-l.yaw);
            item(What::Umbrella, Affine3A::from_rotation_translation(q, grip), l.open, color(Fabric::Top));
            if l.open > 0.3 { self.crowns.push((a.id, grip + up * CANOPY, REACH, true)) }
        }
        if l.open <= 0.3 { self.crowns.push((a.id, head, 0.15, false)) }
        if l.hood > 0. && a.look.colors[Fabric::Hoodie as usize * 4 + 3] > 0. {
            out.hood = l.hood > 0.35;
            if out.hood && away < 60. {
                // It turns half as far as the head, or the cloth would wring.
                let (b, c) = (place * how.bones[HEAD], place * how.bones[CHEST]);
                let neck = Vec3::new(0., 1.518, -0.014);
                let q = c.to_scale_rotation_translation().1.slerp(b.to_scale_rotation_translation().1, 0.8);
                let at = Affine3A::from_scale_rotation_translation(Vec3::splat(m.scale), q, b.transform_point3(neck));
                item(What::Hood, at, smooth(0.35, 1., l.hood), color(Fabric::Hoodie));
            }
        }
        if a.look.habit == Habit::Bag && a.fall.is_none() && away < SWINGS {
            out.bag = true;
            let grip = hand(-1.);
            const HANG: f32 = 0.33;
            let [bob, speed, held] = &mut l.bag;
            if !l.bag_known || bob.distance(grip) > 1. { (*bob, *speed, *held, l.bag_known) = (grip - Vec3::Y * HANG, l.slip + over(l.way, 0.), grip, true) }
            let pull = if dt > 0. { ((grip - *held) / dt).clamp_length_max(9.) } else { Vec3::ZERO };
            let from = *held;
            *held = grip;
            for k in [0.5, 1.] {
                let grip = from.lerp(grip, k);
                let dt = dt * 0.5;
                if dt <= 0. { break }
                *speed = pull + (*speed - Vec3::Y * 9.81 * dt - pull) * (-2.6 * dt).exp();
                let mut to = *bob + *speed * dt;
                // The leg beside it, and the strength of two paper handles.
                let way = (to - grip).normalize_or(Vec3::NEG_Y);
                let flat = way.xz().clamp_length_max(0.5);
                to = grip + over(flat, -(1. - flat.length_squared()).sqrt()) * HANG;
                *speed = (to - *bob) / dt;
                *bob = to;
            }
            let down = (*bob - grip).normalize_or(Vec3::NEG_Y);
            let q = Quat::from_rotation_arc(Vec3::NEG_Y, down) * Quat::from_rotation_y(-l.yaw);
            item(What::Bag, Affine3A::from_rotation_translation(q, grip), 1., color(Fabric::Shopper));
        } else { l.bag_known = false }

        // Walls do not move: now and then is often enough.
        if l.open > 0. && away < 60. && (frame + a.id).is_multiple_of(6) && let Some(town) = town {
            l.push = Vec2::ZERO;
            let at = l.place + Vec3::Y * 1.9 * m.scale;
            self.near.clear();
            town.obstacles(at.x as f64, at.z as f64, 1.4, &mut self.near);
            for c in &self.near {
                if c.y as f32 > at.y + 0.1 || ((c.y + c.height) as f32) < at.y - 0.2 { continue }
                let (d, n) = gap(&c.shape, at.xz());
                let short = REACH + 0.05 - d;
                if short > 0. { l.push += n * short / CANOPY }
            }
            l.push = l.push.clamp_length_max(0.34);
        }
        out
    }
    /// Umbrellas that meet pass one above the other, and above bare heads.
    pub fn part(&mut self) {
        let crowns = std::mem::take(&mut self.crowns);
        for &(id, at, r, _) in crowns.iter().filter(|c| c.3) {
            let mut higher = 0f32;
            let mut aside = Vec2::ZERO;
            for &(other, to, r2, open2) in &crowns {
                let apart = (at - to).xz();
                let d = apart.length();
                if other == id || d > r + r2 + 0.15 || (at.y - to.y).abs() > 0.9 { continue }
                let near = smooth(r + r2 + 0.15, r + r2 - 0.1, d);
                if !open2 { higher = higher.max(near * (to.y + 0.06 - (at.y - 0.2)).clamp(0., 0.16)) }
                else if at.y > to.y || at.y == to.y && id > other { higher = higher.max(0.16 * near) }
                aside += apart.normalize_or_zero() * near * 0.08;
            }
            if let Some(l) = self.all.get_mut(&id) {
                l.want_higher = higher;
                l.push = (l.push * 0.9 + aside * 0.1).clamp_length_max(0.34);
            }
        }
        self.crowns = crowns;
    }
    /// The entries that follow the wardrobe in the buffer.
    pub fn facts(&self, id: u64, how: &Pose, screen: f32) -> [[f32; 4]; 3] {
        let Some(l) = self.all.get(&id) else { return default() };
        let f = how.face;
        let bent = |a: usize| (1. - how.bones[a].matrix3.y_axis.dot(how.bones[a + 1].matrix3.y_axis)).clamp(0., 1.);
        [
            [f.mouth, f.blink, f.gaze.x, f.gaze.y],
            [smooth(0.35, 1., l.hood), if l.open > 0.5 { 0. } else { 1. }, l.open, screen],
            [bent(pose::L_BICEP), bent(pose::R_BICEP), bent(pose::L_THIGH), bent(pose::R_THIGH)],
        ]
    }
    #[cfg(test)]
    pub fn of(&self, id: u64) -> Option<&Life> { self.all.get(&id) }
}
/// Which way the shaft points.
pub fn shaft(l: &Life) -> Vec3 {
    // The hand is beside the head and before it: the shaft leans over both.
    let t = l.tilt - right(l.yaw) * l.side * 0.11 - ahead(l.yaw) * 0.05;
    Vec3::new(t.x, 1., t.y).normalize()
}
/// From the face of something that stands still to a point, and the way out.
fn gap(s: &Shape, p: Vec2) -> (f32, Vec2) {
    match s {
        Shape::Wall { x1, z1, x2, z2, thickness } => {
            let (a, b) = (Vec2::new(*x1 as f32, *z1 as f32), Vec2::new(*x2 as f32, *z2 as f32));
            let t = ((p - a).dot(b - a) / (b - a).length_squared().max(1e-6)).clamp(0., 1.);
            let d = p - a.lerp(b, t);
            (d.length() - thickness.unwrap_or(0.) as f32 * 0.5, d.normalize_or_zero())
        }
        Shape::Pole { at, radius, .. } => {
            let d = p - Vec2::new(at.x as f32, at.z as f32);
            (d.length() - *radius as f32, d.normalize_or_zero())
        }
        Shape::Box { at, width, length, heading } => {
            let d = p - Vec2::new(at.x as f32, at.z as f32);
            let (u, v) = (right(*heading as f32), ahead(*heading as f32));
            let q = Vec2::new(d.dot(u), d.dot(v));
            let half = Vec2::new(*width as f32, *length as f32) * 0.5;
            let out = q - q.clamp(-half, half);
            (out.length(), (u * out.x + v * out.y).normalize_or_zero())
        }
    }
}
fn default<T: Default>() -> T { T::default() }
const _: () = assert!(BONES == 13);

/// A hand lifts out of its pocket and off its phone while it holds a shaft.
pub fn hands(a: &Figure, l: &Life) -> Option<Activity> {
    let mut s = a.activity?;
    if l.raise > 0. {
        let hand = if l.side > 0. { &mut s.right } else { &mut s.left };
        if hand.hold != Hold::Bag { hand.weight *= (1. - 2.5 * l.raise as f64).max(0.) }
        // Arms do not cross round an umbrella.
        for h in [&mut s.right, &mut s.left] { if h.hold == Hold::Cross { h.weight *= (1. - 2.5 * l.raise as f64).max(0.) } }
    }
    Some(s)
}
/// Where the weight is while standing: -1 on the left foot, 1 on the right.
pub fn weight(l: &Life, clock: f64) -> f32 { drift(clock, l.manner.seed, 10., 7.5 + 5. * chance(l.manner.seed, 11.), 0.2) }
