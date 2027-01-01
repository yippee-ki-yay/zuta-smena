//! Turns the wishes on the desk into samples, as the Web Audio graph in
//! src/audio/mix.ts does. Runs on the sound thread: it never waits for the
//! game and never allocates.
//!
//! Inside sounds go straight to the mix. Outside sounds pass a filter that
//! stands for the closed windows, the engine passes its intake.
use super::bank::{Bank, Reel, RPM};
use std::{f64::consts::{FRAC_PI_2, TAU}, sync::{Arc, Mutex}};

/// Frames in a block. The desk is read and filters are set once a block.
pub const FRAMES: usize = 64;
/// More one-shots than the ear asks for while the longest of them, breaking
/// glass, is still heard.
const AT_ONCE: usize = 64;
const MASTER: f64 = 0.89;

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Bus { Mix, Outside, Intake }
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Kind { Low, High, Band }

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Voice {
    pub level: f64,
    /// Speed of playback, 1 as recorded. Hertz for the squeal of the brakes.
    pub rate: f64,
    /// Middle or corner of its filter.
    pub hz: f64,
    /// -1 left, 1 right.
    pub pan: f64,
}

/// Sounds that never stop, only fade.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Bed { Idle, Low, Mid, High, Road, Rattle, Wind, Scrub, Pads, FrontSkid, RearSkid, Shoe1, Shoe2, City, Drops, Wash, Wiper, Breath }
pub const BEDS: usize = 18;

pub struct Track {
    pub reel: Reel,
    pub bus: Bus,
    /// Kind and Q, which is in decibels for a low or high pass, as in Web Audio.
    pub filter: Option<(Kind, f64)>,
    pub panned: bool,
    /// Where in the loop it begins, in seconds, so that no two beds that
    /// share a noise play the same part of it.
    pub start: f64,
    pub first: Voice,
    /// Seconds in which each value covers two thirds of the way to its goal.
    pub lag: Voice,
}
const LAG: Voice = Voice { level: 0.055, rate: 0.055, hz: 0.055, pan: 0.055 };
const FIRST: Voice = Voice { level: 0., rate: 1., hz: 0., pan: 0. };
const fn motor(reel: Reel, rpm: f64) -> Track {
    Track {
        reel, bus: Bus::Intake, filter: None, panned: false, start: 0.,
        first: Voice { rate: 880. / rpm, ..FIRST }, lag: Voice { level: 0.051, rate: 0.031, ..LAG },
    }
}
const fn noise(bus: Bus, kind: Kind, hz: f64, q: f64, start: f64) -> Track {
    Track { reel: Reel::Hiss, bus, filter: Some((kind, q)), panned: false, start, first: Voice { hz, ..FIRST }, lag: LAG }
}
const fn skid(start: f64) -> Track {
    Track {
        reel: Reel::Skid, bus: Bus::Outside, filter: None, panned: true, start,
        first: FIRST, lag: Voice { level: 0.043, rate: 0.052, pan: 0.066, ..LAG },
    }
}
const fn shoe(reel: Reel, hz: f64) -> Track {
    Track {
        reel, bus: Bus::Outside, filter: None, panned: false, start: 0.,
        first: Voice { rate: hz, ..FIRST }, lag: Voice { level: 0.03, rate: 0.05, ..LAG },
    }
}
/// In the order of `Bed`.
pub const TRACKS: [Track; BEDS] = [
    // All four start together. In step they blend, out of step they would beat.
    motor(Reel::Idle, RPM[0]), motor(Reel::Low, RPM[1]), motor(Reel::Mid, RPM[2]), motor(Reel::High, RPM[3]),
    noise(Bus::Mix, Kind::Band, 290., 0.45, 0.),
    noise(Bus::Mix, Kind::Band, 88., 0.83, 1.51),
    Track { lag: Voice { level: 0.16, ..LAG }, ..noise(Bus::Outside, Kind::Band, 1250., 0.68, 0.72) },
    Track { lag: Voice { level: 0.035, hz: 0.062, ..LAG }, ..noise(Bus::Mix, Kind::Band, 900., 1.12, 2.16) },
    Track { lag: Voice { level: 0.04, hz: 0.07, ..LAG }, ..noise(Bus::Outside, Kind::Band, 520., 0.8, 1.13) },
    // The texture lasts 2.31 s.
    skid(0.), skid(2.31 * 0.427),
    // A few hertz apart, which beats like a squeak.
    shoe(Reel::Shoe1, 1400.), shoe(Reel::Shoe2, 1413.),
    Track { reel: Reel::City, bus: Bus::Outside, filter: None, panned: false, start: 0., first: FIRST, lag: Voice { level: 0.22, ..LAG } },
    Track { reel: Reel::Shower, lag: Voice { level: 0.377, ..LAG }, ..noise(Bus::Mix, Kind::Low, 3480., 0.65, 0.) },
    Track {
        first: Voice { rate: 1.17, hz: 1730., ..FIRST }, lag: Voice { level: 0.355, ..LAG },
        ..noise(Bus::Outside, Kind::High, 1730., 0.65, 1.79)
    },
    Track {
        first: Voice { rate: 0.32, hz: 620., ..FIRST }, lag: Voice { level: 0.058, rate: 0.089, hz: 0.073, ..LAG },
        ..noise(Bus::Mix, Kind::Band, 620., 1.26, 0.42)
    },
    Track {
        panned: true, first: Voice { rate: 0.86, hz: 970., pan: -0.17, ..FIRST }, lag: Voice { level: 0.049, hz: 0.088, ..LAG },
        ..noise(Bus::Mix, Kind::Band, 970., 0.84, 1.61)
    },
];

