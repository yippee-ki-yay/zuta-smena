# Belgrade as an Underground 2 track

A pilot: 1.8 × 1.8 km of the centre, from Slavija over Terazije to Brankov most
and the Sava, written as track files for the PC version of Need for Speed
Underground 2. Roads, buildings, street light and collision. No traffic, races,
minimap or trees.

**It has not been loaded in the game yet.** The files are checked by the reader
in this folder, which was written from the same notes as the writer. A shared
misunderstanding of the format would pass every test here.

```bash
node --import tsx scripts/ug2/build.ts   # writes artifacts/ug2
node --import tsx --test tests/ug2.test.ts
npx vite                                  # then open /scripts/ug2/viewer.html
```

The viewer shows the finished files and nothing else, and drives a lap by
itself. W, A, S, D take over, L returns to the lap, R to the road. Its handling
is a stand-in. Underground 2's own comes with the game.

| File | |
| --- | --- |
| `bake.ts` | map of the taxi game to sections: ground, bridge, buildings, landmarks, lamps, walls |
| `trapezoids.ts` | cuts the ground so that no two surfaces overlap |
| `textures.ts` | tiling textures as DXT1 |
| `format.ts`, `chunks.ts` | the writer |
| `read.ts` | the reader, with the game's way of finding the road under a car |
| `loop.ts` | the 6 km test lap |

## What the files hold

`STREAM<track>.BUN` has one block of models, placements and collision for each
section of 256 m, and `<track>.BUN` the table of sections, their outlines and
what is visible from each. The taxi map has z to the south, the track y to the
north and z up.

- Collision keeps positions to 1/8 m within ±4096 m and heights within ±128 m
  of each polygon's base. A larger map must stay inside that square.
- A search for ground stops at the first wall of a cell. The order is ground,
  then the backstop a few centimetres below it, then walls.
- Textures go into the section X0 that stays loaded.

## Not settled without the game

- Two fields in the header of a model list, and the texture pack header.
- Which side of a triangle the game draws.
- The preculler index, written as "none".
- How much of a section fits in the streaming memory. The heaviest has about
  22,000 collision polygons, by the end of Brankov most.
- Merging `<track>.BUN` into the game's own, which also holds lights, sky,
  races and shops. It needs the player's own copy. Keep a backup of `TRACKS`.

## Credits

Map data © OpenStreetMap contributors, under the
[ODbL](https://opendatacommons.org/licenses/odbl/). Say so wherever the track is
shared. Terrain from the Copernicus DEM. Surface photographs from Poly Haven,
CC0. The format was learnt from the public notes of the vita-nfsu2 and OpenUG2
projects. No code or files of theirs or of Electronic Arts are included.
