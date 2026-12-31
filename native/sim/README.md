# zuta-sim

The driving half of Žuta Smena in Rust: the streets, the ground, the car and what it sounds like. A library without graphics, ported line by line from the TypeScript in `../../src`, which stays the original.

World metres, x east, y up, z south. Heading 0 faces -z and grows clockwise.

## What is ported

- `roads`: the road graph with its lanes, kerbs, bridges, tunnels, railway and motorway cuts; the terrain; what lies under a point; potholes; tram rails as something a wheel can catch.
- `car`: the car at 120 steps a second, with engine, gearbox, clutch, tyres, suspension, crashes (Rapier) and tuning parts, and the outlines of the eight cars.
- `sound`: engine, road, tyres, brakes, suspension, crashes, city hum, rain and wipers, mixed to 48 kHz stereo.

Not ported: anything that only builds meshes or paint (road markings, bridge and railway models), tram circuits and stops, `navigation.ts`, traffic, weather, taxi work; indicators, horn, doors, voices and radio. The caller supplies the obstacles through the trait `Nearby`.

## Use

```rust,no_run
use zuta_sim::{Collider, Nearby};
use zuta_sim::car::{DriveInput, Physics};
use zuta_sim::roads::{Roads, TaxiGround};

struct Nothing;
impl Nearby for Nothing { fn nearby(&self, _: f64, _: f64, _: f64, _: &mut Vec<Collider>) {} }

// The folder that holds map/ and trams/.
let roads = Roads::load_for_driving("../../public".as_ref()).unwrap();
let ground = TaxiGround(&roads);
let mut car = Physics::new();
let (x, z) = (792.042, 204.236);
car.reset(x, roads.land.at(x, z), z, -0.8755057, 0., &ground);
let input = DriveInput { throttle: 1., ..Default::default() };
car.step(1. / 60., &input, 0., &ground, &Nothing);
println!("{:?}", car.render_state());
```

- `Roads::load` leaves out potholes and rails, `load_for_driving` has them.
- The Yugo of the first day is what `Physics::new()` gives. The game calls `fit` only when the car changes. `fit(&chassis_of(shape_of("yugo")))` gives a slightly different outline, up to a millimetre away after a minute.
- To list the streets go through `roads.roads[..].segments`. `roads.segs` also holds segments that were split or replaced.

## Tests

From this folder:

```sh
cargo test --release --target-dir ../target/sim
```

Speed, which is printed and not tested:

```sh
cargo test --release --target-dir ../target/sim speed -- --ignored --nocapture --test-threads 1
```

The tests repeat what the TypeScript did and compare. Its answers are in `golden/*.json.gz`:

- `car`: the car alone on made-up ground, with crashes.
- `ground`: thousands of questions to the real map.
- `sound`: how loud and how high everything is, over five drives.
- `drive`: four drives through the real streets, over Brankov most and through Terazijski tunel among them.

After a change in `src/`, the map or the rails, make them again from the root of the repository. The tests then show what the port still has to follow:

```sh
node --import tsx native/sim/golden/car.mts
node --import tsx native/sim/golden/ground.mts
node --import tsx native/sim/golden/drive.mts
node --import tsx native/sim/golden/sound.mts
```

`data/` holds copies of tables from `src/`. A test fails when they are out of date. `src/cars/anchors.json` is read from its place when building.

## Known differences

- Not every number is the same to the last bit. Over the four drives the car stays within 1e-12 in every value; the ground is only compared to 0.01 mm, and the car on made-up ground to nine digits, since those golden files are rounded. The likely cause is that sine, cosine and the like are not the same code in V8 and in Rust.
- Rapier must stay at 0.30.1, the release inside the JavaScript package. Others solve crashes differently.
- A pothole counts as the one struck before, and a wall as the one touched before, when their values are equal. The original compares objects.
- Tram rails with fewer heights than points are an error when loading. The original gets NaN.
