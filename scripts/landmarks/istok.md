# Pionir and Bogoslovija

The models use the local [OpenStreetMap extract](https://www.openstreetmap.org/copyright) in game metres. Their entrances, projected faces, architectural letters and lights are baked geometry. The listed photographs serve as visual references. No image files from the sources are included.

## Pionir

The two halls follow [the arena](https://www.openstreetmap.org/way/146348530) and [the ice hall](https://www.openstreetmap.org/way/395577680) separately. The main arena address is 53.4 percent along the south elevation of Čarlija Čaplina 39. The access roads, clipped corners and west entrance wing set the available space for outdoor stairs and flagpoles.

The [Tašmajdan complex](https://tasmajdan.rs/en/hall-aleksandar-nikolic/) gives the hall’s current name. The [DAB modern architecture register, p. 165](https://www.dab.rs/downloads/REGISTAR%20MODERNE%20ARHITEKTURE%20I%20URBANIZMA%20U%20SRBIJI%201945-1990%20s.pdf#page=165) shows the two structures together and the ice rink roof rhythm. Its stepped transverse canopy, gold inscription, street furniture and kiosk follow [Vladimir Marković’s photos for Alo](https://www.alo.rs/vesti/drustvo/mesto-gde-su-svirali-dire-straists-i-the-prodigy-pevala-tina-tarner-i-gde-je-najstarija-beogradska-ledena-dvorana/290385/vest). The main hall’s angular concrete supports, exposed brick, external galleries and yellow roof vents draw on [Beograd bez arhitekture](https://arhitekturabezbeograda.wordpress.com/2009/09/11/hala-pionir-dvorana-za-gledanje-i-spolja-i-iznutra-pioneer-hall-a-hall-for-pride/) and [Mondo’s photographs of the arena](https://mondo.rs/Sport/Kosarka/a878500/Pionir-je-hala-Aleksandar-Nikolic-kapacitet-10.000-mesta.html).

## Roundabout

All 30 corners of [Stambena kula Karaburma](https://www.openstreetmap.org/way/385632008) locate the apartment walls and triangular loggias. The [City of Belgrade](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a87153/Toblerone-sa-17-spratova-neobicna-beogradska-zgrada.html) documents Rista Šekerinski's 17 floors. The open and enclosed balcony treatments draw on [SOSBrutalism](https://www.sosbrutalism.org/cms/16412141) and [Bankfoto](https://bankfoto.info/zdjecia/stambena-kula-w-belgradzie-toblerone-tower-toblerone-zgrada/). The name and position of All Star on the [adjoining wing](https://www.openstreetmap.org/way/1279179787) are mapped. The café's styling, tables and pendants are illustrative.

The roundabout’s blue sculpture shares the tower's model file. Its elevation is sampled separately at the island centre. The three supports, 8.5 m scale and Byzantine blue refer to Kosta Bogdanović’s Tripod as described by [Gradnja](https://www.gradnja.rs/tripod-kod-bogoslovije-kosta-bogdanovic/) and [Beograd uživo](https://www.beograduzivo.rs/info/gradske-vesti/obisli-smo-novu-skulpturu-tripod-na-bogosloviji-foto/). The folded profile and base are approximations.

## Mije Kovačevića 11

The [seminary](https://www.openstreetmap.org/way/1395677721), [faculty](https://www.openstreetmap.org/way/1395677722) and [courtyard chapel](https://www.openstreetmap.org/way/691087693) retain their separate plans. The two street-facing portals stand at the original door fractions of 54.1 and 51.2 percent. See [Belgrade Beat](https://belgrade-beat.com/attractions/faculty-of-orthodox-theology), [the main entrance](https://insajder.net/prenosimo/dekan-pravoslavno-bogoslovskog-fakulteta-tvrdi-da-su-ga-studenti-u-blokadi-napali) and [the brick façade and garden](https://n1info.rs/vesti/u-cijim-su-rukama-kljucevi-blokade-bogoslovskog-fakulteta/). The lettering identifies each institution. The exact masonry pattern, hidden elevations, relative heights, planting and lighting are reconstructed.

## Rebuild

Run `node scripts/landmarks/bake.mjs istok-pionir istok-ledena istok-kula istok-bogoslovija` after preparing the terrain. The site list and collision proxies are in `src/landmarks/istok.sites.ts`. The terrain sampler follows the current coverage grid. Use `node --import tsx scripts/landmarks/validate.mjs` to check the runtime geometry.
