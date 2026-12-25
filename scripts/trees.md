# Trees of the old city

East of the Sava every street has the trees that recent street pictures show. Novi Beograd is planted by `src/novi/trees.ts`; both banks share its models, its leaf sheet and its instancing.

| File | What it holds |
| --- | --- |
| `src/city-trees/streets.ts` | The survey: rows of each street, single trees, park mixes, park avenues |
| `src/city-trees/species.ts` | Species names, crown width, leaf tints, and the model each one uses |
| `src/city-trees/rows.ts` | Which row belongs to a side of a segment, mown strips, where people walk |
| `src/city-trees/plant.ts` | Plants one tile |
| `src/city-trees/ground.ts` | Paints the mown strips and their footpaths into the ground, in the map worker |
| `src/city-trees/lamps.ts` | Lamp places, shared with `src/street.ts` so that trees stand between the lamps |
| `src/novi/trees-mesh.ts` | The models, three levels of detail each |
| `src/tree-beds.ts` | Earth beds |

## A row

`row('maple 8, plane 1',[7,10],7,{...})` means eight maples to one plane, 7 to 10 m high, 7 m apart. The options are the side of the street (`side`, or `facing` a point), a box of map metres (`at`), a mown strip instead of pits (`grass`), a second row behind the first (`behind`), the strip between two carriageways (`median`), the distance from the kerb (`off`), the share of empty places (`holes`), old trees between young ones (`old`), and streets where the map already has each tree (`mapped`). An empty list keeps a street bare.

Where cars park along the kerb, the spacing becomes a multiple of the 6.7 m parking bay, so that trunks stand between the cars.

## Sources and what is assumed

The survey used dashcam and street pictures from 2022 to 2025. The pictures were only looked at; none of their pixels are in the game.

* Streets listed in `streets.ts` follow the pictures for species, side and bed. Heights and spacing were estimated by eye.
* Every other named street follows a rule: one species drawn from the usual mix, 7 to 9 m apart, 15 to 25 percent of the places empty. Main streets get both sides; of the side streets 30 percent get both, 32 percent one side and the rest none. The draw depends on the street name, so it never changes. **These rows are not observed.**
* A single tree of the map keeps its place and takes the species of its street.
* No iron tree grates were seen, so there are none.
* The great plane by the residence of Prince Miloš in Topčider is 34 m high as recorded. Its real crown is about 49 m wide and lopsided. The model is round, so it is 29 m wide and clears the house, which is 13 m from the trunk.

## Leaves

`node scripts/novi/leaves.mjs` draws `public/textures/novi-leaves.webp`. The third row of the sheet holds the lobed leaf, the horse chestnut, the pagoda tree and four barks.

`node --import tsx --test tests/city-trees.test.ts` checks ten real tiles for trees on carriageways, in houses or too close together, and that bare streets stay bare.
