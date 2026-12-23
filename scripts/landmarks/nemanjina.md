# Nemanjina from Savski trg to Slavija

These eleven pairs of meshes fill the corridor between the existing Savski trg group and Nemanjina 38 at the western edge of the Slavija group. They load by distance from the car. The terrain uses the same 16 m sample grid as the city.

## Geometry and registration

The ground plans, courtyard holes and mapped shops come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The local origin at Kneza Miloša is x = 20.98 m and z = 473.85 m. The U axis runs southeast toward Slavija along Nemanjina at 40.45° from east. V runs southwest toward Birčaninova. A negative ground plan ID denotes a relation. Units are metres. `nemanjina-data.mjs` stores the projected loops for the builders. `src/landmarks/nemanjina.sites.ts` registers replacements, approach setbacks, landscaping and contact boxes. The map keeps its building footprints for collisions.

## Visual references

- The two [Generalštab wings](https://www.openstreetmap.org/way/393198777) use [aerial views](https://me.ekapija.com/sr/news/5352244/gradjevinski-inzenjeri-gradjani-srbije-platice-kusneru-rusenje-istorijskog-spomenika), [the surviving concrete frames](https://insajder.net/prenosimo/studenti-zahtevaju-povlacenje-odluka-o-kompleksu-zgrada-generalstaba-i-ministarstva-odbrane), [the Ministry of Defence banner](https://www.insajder.net/vesti/icomos-srbija-predlogom-novog-zakona-zgrada-generalstaba-se-tretira-kao-opasna-rusevina) and [RTS coverage of the cancelled hotel project](https://www.rts.rs/lat/vesti/politika/6085373/generalstab-kusner-hotel-zgrada.html). The missing middle of the northern block follows the surviving floor plates. The B wing's banner uses original relief geometry.
- The [Government of Serbia building](https://www.dvorcisrbije.rs/en/building-of-the-ministry-of-finance-of-the-kingdom-of-yugoslavia-government-building-of-the-republic-of-serbia/), [cupola sculpture](https://lepotesrbije.alo.rs/kultura/vesti/36307/njen-lik-se-nalazi-u-nasim-licnim-kartama-da-li-znate-ko-je-zena-cija-statua-krasi-vladu-srbije-foto.html), [Foreign Ministry](https://www.politika.rs/sr/clanak/496085/kosnica-moderne-srpske-diplomatije) and [old Generalštab](https://www.slobodnaevropa.org/a/generalstab-srbija-ministar-istraga-zakoni/33611102.html) informed the corner drums, masonry, flags, columns and window surrounds.
- [History of the court building](https://www.vrh.sud.rs/sites/default/files/attachments/ISTORIJA%20zgrade%20suda%202013.pdf), [Nemanjina's heritage buildings](https://www.politika.rs/sr/clanak/531288/Nemanjina-saobracajno-cvoriste-i-saboriste-kulturnih-dobara) and the [completed railway restoration](https://www.politika.rs/sr/clanak/499786/zavrsena-obnova-zgrade-srpskih-zeleznica-u-nemanjinoj) informed the civic buildings. Three clock nodes [west](https://www.openstreetmap.org/node/10296995157), [north](https://www.openstreetmap.org/node/10296995158) and [south](https://www.openstreetmap.org/node/10296995159) locate the tower by Hajduk Veljkov park.
- The [VII Regiment barracks at Resavska](https://www.novosti.rs/beograd/vesti/1157679/kulturno-dobro-xix-veka-kasarna-7-puka-centru-beograda-odoleva-vremenu-foto-video) has a projecting diagonal gatehouse with paired turrets above the two street wings. The [ministry offices](https://www.novosti.rs/drustvo/vesti/1509285/sutra-novoj-adresi-oglasio-republicko-fond-zdravstveno-osiguranje-rfzo) and [Nemanjina 22 entrance](https://www.blic.rs/vesti/drustvo/visokoskolske-ustanove-u-srbiji-se-prikljucuju-u-spiri-sistem-od-2026-godine/73ftx4l) informed the office block's distinct service floor, upper window strips and deep entrance canopy.
- The [Akademija 28 corner](https://belgrade-beat.com/attractions/academy-28), [pension insurance offices](https://www.politika.rs/sr/clanak/568549/pio-rekonstrukcija), [facade renovation](https://forbes.n1info.rs/biznis/otkrivamo-odobren-pocetak-radova-na-rekonstrukciji-zgrade-fonda-pio-u-nemanjinoj-posao-dobio-gat-dejana-slijepcevica/) and [Pekara Trpković storefront](https://www.tasteatlas.com/trpkovic-bakery) informed the eastern end of the block. The model assumes the PIO renovation has removed the exterior air conditioners as specified.
- [KartaView](https://kartaview.org/map/) ground-level street photographs, including sequence 7129177 from 2023 and frames 327495201 and 433587017, helped check the setback and massing of Palata Jadran at number 4 and the storefronts at numbers 28–36.

Photographs served as visual references. The shipped facades, lettering, sculpture and signs are procedurally drawn. The models estimate heights, depths of recesses, ornament, visible damage, lighting, tenancy and upper floors from available views. Construction and shop signs may have changed. Clock hands and banners are static. Interiors and accessible ruins are outside the scope of these street models.

## Rebuild

From the repository root, run these commands and refresh the project-wide distant archive when the other groups are ready.

```sh
node scripts/landmarks/bake.mjs nemanjina-general-a nemanjina-general-b nemanjina-vlada nemanjina-msp nemanjina-court nemanjina-railway nemanjina-puk nemanjina-stari nemanjina-office nemanjina-jadran nemanjina-labour
node --import tsx scripts/landmarks/validate.mjs
```

## Street checks

The saved ground-plan loops are in metres. To compare them with a refreshed map extract, project the local map points `x,z` into `u,v` with the inverse rotation in `nemanjinaClear`. Round the projected results to two decimal places. Keep inner rings with their parent relations, and leave the projection origin and the site anchors in sync with the builders.

For a quick visual check in development, use the following calls individually. Each places the Yugo on the nearest legal road. The route begins at the pastry shop and goes downhill toward Savski trg.

```js
await game.go(321, 734, -.871)
await game.go(93, 537, -.871)
await game.go(23, 471, -.871)
await game.go(-88, 381, -.871)
```

At Kneza Miloša, look northeast to see the exposed cross-bracing and the gap in the northern wing. Look northwest to check the Government entrance against the curb. From Hajduk Veljkov park the clock is visible over the long facade of the railway offices. The trees beside Trpković occupy mapped positions, so the shop sign passes in and out of view along the sidewalk.
