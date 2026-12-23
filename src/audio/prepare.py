"""Rebuild the CC0 audio bank with Python, numpy, scipy and ffmpeg.

From the project root run python src/audio/prepare.py. The game only needs the
committed files under public/audio. Set FFMPEG to override the executable.
"""

import os
from pathlib import Path
import subprocess
from urllib.request import urlretrieve

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfiltfilt, hilbert

SR = 24000
OUT = Path("public/audio")
CACHE = Path(".cache/yugo-audio")
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
SOURCES = {
    "ambient": "871728_5877203",
    "crash": "237375_1502374",
    "skid": "271337_2196252",
    "idle": "269771_3366749",
    "low_tail": "162506_1277206",
    "low_block": "162507_1277206",
    "mid_tail": "162509_1277206",
    "mid_block": "162510_1277206",
    "high_tail": "162512_1277206",
    "high_block": "162513_1277206",
}


def source(name, channels=1):
    sound = SOURCES[name]
    path = CACHE / (name + ".mp3")
    if not path.exists():
        urlretrieve(f"https://cdn.freesound.org/previews/{sound[:3]}/{sound}-hq.mp3", path)
    data = subprocess.check_output([
        FFMPEG, "-loglevel", "error", "-i", path, "-ar", str(SR), "-ac", str(channels),
        "-f", "f32le", "-",
    ])
    samples = np.frombuffer(data, "<f4").astype(float)
    return samples.reshape((-1, channels)) if channels > 1 else samples


def band(x, lo, hi):
    return sosfiltfilt(butter(3, [lo, hi], "bandpass", fs=SR, output="sos"), x, axis=0)


def unit(x):
    return x / np.std(x)


def write(name, x):
    wavfile.write(OUT / (name + ".wav"), SR, (np.clip(x, -1, 1) * 32767).astype("<i2"))


def mp3(name, x):
    subprocess.run([
        FFMPEG, "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR),
        "-ac", str(x.shape[1]), "-i", "-", "-b:a", "112k", OUT / (name + ".mp3"),
    ], input=np.clip(x, -1, 1).astype("<f4").tobytes(), check=True)


def loop(x, overlap):
    out = x[:-overlap].copy()
    fade = np.sin(np.linspace(0, np.pi / 2, overlap)) ** 2
    if x.ndim == 2:
        fade = fade[:, None]
    out[:overlap] = out[:overlap] * fade + x[-overlap:] * (1 - fade)
    return out


def lock_phase(x, period, count, reference):
    # Estimate the phase of the four-cylinder firing order (two events per
    # revolution). Keep micro-jitter but remove long-term pitch drift, then
    # trim to a whole number of 720-degree cycles before overlapping the ends.
    hz = SR / period
    phase = np.unwrap(np.angle(hilbert(band(x, hz * 0.89, hz * 1.11)))) / (2 * np.pi)
    phase = gaussian_filter1d(phase, SR * 0.023)
    start = np.ceil(phase[int(SR * 0.095)])
    t = np.arange(period * (count + 4)) / period + start
    assert t[-1] < phase[-round(SR * 0.07)], (reference, t[-1], phase[-1])
    return loop(np.interp(t, np.maximum.accumulate(phase), x), period * 4)


def motor(name, period, count):
    if name == "idle":
        block = lock_phase(source(name), period, count, name)
        x = unit(band(block, 63, 3000)) + 0.44 * unit(band(block, 215, 1800))
    else:
        block = lock_phase(source(name + "_block"), period, count, name)
        tail = lock_phase(source(name + "_tail"), period, count, name)
        x = 0.65 * unit(band(block, 96, 3200)) + 0.65 * unit(band(tail, 52, 1500))
        x += 0.20 * unit(band(block, 220, 790))
        if name == "high":
            # Slightly rougher top end. Keep the strongest dyno harmonic from
            # overwhelming the intake texture at a sustained high road speed.
            x = 0.55 * x + 0.54 * unit(band(block, 410, 3600))
    # Short, uneven firing pulses give the small four-cylinder a rougher note.
    t = np.arange(period * count) * 2 * np.pi / period
    pulse = (np.cos(t) + 0.57 * np.cos(2 * t - 0.62) + 0.31 * np.cos(3 * t + 0.23)
             + 0.18 * np.cos(4 * t - 1.42) + 0.13 * np.cos(5 * t + 0.48))
    pulse *= 1 + 0.15 * np.cos(0.25 * t + 0.14) + 0.09 * np.sin(0.5 * t)
    x = unit(x) + 0.32 * pulse
    x = unit(np.tanh(unit(x) * 0.42)) * 0.18
    # Zero-phase filtering has end transients. Patch the seam in phase using
    # a short raised-cosine window on each side of a complete firing cycle.
    x = np.roll(loop(x, period * 4), -period * 4)
    write(name, x)


if __name__ == "__main__":
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for args in [("idle", 816, 48), ("low", 558, 60), ("mid", 282, 204), ("high", 116, 240)]:
        motor(*args)

    city = band(source("ambient", 2), 68, 8900)[int(3.18 * SR):]
    city = loop(city, int(1.3 * SR))
    city = np.tanh(unit(city) * 0.11)
    fade = np.linspace(0, 1, 576)[:, None]
    city[:576] *= fade
    city[-576:] *= fade[::-1]
    mp3("borca", city)
    crunch = band(source("crash", 2), 42, 10700)[int(0.405 * SR):int(3.45 * SR)]
    mp3("crash", np.tanh(crunch * 1.74))
    tyre = band(source("skid"), 730, 6250)[int(0.13 * SR):int(1.31 * SR)]
    write("tyre", 0.16 * unit(np.tanh(unit(loop(tyre, int(0.13 * SR))) * 0.4)))
