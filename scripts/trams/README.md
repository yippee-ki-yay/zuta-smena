# Belgrade trams

The game follows six pairs of mapped tram routes through both their inbound and outbound journeys. Contact wires, signs, stops and trains stream around the player. All tram assets are bundled with the game.

| Line | Terminals |
| --- | --- |
| 5 | Kalemegdan / Ustanička |
| 6 | Tašmajdan / Ustanička |
| 8 | Banjica / Omladinski stadion |
| 10 | Kalemegdan / Banjica |
| 12 | Banovo brdo / Omladinski stadion |
| 14 | Ustanička / Banjica |

## Data and scope

The [Geofabrik Serbia extract](https://download.geofabrik.de/europe/serbia.html) contains [OpenStreetMap](https://www.openstreetmap.org/copyright) data from 2026-12-21 at 21:22:51 UTC. The [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) applies to the compiled database. See [the notice](../../public/trams/README.txt).

The compiler kept 279 ways tagged `railway=tram`, including sidings, and 118 platforms with available route membership. Only the 12 complete route relations entirely on that track set run simulated services. The remaining mapped services use incomplete, disused or under-construction stretches. For real journeys check [BG Prevoz changes](https://www.bgprevoz.rs/index.php/linije/aktuelne-izmene/1095/4009?smer=1). Service intervals, fleet allocations, signal logic, travel times and dwell durations are simulated.

The [Jurija Gagarina reservation](gagarina.py) adds 13 physical ways tagged as disused in the snapshot and 22 platform faces with individual names and stop numbers. Of these, 19 have room for a shelter. In total the game has 292 ways and 140 platforms. The additional rails, catenary and signs are scenery. The six active route pairs stay unchanged. The [street photograph on Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%D0%A3%D0%BB%D0%B8%D1%86%D0%B0_%D0%88%D1%83%D1%80%D0%B8%D1%98%D0%B0_%D0%93%D0%B0%D0%B3%D0%B0%D1%80%D0%B8%D0%BD%D0%B0.jpg) provides a visual reference for the centre of the boulevard.

A signed index preserves way direction. A shortest-path search follows permitted links at turning loops. The route compiler groups stop positions and nearby platform locations before projecting them onto the correct journey. It separates the opposing rail alignments on Beogradska and Bulevar oslobođenja by up to 0.86 m per side where raw map spacing would cause the bodies to intersect. In the game, the terrain and surveyed centerlines determine grade. The viaducts and their ramps use heights solved together with the bridges ([levels.mjs](../spans/levels.mjs)), so they clear the streets below. The existing Ada span owns its central tracks. Contact-wire span spacing and pole locations are procedural. Poles and stop signs are omitted when no clear anchor is found.

`network.bg` is gzip-compressed UTF-8 JSON. Its three arrays contain way records, directed service records and platform records, in the order specified by `TramData` in [network.ts](../../src/trams/network.ts). Coordinates are local centimeters under the game's projection. The network is baked once.

## Vehicle references and simulation

- [GSP Beograd technical drawings and specifications](https://www.gsp.rs/pdf_jnvv/2015/VND-225.15__205_2.pdf), especially pages 11, 60 and 67, informed dimensions, bogie placement and equipment. The Tatra KT4-YUB is 18.11 × 2.20 m with 8.9 m between trucks. The CAF Urbos 3 is 32.362 × 2.30 m with three truck modules and two suspended saloons.
- [University of Belgrade transport faculty tram material](https://nastava.sf.bg.ac.rs/pluginfile.php/56554/mod_resource/content/1/tramvaj9.pdf#page=16) gives the metre gauge. Each steel head is 72 mm wide with the centers 536 mm from the track centerline.
- [GSP's October 2024 cover](https://www.gsp.rs/dokumenti/novosti/casopisi/2024/2024_10.pdf) and [Tatra](https://www.bahnbilder.de/bild/serbien~strassenbahn~beograd/923137/serbien--strassenbahn-belgrad--tram.html) and [CAF](https://www.bahnbilder.de/bild/serbien~strassenbahn~beograd/921569/serbien--strassenbahn-belgrad--tram.html) photographs informed paint, signage, mirrors and the GSP badge. The meshes and canvas textures are original interpretations. Interior details are painted behind the glass. Fleet numbers are representative.
- The vehicles brake for stops, bends, nearby road users, conflicts with other trams and traffic signals. The sections contribute moving collision boxes to the Yugo simulation, with representative masses of 22,750 kg and 47,000 kg. The trams remain rail-constrained. They do not derail or simulate structural damage. Traffic uses planned paths and braking distances, so unusual merges can still leave AI vehicles briefly blocked or overlapping.
- [sound.ts](../../src/trams/sound.ts) generates traction hum, steel-wheel rumble, flange squeal and a two-strike warning bell. Stereo position follows the closest section. The game's shared exterior mix handles the cockpit filter, mute and pause.

## Regeneration and checks

The full compiler incorporates the reservation. To rebuild only that section on top of an existing network, run `.venv/bin/python scripts/trams/gagarina.py`, then `.venv/bin/python scripts/tiles.py --gagarina` to refresh the affected surface tiles. Both commands require the original map inputs and Shapely 2.

Use the repository's Python environment with `osmium` and `shapely` and the same input files as the map compiler. Inputs are `.cache/serbia.osm.pbf`, `.cache/ways.ndjson` and `.cache/nodes.ndjson`. To validate the shipped network directly, skip the first command.

```sh
.venv/bin/python scripts/trams/network.py
node --import tsx scripts/trams/validate.mjs
node_modules/.bin/tsc --noEmit
```

The robot runs both vehicle types around all six circuits at 20 simulation steps per second, checks closure, bogie position and articulation, and counts door openings. It also checks collision boxes, traffic yielding and the zero-density setting. The reference snapshot yields 214.27 km of travel and 512 completed stop cycles. A second test runs mixed traffic for 300 simulated seconds at the Slavija start and 90 seconds at eight other locations. It checks clearance to the stationary Yugo at the mission start and reports any overlap between simulated agents.