/// A sound that plays once.
#[derive(Clone, Copy, Debug)]
pub struct Hit {
    pub reel: Reel,
    pub level: f64,
    pub rate: f64,
    pub pan: f64,
    /// Seconds.
    pub delay: f64,
}

/// Where every sustained sound should be heading.
#[derive(Clone, Copy)]
pub struct Goal {
    pub beds: [Voice; BEDS],
    pub intake_hz: f64,
    /// How loud the street is heard, and up to what frequency.
    pub outside: f64,
    pub outside_hz: f64,
}
/// Shared by the game and the sound thread.
pub struct Desk {
    pub goal: Goal,
    /// What has begun since the mixer last looked. Add with `play`.
    pub hits: Vec<Hit>,
}
impl Default for Desk {
    fn default() -> Self {
        let goal = Goal { beds: std::array::from_fn(|i| TRACKS[i].first), intake_hz: 1560., outside: 1., outside_hz: 15800. };
        Desk { goal, hits: Vec::with_capacity(AT_ONCE) }
    }
}
impl Desk {
    pub fn bed(&mut self, bed: Bed) -> &mut Voice { &mut self.goal.beds[bed as usize] }
    pub fn play(&mut self, hit: Hit) {
        // Nobody takes them away when the Mac has no sound device.
        if self.hits.len() < AT_ONCE { self.hits.push(hit) }
    }
}

/// The biquad of Web Audio, for two channels. It remembers what went in and
/// what came out, which stays true when the coefficients change on the way.
#[derive(Clone, Copy, Default)]
pub struct Filter { b: [f64; 3], a: [f64; 2], past: [[f64; 4]; 2] }
impl Filter {
    pub fn tune(&mut self, kind: Kind, hz: f64, q: f64, rate: f64) {
        let (s, c) = (TAU * hz / rate).sin_cos();
        let width = s / 2. / if kind == Kind::Band { q } else { 10f64.powf(q / 20.) };
        let b = match kind {
            Kind::Low => [(1. - c) / 2., 1. - c, (1. - c) / 2.],
            Kind::High => [(1. + c) / 2., -1. - c, (1. + c) / 2.],
            Kind::Band => [width, 0., -width],
        };
        self.b = b.map(|v| v / (1. + width));
        self.a = [-2. * c / (1. + width), (1. - width) / (1. + width)];
    }
    pub fn run(&mut self, side: usize, x: f64) -> f64 {
        let (b, a, [x1, x2, y1, y2]) = (&self.b, &self.a, self.past[side]);
        let y = b[0] * x + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
        self.past[side] = [x, x1, y, y1];
        y
    }
}

