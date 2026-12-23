# Drive audio

Create one `DriveAudio` instance. Call `unlock()` from a pointer or keyboard
gesture, then call `update(dt, state, throttle, cockpit, nearbyCars)` after
each physics step. Pass elapsed seconds, the live player state, pedal position
from 0 to 1 and a list of car positions in world metres with speeds in m/s.
The three nearest passing cars are panned relative to the driver's heading.

`horn(true)` and `horn(false)` handle a held key. Call `pause(true)` when the
simulation pauses or the page is hidden. Restoring `pause(false)` preserves
the independent `setMuted()` preference. Call `dispose()` on shutdown.

The small sample bank under `public/audio` ships with the game. It needs no
external requests during play. [Credits and sources](../../public/audio/credits.txt)
identify the CC0 field recordings, including the Belgrade ambience. The engine
uses four phase-aligned RPM layers and synthesized combustion pulses. These
approximate a four-cylinder Yugo. The source engines are a Mini Cooper and a
Mercedes 190E-16V.

To reproduce the bank, install NumPy, SciPy and FFmpeg and run
`python src/audio/prepare.py` from the project root. The script fetches missing
source files into `.cache/yugo-audio`. The cycle counts in `mix.ts` account for
the four cycles trimmed from the end of each generated engine loop.
