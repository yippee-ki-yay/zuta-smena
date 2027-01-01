# Slavija traffic checks

Run from the repository root with dependencies installed. No web server or browser is needed.

```sh
CHECK=1 node --import tsx scripts/slavija/drive.mjs
CHECK=1 node --import tsx scripts/slavija/traffic.mjs 90 1
CHECK=1 node --import tsx scripts/slavija/traffic.mjs 120 1.5
MULTI=1 CHECK=1 node --import tsx scripts/slavija/traffic.mjs 150 1.5
node --import tsx scripts/slavija/gridlock.mjs
node --import tsx scripts/slavija/crossings.mjs
node --import tsx scripts/trams/validate.mjs
```

## Gridlock survey

The survey watches 24 locations for 100 seconds each at 20 Hz and 1.5× traffic. Once per second it flags nearby drivers on different headings who have waited at least eight and seven seconds respectively and whose routes now allow them to move. This includes the first tick of green, so a flag alone does not establish a deadlock.

Both vehicles must move more than six metres within the next 64 seconds (two light cycles). If either fails or disappears first, the script repeats the same arrivals up to the alert, moves the observer overhead to prevent distance-based removal of the pair, and stops adding vehicles. It reports these recoveries separately and fails if a pair still cannot clear. Use `TRACE=1` to see each location, vehicle pair and delay. This checks simulated traffic on the road graph with a stationary observer, without pedestrian or tram traffic.

### Map-wide stress test

Run the larger survey on the current road graph, or pass space-separated site IDs to reproduce specific observations. Diagnostics go to stderr and each completed site produces a single JSON line on stdout.

```sh
mkdir -p artifacts/gridlock
node --import tsx scripts/slavija/map-gridlock.mjs > artifacts/gridlock/all.jsonl
node --import tsx scripts/slavija/gridlock-report.mjs artifacts/gridlock/all.jsonl > artifacts/gridlock/areas.csv
node --import tsx scripts/slavija/map-gridlock.mjs 1 3 4
```

For parallel runs set `SHARD=i/n` once per process, with `i` from zero to `n-1`. Give each process its own output file and pass all the files together to the report. Check that the completed and planned site counts match. Site IDs are stable for the same road graph. The report also checks observation coordinates.

The sampler starts within 100 m of the middle mapped vertex of each narrow two-way road (under 5.5 m). It adds sites within 200 m of busy junctions, then fills gaps until every in-map traffic vertex is within 275 m of a site. Busy means a signal, at least five drivable arms, or at least three arms of road class 4 or higher. The coverage totals count roads actually occupied and junctions approached within 12 m on an incident segment, sampled once per second.

The map survey adds a trigger for any other driver stopped for 22 seconds before the normal 27-second timeout. It gives replayed drivers six light cycles (192 seconds) to move six metres. Once a replay confirms a blockage, further unresolved alerts within 40 m in the same run are logged separately as nearby. A vehicle that disappears in a replay is never evidence of a deadlock.

The report traces the first stopped vehicle within 15 cm of each driver's projected body over the next eight metres. A loop requires each member to have been stopped for at least 64 seconds at the end of the replay. “Long wait” means that no such loop was established. For triage, the report groups observations within 40 m of a representative example, preferring loops and larger queues. The queue column counts vehicles stopped for at least 64 seconds within 35 m of the tracked driver. Several areas may belong to one extended queue. The CSV includes the site, time, vehicles and road IDs to reproduce an example. The busy flag uses a 22 m radius and the narrow flag checks the involved roads.

### Narrow streets

The survey still counts two-way roads under 5.5 m for comparability. In the simulation, two-way roads under 5 m use alternating traffic even when the map lists two lanes. Short straight sections at least 4.7 m wide can still carry both streams when they join wide two-way approaches without a junction. On the current graph this applies to three sections, including the bridge on Put za Crvenku.

Uninterrupted narrow roads share a direction across map seams. Drivers near the entrance take priority over newer requests once the previous convoy has cleared. Cars ahead of a committed vehicle can clear with it. A queue outside an all-narrow junction must leave the last available exit open. At a one-way fork, drivers stop far enough back to let traffic through the other branch.

The first six probes below reproduce queues seen when the only change was the 5 m threshold. The last four exercise the short two-way sections and the junction on Lole Ribara. Inspect persistent replays for drivers waiting to enter a narrow road. A `waiting` flag can refer to a turn further along the route, so check the actual obstruction and whether the driver can move freely before attributing a queue to the entry rule.

