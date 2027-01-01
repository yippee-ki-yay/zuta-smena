# zuta-sim

What moves in Žuta Smena, in Rust: the streets, the ground, the taxi and what it sounds like, traffic and people. A library without graphics, ported line by line from the TypeScript in `../../src`, which stays the original.

World metres, x east, y up, z south. Heading 0 faces -z and grows clockwise.

## What is ported

- `roads`: the road graph with its lanes, kerbs, bridges, tunnels, railway and motorway cuts; the terrain; what lies under a point; potholes; tram rails as something a wheel can catch.
- `car`: the car at 120 steps a second, with engine, gearbox, clutch, tyres, suspension, drifts on the handbrake, crashes (Rapier), rolling back onto its wheels and tuning parts, and the outlines of the eight cars.
- `sound`: engine, road, tyres, brakes, suspension, crashes, city hum, rain and wipers, the draw and breath of the driver's smoke, mixed to 48 kHz stereo.
- `traffic`: other cars, bicycles and scooters, and the buses and trolleybuses of 14 lines with their stops and wires; lanes, narrow streets, tempers, right of way, crashes and parking. The caller supplies the city through the trait `Town`.
- `navigation`: the way to a stop, and what the driver is told on the road.
- `people`: walkers with their routes, crossings, gestures and leaps, and the couriers' riders. `look` dresses them, `tumble` throws those who are hit.

Not ported: anything that only builds meshes or paint (road markings, bridge and railway models), tram circuits and stops, trams in traffic, visits to shops, spilled takeaways, the holes between the decks by Ada (`spans/pockets.ts`), weather and New Year; indicators, horn, doors, voices and radio. The caller supplies the obstacles through the trait `Nearby`.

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

- `car`: the car alone on made-up ground, with drifts, crashes and falls on its side or roof.
- `ground`: thousands of questions to the real map.
- `sound`: how loud and how high everything is, over five drives.
- `drive`: four drives through the real streets, over Brankov most and through Terazijski tunel among them.
- `course`: hundreds of cars on their way through the lanes, alone.
- `traffic`: whole streets of traffic, with a taxi that behaves and one that does not.
- `people`: crowds, a taxi on the pavement among them.
- `taxi`: calls, 16 whole shifts with every caption and receipt, the driver's books, bets and parts. The script also writes `data/taxi.json`, the tables of the taxi game. Its reaction of Lana to a crash never comes, as in the original.
- `look`: faces and clothes.
- `navigation`: routes between stops, and drives that stray from them.

After a change in `src/`, the map or the rails, make them again from the root of the repository. The tests then show what the port still has to follow:

```sh
node --import tsx native/sim/golden/car.mts
node --import tsx native/sim/golden/ground.mts
node --import tsx native/sim/golden/drive.mts
node --import tsx native/sim/golden/sound.mts
node --import tsx native/sim/golden/course.mts
node --import tsx native/sim/golden/traffic.mts
node --import tsx native/sim/golden/people.mts
node --import tsx native/sim/golden/look.mts
node --import tsx native/sim/golden/navigation.mts
node --import tsx native/sim/golden/taxi.mts
```

`data/` holds copies of tables from `src/`. A test fails when they are out of date. `src/cars/anchors.json` is read from its place when building.

## Known differences

- Not every number is the same to the last bit. Over the four drives the car stays within 1e-12 in every value; the ground is only compared to 0.01 mm, and the car on made-up ground to nine digits, since those golden files are rounded. The likely cause is that sine, cosine and the like are not the same code in V8 and in Rust.
- For the same reason traffic parts from the web game's after 40 seconds or more. With one sine for both, every recorded scene agrees to the last bit.
- Rapier must stay at 0.30.1, the release inside the JavaScript package. Others solve crashes differently.
- A pothole counts as the one struck before, and a wall as the one touched before, when their values are equal. The original compares objects.
- Tram rails with fewer heights than points are an error when loading. The original gets NaN.
