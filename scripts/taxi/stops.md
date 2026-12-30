# Belgrade taxi destinations

The dispatch service uses **130 pickup and drop-off positions** selected on the game's road network. The first ride runs from Madera to Narodna skupština. Its approach reserves an extra 30 m of kerb. All 130 catalogue entries reserve a short section of kerb so parked vehicles leave the passenger's door clear. Other traffic can still use the street.

## Rebuild and test

Run from the project root.

```sh
node --import tsx scripts/taxi/stops.mjs --list
node --import tsx --test tests/taxi-stops.test.ts
node --import tsx scripts/taxi/stops.mjs --dry --all-pairs
```

Use `--audit` to write a comparison copy to `.cache/taxi-stops-audit.ts`. The first command regenerates `src/taxi/stops.ts`. The short test suite loads the real driving network and checks the catalogue, Yugo footprint, reserved bay, tram clearance and directed routes to and from Trg republike. The last command tries all 16,770 ordered stop pairs through the same A* implementation that the driver uses. It checks the start, final segment and direction on one-way and two-way roads. It also samples long segments against the service boundary so a turn cannot cut through the scenery outside the map. It leaves the TypeScript file unchanged.

An optional browser check loads the actual street furniture and terrain tiles around each selected stop. It requires a local Chrome installation and the development server.

```sh
npm run dev
# In another terminal
node --import tsx scripts/taxi/stops-drive.mjs --photos republika kalemegdan hram ada banovo gale piramida srbija
node --import tsx scripts/taxi/stops-drive.mjs --all
```

Use `GAME_URL` to select another local server. The browser report and optional captures go under `artifacts/zone/curbs/`.

## How the positions are selected

- `stops-anchors.mjs` holds a manually chosen mix of known ranks, cafés, galleries, theatres, stadiums, hospitals, markets, parks, riverfront destinations and residential districts. The passenger may need to walk from the named landmark to a usable nearby street. Large complexes may have an entrance on a side street.
- The generator evaluates named streets near each anchor. It rejects motorway segments, roundabouts, bridges, tunnels, mapped stopping restrictions, tight intersections, crossings and public transport platforms. One-way streets get a small preference. A two-way street uses the correct lane for the selected approach. The resulting street names come directly from the game graph.
- Each car centre sits 1.37 m inside the right edge. The generator checks the surface under the body and on both approaches, using a wider envelope than the 3.49 m Yugo and leaving more than 2.5 m from the stop centre to mapped walls and possible parked car centres. It also samples the passenger's waiting point, 2.4 m right and 1.3 m forward, against rails, the road edge, building outlines, custom furniture and poles.
- `taxiParkingReserved` indexes short pickup bays by 16 m cells. Only the parked vehicle spawner calls it. Cars, pedestrians and trams continue to move while a pickup is active.
- Map coverage varies across the city. These are game destinations, with approximate district labels and physical clearances. They are unsuitable for real-world navigation or deciding where to stop or park.

## Destination recordings

The 18 [eastern destinations](../../docs/east-belgrade.md) have Serbian scripts in `src/taxi/pending-voices.json`. Dispatch plays the greeting and displays the full request without loading a missing clip. The offline dialogue script reads both lists. Move a destination into `scripts/taxi/stops-voice.json` after checking all four recordings.

## Data

Place and street names, road geometry, map objects, taxi rank locations and stopping restrictions derive from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [Geofabrik's Serbia extract](https://download.geofabrik.de/europe/serbia.html) dated 21 December 2026, under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See `public/map/README.txt` for the map's data credits. `stops-restrictions.mjs` supplements road flags with surveyed `no_stopping` tags that were absent from the compact driving graph. Refresh these IDs after changing the map extract.

