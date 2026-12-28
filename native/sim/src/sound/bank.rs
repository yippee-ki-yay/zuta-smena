//! The recordings, and the sounds calculated once at the start. A port of the
//! builders in src/audio: sources.ts, cabin.ts and skidTexture in mix.ts.
use crate::car::math::{cos, exp, pow, sin};
use std::{f64::consts::{PI, TAU}, io, ops::Index, path::{Path, PathBuf}};

const RATE: f64 = 24000.;
/// Engine speeds in the four recordings: firing cycles, two to a turn, over seconds.
pub const RPM: [f64; 4] = [
    30. * 44. * RATE / 35904., 30. * 56. * RATE / 31248., 30. * 200. * RATE / 56400., 30. * 236. * RATE / 27376.,
];

pub struct Clip {
    /// Frames a second.
    pub rate: f64,
    pub left: Vec<f32>,
    /// None for one channel.
    pub right: Option<Vec<f32>>,
}
impl Clip {
    fn mono(left: Vec<f32>) -> Clip { Clip { rate: RATE, left, right: None } }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Reel { Idle, Low, Mid, High, Skid, Glass, City, Hiss, Knock, Metal, Click, Shower, Shoe1, Shoe2 }

pub struct Bank {
    clips: [Clip; 14],
    /// Recordings that could not be read. They stay silent.
    pub missing: Vec<PathBuf>,
}
impl Index<Reel> for Bank {
    type Output = Clip;
    fn index(&self, reel: Reel) -> &Clip { &self.clips[reel as usize] }
}
impl Bank {
    /// From public/audio, and from the folder that tools/bake-sound.sh fills.
    pub fn load(public: &Path, baked: &Path) -> Bank {
        let mut missing = vec![];
        let mut read = |folder: &Path, name: &str| {
            let file = folder.join(name);
            std::fs::read(&file).and_then(|bytes| read_wav(&bytes)).unwrap_or_else(|_| {
                missing.push(file);
                Clip::mono(vec![0.; RATE as usize])
            })
        };
        let clips = [
            read(public, "idle.wav"), read(public, "low.wav"), read(public, "mid.wav"), read(public, "high.wav"),
            skid_texture(&read(public, "tyre.wav")),
            unpadded(read(baked, "crash.wav"), 648), unpadded(read(baked, "borca.wav"), 672),
            hiss(), knock(), metal(), click(), shower(), note(&[1., 0.42, 0.2, 0.08]), note(&[1., 0.3, 0.26]),
        ];
        Bank { clips, missing }
    }
}

/// An MP3 has silence at both ends, which browsers cut off and afconvert does
/// not. It would make a crash late and leave a gap in a loop. The lengths are
/// in the header of each MP3, the one at the front is always the same.
fn unpadded(mut clip: Clip, behind: usize) -> Clip {
    for side in std::iter::once(&mut clip.left).chain(&mut clip.right) {
        side.truncate(side.len() - behind);
        side.drain(..576);
    }
    clip
}

/// 16-bit samples, one or two channels.
pub fn read_wav(bytes: &[u8]) -> io::Result<Clip> {
    let bad = || io::Error::new(io::ErrorKind::InvalidData, "not a 16-bit WAV file");
    let (mut at, mut format) = (12, None);
    while let Some(head) = bytes.get(at..at + 8) {
        let size = u32::from_le_bytes(head[4..].try_into().unwrap()) as usize;
        let body = bytes.get(at + 8..at + 8 + size).ok_or_else(bad)?;
        match &head[..4] {
            b"fmt " if size >= 16 => format = Some((body[2], u32::from_le_bytes(body[4..8].try_into().unwrap()), body[14])),
            b"data" => {
                let Some((channels @ (1 | 2), rate, 16)) = format else { return Err(bad()) };
                let samples: Vec<f32> = body.chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32768.).collect();
                let side = |i: usize| samples.iter().skip(i).step_by(channels as usize).copied().collect();
                return Ok(Clip { rate: rate as f64, left: side(0), right: (channels == 2).then(|| side(1)) });
            }
            _ => {}
        }
        // Chunks start at even bytes.
        at += 8 + size + size % 2;
    }
    Err(bad())
}

/// Numbers from -1 to 1, the same as in the web game.
fn random(seed: i32) -> impl FnMut() -> f64 {
    let mut s = seed as u32;
    move || {
        s ^= s << 13;
        s ^= s >> 17;
        s ^= s << 5;
        s as f64 / 2147483648. - 1.
    }
}

/// The noise that road, wind, tyres and spray are filtered from.
pub fn hiss() -> Clip {
    const LENGTH: usize = 75432;
    let mut rand = random(1985);
    let mut side = || -> Vec<f32> {
        let (mut low, mut mid, mut high) = (0., 0., 0.);
        (0..LENGTH).map(|i| {
            let white = rand();
            low = 0.994 * low + 0.055 * white;
            mid = 0.966 * mid + 0.13 * white;
            high = 0.78 * high + 0.33 * white;
            // Quiet at the seam, so that the loop does not click.
            let edge = f64::min(1., f64::min(i as f64 / 125., (LENGTH - i - 1) as f64 / 125.));
            (edge * (low + mid + high + white * 0.31) * 0.17) as f32
        }).collect()
    };
    Clip { rate: RATE, left: side(), right: Some(side()) }
}