/// The part of the way to a goal that is covered in so many frames.
fn share(frames: usize, lag: f64, rate: f64) -> f64 { 1. - (-(frames as f64) / rate / lag).exp() }
/// Move toward the goal by a share of the way.
fn ease(v: &mut f64, goal: f64, part: f64) { *v += (goal - *v) * part }
/// Left and right for one channel, equally loud together wherever it is.
fn sides(pan: f64) -> [f64; 2] {
    let (r, l) = ((pan + 1.) / 2. * FRAC_PI_2).sin_cos();
    [l, r]
}

struct Strip {
    now: Voice,
    /// Frames into the loop.
    at: f64,
    sides: [f64; 2],
    filter: Filter,
    /// Share of the way to the goal: the level in a sample, the rest in a block.
    share: Voice,
}
struct Shot {
    reel: Reel,
    at: f64,
    step: f64,
    /// Samples until it begins.
    wait: u32,
    /// What the left channel gives to left and right, then what the right one does.
    gain: [[f64; 2]; 2],
}

pub struct Mixer {
    bank: Arc<Bank>,
    desk: Arc<Mutex<Desk>>,
    rate: f64,
    goal: Goal,
    strips: Vec<Strip>,
    shots: Vec<Shot>,
    intake_hz: f64,
    outside: f64,
    outside_hz: f64,
    intake: Filter,
    windows: Filter,
    rumble: Filter,
}
impl Mixer {
    /// Makes this many stereo frames a second.
    pub fn new(bank: Arc<Bank>, desk: Arc<Mutex<Desk>>, rate: u32) -> Mixer {
        let rate = rate as f64;
        let block = |lag: f64| share(FRAMES, lag, rate);
        let strips = TRACKS.iter().map(|t| Strip {
            now: t.first,
            at: t.start * bank[t.reel].rate,
            sides: if t.panned { sides(t.first.pan) } else { [1.; 2] },
            filter: Filter::default(),
            share: Voice { level: share(1, t.lag.level, rate), rate: block(t.lag.rate), hz: block(t.lag.hz), pan: block(t.lag.pan) },
        }).collect();
        let goal = Desk::default().goal;
        // What lies below hearing would only use up headroom.
        let mut rumble = Filter::default();
        rumble.tune(Kind::High, 36., 0.65, rate);
        Mixer {
            bank, desk, rate, goal, strips, shots: Vec::with_capacity(AT_ONCE),
            intake_hz: goal.intake_hz, outside: goal.outside, outside_hz: goal.outside_hz,
            intake: Filter::default(), windows: Filter::default(), rumble,
        }
    }

    /// The next frames, left and right in turn.
    pub fn block(&mut self, out: &mut [f32; 2 * FRAMES]) {
        // If the game is writing at this moment, the last goals do.
        if let Ok(mut desk) = self.desk.try_lock() {
            self.goal = desk.goal;
            for hit in desk.hits.drain(..) {
                if self.shots.len() < AT_ONCE { self.shots.push(shot(&hit, &self.bank, self.rate)) }
            }
        }
        let (goal, rate) = (&self.goal, self.rate);
        let mut buses = [[[0f64; 2]; FRAMES]; 3];
        for ((strip, track), goal) in self.strips.iter_mut().zip(&TRACKS).zip(&goal.beds) {
            strip.mix(track, goal, &self.bank, rate, &mut buses[track.bus as usize]);
        }
        let bank = &self.bank;
        let [mix, outside, intake] = &mut buses;
        self.shots.retain_mut(|shot| shot.mix(bank, if shot.reel == Reel::Glass { outside } else { mix }));

        ease(&mut self.intake_hz, goal.intake_hz, share(FRAMES, 0.055, rate));
        ease(&mut self.outside_hz, goal.outside_hz, share(FRAMES, 0.085, rate));
        self.intake.tune(Kind::Low, self.intake_hz, 0.65, rate);
        self.windows.tune(Kind::Low, self.outside_hz, 0.65, rate);
        let open = share(1, 0.11, rate);
        for (i, frame) in out.chunks_exact_mut(2).enumerate() {
            ease(&mut self.outside, goal.outside, open);
            for (side, sample) in frame.iter_mut().enumerate() {
                let sum = mix[i][side]
                    + self.windows.run(side, outside[i][side]) * self.outside
                    + self.intake.run(side, intake[i][side]);
                let x = self.rumble.run(side, sum * 0.5);
                // Bends peaks over instead of cutting them, with room for a
                // collision on top of everything else.
                *sample = ((x.clamp(-1., 1.) * 2.).tanh() * 0.94 * MASTER) as f32;
            }
        }
    }
}

