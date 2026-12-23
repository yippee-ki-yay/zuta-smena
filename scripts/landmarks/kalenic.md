# Kalenić pijaca, Vračar

This model follows the established open market between Maksima Gorkog, Njegoševa and Viška. It includes the old gateways, the parallel pairs of shops on both main streets, the dark market halls, the produce yard and the flower booths. Kiosk glazing, food counters, scales and Cyrillic signs use the game’s existing glass and lighting materials. The nearby taxi stop faces Tropic and Mlečno carstvo.

## Evidence and limits

- The [market perimeter](https://www.openstreetmap.org/way/39700723), [taxi rank](https://www.openstreetmap.org/node/709329193), [Maksima Gorkog gate](https://www.openstreetmap.org/node/5076785556) and [Njegoševa gate](https://www.openstreetmap.org/node/5076785557) are mapped by [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via [Geofabrik](https://download.geofabrik.de/europe/serbia.html). The bake reads 24 outlines from `public/map/b/2_1.bg` and `2_2.bg`. Collision walls follow the original footprints. Mapped shop records determine signage order along each edge, including [Tropic](https://www.openstreetmap.org/node/13028096046), [Mlečno carstvo](https://www.openstreetmap.org/node/13028096044) and [Dekin dućan](https://www.openstreetmap.org/node/13028096042).
- [Beogradske pijace’s market history](https://www.bgpijace.rs/?p=266) describes the 2016 changes, 58 new units along the two streets, 492 stands and 23 flower booths. The yard represents the stand count as 246 opposing pairs and arranges the 23 flower booths along Viška. The signs use the operator’s [published green market hours](https://www.bgpijace.rs/?page_id=56).
- [Telegraf’s coverage of the gate restoration](https://www.telegraf.rs/vesti/beograd/2327851-evo-dokle-se-stiglo-sa-uredjenjem-kalenic-pijace-foto) identifies the north and south entrances and modular street kiosks. [Blic’s entry photograph](https://www.blic.rs/vesti/beograd/tezga-na-ovoj-pijaci-u-beogradu-kosta-skoro-7000-evra/t5xfccm) informed the green ironwork and signs. [The shop alley](https://24sedam.rs/beograd/vesti/40170/velika-ulaganja-za-urbane-promene-kalenic-pijaca-posle-rekonstrukcije-bice-neprepoznatljiva-foto/vest), [flowers and awnings](https://www.sd.rs/vesti/beograd/odrzivi-beograd-kalenic-pijaca-srce-beograda-koje-spaja-tradiciju-i-modernost-2024-12-10) and [evening market](https://www.telegraf.rs/vesti/beograd/3967870-na-pijaci-kalenic-veceras-beogradski-nocni-market) informed the counter details.

Heights, stall spacing, roof profiles, opening widths, gate decoration and interiors are approximations. The designer shortened some names to fit. Price cards are illustrative, and individual tenants may change. The market is static scenery with night lighting. The model contains no copied photographs or raster signs.

## Rebuild and verify

```sh
node scripts/landmarks/bake.mjs kalenic
node --import tsx scripts/landmarks/validate.mjs
node scripts/landmarks/preview.mjs kalenic,145,114,-65,0,3,-4,48,0,118,-77 kalenic,278,71,-159,0,3,0,31,0,120,-120
```

With Vite running, `node scripts/landmarks/kalenic-check.mjs http://127.0.0.1:5173` loads the registered stop, checks the nearest static obstacle and samples both approaches to the positions picked by the passenger code. It confirms mesh replacement, both LODs, collision boxes and browser/WebGL health. Eight views go to `.cache/landmarks/kalenic-live-*.jpg`.

