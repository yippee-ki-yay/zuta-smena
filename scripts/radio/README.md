# Beograd Drive cassettes

These three original arrangements play from the game server. All sounds are synthesized from oscillators and seeded noise, including the percussion, the note attacks, and the passing-car and rain sounds on the last tape. The instrument names in the score describe the intended timbres. There are no sampled songs, broadcast recordings, third-party instrument packs or downloaded loops on these tapes.

| Track | Score | Form | Duration | MP3 | Integrated | Range | True peak |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Most na Savi | [pop.py](pop.py) | 116 BPM in 4/4, 72 bars | 2m 31.72s | 2.43 MB | −14.6 LUFS | 2.9 LU | −3.7 dBTP |
| Dorćol 7 | [brass.py](brass.py) | 128 quarter notes per minute in 7/8, 88 bars | 2m 26.48s | 2.34 MB | −14.6 LUFS | 3.3 LU | −4.0 dBTP |
| Noćna vožnja | [night.py](night.py) | 86 BPM in 4/4, 60 bars | 2m 51.41s | 2.74 MB | −14.6 LUFS | 3.7 LU | −3.5 dBTP |

The [public track listing](../../public/audio/tapes.txt) accompanies the 44.1 kHz stereo files. The three MP3s total 7.52 MB. Each piece has its own ending and a short reverb tail.

## Listening notes

- **Most na Savi** starts with a keyboard pickup. A syncopated octave bass, offbeat electric guitar, gated snare and detuned synth carry the refrain. The solo section passes the melody from plucked strings to a sustained lead.
- **Dorćol 7** groups the bar into 2 + 2 + 3 eighth notes. The trumpets trade lines with a reed over the short guitar and accordion chords. Listen for the drum and brass break before the final two refrains.
- **Noćna vožnja** opens with rain, a passing vehicle and an electric piano. The bass slides beneath the swung rim clicks. The bridge moves down by semitones before the night theme returns.

## Rebuilding

Run the following from the repository root. The project environment already provides NumPy and SciPy. A clean environment needs Python 3.9 or newer, NumPy, SciPy and FFmpeg with libmp3lame and the ebur128 filter. The original renders used NumPy 2.0.2, SciPy 1.13.1 and FFmpeg 7.1.

```sh
.venv/bin/python scripts/radio/render.py
.venv/bin/python scripts/radio/render.py --check
```

The renderer checks the FFMPEG environment variable, the system PATH, the project's cached audio tools and finally the optional imageio-ffmpeg Python package. To work on a single score, pass its number. A preview writes only to the ignored cache directory.

```sh
.venv/bin/python scripts/radio/render.py 2 --preview 12
.venv/bin/python scripts/radio/render.py 2
.venv/bin/python scripts/radio/render.py 2 --check
```

The intermediate stereo WAVs and preview MP3s live in `.cache/radio-music/`. Each full render writes a checked MP3 into `public/audio/`. The shipping game uses the MP3s directly and has no playback dependency on Python, FFmpeg or any external music service for these tracks.

The Christmas station has its own script. It writes three songs and three jingles to `public/audio/winter/`.

```sh
PYTHONPATH=scripts/radio .venv/bin/python scripts/radio/winter.py
```

## Implementation and checks

[instruments.py](instruments.py) generates the source signals. [studio.py](studio.py) places the notes in sixteenth-note units, pans the instruments, mixes tempo-synchronized delays and a synthesized stereo room, ducks the accompaniment on kick hits, and applies linked dynamics, tape-style saturation, level automation and lookahead peak control. The scores use fixed seeds for performance variation. Different DSP library builds can cause small differences in the resulting waveform.

[verify.py](verify.py) decodes each compressed file and checks its tags, format, length, size, stereo balance, mono fold-down, DC offset, clean endpoints, gaps, integrated loudness, loudness range and true peak. The values in the table are measured after MP3 encoding. The arrangements were also checked by listening to the intros, transitions, solo sections and endings.
