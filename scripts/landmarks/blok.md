# Piramida and the Gandijeva corner

`blok-piramida` covers the retail complex in Blok 44, Novi Beograd, between Jurija Gagarina and the Gandijeva taxi stop. Its two principal blocks, stepped pavilions, kiosks and neighbouring retail frontages occupy 12 building outlines. The runtime uses a single landmark with two levels of detail. Both keep the existing street and collision layout.

## Reference and interpretation

- The source outlines, levels and storefront locations come from the project’s `public/map/b/-12_1.bg` tile, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL, via [Geofabrik’s Serbia extract](https://download.geofabrik.de/europe/serbia.html). The generator reads 175 mapped tenant records, groups them by edge, and orders units by their position on that edge. Closely spaced entries are combined or omitted where a door would be too narrow. Signs abbreviate some names and use Latin lettering. Tenants can change.
- [Imenik](https://www.imenik.rs/trzni-centar-piramida) and [PlanPlus](https://www.planplus.rs/trzni-centar-piramida/3903) identify the retail complex and Jurija Gagarina address. [Hleb & Kifle](https://hlebikifle.rs/lokacije/?pismo=lat) and [PlanPlus’s Bex listing](https://www.planplus.rs/bex-express-kurirska-sluzba-paket-shop/92893) identify the separate Gandijeva 148A frontage by the taxi stop.
- [Petar Milošević’s glass roof photograph and location](https://commons.wikimedia.org/wiki/File%3APyramid_roof_of_Piramide_Shopping_Center_%28Blok_44%2C_Belgrade%29.jpg) informed the skylight and adjacent spiral staircase. [D-art’s directions](https://posteljina.net/lokacija-novi-beograd/), [Beograd Inndex](https://belgrade.inndex.rs/lokacije/soping/trzni-centri/trzni-centar-piramida) and [Spotted by Locals](https://www.spottedbylocals.com/belgrade/piramida/) informed the gallery layout, white rails and entrance. [M&M Optic](https://www.011info.com/optika/mm-optic) provided context for the shopfront materials and signs.

The entry recess makes the spiral visible from the arcade. It remains closed at street level. Heights, shop dimensions, placement of stairs within the block, sign designs, lighting and displays are artistic approximations. The generator builds these from geometry without importing photos. The game’s shared materials provide reflections, masonry relief and day/night illumination.

## Rebuild and verify

```sh
node scripts/landmarks/bake.mjs blok-piramida
node --import tsx scripts/landmarks/validate.mjs
node scripts/landmarks/preview.mjs blok-piramida,0,115,136,0,5,8,57,-15 blok-piramida,138,8,-412,0,7,-4,23,-15,184,-163
```

With Vite running, `node scripts/landmarks/blok-check.mjs http://127.0.0.1:5173` checks that the site loads at the taxi stop, suppresses all 12 ordinary building meshes and exposes both levels of detail. It renders seven views through the game’s own lighting and postprocessing and checks for HTTP, browser and WebGL errors. Look under `.cache/landmarks/blok-live-*.jpg` for the captures.

