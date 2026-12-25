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
