# Belgrade bridges and tunnels

The game separates the streamed driving lanes from the large structures visible across the rivers. Both use the same road stations and elevation profiles. There are six driveable river crossings, two railway bridges and the Novi savski construction site. Twenty-one tunnel ways include the two parts of the Ruzveltova underpass. Railway tracks, tram reservations and the construction site are scenery.

## Brankov most

The [Savamala approach](../../src/spans/savamala.ts) places both branches of Karađorđeva on a lower terrace. The exit onto Brankova stays level with both carriageways. Ground meshes, collision samples, pedestrians and traffic share this adjustment. The two mapped abutment walls end under the roadway. [Bulevar Mihajla Pupina](../../src/spans/branko-west.ts) rises before crossing Sajmište. A single median follows the changing distance between the eastbound and westbound road axes.

East of the bridge, Brankova crosses the slip road from Zeleni venac on an overpass ([OSM ways 41235874](https://www.openstreetmap.org/way/41235874) and [41235876](https://www.openstreetmap.org/way/41235876)). The 16 m height map averages the two levels, which used to leave the slip road and its kerbs drawn across the lanes to the bridge. [brankova.ts](../../src/spans/brankova.ts) sinks the slip road, its loop and the foot of Pop Lukina, and gives both carriageways one even grade. [brankova-wall.ts](../../src/spans/brankova-wall.ts) adds the abutment and the retaining wall. Checked on 24 December 2026 against Panoramax street views: [the deck, its low median and the blue railing](https://panoramax.osm-hr.org/derivatives/a4/0c/aa/14/d538-49ee-a3cc-9bda52e7301d/sd.jpg) from 2 September 2025, and [the opening and the wall from Pop Lukina](https://panoramax.osm-hr.org/derivatives/05/18/42/dc/fc81-4d7f-801d-50d6b7982240/sd.jpg) from 9 July 2023. The lower level is estimated from the headroom, not surveyed. The stairs on the wall are left out.

The [Savamala anchorage](../../src/spans/branko-east.ts) follows [OSM way 824633146](https://www.openstreetmap.org/way/824633146). [Zoran Cvetković’s photographs of Brankov most](https://www.srbijaplus.net/beograd-brankov-most.htm) guided the stepped masonry, triple arch, roundel and supporting steelwork. Heights, materials, service doors, lights and street furnishings are approximations for the game. The model contains no photographs.

Use `node scripts/spans/branko.mjs` to launch an isolated local Vite and Chrome session. It exercises the Yugo on both levels and checks buses, sedans and headroom against the loaded scenery. `node --import tsx scripts/spans/check.mjs` runs the broader driving checks without Chrome. Run `node scripts/patch/underpass.mjs URL` against a built game to drive through with the radio on in both camera modes using only player inputs. The [capture guide](../landmarks/README.md) documents the comparison.

## One set of levels

The 16 m height map averages the levels of an interchange, and each deck was once graded on its own. Carriageways that join ended up to two metres apart, and short overpasses lay flat on the street they cross. `levels.mjs` now solves the heights of all decks and nearby streets together. Lanes that join or run side by side meet at one height, crossing roads keep a lorry's headroom, grades stay drivable, and everything else stays close to the map. OpenStreetMap's `layer` tag decides which road is on top. The tram viaducts at Mostar, Radnička, Ada and Autokomanda are part of the same solution, so trams clear the streets below them and the decks above.

The result is `public/map/levels.bg`. It holds the height of every deck and tram viaduct, and a correction to the ground on a 2 m grid, only around bridges. [levels.ts](../../src/spans/levels.ts) applies both. It also carries a deck on where the map starts the bridge after the street below; those places are listed in `late`. The ground at Brankova stays as shaped by hand, and so does the motorway cut at Autokomanda. The junction beside the cut rises by up to 0.3 m to meet its decks. Levels are estimated from headroom and grade, not surveyed.

A few places cannot meet every rule, because the map draws a service lane into the side of a ramp or leaves too little room to climb. The largest are the lanes under the Mostar interchange near Bulevar vojvode Putnika, up to 0.9 m short of the full 4.3 m, and the service bridge 1109041787 in New Belgrade, 1.1 m short. The car park lane 732611222 still runs into the side of the ramp above it. `--report` lists them all.

## Map and engineering references

Road axes, names, approaches, portals and water crossings use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License. The local street graph and the terrain model come from the main map build. Bridge outlines consulted include ways 540062894, 540062890, 692644526, 41170049, 662893894, 816463575, 540062893 and 931130775. The construction site follows ways 1418627883 and 1418627885.

- [Ponting's Ada design](https://www.ponting.si/en/projects/ada-bridge-over-sava-in-belgrade-53.html) establishes the split circular mast, 200 m overall pylon, tram reservation and 376 m and 200 m spans. [BBR's installation report](https://www.bbrnetwork.com/about-bbr/news/news-details/?cHash=2b39b25a6b8feb2f0662ad84055afdbb&tx_news_pi1%5Bnews%5D=180) gives 80 stays and a 200–280 mm sheath diameter.
- The [Branko](https://en.wikipedia.org/wiki/Branko%27s_Bridge) and [Gazela](https://en.wikipedia.org/wiki/Gazela_Bridge) main openings guide the steelwork and bearing locations.
- [Pančevo bridge history](https://www.danas.rs/bbc-news-serbian/srbija-i-arhitektura-sta-pancevacki-most-znaci-ljudima-na-levoj-obali-dunava-potreba-i-svakodnevica-ili-mesto-gde-su-proveli-zivot/) and [bridge summary](https://en.wikipedia.org/wiki/Pan%C4%8Devo_Bridge) inform the five river trusses and paired railway alignment.
- [Gradnja on Nikola Hajdin](https://www.gradnja.rs/in-memoriam-nikola-hajdin/) documents the 254 m railway crossing and its cable planes. The [old rail bridge](https://www.slobodnaevropa.org/a/beograd-na-vodi-nelegalna-gradnja-sava-sajam-obala/33905663.html) is represented as an inactive span.

The bridge meshes are original procedural reconstructions. Heights and slopes use the local DEM, navigable clearance estimates and smooth transitions to the game roads. Pier positions, approach shapes, sign locations, lettering, minor fittings, tunnel lighting and the construction phase are approximations. The game is unsuitable for real-world navigation or surveying.

## Street imagery

Panoramax street views were used for visual reference. The distribution contains no copied photo pixels. The following image metadata links identify the photographers and individual licences.

- BrackoNe photographed the [Ada approaches](https://api.panoramax.xyz/api/collections/7b2f4604-061a-4ae0-a78e-cd56210911d0/items/cacccd96-6b8c-47df-b921-f2858609db1f), [stay anchors](https://api.panoramax.xyz/api/collections/abb05050-d196-4fb4-90b2-2e3f11512b45/items/2302ba10-e5e0-4a49-a22c-2171f6481eb7), [Branko's forked lamps](https://api.panoramax.xyz/api/collections/7cce68f0-2adf-4ee3-8dc6-37c217ffcc18/items/28563e59-a96e-4e3f-91f9-80f92164d477), [Gazela's glare screens](https://api.panoramax.xyz/api/collections/d3cc1b6c-3f7d-495d-837a-73177fb3b2c9/items/0e7732af-fe05-4023-9bae-df9037aa2573), [Pančevo's green truss](https://api.panoramax.xyz/api/collections/d82d5dc7-c9ff-4c4f-b9ec-ebbf87f5de86/items/8e6bfc4f-1103-43f0-a19b-975958afd091), [Pupin's parapets](https://api.panoramax.xyz/api/collections/3688e9d9-1b32-447c-8f9c-f7cbf329c2bf/items/91f2066a-3a57-4165-bb8a-2ec38d575b6d) and the [west](https://api.panoramax.xyz/api/collections/6e0b70ec-f87a-48d9-adfb-197c66317dc0/items/7aefb019-99e7-4bfd-89fc-07a85c7d8d0e) and [east](https://api.panoramax.xyz/api/collections/f6ad14b6-25c1-46a3-a02c-f454be4c9fa1/items/78fcd127-ba9a-4870-a741-d9ff04d86588) entrances at Terazije.
- borovac photographed [Pančevo's north approach](https://api.panoramax.xyz/api/collections/0be01425-e39b-4299-9f44-6d4fe2cf13b0/items/ea068acd-8b0e-4730-8010-9a17d0a0c159).
- Branko Kokanovic photographed the [old rail truss](https://api.panoramax.xyz/api/collections/67ab8e30-5538-46e6-93a3-372ea1d1496b/items/9f353d66-da81-4d1d-a801-d48f2d82368e) and [riverside approach](https://api.panoramax.xyz/api/collections/67ab8e30-5538-46e6-93a3-372ea1d1496b/items/4a1bfac5-6f8a-426d-9f32-6f4f50a0e874).

## Rebuild and test

Run these commands from the project root.

- `node --import tsx scripts/spans/levels.mjs` rebuilds `public/map/levels.bg` in a few seconds. Run it after a change to the road graph, the terrain, a graded profile, a deck's width or the `late` list, and before the checks below. It reads the way tags in `.cache/ways.ndjson` from the main map build. `node --import tsx --test tests/levels.test.ts` then checks every deck for steps, overlaps and ground that shows through.
- `node --import tsx scripts/spans/portals.mjs` regenerates the terrain worker's compact mouth mask after a terrain, graph or tunnel profile change.
- `node --import tsx scripts/spans/check.mjs` samples every lane and drives a Rapier Yugo along 33 deterministic routes. This isolates static barriers, grades and the wheel model from ambient vehicles.
- `node --import tsx scripts/spans/clearance.mjs` checks the permanent three-dimensional structures for faces intruding into the Yugo's clearance envelope at lane centres.
- With the Vite development server on port 5173, `node scripts/spans/visual.mjs probe` checks lanes against the fully loaded city colliders. It excludes dynamic traffic.
- `node scripts/spans/visual.mjs west ter night east out adain ada adaback adawide branko brankowide gazela gazelawide railway pancevo pancevowide pupin` captures the actual WebGL scene in headless Chrome. Screenshots go to `.cache/spans/`.
