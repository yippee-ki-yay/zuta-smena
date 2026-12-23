# East Terazije and Trg Nikole Pašića

The six building models follow ways 295686327, 393169144, 393169146, 393169148, 393169169 and 393169170 in the local extract. The square uses way 89810543 for the pool, node 506116755 for the bronze and the mapped planting beds. Plans, floor counts and points of interest come from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via [Geofabrik Serbia](https://download.geofabrik.de/europe/serbia.html).

The models are original geometry. References below informed the shapes, palette and inscriptions. No source photographs are embedded. Storefronts combine documented businesses from different years. Interior displays, posters, blind positions, roof equipment, rear walls and smaller details are interpretations. Dimensions above street level are estimated from floor counts and photographs unless stated otherwise.

## Street frontages

- **Hempro, Terazije 8** — The nested stone frame, projecting blank panel, twelve-bay glass wall and upper terrace follow the [011info account of Aleksej Brkić](https://www.011info.com/ko-je-bio/aleksej-brkic--jedan-od-najsvestranijih-srpskih-arhitekata) and [Blic street view](https://www.blic.rs/kultura/vesti/fotografije-o-beogradskoj-arhitekturi/lmy5cjj). [Extreme Intimo](https://rs.extremeintimo.com/prodavnice/index/view/id/105) lists the street address.
- **Robna kuća Beograd, Terazije 15–23** — The changing angle of the shopping arcade, air conditioners, mezzanine and roof shade use the [011info street photograph](https://newsletter.011info.com/uploads/Magazin/2018/04/25/200/1280x720_P1070712.jpg). [RK Beograd's tenant list](https://rkbeograd.rs/terazije-brendovi/) identifies OVS, dm, Obuća Metro and Deichmann. Caruso is a mapped restaurant.
- **Hotel Kasina, Terazije 25** — [HORES elevation](https://hores.rs/hores/hotel_images/01_71-Hotel-Kasina.jpg), [Telegraf hotel history and upper lettering](https://www.telegraf.rs/vesti/beograd/3140589-hotel-kasina-osnovao-je-jedan-veliki-covek-tu-su-se-drzali-balovi-i-prve-bioskopske-projekcije), [Turistički klub entrance](https://www.turistickiklub.com/upload/hoteli/37_5b3bbaecedc041a8e7729ee57c9128d7.jpg), [terrace](https://www.turistickiklub.com/upload/hoteli/37_1e6db2e58101b72f895b24d253ac1ce8.jpg) and [Yelkz restaurant doors](https://yelkz.livejournal.com/250247.html). The projecting loggias, window rails, portico and red sunshades combine these views.
- **Terazije 27** — [eKapija aerial view](https://ba.ekapija.com/thumbs169/privredna_komora_srbije_1_071124_tw1024.jpg), [Blic ground-level photo of the Burrito Madre awnings](https://ocdn.eu/pulscms-transforms/1/HwFk9kpTURBXy9mYzgxZDJjMGRmMWJkNzgzMmQ1ZmM1NDE1MzIxMDE0NS5qcGeRkwLNA6wA3gABoTAF), [eKapija McDonald's portico](https://ba.ekapija.com/thumbs/mcdonalds__120223_tw1024.jpg) and [Interkomerc directory entry](https://www.planplus.rs/interkomerc-ad/42413). The four cashpoints and office names are based on the local map.
- **Palata Penzionog fonda, Terazije 29** — The [Belgrade heritage catalogue, pp. 96–97](https://beogradskonasledje.rs/wp-content/uploads/2012/10/Katalog-moderna-bgd-final-small-resolution.pdf#page=96) describes the corner, theatre programme panel and dance medallion. The barrel canopy, glyphs and address plate are based on [eKapija's closeup](https://www.ekapija.com/thumbs/pozoriste_na_terazijama_u_beogradu_120223_tw1024.jpg) and [this entrance view](https://www.haoss.org/t12260-pozoriste-na-terazijama). The upper elevations and precise span of each shop are approximate. The east face shares its visual design with the left wing of Dom sindikata.
- **Dom sindikata and mts Dvorana** — [City of Belgrade aerial photo](https://static.beograd.rs/api/v3/images/80419?ts=2025-03-04T10%3A35%3A56), [Beograd Sad view across the pool](https://static.beogradsad.rs/api/v3/images/66523?ts=2026-03-14T15%3A48%3A28) and [eKapija entrance elevation](https://me.ekapija.com/thumbs169/mts_dvorana_u_beogradu_130223_tw1024.jpg). The main elevation bends around the square in four sections. The right wing has the double-height doors, diamond balustrade, Pašić and Kafeterija signs. The roof boards represent one photographed configuration.

## Square

The [City of Belgrade](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a106721/Trg-Nikole-Pasica-u-novom-ruhu.html) and [Beograd Sad](https://www.beogradsad.rs/lat/gradske-inicijative/a95075/Zavrsena-rekonstrukcija-Trga-Nikole-Pasica.html) show the renovated square. The long pool uses rounded edges and low jets modelled after [Telegraf](https://www.telegraf.rs/vesti/beograd/4086889-jutros-jeste-bio-mraz-ali-slika-od-podneva-dokaz-je-da-je-prolece-tu-beograd-ulazi-u-letnji-vajb) and [Beobuild](https://forum.beobuild.rs/threads/rekonstrukcija-trga-nikole-pa%C5%A1i%C4%87a.4366/page-61). Near the square the browser computes individual water trajectories in a vertex shader.

The bronze figure is approximately 4.2 m high, following [Srpski spomenici](https://srpskispomenici.rs/spomenik/spomenik-nikoli-pasicu/). The stance, long coat, stepped granite base and inscription follow the [Tourist Organization of Belgrade](https://www.tob.rs/images/tekstovi/spomenik-nikoli-pasicu.jpg) and [B92 view](https://www.b92.net/news/pics/2023/04/02/11455103464292a51b31dd073627664_640.jpg).

## Rebuild

Run from the project root with the installed dependencies.

```sh
node scripts/landmarks/bake.mjs terazije-east-hempro terazije-east-rkb terazije-east-kasina terazije-east-27 terazije-east-fond terazije-east-sindikat terazije-east-square
node --import tsx scripts/landmarks/validate.mjs
```

The registry and the fountain animation are in `src/landmarks/terazije-east.sites.ts`. The shared geometry in `terazije-east-detail.mjs` and `terazije-east-plaza.mjs` is used only while baking these sites.