const THUMP: usize = 15840;
/// A blow against the body or the suspension.
pub fn knock() -> Clip {
    let (mut rand, mut dull) = (random(335), 0.);
    Clip::mono((0..THUMP).map(|i| {
        let t = i as f64 / RATE;
        dull += (rand() - dull) * 0.18;
        let boom = sin(TAU * (51. * t - 0.66 * exp(-t * 77.))) * 0.49 * exp(-t * 15.);
        let knock = sin(TAU * 116. * t) * 0.23 * exp(-t * 25.);
        (f64::min(1., i as f64 / 18.) * (boom + knock + 0.75 * dull * exp(-t * 21.))) as f32
    }).collect())
}

/// Loose sheet metal.
pub fn metal() -> Clip {
    let (mut rand, mut data) = (random(281), vec![0f32; THUMP]);
    for n in 0..27 {
        let delay = if n == 0 { 0. } else { (pow(1. + rand(), 2.) * 1720.).floor() };
        let amplitude = (0.15 + 0.048 * rand()) * exp(-delay / 2000.);
        let pitch = TAU * (240. + pow(rand() + 1., 2.) * 731.);
        let decay = 31. + 24. * rand();
        for (i, out) in data.iter_mut().skip(delay as usize).enumerate() {
            let t = i as f64 / RATE;
            *out = (*out as f64 + amplitude * (sin(t * pitch) + 0.55 * rand() * exp(-t * 105.)) * exp(-t * decay)) as f32;
        }
    }
    Clip::mono(data)
}

/// A switch, a relay, or the wipers turning round.
pub fn click() -> Clip {
    let mut noise = 7871i32;
    Clip::mono((0..2220).map(|i| {
        let t = i as f64 / RATE;
        noise = noise.wrapping_mul(1664525).wrapping_add(1013904223);
        let thock = sin(TAU * 379. * t) * 0.47 + sin(TAU * 711. * t) * 0.19;
        let snap = sin(t * 11526.) * 0.47 + noise as f64 / 2147483648. * 0.57;
        (f64::min(i as f64 / 6., 1.) * (thock * exp(-t * 116.) + snap * exp(-t * 381.))) as f32
    }).collect())
}

/// Single drops on glass and sheet metal.
pub fn shower() -> Clip {
    const LENGTH: usize = 98304;
    let mut seed = 124167u32;
    let mut pick = || {
        seed = seed.wrapping_mul(1103515245).wrapping_add(12345);
        seed as f64 / 4294967296.
    };
    let mut side = || {
        let mut data = vec![0f32; LENGTH];
        for _ in 0..1126 {
            let delay = ((LENGTH - 768) as f64 * pick()).floor() as usize;
            let amp = 0.19 * pow(pick(), 4.) + 0.032;
            let freq = (380. + pow(pick(), 1.6) * 5600.) * TAU;
            for (i, out) in data[delay..delay + 638].iter_mut().enumerate() {
                let t = i as f64 / RATE;
                *out = (*out as f64 + exp(-t * 263.) * amp * (sin(freq * t) + pick() - 0.5)) as f32;
            }
        }
        data
    };
    Clip { rate: RATE, left: side(), right: Some(side()) }
}

/// The recorded skid has a chirp in it that sounds like an alarm when it
/// repeats. This joins the quieter stretches, the last one to the first.
pub fn skid_texture(tyre: &Clip) -> Clip {
    const OFFSETS: [f64; 11] = [0.21, 0.47, 0.32, 0.63, 0.39, 0.57, 0.24, 0.49, 0.68, 0.35, 0.52];
    let src = &tyre.left;
    let step = (src.len() as f64 * 0.2) as usize;
    let fade = (step as f64 * 0.55) as usize;
    let mut dst = vec![0f32; OFFSETS.len() * step];
    for (i, offset) in OFFSETS.iter().enumerate() {
        let start = (offset * src.len() as f64) as usize;
        let next = (i + 1) % OFFSETS.len() * step;
        for j in 0..fade {
            let phase = j as f64 / fade as f64 * PI * 0.5;
            let mut add = |at: usize, x: f64| dst[at] = (dst[at] as f64 + x) as f32;
            add(i * step + j, sin(phase) * src[start + j] as f64);
            add(next + j, cos(phase) * src[start + step + j] as f64);
        }
        dst[i * step + fade..(i + 1) * step].copy_from_slice(&src[start + fade..start + step]);
    }
    Clip { rate: tyre.rate, left: dst, right: None }
}

/// One turn of a steady tone with these overtones and a peak of 1. It lasts a
/// second, so the speed it is played at is its pitch in hertz.
fn note(overtones: &[f64]) -> Clip {
    const LENGTH: usize = 2048;
    let wave: Vec<f64> = (0..LENGTH).map(|i| {
        overtones.iter().enumerate().map(|(k, a)| a * sin(TAU * ((k + 1) * i) as f64 / LENGTH as f64)).sum()
    }).collect();
    let peak = wave.iter().fold(0., |a, v| f64::max(a, v.abs()));
    Clip { rate: LENGTH as f64, left: wave.iter().map(|v| (v / peak) as f32).collect(), right: None }
}
