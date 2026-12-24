# Hotel Metropol, Tehnički fakultet and Vukov spomenik

Three neighbours on Bulevar kralja Aleksandra. All geometry and lettering is drawn in code. `monument-kit.mjs` holds the seated figure and balustrade that they share.

## Survey

* Hotel Metropol Palace uses OpenStreetMap relation [10572941](https://www.openstreetmap.org/relation/10572941) and canopy way [743821435](https://www.openstreetmap.org/way/743821435). The canopy covers the hotel drive, so `ground-plans.ts` keeps only the lobby and two columns for collisions.
* The faculty uses relation [9491979](https://www.openstreetmap.org/relation/9491979), with its four courtyards.
* The Vuk Karadžić monument stands on platform way [290622427](https://www.openstreetmap.org/way/290622427). The way it faces is read from photographs.
* Terrain comes from `ground.mjs`. Heights are estimated from map tags and photographs.

## Is it current?

Checked on 24 December 2026.

* Metropol: [walk from 7 November 2026](https://www.youtube.com/watch?v=SlnlLpXD9wM)
* Tehnički fakultet: [walk from 7 December 2026](https://www.youtube.com/watch?v=GjMmjxzhRCM)
* Vukov spomenik: walks from [26 November 2026](https://www.youtube.com/watch?v=6X5VJKkLpXg) and [9 June 2026](https://www.youtube.com/watch?v=l7haw51NetI)

## Visual references

Wikimedia Commons photographs: Hotel "Metropol", Beograd 01 and 03, Beograd - Hotel Metropol (43569116010), Zgrada Tehničkog fakulteta, Beograd 01 and 06, Tehnički-fakulteti-Beograd-20240509, and Spomenik Vuku Karadžiću u Beogradu 01 and 06. The images and videos were only looked at. None of them is in the game.

The statues are simplified figures, not copies of the sculptures. The reliefs on the faculty are plain shapes. The rear façades, exact bay counts, flags and planting are approximations.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs metropol tehnicki vuk`, then `node --import tsx scripts/landmarks/validate.mjs`. The `metropol-*`, `tehnicki-*` and `vuk-*` views in `scripts/taxi/scenery.mjs` show each part.
