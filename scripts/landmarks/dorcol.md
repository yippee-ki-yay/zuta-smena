# Dorćol, 25. maj

These are original meshes baked from the local [OpenStreetMap data](https://www.openstreetmap.org/copyright) and the game's terrain. The photos and architectural studies below are references. Their images are not distributed with the game.

## Sports centre

The 238 m extent of [way 341935498](https://www.openstreetmap.org/way/341935498) follows the indoor swimming hall, central pavilion, bridge and riverfront restaurant at Tadeuša Košćuška 63. The indoor [pool](https://www.openstreetmap.org/way/846939276) confirms the orientation of the hall.

The roof is a ruled hyperbolic paraboloid through the four mapped corners, with analytical surface normals. The [Architectuul building notes](https://architectuul.com/architecture/25-may-sportcenter) record spans of 107 m and 60 m. The game retains the slightly asymmetric mapped perimeter. The shell rise, framing dimensions and intermediate elevations are reconstructed. The public stair, glass lobby, five flagpoles and neighbouring service fronts draw on [the Politika gallery](https://www.politika.rs/sr/clanak/435037/grad-preuzeo-sportski-centar-milan-gale-muskatirovic).

The restaurant's upper floor is an approximately 900 m² triangle on one central circulation core. A glass bridge connects to the main lobby. Its former dining room, Dunavski Cvet, was converted to Wellness Sky. See the [Belgrade Architects Association project](https://dab.rs/index.php/projekti/item/881-wellness-sky), [Snežana Ristić in Oris](https://www.oris.hr/files/pdf/zastita/2/Oris.56_Antic.4od7.Dunavski.cvet.pdf) and [the quay view at dusk](https://sovietmodernism.com/2018/02/25/25th-may-sports-centre-belgrade-serbia/). The north point overhangs service way 982300898. Its underside must remain open. The street-level business names follow the source extract, including Panta Rei, Džumbus, Tradicija, Kafe Pauza and Markoni Sport. The individual display treatments and lights are illustrative.

## Pools and parking

The separate outdoor model includes the [site](https://www.openstreetmap.org/way/416577880), [children’s pool](https://www.openstreetmap.org/way/416577881), [irregular leisure pool](https://www.openstreetmap.org/way/416577882), [lap pool](https://www.openstreetmap.org/way/416577883) and [Blue Wave pavilion](https://www.openstreetmap.org/way/846939277). The southern fence sits 2.2 m inside the sports-area outline to clear the lane width used by the driving simulation. The three basin outlines retain their mapped locations. The deck uses its own level above the inclined ground. Its white parasols, starting blocks and small red umbrella fountain draw on [Film in Serbia](https://www.filminserbia.com/location/sports-center-milan-gale-muskatirovic/) and [the outdoor pool photographs](https://www.telegraf.rs/vesti/beograd/3088915-sportski-centar-pored-imena-milan-gale-muskatirovic-nosi-ime-i-25-maj-subnor-zahvalan-vucicu). The fountain streams are static details. The pool water uses the runtime reflection and ripple shader.

The [car park](https://www.openstreetmap.org/way/193631110) is visible across the lawns from Dunavska. The six painted parking strips fit between mapped aisles. [Zoran Mesarović’s night photograph](https://zoranmesarovic.com/dorcol-25-maj) shows the illuminated approach. The game selects parked cars from 44 bay positions using its normal traffic density. Keep the row origins and pitch in `dorcol-gale.mjs` aligned with `dorcolParking` in `src/landmarks/dorcol.sites.ts`.

## Rebuild

Run `node scripts/landmarks/bake.mjs dorcol-gale dorcol-bazeni` with the active coverage grid and then `node --import tsx scripts/landmarks/validate.mjs`. The baked files have close and distant geometry. The runtime recognises the horizontal glass surfaces of `dorcol-bazeni` as water.
