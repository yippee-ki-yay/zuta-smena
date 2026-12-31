# Vehicle assets

The Yugo and traffic geometry, materials and animations were built for this game. The names and emblems on the traffic models depict real vehicles and delivery services. The game ships the generated assets, so playing requires no modeling tools.

## Rebuild and verify

Run these commands from the project root after installing the npm dependencies. The player car was built with Blender 5.3.1 and its bundled glTF Meshoptimizer exporter.

```sh
blender --background --factory-startup --python-exit-code 1 -P scripts/yugo.py
node scripts/fleet/build.mjs
node scripts/fleet/check.mjs
node --import tsx scripts/fleet/deliveries.mjs 20
```

- `public/yugo/yugo45.glb` contains the Yugo, the cabin, the driver, and the articulated wheels, steering wheel and two gauge needles. `src/yugo.ts` drives these parts, lamps and deformation. Both the generator and the game use the midpoint of the axles at road level as the origin. A cockpit mirror pass can be requested with `car.renderMirror(renderer, scene)`. It shares a rear-facing render across the three panes at up to 12 Hz.
- `public/cars/<id>.glb` contains the cars from Žika's yard, built around the same seat, wheel and pedals. The driver comes from the Yugo's file. `blender --background --factory-startup --python-exit-code 1 -P scripts/cars/build.py -- eclass` models one, bakes its cavities and exports it, and writes its measurements to `src/cars/anchors.json`. Add `--look DIR --views front,rear,cabin` to render stills in place of the export. `src/cars/shape.ts` hands the measurements to lamps, wipers, shop parts, physics, passengers and traffic.
- `public/fleet/vehicles.bin.gz` contains three indexed levels of detail per traffic body. `dimensions.json` lists nominal widths, lengths, heights, masses and wheel radii in SI units. The row order is the vehicle ID in the table below. Traffic origins are at road level halfway between the bumpers. `src/fleet.ts` batches visible models by type and level and generates a local atlas for lights, glass, registrations, decals and destination boards.
- `src/fleet-shadow.ts` supplies a patch of contact shading for both the Yugo and traffic.

## Street traffic

| ID | Vehicle | Detail at street level |
| --- | --- | --- |
| 0–3 | Hatchback, saloon, crossover and taxi | Door hardware, front and rear trim, lamps, mirrors, wheels and taxi equipment |
| 4 | GSP-style red city bus | Wiper arms, extended mirror housings, driver, front and side destination boards, roof fans and wheel wells |
| 5–7 | Estate, panel van and older hatchback | Trim, service markings, running lights and different wheels |
| 8 | Lada Niva 1600 | Early three-door, steel wheels, blade bumpers and high tailgate sill |
| 9 | Volkswagen Beetle 1200 | Separate wings, rounded roof and sloping headlights |
| 10 | Mercedes-AMG G 63 | Door hinges, spare wheel, side exhausts and round projectors |
| 11 | Toyota Yaris | European five-door, swept headlamps and lower grille |
| 12 | Audi Q3 | Upright grille, wheel arch cladding and split rear light bars |
| 13 | Zastava 101 | Five-door Stojadin, chrome trim, circular headlamps and a sloping hatch |
| 14 | Volkswagen Golf II GTI | Five doors, double headlamps and red-framed grille |
| 15 | Glovo bicycle | Chain drive, rear rack, cranks, pedals and yellow insulated pack |
| 16 | Wolt motor scooter | Step-through frame, running boards, rear coil spring and blue insulated pack |
| 17 | Split-screen city bus | Rear air conditioner, three roof vents, twin windshield, raised grille and cream window band |
| 18 | Electric city bus | Battery enclosure, twin cooling grilles, panoramic windows, black front mask and light bar |

## Bus services

Trolleybus 28 uses both mapped directions between Studentski trg and Zvezdara. It shares the bus quota, electric body and last two destination slots. Its roof poles sample the same paired wires that the street tiles draw. On the ramps under Ruzveltova the wires follow the deck height. Run the route and wire tests after changing the street map.

Lines 16, 18, 23, 25, 26, 31, 37, 46, 74, 83, 88, 94 and 95 use both directions of the bus relations in the [map extract](../../public/map/README.txt). The generated [route database](../../src/traffic/bus-routes.json) is © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). Each record contains the route number, abbreviated destination, ordered way IDs (negative for reverse) and platform calls as pairs of way index and metres from the entrance to that way.

