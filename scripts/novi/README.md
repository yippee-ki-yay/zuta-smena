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
| ribs61 | 61, 62, 64 | ribbed concrete, tall windows with steel rails |
| raw23 | 22, 23 | raw concrete, timber shutters, boxed balconies |
| tv28 | 28 | pebbledash and the bevelled "television" window frames |
| panel | 19a, 24, 25, 44, 63, 71, 72 | white storey-high panels |
| band45 | 30, 45, 70, 70a | stained parapets and brick gables |
| modern | 12, 20, 32, 65, 67, A Blok, West 65 | render, brown brick, tall windows |
| loggia50 | 7, 7a, 34 | rendered houses with painted loggias |

The match between a blok and its family comes from photographs of bloks 1-5, 7, 8, 11, 21-24, 28-30, 33, 34, 37, 38, 44, 45, 61, 63, 64, 70 and 70a. The other bloks use the closest family by age and height and are a guess. Which flat has a closed shutter, a glazed loggia or an air conditioner is invented.

## Trees

`src/novi/trees-mesh.ts` holds the crowns of both banks (see `scripts/trees.md` for the old city), a clipped hedge and a bush on one sheet, `public/textures/novi-leaves.webp`, which `node scripts/novi/leaves.mjs` draws. `src/novi/trees.ts` plants them. Each boulevard has its own row: old planes on Bulevar Mihajla Pupina, closed crowns on Nehruova, and only single trees on the wide verges of Jurija Gagarina and Milutina Milankovića. Groves stand inside the bloks, denser in the older ones, and keep 8.5 m from the larger roads. The rows follow April 2025 aerials and street photographs from 2015 to 2017. The city plan for Blok 70a names the species. Single trees off the mapped positions are invented.

## Small things

`src/novi/props.ts` sets out sports courts, playgrounds, garages, walls and parked cars at their mapped positions (`props-sites.json`, compiled by `node --import tsx scripts/novi/sites.mjs`). Most benches, bins, lanterns, carpet frames and blok signs are placed by rule. The bins are the grey 1.1 m³ kind with red and white strips. Murals and graffiti (`src/novi/art.ts`) are original drawings and do not mark real ones.

## Landmarks

West 65 is described in [west65.md](../landmarks/west65.md), the buildings by the Sava in [nbe-landmarks.md](../landmarks/nbe-landmarks.md), and the western ones in the `nbw-*.md` notes beside them.
