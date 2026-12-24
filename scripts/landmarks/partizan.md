# Stadion Partizana

The model covers the bowl with its pitch, track and seating, the south podium with the flagpoles, the west podium, the main stand with its raised entrance and footbridge, the terrace roof, four floodlight masts and the video screen. All geometry and lettering is drawn in code.

## Survey

* [OpenStreetMap relation 138187](https://www.openstreetmap.org/relation/138187) and [way 31794356](https://www.openstreetmap.org/way/31794356) supply the outer edge of the stands. `partizan-rim.mjs` holds that line turned so the pitch lies along x.
* The entrance stands on columns over service way 697879371. Its outline is removed from the street-level collisions in `src/landmarks/ground-plans.ts` and the columns have their own boxes, so the road underneath is open.
* Heights use the terrain samples from `ground.mjs`. The rim is at 135 m and the mast tops at 161 m, estimated from photographs.

## Is it current?

Checked on 24 December 2026. The planned renovation is [reported as postponed](https://hotsport.rs/2026/12/22/stadion-rekonstrukcija-partizan-humska/). The club's [stadium tour film of 23 December 2026](https://www.youtube.com/watch?v=zF09sqzR8Js) shows the seating, track, roof and video screen in use.

## Visual references

BrackoNe's Panoramax panoramas from 17 September 2024 (CC BY-SA 4.0) show the outside from the street: [1](https://panoramax.osm-hr.org/permanent/79/87/47/04/78e6-4518-9909-d5f2a8a59f30.jpg), [2](https://panoramax.osm-hr.org/permanent/1b/08/a4/d8/c8b0-4d20-ba23-cbcf2fdd8c18.jpg), [3](https://panoramax.osm-hr.org/permanent/2f/57/24/60/3ec4-4c60-86e5-d2739cdea0b9.jpg) and [4](https://panoramax.osm-hr.org/permanent/80/6c/c7/a1/3820-479e-915f-9bbd010bfbe5.jpg). The images and film were only looked at. None of them is in the game.

Pier spacing, door positions, the screen picture and the wall towards Humska are approximations. Continuous rows stand in for single seats.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs partizan`, then `node --import tsx scripts/landmarks/validate.mjs`. The `partizan-*` views in `scripts/taxi/scenery.mjs` show each side.
