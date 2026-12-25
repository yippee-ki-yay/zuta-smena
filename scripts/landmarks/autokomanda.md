# Autokomanda

The model adds the sign gantry over the northbound flyover and three kiosk cabins beside the tram stop. All geometry is drawn in code.

## Survey

* The gantry stands at 547, 2187.6 on the deck of OpenStreetMap way 195144117, which was at 97.77 m there when it was placed. The legs are outside the guard rails and the beam clears the lanes by 5.7 m.
* The cabins replace outlines 1316056089, 1316056090 and 1357826651.
* The game already draws the shelter of the stop "Franše d'Eperea", so the model leaves it alone.

## Road levels

The 16 m height map averages the motorway with the decks and the junction above it. `src/spans/underpass.ts` lowers the motorway to 90.05 m under the decks, with a retaining wall on the junction side and grass slopes elsewhere. `src/spans/autokomanda.ts` holds the flyover level past the southern link, which is signed for 4.2 m, and adds the rails along the exposed deck edges. Street View from August 2026 shows both underpasses. The heights of the decks between them come from `scripts/spans/levels.mjs`, which also dips the slip road on the far side below them. The motorway's level is estimated from the headroom, not surveyed.

## Is it current?

Checked on 24 December 2026. A [drive over the interchange](https://www.youtube.com/watch?v=Adt8i1t9lKA) from 13 November 2026 shows the gantry with the white "Центар" board and the green board for Šid and Novi Sad. Drives from [17 November 2026](https://www.youtube.com/watch?v=ZztuhWW7SiI) and [10 March 2026](https://www.youtube.com/watch?v=gbAWK1T2ogo) and Panoramax sequences from 12 November 2025 and 6 March 2026 show the stop and the cabins.

## Visual references

The videos gave the layout of the two boards, the cameras above the beam and the peaked roofs of the cabins. They were only looked at. None of them is in the game.

The second gantry, the blue truss footbridge further along the motorway, the depot sheds and the billboards could not be placed with confidence and are not modelled.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs autokomanda`, then `node --import tsx scripts/landmarks/validate.mjs`. The `autokomanda-*` views in `scripts/taxi/scenery.mjs` show each part.
