# Pijaca Skadarlija (Bajlonijeva pijaca)

The model covers the market between Džordža Vašingtona, Cetinjska and Đorđa Jovanovića: four rows of shops, six rows of covered stalls, the Mlečna hala with its green hipped roof, the Panda department store, the gate board and the Sebilj fountain on the corner towards Skadarlija. All geometry is drawn in code.

## Survey

* OpenStreetMap supplies the footprints. The model replaces outlines 303549953 and 168089366. The shop and stall rows are in `pijace.json`, which also gives `src/landmarks/pijace.sites.ts` its collision boxes, so a counter stops a car where it is drawn.
* The game's map has no markets at the taxi stops of the same name. The positions come from the mapped polygons.
* Heights are estimated from the videos below.

## Is it current?

Checked on 24 December 2026. A [walk through the market](https://www.youtube.com/watch?v=EWpDLTtezz4) from 20 December 2026 and [another from 20 November 2026](https://www.youtube.com/watch?v=9W6x97NiPaY) show the shop rows, the flower stands and the Sebilj. Videos from [27 April 2026](https://www.youtube.com/watch?v=trXV2KVN7KU) and [13 February 2026](https://www.youtube.com/watch?v=T0-hEmqGvzY) show the stalls and the yard.

## Visual references

The November video gave the turquoise parapet above the gyros shop and the kiosk, the maroon awning of Cvećara Leptir, the striped awnings and the buckets of flowers on stepped stands. A photograph of the Sebilj on Wikimedia Commons gave its timber lattice and copper cap. The videos and images were only looked at. None of them is in the game.

Shop names such as Špajz, DMV and Kiflizza come from the map. VOĆE, DUVAN and similar names are fillers where no sign could be read. The stock behind the windows, the produce on the counters and the position of the parasols are approximations.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs bajloni`, then `node --import tsx scripts/landmarks/validate.mjs`. The `bajloni-*` views in `scripts/taxi/scenery.mjs` show each part. The surfaces are described in [finishes.md](finishes.md).