```sh
node --import tsx --test tests/traffic-gridlock.test.ts
node --import tsx scripts/slavija/map-gridlock.mjs 42 84 132 162 186 294 116 117 133 301
```

## Signalled crossings

This survey runs the 24 locations above and three signalled crossings at 1× and 1.5× traffic, with trams, for five 32-second light cycles. At Bulevar Mihajla Pupina × Milentija Popovića, Požeška × Kirovljeva and Beogradska × Bulevar kralja Aleksandra it uses three starting positions: an observer overhead, the taxi in the outside lane 45 m before the crossing, and the taxi against the kerb at the same place. Keep both taxi positions, because each leaves different traffic to clear.

```sh
node --import tsx scripts/slavija/crossings.mjs
CROSSINGS=1 TRACE=1 node --import tsx scripts/slavija/crossings.mjs
```

Each run prints one JSON line. For parallel runs set `SHARD=i/n` once per process. `CROSSINGS=1` runs only the three crossings, `CYCLES` and `DENSITY` override the defaults, and `TRACE=1` lists every flagged driver with the position, road and start time.

| Field | Meaning |
| --- | --- |
| longest | Longest time in seconds that a driver took to move six metres |
| longestInside | The same, counted from when the driver passed the light and while still on the crossing |
| waits | Drivers who waited over one light cycle, to be reviewed individually |
| behindTaxi | Drivers left out of `waits` because the stationary taxi is ahead in their lane |
| removed | Drivers removed after 27 seconds at a standstill out of the player's sight |

A long wait before the light can be an ordinary queue. `longestInside` above 32 means that a driver blocked cross traffic for a full cycle. The script fails if any vehicles overlap.

Drivers enter on green only when their whole vehicle fits beyond the crossing, counting everyone already on the way to the same lane. They also wait for anyone whose path they would cross. Traffic is chaotic, so compare several starting positions a few metres apart before attributing a difference to a change in the rules.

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

The reference build completed the 11 standard traffic runs and all 84 extended departures with zero reported contacts and at most 1.1 seconds of qualifying queue time. Add `CHECK=1` to each command to fail the sweep if a hit occurs or a run accumulates at least five seconds of qualifying queue time. Completion times ranged from 33.4 to 64.8 seconds after release. The 80-second driving limit, traffic timing, input model and pilot path are unchanged.

The last section of a tram swings out on a bend long after the cab has passed. Drivers beside a tram therefore stop short of everything the rest of it still has to sweep, because a tram halts rather than touch a car, and each would then wait for the other. A tram also stops for anyone standing where one of its sections would touch them, the taxi included, and goes on once they have left.

### Standoffs

Vehicles can still end up in a ring, each waiting for the next to move. After five seconds `src/traffic/standoff.ts` looks for such rings and lets one member out. A driver who can creep forwards without getting closer to anyone does so. Otherwise one backs up, by at most eight metres, until the other can pass, together with anyone queued right behind. Nobody backs up towards a person on foot. Buses only do it if nobody else can. If all the drivers around a tram are wedged in, the tram backs up by up to two metres. Driving on does not count as a way out when a light is red.

A tram that has stood against the waiting taxi for five seconds backs up too, by at most six metres, until the taxi has half a metre of room on its way ahead. It only does so if that much space is free behind it, and once for each place the taxi stands. If the tram's own way ahead opens the gap after closing in by a few millimetres, it simply goes on.

Where a side street joins a slow queue without a light, the queue lets in a driver who has waited over ten seconds.

Some rings with a tram remain, mostly on the bends at Trg Slavija. Over 72 starting positions with trams, rings that lasted more than 12 seconds fell from 24 to 6. Side streets can still wait over two light cycles at Savski trg when the square is full.

### Trams on other tracks

In some places trams on two tracks can't pass each other: where the tracks cross or join, and on bends laid close together. When the network loads, `src/trams/interlock.ts` finds these stretches from the spacing of the tracks and how far the sections swing out. Only trams on one of the two tracks can be on such a stretch at a time.

Turns go by who asked first. A tram asks for all the stretches it would still be standing on while waiting for the next one, and then moves up as they become free. It loses its turn while it is held up before getting there, and another tram may go first if it stands further back. A tram also stops at once if it is about to touch another.

`tests/tram-interlock.test.ts` sends trams of both types through every stretch from both sides. It also checks that no poses clash outside them.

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
