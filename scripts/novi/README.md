# Novi Beograd

The bloks west of the Sava have their own ground, facades, trees and street furniture. Photographs were used for study only. None of them, and no crop of one, is in the game.

## Data

`src/novi/bloks.json` holds 80 numbered bloks and `src/novi/courts.json` 464 courts and playgrounds, both compiled from OpenStreetMap outlines with `node --import tsx scripts/novi/survey.mjs`.

## Ground

The map tags a whole blok as residential land, which the rest of the city shows as a paved yard. `src/novi/ground.ts` lays lawn there instead, with asphalt paths, car parks and narrow walks behind the kerb, a concrete apron along each building, sports courts, and tracks worn from the entrances.

## Facades

`src/novi/families.ts` lists twelve building systems and says which blok uses which. `scripts/novi/facades.mjs` paints them as a relief with real depths, then derives the sky shadow, normals, roughness and window mask. Rebuild the sheets with:

```sh
node --import tsx scripts/novi/facades.mjs
```

The shader picks one of two rows per flat and lowers a roller shutter of its own height and colour over each window. Parapets, piers, balconies and entrance canopies are geometry in `src/novi/facade-details.ts`.

| Family | Seen in | Look |
|---|---|---|
| ribbon | 1, 3, 19, 21, 33, 37, 38 | strips of windows between clad parapets |
| brickgrid | 8, 9a, 11, 29 | concrete frame with brick parapets |
| brickrib | towers of 2, 4 and 21 | red brick piers on pale towers |
| ribs61 | 61, 64 | ribbed concrete, tall windows with steel rails |
| raw23 | 22, 23 | raw concrete, timber shutters, boxed balconies |
| tv28 | 28 | pebbledash and the bevelled "television" window frames |
| panel | 19a, 24, 25, 44, 62, 63, 71, 72, towers of 67 | white storey-high panels |
| band45 | 30, 45, 70, 70a | stained parapets and brick gables |
| modern | 12, 20, 32, 65, low houses of 67, A Blok, West 65 | render, brown brick, tall windows |
| loggia50 | 7, 7a, 34 | rendered houses with painted loggias |

The match between a blok and its family comes from photographs of bloks 1-5, 7, 8, 11, 21-24, 28-30, 33, 34, 37, 38, 44, 45, 61-64, 67, 70 and 70a. The other bloks use the closest family by age and height and are a guess. Which flat has a closed shutter, a glazed loggia or an air conditioner is invented.

## Trees

`src/novi/trees-mesh.ts` holds the crowns of both banks (see `scripts/trees.md` for the old city), a clipped hedge and a bush on one sheet, `public/textures/novi-leaves.webp`, which `node scripts/novi/leaves.mjs` draws. `src/novi/trees.ts` plants them. Each street has its own row, with a height, a spacing and a share of places that really hold a tree. Groves stand inside the bloks, denser in the older ones, and keep 15 m from the larger roads, so the slabs show behind the grass. The city plan for Blok 70a names the species. Single trees off the mapped positions are invented.

In December 2026 the planting was thinned after a comparison with 162 street pictures from Panoramax, taken between April 2023 and March 2026 at up to four places on each larger street. What they show:

| Streets | Look |
| --- | --- |
| Jurija Gagarina, Milutina Milankovića, Bulevar Crvene armije, Japanska, Partizanske avijacije, Bulevar Zorana Đinđića | Open: wide grass, single or young trees, buildings in full view |
| Bulevar heroja sa Košara, Marka Hristića, Balanička | Almost bare, with staked saplings |
| Bulevar Mihajla Pupina, Omladinskih brigada, Evropska, Antifašističke borbe, Vladimira Popovića | Trees with gaps, many of them beside the parked cars |
| Gandijeva, Nehruova (its northern part), Narodnih heroja, Džona Kenedija, Bulevar maršala Tolbuhina, Marka Čelebonovića, Nikole Dobrovića | Truly leafy, with rows of large trees; Gandijeva has planes between the carriageways too |

The exact shares and heights are estimates by eye from these pictures. Streets without a picture, mostly lanes inside the bloks, follow the open ones. Zemun was not part of the comparison and keeps its closed rows. Mapped trees stay where the survey puts them, but beside a street they grow no taller than its row.

## Grass at the kerb

The main streets have no footway at the kerb: 3.6 m of grass comes first, then the asphalt path. `src/novi/verges.ts` decides where and draws it in the map worker, `verges` in `src/city-trees/rows.ts` finds the stretches clear of junctions, and pedestrians walk behind the strip. Where the survey maps a path close by, no second one is drawn. The strip between two carriageways is grass as well. The width is an estimate; the pictures show 2 to 8 m.

## Small things

`src/novi/props.ts` sets out sports courts, playgrounds, garages, walls and parked cars at their mapped positions (`props-sites.json`, compiled by `node --import tsx scripts/novi/sites.mjs`). Most benches, bins, lanterns, carpet frames and blok signs are placed by rule. The bins are the grey 1.1 m³ kind with red and white strips. Murals and graffiti (`src/novi/art.ts`) are original drawings and do not mark real ones.

## Foot underpasses

Cars cannot use these, so only their mouths exist: the hole in the ground, the stairs, the walls and what stands over them. `src/novi/stairwells.ts` holds the positions and cuts the ground, `src/novi/stairwell-mesh.ts` builds the rest.

| Place | OSM ways | Photographs | Look |
|---|---|---|---|
| Jurija Gagarina, Blok 61 to 44 | 276996850, 316214504, 316214505 | May 2023, September and December 2024 | four steel and glass canopies |
| Bulevar Mihajla Pupina at Ušće | 169670174, 169670182, 169670183 | July 2023 | four canopies with a wedge roof |
| Motorway, Bežanijska kosa | 257846108 to 257846110 | April and August 2024 | low white walls, rusty red beam |
| Motorway, Blok 30 to Studentski grad | 698895037 to 698895039 | aerial; from the motorway June and August 2024, March 2026 | taken to be the same |
| Motorway, Sava Centar | 118597157, 118597160, 118597164 | aerial; from the motorway June 2024, March 2026 | beige walls, brown beam |
| The two ovals at the Arena | 202745204, 200851920, 202791783, 202791784 | April and December 2024, February 2025 | stairs with bar railings, open pits between the legs of the approach |

The passages themselves are a dark recess. Their depth, the number of steps, the parapet between a pit and the motorway side, and the stains are estimates. Some slots stand up to 3.5 m from their mapped position, to clear the kerbs of the game. The building survey shows the canopies at Ušće as four plain buildings, which the game leaves out. It has the stop of Blok 44 inside a canopy, so `stopBeside` moves it to the kerb.

## Landmarks

The offices and institutions of the central bloks are described in [nbc.md](../landmarks/nbc.md), West 65 in [west65.md](../landmarks/west65.md), the buildings by the Sava in [nbe-landmarks.md](../landmarks/nbe-landmarks.md), and the western ones in the `nbw-*.md` notes beside them.
