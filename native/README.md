# Žuta Smena for the desktop

The taxi game as a native app for macOS, Windows and Linux: Rust,
[Bevy](https://bevy.org) on Metal, Vulkan or DirectX 12, and the same Rapier physics as the web version. No browser inside.

An early build. You can drive the Yugo through the middle of Belgrade by day,
evening, dusk and night, wet or dry, with the web game's engine, tyre, road and
rain sounds. Cars, buses, couriers and people move as they do there and mind the
lights, the zebras and the taxi. Riders call, get in, talk, pay and tip as on the
web, and every third ride saves the shift on this computer. Cars, people and
voices are silent, and there are no trams, pumps, shop or map yet.

## Run it

Needs Rust (`rustup`, stable) and Node with the packages of the web game (`npm ci`)
and of `native/tools` (`npm ci` there) installed. Off the Mac `bake-sound.sh` needs
ffmpeg, and Linux also `libasound2-dev libudev-dev libwayland-dev libxkbcommon-dev`.

```bash
# From the repository root: export the city from the game's own generators
node --import tsx native/tools/bake.mts
node --import tsx native/tools/bake-art.mts
sh native/tools/bake-sound.sh
node --import tsx native/tools/bake-walks.mts   # footways, after bake.mts
node --import tsx native/tools/bake-fleet.mts   # cars
node --import tsx native/tools/bake-crowd.mts   # people
node --import tsx native/tools/bake-fronts.mts   # small things on houses, after bake.mts, 4 minutes
# Then, in native/
cargo run --release
```

`bake.mts --around x,z,radius` exports another part of town and `bake-art.mts
cars` only the cars. The baked files are not in the repository.

`sh tools/pack.sh` builds `dist/Žuta Smena.app` with everything inside. It is
signed for this Mac only; handing it out needs an Apple developer account. On
Linux, and on Windows from Git Bash, it fills the folder `dist/Zuta Smena` instead.
The folder can be moved anywhere as a whole.

`.github/workflows/desktop.yml` does all of this on GitHub for the three systems
after every push that touches `native/`, and keeps the packed games for a week.

| Key | |
| --- | --- |
| W A S D or arrows | drive |
| Space | handbrake |
| Shift | nitrous |
| Enter / Backspace | accept or next fare / skip or cancel |
| H / K / 9 | horn / radio / Nigel's extra fee (all without sound) |
| , / . / / | indicate left / right / hazard lights. The same key again switches off, and so does the end of the bend |
| L / E | headlights, by themselves until you choose / double flash |
| F | repair, standing still |
| C | cabin or chase camera |
| B | look back |
| R | back onto the nearest street |
| T / Y | time of day / rain |
| G | graphics: light, high or ultra |
| Drag | look around |

A gamepad works too: triggers for the pedals, left stick to steer, Y to accept,
B to skip, a press on the left stick for the horn, the D-pad left, right and
down for the indicators and hazard lights and up for a double flash.

The shift is saved in `~/Library/Application Support/Zuta Smena` on a Mac,
`%APPDATA%\Zuta Smena` on Windows and `~/.local/share/zuta-smena` on Linux. Pictures
and starts with `--at` leave it alone.

Until there are pumps and Žika's shop, no fuel is burnt, every ride refills the
nitrous and the mechanic comes to the taxi. Until the whole city is here, calls
come only from the streets that are.

## How it is put together

- `tools/` runs the web game's generators under Node and writes meshes, textures
  and walls to `baked/`.
- `sim/` is what moves and its sound, without graphics: roads, ground heights,
  potholes, the taxi, traffic, people and the mixer, ported line by line from the web game. Its tests
  compare it with recordings of the TypeScript game: `cargo test --release` there.
- `src/` loads the city, lights it and moves the camera. `street.rs` hands the
  taxi, the traffic and the people to each other every frame, `fleet.rs` draws up
  to 336 vehicles and `crowd.rs` up to 176 people, each with a single material.
  Within 17 m the taxi's own rider has a finer body, which `tools/rider.mts` models
  and `crowd_rider.wesl` gives eyes, lips, hair and a belt.
  The nearest few of the street, within 9 m, have one made the same way in
  `tools/street.mts`, and everybody up to 43 m a simpler cut of it. `crowd/person.rs`
  says who they are: age, face, haircut and what their clothes are made of.
- `rooms.rs` finds which panes of a landmark make one window or shop front.
  `window.wesl` draws the room or shop behind all glass and the street in it.
  Shops known by name sell the right things once they are listed in `KNOWN`.
- `work.rs` plays the shift with the keys, `passenger.rs` the rider, `markers.rs`
  the stops on the road and `hud.rs` the phone. `cargo test --release` in `native/`
  drives a few fares from call to receipt and back from a wreck.
- `air.rs` adds clouds, sun shafts, haze round the lamps and the grading of each
  time of day; `sky.rs` has the sun, the lamps and the quality levels.
- `grove.rs` breaks the leaf sprays of nearby trees into small ones, and `gloss.rs`
  gives car paint a street to mirror.
- `wind.rs` is the one wind, a breeze when dry and more in rain, for trees and
  their near shadows, washing, awnings, flower boxes and a few loose leaves.
  `wind.wesl` has how things move in it and `sway.wesl` moves them. Shadows stand
  still with `--quality light`, and everywhere beyond 75 m, while the trees move: a
  twig of a middling tree is then up to 25 cm from its shadow when dry and up to 60 cm in
  rain. `--without wind` stops it. `cargo test --release wind -- --nocapture`
  prints how far and how fast the leaves of every kind of tree move. The tests need
  a graphics driver and check nothing without one, unless `ZS_GRAPHICS=1` makes
  that a failure.
- `marks.rs` finds while loading what the baked houses do not say: edges, paint and
  wood, columns, what hangs over a wall. `masonry.wesl` weathers them with it, using
  four pictures from `tools/masonry.mts`; `edges.rs` knows ages and pavements.
- `fronts.rs` puts the small things on the house fronts: sills, shutter boxes,
  pipes, outdoor units, lamps, plates. `front-pieces.mts` models each once and
  `bake-fronts.mts` finds bare wall for them, so nothing hangs over a window or a
  door; `check-fronts.mts` tests all of them against the baked city. The game joins
  those near the camera into a few meshes, in full to 20 m, with fewer corners to
  30 m and plain to 88 m, which fade in and out. Only the plain ones throw shadows.
  Where real things stand, `stickers.wesl` takes the painted outdoor units and bars
  off the facade pictures; `facades.mts` knows what those pictures show where.
  `--without fronts` leaves the real things out and the painted ones in.
- `trim.rs` is the one material of the taxi, from paint to seat cloth, and moves
  its wipers. `car.rs` puts the car together, with dials that `bake-art.mts cars`
  draws with the web game's own code.
- `driver.rs` is the driver: how he breathes and leans, and in `driver/` what his
  hands and arms do at the wheel, the gear lever, the horn and the radio, and how
  he smokes. A test compares his hands with the web game's. `driver.wesl` bends
  and paints him, `smoke.wesl` draws his smoke and `pane.wesl` winds his window.
- `switches.rs` is the stalk and the switches beside the wheel, and the lamps
  that they light.
- `assets/shaders/` holds the look of façades, streets, water and trees.

## Pictures and timings

`ZS_WORK=pickup`, `boarding:1.3`, `riding:6`, `receipt` or `wrecked` with `--shot`
plays the first fare up to there, `ZS_CAST=nigel` with another rider, and
`ZS_EYE=car,3.6,1.7,-1.8,0.9,0.8,0.4` puts the camera beside the taxi.
`ZS_HANDS=shift:0.4` holds the driver still that many seconds into something:
`turn`, `shift`, `horn`, `brake`, `radio`, `smoke`, `idle` (a smoke standing
still), `left`, `right`, `hazards`, `lights` or `flash`. A number turns the wheel.

`ZS_WIND=20` starts the wind at so many seconds, `ZS_WIND=20,1` also sets how hard it
blows from 0 to 1, and `ZS_WIND=20,1,0` holds that moment.
`ZS_FILM=2` saves every second frame after the first 30 beside the picture, for a film
of 30 frames a second: `ffmpeg -framerate 30 -i a.%04d.png a.mp4`.

```bash
cargo run --release -- --shot shots/a.png --size 1920,1200 --time night --rain 1
```

`--at x,z,degrees` sets the place, `--back 0` sits in the cabin, `--gas 4` drives
off for four seconds first, `--orbit` turns the camera round the car, `--window 1`
uses a real window, `--frames` sets the length of the run and `--without
ssr,ssao,contact,sky,bloom,cars,people` leaves out effects (also `air`, `blur`), traffic or people. The log gives milliseconds a
frame. `--quality light`, `high` or `ultra` sets the shadows, reflections, clouds
and haze. `--without mirror` leaves out the camera behind the taxi's mirrors, which then
show a made-up street as they do with `--quality light`. `--probe mirrors` times it drawn
every frame; in play it draws every third, or second with `ultra`. `--scale 0.5` to `1`
sets how finely the street is drawn in the window.

For close looks, `ZS_EYE=x,y,z,x,y,z` holds the camera at one point, facing another.
`ZS_FLEET=row` lines up every vehicle and `ZS_CROWD=row` a dozen people instead of
the moving ones. `ZS_CROWD=life` has people walk, stop, turn and carry things, `ZS_SIDE`
metres to the right, and with it `ZS_POUR=1.2` has rain start after so many seconds, or stop
with `-1.2`, and `ZS_KNOCK=2` someone fall. `ZS_FLEET_TURN=0.75` turns each vehicle of the row by so many degrees.
`RUST_LOG=zuta_smena_native=debug` lists whom the taxi hits.

`--shot x --probe all` times what each part of the picture costs, by switching
one off at a time. Give parts by name to time only those, see `src/probe.rs`.

`tools/cost.py --size 1920,1200 --time night --rain 1` gives the true cost of a
frame from macOS's own totals, and the memory. On a MacBook Air with an M5 that
was about 12 ms by day, 16 to 18 at dusk or at night in the rain, and 2.5 GB, before
the clouds, the haze and the motion blur came (`--probe air,blur`). Cars
and people are about 1 ms of it. Measure on a cool, idle Mac: a warm or busy one
takes a third longer.

Materials cost more than triangles: pieces that share one are drawn together.
Never hide a headlight, only dim it: hiding a light that casts shadows hangs the
graphics chip with Bevy 0.20.1.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
