# Konak kneginje Ljubice, Kneza Sime Markovića

The model covers the house, its rounded bay and gable, the roof lantern and chimneys, and the brick and iron fence along the street. All geometry is drawn in code.

## Survey

* OpenStreetMap way [38575518](https://www.openstreetmap.org/way/38575518) supplies the footprint and way [39316164](https://www.openstreetmap.org/way/39316164) the garden edge.
* The opening in the fence follows the mapped path to the door.
* Floor and fence levels follow `ground.mjs`. Heights are estimated from photographs.

## Is it current?

Checked on 24 December 2026. A [video from 12 February 2026](https://www.youtube.com/watch?v=lDzUyhehtGw) shows the house.

## Visual references

Wikimedia Commons photographs: Beograd Konak kneginje Ljubice, Konak kneginje Ljubice, Beograd, Bočna strana Konaka kneginje Ljubice, and Konak kneginje Ljubice 1. The images and video were only looked at. None of them is in the game.

The fence bars, plaster ornament, coat of arms and window spacing are simplified. The rear and side façades repeat the front windows. The garden sculptures are not modelled.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs konak`, then `node --import tsx scripts/landmarks/validate.mjs`. The `konak-*` views in `scripts/taxi/scenery.mjs` show each part.
