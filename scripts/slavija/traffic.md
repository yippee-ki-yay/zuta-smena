# Slavija traffic checks

Run from the repository root with dependencies installed. No web server or browser is needed.

```sh
CHECK=1 node --import tsx scripts/slavija/drive.mjs
CHECK=1 node --import tsx scripts/slavija/traffic.mjs 90 1
CHECK=1 node --import tsx scripts/slavija/traffic.mjs 120 1.5
MULTI=1 CHECK=1 node --import tsx scripts/slavija/traffic.mjs 150 1.5
node --import tsx scripts/trams/validate.mjs
```

## Drive

The pilot steers the Yugo along the mission line with the live manual gearbox, tyre simulation, road elevations, rail traffic and collision solver. It observes nearby vehicle bodies and estimates their changing headings from successive frames. It can use only steering, pedals and gear changes. Every run must win within 80 seconds after release of the brake.

Two solo runs check dry and wet handling. Eight dry runs vary the departure time, then three rainy runs use 1.5× traffic. `CHECK=1` also requires every traffic run to finish without a contact reported by the physics solver or a sustained queue. Dynamic cars report even light bumper touches that carry zero damage. Separate deliberate impacts exercise the other driver's response. A light hit should knock the car off its planned path, then allow a smooth recovery. A hard hit should leave it disabled.

Pass departure delays in seconds to replace the default traffic schedule. `WISH` is cruise speed in metres per second. `WET` ranges from zero to one. Use `TRACE=1` for a half-second position log or `OBSERVE=1` for nearby vehicles after unsuccessful drives. `BLOCK=1` logs the vehicles around a slow driver every second. `RAIL=1` with `OBSERVE=1` adds the target speeds and vehicle IDs holding up the tram service after an unsuccessful run. `TRACK` takes a numeric traffic ID. Each departure reports the same `queueS` measure as the stationary check, sampled every frame including time spent on the brake.

```sh
DENSITY=1 WET=0 node --import tsx scripts/slavija/drive.mjs 0 1 2 3 4 5 6 7 8 10 12 15 16 19 21 24 28 29 31 32 34 36 38 40 45 50 56 65 70 85
DENSITY=1.5 WET=1 WISH=7 node --import tsx scripts/slavija/drive.mjs 0 1 2 3 4 5 6 7 8 10 12 15 16 19 21 23 28 29 31 32 34 36 38 40 45 50 56 65 70 85
HZ=60 node --import tsx scripts/slavija/drive.mjs 0 3 5 10 12 18 21 24 28 31 42 54
HZ=20 DENSITY=1.5 node --import tsx scripts/slavija/drive.mjs 0 3 5 10 12 18 21 24 28 31 42 54
```

The reference build completed the 11 standard traffic runs and all 84 extended departures with zero reported contacts and zero seconds of qualifying queue time. Add `CHECK=1` to each command to fail the sweep if a hit occurs or a run accumulates at least five seconds of qualifying queue time. Completion times ranged from 33.4 to 64.8 seconds after release. The 80-second driving limit, traffic timing, input model and pilot path are unchanged.

## Beogradska tram clearance

Near the first signal, the left outbound lane used to run within 2.15 m of the opposing track centre. A car could find itself stopped between an oncoming Tatra and the tram behind. The revised lane centre moves 48 cm toward the outbound track at the signal. It stays within the paint, easing out from the splitter and back to centre on the next straight.

The stationary regression samples the smoothed route every 25 cm as a van in the inside lane passes a bus in the outside lane. It checks the van's left corners against the mapped oncoming route and the 2.30 m wide tram envelope. The minimum sampled gaps were 35 cm to the tram envelope and 60 cm to the bus. These are model clearances. Actual street dimensions and driving conditions may vary.

## Articulated trams

When a tram turns, the rear sections continue to swing beside a driver after the leading cab has cleared the lane. A merging driver checks the present position of a trailing section and its projected motion. The lower safe speed governs.

A stopped tram still needs room to pull away on a bend. The driver compares the car’s projected stopping position against twelve future positions of the rear section along the route. The tram advances one section length over those samples, about 75 cm per sample on a Tatra and 60 cm on a CAF. The test includes the car’s next planning interval and its stopping distance at 4.85 m/s². This gives the rear corner room to clear a car pulling alongside. It also prevents a driver creeping out of a queue from entering that space.

## Stationary driver

The first argument is simulation duration in seconds. The second is traffic density. A stationary Yugo starts on Bulevar oslobođenja. `MULTI=1` adds five other districts. `HZ` selects the simulation frequency, normally 20 Hz. `TRACE=1` prints the first substantial overlap of each pair and the neighbours of a driver who waits more than ten seconds on the circle.

| Field | Meaning |
| --- | --- |
| opening, occupancy, peak | Initial, mean and maximum cars within 39 m of the fountain |
| through | Distinct cars entering that area, including the initial population |
| stuck | Cars below 0.5 m/s for over ten seconds while observed on the circle |
| maxWaitS | Longest low-speed interval of any vehicle observed on the circle |
| queueS | Seconds with more than six cars travelling below 0.4 m/s and that group comprising over half the circle |
| contacts, pairs | Unique pairs whose full oriented rectangles intersect, and those penetrating more than 15 cm on all four axes |
| stepMs | Wall-clock milliseconds per combined traffic and tram update, excluding rendering and test instrumentation |

Contact tests compare cars within 161 m of the observer against other cars, tram sections and the Yugo at every step. The fountain metrics are specific to Slavija. `CHECK=1` asserts no intersections, no fountain incursions, a populated launch and less than five seconds of queueing. It also checks exact restart positions, yielding at an occupied crosswalk, secondary impacts against another car and a wall, and parking at 0.5× and 1× density. Parked traffic must leave passenger pickup bays clear.

For a ten-minute soak, pass `600 1` and `600 1.5`. The reference runs at 20 Hz saw 204 and 298 distinct cars respectively. The longest low-speed intervals measured on the circle were 4.25 and 7.40 seconds. Both runs recorded zero overlaps, zero fountain incursions, zero waits over ten seconds and zero qualifying queue time. With `PARKED=1` over 150 seconds, 81 and 108 distinct cars passed through at the two densities, again without overlaps or qualifying queues. The six-district observer sweep and nine-location tram validation both recorded zero AI overlaps. These are deterministic simulation cases. Different departure times, player inputs or frame rates can produce different traffic.

## Scope

The headless checks use bundled map and tram data. The stationary test omits roadside parking by default. `PARKED=1` adds a synthetic paved surface and the east parking fixtures. The moving pilot includes the fountain collision body and excludes the rendered city's other static props and pedestrians. Crosswalk braking is tested separately with a controlled pedestrian. A browser playthrough is useful for checking the full street scene and performance.
