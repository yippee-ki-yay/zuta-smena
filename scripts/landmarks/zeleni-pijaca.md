# Pijaca Zeleni venac

The model covers the market between Kraljice Natalije and Zeleni venac streets: the two-storey pavilion, four halls with red pitched roofs, four chequered corner turrets, the lattice canopy, open stalls and the shops along the lower street. All geometry is drawn in code.

## Survey

* OpenStreetMap ways 1242290322 to 1242290333 and 1242290354 supply the footprints. The boundary is way [37052931](https://www.openstreetmap.org/way/37052931).
* `zeleniBarrier` drops the generic map wall in front of the lower shops. The rest of the wall stays.
* Floor levels follow `ground.mjs`. Heights are estimated from photographs.
* The mapped lanes inside the market are aisles of the garage below it. They crossed the mapped outlines before this model was added, and still do.

## Is it current?

Checked on 24 December 2026. A [film for the market's centenary](https://www.youtube.com/watch?v=Jhb3fW7QLfo), published on 2 October 2026, shows the pavilion and halls in daylight. A [walk around the area](https://www.youtube.com/watch?v=Yds37WCNHJE) from 2 December 2026 shows road works nearby. Those works are not modelled.

## Visual references

Panoramax 360° images from 2 September 2025 show the roofs from the square. [Pijaca Zeleni venac](https://commons.wikimedia.org/wiki/File:Pijaca_Zeleni_venac_-_panoramio.jpg) on Wikimedia Commons shows the pavilion and stalls. The images and videos were only looked at. None of them is in the game.

The shopfronts on the lower street, the number and position of the stalls, the roof seams and the chequer count are approximations.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs zeleni-pijaca`, then `node --import tsx scripts/landmarks/validate.mjs`. The `zeleni-*` views in `scripts/taxi/scenery.mjs` show each part.