impl Strip {
    fn mix(&mut self, track: &Track, goal: &Voice, bank: &Bank, rate: f64, bus: &mut [[f64; 2]; FRAMES]) {
        let clip = &bank[track.reel];
        let (left, right, length) = (&clip.left, clip.right.as_ref(), clip.left.len());
        let now = &mut self.now;
        ease(&mut now.rate, goal.rate, self.share.rate);
        ease(&mut now.hz, goal.hz, self.share.hz);
        ease(&mut now.pan, goal.pan, self.share.pan);
        let step = now.rate * clip.rate / rate;
        if goal.level == 0. && now.level < 1e-6 {
            // Inaudible. Only keep the place, which holds the engine in step.
            now.level = 0.;
            self.filter.past = Default::default();
            self.at = (self.at + step * FRAMES as f64) % length as f64;
            return;
        }
        if let Some((kind, q)) = track.filter { self.filter.tune(kind, now.hz, q, rate) }
        let to = if track.panned { sides(now.pan) } else { [1.; 2] };
        let turn = [0, 1].map(|s| (to[s] - self.sides[s]) / FRAMES as f64);
        for frame in bus {
            ease(&mut now.level, goal.level, self.share.level);
            let (i, part) = (self.at as usize, self.at.fract());
            let j = if i + 1 == length { 0 } else { i + 1 };
            let read = |side: &[f32]| (side[i] as f64 + (side[j] - side[i]) as f64 * part) * now.level;
            let mut l = read(left);
            let mut r = right.map(|side| read(side));
            if track.filter.is_some() {
                l = self.filter.run(0, l);
                r = r.map(|r| self.filter.run(1, r));
            }
            self.sides = [self.sides[0] + turn[0], self.sides[1] + turn[1]];
            frame[0] += l * self.sides[0];
            frame[1] += r.unwrap_or(l) * self.sides[1];
            self.at += step;
            while self.at >= length as f64 { self.at -= length as f64 }
        }
        self.sides = to;
    }
}

fn shot(hit: &Hit, bank: &Bank, rate: f64) -> Shot {
    let clip = &bank[hit.reel];
    // Two channels are turned toward one side by folding the other into it.
    let gain = if clip.right.is_none() {
        [sides(hit.pan), [0.; 2]]
    } else if hit.pan <= 0. {
        [[1., 0.], sides(2. * hit.pan + 1.)]
    } else {
        [sides(2. * hit.pan - 1.), [0., 1.]]
    };
    Shot {
        reel: hit.reel, at: 0., step: hit.rate * clip.rate / rate, wait: (hit.delay * rate) as u32,
        gain: gain.map(|side| side.map(|v| v * hit.level)),
    }
}
impl Shot {
    /// False once it is over.
    fn mix(&mut self, bank: &Bank, bus: &mut [[f64; 2]; FRAMES]) -> bool {
        let clip = &bank[self.reel];
        let wait = self.wait.min(FRAMES as u32);
        self.wait -= wait;
        for frame in &mut bus[wait as usize..] {
            let (i, part) = (self.at as usize, self.at.fract());
            if i + 1 >= clip.left.len() { return false }
            let read = |side: &Vec<f32>| side[i] as f64 + (side[i + 1] - side[i]) as f64 * part;
            let (l, r) = (read(&clip.left), clip.right.as_ref().map_or(0., read));
            for s in 0..2 { frame[s] += l * self.gain[0][s] + r * self.gain[1][s] }
            self.at += self.step;
        }
        true
    }
}