Traffic streams around the player. Each bus follows one direction until it leaves the area or runs out of playable road. Depot-only ends are trimmed. Stops are projected from the mapped platforms onto the kerb lane. A stop may be shifted by up to 12 m to clear a crossing or omitted if it cannot fit. The simulation uses a seven-second dwell. It has no live schedule or service diversions. All three models share the same 12 m collision envelope, wheelbase and traffic type 4.

Regenerate using the same Serbia extract, node cache and transit lane masks as the road build. The last two checks work directly with the shipped map.

```sh
.venv/bin/python scripts/buses.py
node --import tsx scripts/fleet/buses.mjs
node --import tsx --test tests/buses.test.ts
```

## Couriers and rendering

The route check runs the traffic planner and trams around each of the 112 pickup points for 20 simulated seconds. It verifies that both services move and that their planned segments respect the speed and road restrictions. Rendering and static scenery are covered separately by the browser checks.

The traffic models are controlled by the simulation. Their focus is exterior detail with tinted glass, driver silhouettes and depth inside the windows. The Yugo has the full working interior. Each traffic body has close, medium and distant geometry. The renderer batches visible instances and rotates the wheels with vehicle motion. The Patch build separates vertex data into byte planes for transport and verifies that the decoded models match the original bytes.

The courier rig in `src/people/rider.ts` places hands on the bars and feet on the pedals or footboard. The engine animates cranks, balances the machine at stops and follows speed and turns. `src/people/delivery-gear.ts` and `src/delivery-print.ts` supply the delivery gear. The riders use the same traffic simulation, with separate speed and road restrictions.

With the Vite development server running, local Chrome can inspect single vehicles and replay the street tests. The full reel also requires FFmpeg. Set the `FFMPEG` environment variable if its executable is outside the shell path.

```sh
node scripts/fleet/studio.mjs niva
RIDER=1 node scripts/fleet/studio.mjs bicycle
node scripts/fleet/streets.mjs
node scripts/fleet/streets.mjs --film
node --import tsx scripts/fleet/poster.mjs
```

## Visual and dimensional references

The Yugo’s body and dashboard are modeled from the period photos and dimensions in [FIA homologation A-5244](https://historicdb.fia.com/sites/default/files/car_attachment/1479135651/homologation_form_number_5244_group_a.pdf), especially pages 1, 2, 9 and 13. The body is nominally 3.49 m long with a 2.15 m wheelbase. The model combines period features with modern Serbian plates, a fictional driver and an accessory tachometer. Its collision dents are a visual approximation. The model is not a surveyed scan.

Traffic dimensions are approximate. Vehicle references include the period VAZ-2121 drawing and 1986 Niva brochure, Volkswagen's Type 11 specifications, Automobil revue's Zastava 101 retrospective, [the Golf II GTI profile](https://www.volkswagen-newsroom.com/en/vehicle-data-golf-2-gti-profile-19503), [Mercedes-Benz G-Class](https://g-class.mercedes-benz.com/en/g-class-suv), [the 2017 Yaris](https://www.engineindetail.com/pa/toyota-yaris-1-0-2017) and [the Audi Q3 dimension sheet](https://media.audi.com/is/content/audi/global/assets/dimensions/q3/q3-dimensions-11729%28original%29.pdf). See individual generator files for the selected model years, profiles and major dimensions.

Bus and taxi references include [an Ikarbus in Belgrade](https://commons.wikimedia.org/wiki/File:Ikarbus_IK-112LE_GSP_BG.jpg), [a red Higer bus](https://fotobus.msk.ru/photo/3153256/) and [the BMC Procity 12 m brochure](https://www.bmcromania.ro/wp-content/uploads/2021/02/BMC-PROCITY-12M-EURO-6-SEHIR-ICI-FOY-EN-2-copy.pdf) for the low-floor bus layout and [City of Belgrade transport information](https://www.beograd.rs/en/services/traffic-and-transport/a796/Traffic-and-transport.html) for taxi roof signs and TX registration suffixes. The displays use the mapped route and its current direction. Registration numbers and vehicle IDs are fictional. The decals and badges are independently drawn approximations. The game has no sponsorship or affiliation with the depicted companies.
