# SRC Tašmajdan and Park Tašmajdan

Two models. `tasmajdan` holds the open pools: the 50 m pool, the children's pool, the dark timber stands with the grass bank, the glazed swimming hall under its folded white roof, the cream pavilion and four floodlight masts. `tasmajdan-park` holds the four flower beds with their benches, the star fountain with steps and planters, the banner and the Don Kihot statue. All geometry is drawn in code.

## Survey

* The pool model replaces OpenStreetMap outline 23710165. Terraces, beds and the fountain axis are in `tasmajdan-plan.json`.
* `tasmajdanBarrier` drops the generic basin wall that would hide the star-shaped pools.
* The game terrain has no cut for the pools, so the deck stands on retaining walls above the car park.
* The water uses the pool surface in `src/landmarks/lighting.ts`: moving ripples, threads of light on the floor and a glow from the underwater lamps after dark.

## Is it current?

Checked on 24 December 2026. A [report on the opening of the season](https://www.youtube.com/watch?v=gZ-3FV60Oyk) from 17 June 2026, one on the [children's pool](https://www.youtube.com/watch?v=RpsEzNbra2I) from 21 July 2026 and one on [night swimming](https://www.youtube.com/watch?v=XdDhqPoA-ic) from 6 August 2026 show the pools, the stands, the hall and the pavilion. The park fountain, banner and planters are in a [video from 15 July 2026](https://www.youtube.com/watch?v=iJwnBnS7y0c). Walks from [8 October 2026](https://www.youtube.com/watch?v=XMc5GahEIUI), [7 November 2026](https://www.youtube.com/watch?v=DqRqKt5CQzg) and [4 January 2026](https://www.youtube.com/watch?v=GeikxCosNvc) show the beds and the statue.

## Visual references

The July report gave the pale square paving, the dark boards of the stands, the closed white parasols, the lane lines on the pool floor and the gallery of the pavilion. The videos were only looked at. None of them is in the game.

The pavilion, the children's pool, the masts, the loungers and the benches are placed from video, not from a survey. The street side of the swimming hall was not seen. The stadium, the ice rink, the triangular fountain in the car park and Pravni fakultet are not part of these models.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs tasmajdan tasmajdan-park`, then `node --import tsx scripts/landmarks/validate.mjs`. The `tasmajdan-*` views in `scripts/taxi/scenery.mjs` show each part.
