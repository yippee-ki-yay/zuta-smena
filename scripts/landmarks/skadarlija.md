# Francuska to Skadarlija

The second fare stops on Francuska beside number 16. The driver can see the school zone sign and Nikola Pašić house on arrival. The lower part of Gospodar Jevremova leads down to the restaurant in the pedestrian quarter. The model keeps the taxi on the vehicle street and leaves the existing pickup space free.

## Survey and construction

The footprints, house numbers, mapped store and monument locations, and most storey counts follow the project's Serbia extract from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. [View the junction](https://www.openstreetmap.org/#map=19/44.818266/20.463562). The first number on each line of `skadarlija-data.mjs` is the source way ID. The subsequent ring contains metres along the road and metres to the right of the taxi heading, relative to the stop at 281.75, −918.63 and 0.86045 radians. F stands for Francuska, J for Gospodar Jevremova and S for Skadarska. The runtime uses the same projected positions for the trees, signs, bollards, monuments and outdoor tables. Original building outlines remain active in the collision system.

All geometry, including the lettering, menu boards, bakery poster, display shelves and ornaments, is drawn in code. No imagery or third-party meshes ship with these models. Window counts on obscured façades, courtyard elevations, materials, heights, static lighting, foliage, street furniture, retail occupancies and sculptural poses are interpretations. The scene combines street photographs from different dates and business listings. Shopfronts can change and the maps and menus on signs are decorative. The focused buildings span numbers 10–24 on the right, 21–27 on the left and selected frontages down to Tri šešira. The rest of the district retains the base city.

## Visual references

* [KartaView, Francuska sequence 1563013](https://kartaview.org/details/1563013/35) frames 35–40 cover the arched shop windows and the blue base of number 16. [Frames 41–49](https://kartaview.org/details/1563013/43) show the school panel, stone corner, curved loggias, bakery and pharmacy.
* [KartaView in the opposite direction](https://kartaview.org/details/1593929/825) frames 823–828 give the portal lamps, nameplate, grilles and shop signs. [Frames 829–831](https://kartaview.org/details/1593929/829) show the pedestrian map, Pašić house, thresholds and roofline. [The bakery return](https://kartaview.org/details/1461358/134) informed the recessed doorway, awning and sign.
* The Pašić house details use [011info](https://www.011info.com/upoznaj-beograd/tajne-kuce-nikole-pasica) and [Globalna mreža](https://globalnamreza.rs/kuca-nikole-pasica/).
* [PlanPlus's Francuska directory](https://www.planplus.rs/stari-grad/ulica/francuska/3205), [Rakija Store](https://www.planplus.rs/diskont-pica-rakija-store/128503) and [Pekara Klas](https://www.planplus.rs/pekara-klas/92457) help place the shops. The tricolour hatch at number 18 uses [Pizza Bucko](https://bucko.pizza/) and the [Beograd Travel street view](https://banjeusrbiji.com/beograd/picerija-bucko/).
* The [Tri šešira terrace](https://www.restoranibeograd.com/en/restaurants/restaurant-tri-sesira/), [entrance photographs](https://ba.ekapija.com/browse/2060/restoran-tri-sesira-beograd) and [flower boxes](https://www.beogradnocu.com/docek-nove-godine/restoran-tri-sesira/) informed the three hat ornaments, green shades, red flowers and tables. Nearby references include [Putujući glumac](https://restaurantguru.com/Putujuci-glumac-Belgrade), [the restored sculpture](https://n1info.rs/vesti/putujuci-glumac-se-vratio-na-svoje-mesto-u-skadarliji/) and [the City of Belgrade's Đura Jakšić house](https://www.beograd.rs/cir/zivot-u-beogradu/beogradska-riznica/a112837/Kuca-Djure-Jaksica.html).

## Rebuild

Run from the game root after the map and terrain are present.

```sh
node scripts/landmarks/bake.mjs skadarlija-keys skadarlija-pasic skadarlija-pizza skadarlija-bend skadarlija-hats
node --import tsx scripts/landmarks/validate.mjs
```

The registry lives in `src/landmarks/skadarlija.sites.ts`. The models are streamed in near and far versions with baked ambient occlusion. The static distant city archive is a separate shared build. For isolated previews use a yaw of −40.69985 degrees to align the street with the local x axis.

