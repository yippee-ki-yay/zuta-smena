# Žuta Smena for the Mac

The taxi game as a native app: Rust, [Bevy](https://bevy.org) on Metal, and the
same Rapier physics as the web version. No browser inside.

An early build. You can drive the Yugo through the middle of Belgrade by day,
evening, dusk and night, wet or dry, with the web game's engine, tyre, road and
rain sounds. There is no traffic, no people and no fares yet.

## Run it

Needs Rust (`rustup`, stable) and Node with the web game's packages installed.

```bash
# From the repository root: export the city from the game's own generators
node --import tsx native/tools/bake.mts
node --import tsx native/tools/bake-art.mts
sh native/tools/bake-sound.sh
# Then, in native/
cargo run --release
```

`bake.mts --around x,z,radius` exports another part of town and `bake-art.mts
cars` only the cars. The baked files are not in the repository.

`sh tools/pack.sh` builds `dist/Žuta Smena.app` with everything inside. It is
signed for this Mac only; handing it out needs an Apple developer account.

| Key | |
| --- | --- |
| W A S D or arrows | drive |
| Space | handbrake |
| Shift | nitrous |
| C | cabin or chase camera |
| B | look back |
| R | back onto the nearest street |
| T / Y | time of day / rain |
| Drag | look around |

A gamepad works too: triggers for the pedals, left stick to steer.

## How it is put together

- `tools/` runs the web game's generators under Node and writes meshes, textures
  and walls to `baked/`.
- `sim/` is the driving and its sound, without graphics: roads, ground heights,
  potholes, the car and the mixer, ported line by line from the web game. Its tests
  compare it with recordings of the TypeScript game: `cargo test --release` there.
- `src/` loads the city, lights it and moves the camera.
- `assets/shaders/` holds the look of façades, streets, water and trees.

## Pictures and timings

```bash
cargo run --release -- --shot shots/a.png --size 1920,1200 --time night --rain 1
```

`--at x,z,degrees` sets the place, `--back 0` sits in the cabin, `--gas 4` drives
off for four seconds first, `--orbit` turns the camera round the car, `--window 1`
uses a real window, `--frames` sets the length of the run and `--without
ssr,ssao,contact,sky,bloom` leaves out effects. The log gives milliseconds a
frame. `--scale 0.5` to `1` sets how finely the street is drawn in the window.

`--shot x --probe all` times what each part of the picture costs, by switching
one off at a time. Give parts by name to time only those, see `src/probe.rs`.

`tools/cost.py --size 1920,1200 --time night --rain 1` gives the true cost of a
frame from macOS's own totals, and the memory. On a MacBook Air with an M5 that
is 12 ms by day, 16 at dusk or at night in the rain, and 2.5 GB.

Materials cost more than triangles: pieces that share one are drawn together.
Never hide a headlight, only dim it: hiding a light that casts shadows hangs the
graphics chip with Bevy 0.20.1.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
