# Old Zemun

## Glavna, Magistratski trg and Zemunska pijaca

Search for **Glavna**, **Magistratski trg** or **Zemunska pijaca** with **M**. The market pickup is on Kej oslobođenja. For a view down the stalls, approach from **Masarikov trg**. The blocks use 66 [mapped outlines](https://www.openstreetmap.org/#map=17/44.8445/20.4132), © OpenStreetMap contributors. Most of the individually drawn Glavna frontage runs from the post office up to Trg Branka Radičevića.

| Site | Outlines | Street references |
| --- | ---: | --- |
| `zemun-posta` | 5 | [Pošta Zemun](https://www.011info.com/uploads/DaLiSteZnali/2018/05/29/104/740x490_Zemun-Posta.png) and its [roofline](https://upload.wikimedia.org/wikipedia/commons/6/63/The_Postal_office_in_Zemun%2C_Serbia.jpg), the [museum windows](https://static2.mondo.rs/Picture/1590479/jpeg/85224-copy.jpg?ts=2025-12-01T15%3A36%3A01) and [arched portal](https://www.011info.com/images/up/_DSC0207.JPG) at [Špirtina kuća](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a111148/Spirtina-kuca-u-Zemunu-dom-cuvenih-trgovaca.html) |
| `zemun-glavna` | 13 | The department store, [corner oriel at Dubrovačka](https://img.halooglasi.com/slike/oglasi/Thumbs/220824/l/zemun-glavna-kuca-sa-suncanim-satom-spomenik-5425642259327-71801256846.jpg), [sundial](https://www.011info.com/images/up/Ku%C4%87a_sa_sun%C4%8Danim_satom_%283%29.JPG), [planters](https://ocdn.eu/pulscms-transforms/1/7B6k9kpTURBXy8yYmM5NDI1N2Q3NDE4N2YwNzVmNGJhMGJkMzcwNmM1MC5qcGeRkwLNA6wA3gABoTAF) and [suspended lighting](https://forum.beobuild.rs/attachments/img_8329-jpeg.188654/) |
| `zemun-opera` | 20 | [Madlenianum street elevation](https://www.ekapija.com/thumbs169/madlenianum_opera_i_pozoriste_zemun_230825_tw1024.jpg), [porch](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/07/dd/d7/1d/madlenianum-zemun.jpg?h=1200&s=1&w=1200) and the [northern approach](https://ocdn.eu/pulscms-transforms/1/sTtktkpTURBXy84ODVmNzFiYjkzYzZiYWE1NmIwMjc3N2E5ZTkyYjBkOC5qcGeRkwXNBLDNAqM) |
| `zemun-magistrat` | 2 | [Old Magistrate](https://www.apartmani-u-beogradu.com/uploads/pages/images/800px-Magistratski_trg_%2810%29123.jpg), [municipal building](https://www.planplus.rs/Image/Poi/178178) and [portico](https://www.011info.com/images/up/_DSC0188.jpg) |
| `zemun-trg` | 12 | The [votive cross](https://punjenipaprikas.com/sites/default/files/touchpro/zavetni_krst.jpg), [square lamps and steps](https://www.011info.com/images/up/_DSC0186.jpg), replica crest, benches and facing houses |
| `zemun-pijaca` | 0 | [Timber counters](https://www.politika.rs/thumbs/upload/Article/Image/2023_11/757z468_pijaca-zemun-R.-Krstinic.jpg), [arched supports](https://n1info.rs/media/original_images/1674056497-Zemun_pijaca03_b.jpg), [market taps](https://ocdn.eu/pulscms-transforms/1/Ljnk9kpTURBXy84NDI5YjE5ZjRkM2YyMGFlZTcxMDY4YmRlMzkzZDlhZS5qcGeRkwXNBLDNAqPeAAGhMAE) and [folding green covers](https://cdn.prod.website-files.com/581110f944272e4a11871c01/59371a1028cb45649848a92c_Zemun-Market.webp) |
| `zemun-veliki` | 14 | [Veliki trg, fountain, church and adjoining façades](https://ocdn.eu/pulscms/MDA_/d4d0fc2077dd436ded256e85dac0f53d.jpg) and the odd-numbered side of Masarikov trg |

Glavna follows the [February 2024 reopening photographs](https://www.blic.rs/vesti/beograd/gotovi-radovi-u-glavnoj-ulici-u-zemunu-evo-i-fotografija-kako-ona-sada-izgleda-od-se/5kvkjn2). The two markets follow the broad arrangement on the operator’s [Masarikov trg plan](https://www.bgpijace.rs/wp-content/uploads/2020/04/ZEMUN-mas.-trg.pdf) and [church square plan](https://www.bgpijace.rs/wp-content/uploads/2020/04/ZEMUN-oml.-trg.pdf). The 214 modelled counters are grouped to keep access paths open. They represent a trading day. Their number and positions are approximate. The reference photos are from different years and are not distributed with the game. Shop names, signs, rooflines, the crest, ornament and back walls are interpretations. The market and square interiors are pedestrian spaces.

### Rebuild and inspect

The building generators read the same map tiles as the game. Check the numbered edges again if the extract changes. The street furniture positions in `src/landmarks/zemun-centre.ts` also drive collision and planting. Keep the Glavna setbacks shared with the offline generators when adjusting the kerbs.

```sh
node scripts/landmarks/bake.mjs zemun-posta zemun-glavna zemun-opera zemun-magistrat zemun-trg zemun-pijaca zemun-veliki
node scripts/landmarks/distant.mjs
node --import tsx scripts/landmarks/validate.mjs
```

Start the development server on port 5194 in a separate terminal for these checks.

```sh
export GAME_URL=http://127.0.0.1:5194
node scripts/landmarks/solids.mjs
STREETS=1 node --import tsx scripts/taxi/scenery.mjs '^zemun-(post|spirtina|glavna|opera|korzo|sat|opstina|magistrat|krst|pijaca|tezge|stalls|taps|veliki|trgovi)$' artifacts/zemun/new-centre
node --import tsx scripts/landmarks/streets-clearance.mjs "$GAME_URL/" --near zemun-posta,zemun-glavna,zemun-opera,zemun-magistrat,zemun-trg,zemun-pijaca,zemun-veliki
node --import tsx scripts/taxi/stops-drive.mjs --depart magistrat z-pijaca gimnazija muhar
```

## Gradski park, Svetosavska and Nemanjina

Search for **Zemunska gimnazija** with **M**. The pickup faces along Nemanjina, with the school on the right and the music school on the left. The junction with Svetosavska is behind the taxi.

The four models use ten [OpenStreetMap outlines](https://www.openstreetmap.org/#map=19/44.84166/20.41152) from the installed tiles, © OpenStreetMap contributors. The offline generators read the rings directly. Keep the vertex order in mind when refreshing the map. The game uses its usual building collisions and the placements in `src/landmarks/zemun-park.ts` for trees, hedges, posts, the pole and the churchyard fence.

| Site | What to compare | OSM relation or ways |
| --- | --- | --- |
| `zemun-gimnazija` | [Assembly hall, three arches, 1914 pediments and roof clock](https://panoramax.osm-hr.org/api/pictures/ecbdbf35-4a1b-4c5d-ad64-c9b8b70f40d8/sd.jpg) between the taller wings | Relation 9388021 |
| `zemun-ivan` | [Bell tower and nave](https://panoramax.osm-hr.org/api/pictures/57be143d-b34f-43a9-8e19-7c768b678a0a/sd.jpg) and [stepped chancel, fence and parish wing](https://panoramax.osm-hr.org/api/pictures/97fd541d-9e9d-436e-b032-6f4f52c6cd3c/sd.jpg) | 402835780 |
| `zemun-nemanjina` | [Balconies at no. 1](https://panoramax.osm-hr.org/api/pictures/52c4b35d-6043-4c1f-b23e-3d982fa509b1/sd.jpg), [houses 3–7](https://panoramax.osm-hr.org/api/pictures/c4638288-e294-4aa9-9bd1-45528e5b673a/sd.jpg), [Kosta Manojlović music school](https://panoramax.osm-hr.org/api/pictures/053a7d0c-e63a-4db3-ae5c-97bf38ba73fe/sd.jpg) and [nos. 11–13](https://panoramax.osm-hr.org/api/pictures/26c3c0af-d628-4073-a93b-afa57b3d3059/sd.jpg) | 398575544–398575547, 398395894, 397466334, 397466330 |
| `zemun-park` | [Park corner and kiosk](https://panoramax.osm-hr.org/api/pictures/8f2d4e7f-f4b2-4b4d-9a0a-3b596aaabfd2/sd.jpg), [tree wells and overhead cables](https://panoramax.osm-hr.org/api/pictures/cd468433-1669-4fbf-b3f4-1980489da364/sd.jpg) and [school frontage](https://panoramax.osm-hr.org/api/pictures/8b3e8911-ad73-40b0-bd60-765a11be3100/sd.jpg) | 1237776425 plus street furniture |

The linked street panoramas were taken by BrackoNe on 29 December 2023 and published on Panoramax under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are visual references only. The [Belgrade heritage institute survey](https://beogradskonasledje.rs/wp-content/uploads/2017/10/secesija_izlozba.pdf#page=26) documents the gymnasium. The [music school](https://kostaman.edu.rs/kontakt/) lists its address as Nemanjina 9. Tree heights, hidden elevations, roof depths and courtyard windows are estimates. Paint, shop signs and planting may have changed since the photographs.

### Rebuild and compare

```sh
node scripts/landmarks/bake.mjs zemun-park zemun-gimnazija zemun-ivan zemun-nemanjina
node scripts/landmarks/distant.mjs
node --import tsx scripts/landmarks/validate.mjs
```

With the development server running on port 5194, capture the eight park views by day and night and sweep all lanes near the sites.

```sh
STREETS=1 GAME_URL=http://127.0.0.1:5194 node --import tsx scripts/taxi/scenery.mjs '^zemun-(facade|row|school|park|music|church|houses|roofs)$' artifacts/zemun/after
node --import tsx scripts/landmarks/streets-clearance.mjs http://127.0.0.1:5194/ --near zemun-gimnazija,zemun-ivan,zemun-nemanjina,zemun-park
```

## Gardoš and the old Zemun waterfront

These five original models cover the streets around Gardoš and the skyline between the Millennium Tower and the end of Njegoševa. They use the street and terrain coordinates of the driving map. The photographed buildings and street elevations informed the geometry, colors and ornament. No photographs are embedded.

| Site | Coverage | Source ways |
| --- | --- | --- |
| `zemun-gardos` | Rounded lookout, paired gallery columns, rear stair turrets, great arched windows, seamed cap and surrounding ruins | 403091486, 709316521 |
| `zemun-nikola` | Nikolajevska crkva, curved apse, four clocks, pierced lantern, gilt finials and churchyard fence | 390827437 |
| `zemun-ulice` | Twenty-four irregular houses along Gardoška, Stara and Sinđelićeva, including the Art Dekor corner | See `lane` in `zemun-plans.mjs` |
| `zemun-kej` | Twenty-four buildings on the approach to the quay, including Nar Art Cafe, Konoha and the small art center | See `quay` in `zemun-plans.mjs` |
| `zemun-saran` | The Šaran restaurant at 53a, side wing, fish emblem, banners, flowers and planters | 403186070 |

### Rebuild

Run these commands from the repository root.

```sh
node scripts/landmarks/bake.mjs zemun-gardos zemun-nikola zemun-ulice zemun-kej zemun-saran
node --import tsx scripts/landmarks/validate.mjs
```

The shared skyline archive needs its usual rebuild after changing far geometry. The registration and landscape clearances are in `src/landmarks/zemun.sites.ts`. The roads retain their original building collision rings. The type 6 wall segments from ways 537834774 and 949709953 are suppressed at the tower, where the masonry ruins and courtyard obstacles take their place.

For visual checks, use the Gardoš stop at (−3844.58, −4232.44) facing 3.92124 radians, and the Šaran stop at (−3765.28, −4176.88) facing 5.93073 radians. The tower entrance can be seen from (−4001, −4291), and the restaurant from (−3707, −4222). Both taxi stops are on nearby accessible streets. The restaurant itself is around the corner toward the river.

### Survey and limitations

The building rings, addresses and point locations come from the local [OpenStreetMap extract](https://www.openstreetmap.org/#map=18/44.84804/20.41144), © OpenStreetMap contributors, via Geofabrik. The street rows follow the individual ground plans. Roof ridges, chimney positions, facade openings, shopfront lettering, clock faces, tree locations and the ruined wall heights are approximations. Heights follow the 16 m terrain grid. The castle yard is treated as a pedestrian area. These five models cover the two northern pickups. The market and Magistratski trg are covered separately above.

- The [City of Belgrade photograph](https://static.beograd.rs/api/v3/images/82798?ts=2025-08-01T12%3A24%3A48), [Zemun tourism aerial](https://www.turistickaorganizacijazemun.rs/img/DJI_0229.jpg), [entrance side](https://minicityhotel.com/images/zemungardos.webp) and [PlanPlus street elevation](https://www.planplus.rs/Image/Poi/178179) establish the contrasting front and rear silhouettes. [Bookaweb](https://bookaweb.com/sr/ad/2141) gives a nominal height of 36 m, used here to the crown below the lightning conductor.
- The [yellow bell tower](https://xdn.tf.rs/2025/06/18/img1049-460x0.webp), [wider view of the nave](https://www.sd.rs/sites/default/files/styles/news_full_desktop_2x/public/2025-06/crkva-svetog-nikole.jpg) and [Film in Serbia view](https://www.filminserbia.com/wp-content/uploads/2015/05/nikola-crkva9-853x1280.jpg) informed the church.
- The [restaurant corner](https://www.011info.com/uploads/Firma/2011/10/03/11859/1r.jpg), [entrance and standards](https://www.alanfraserinstitute.com/IMAGES/gardos-34-saran.jpg) and [side elevation](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/1d/d7/ee/f1/exterior-of-the-restaurant.jpg?h=1200&s=1&w=1200) informed Šaran.
- [Sinđelićeva](https://commons.wikimedia.org/wiki/File:Zemun_Sin%C4%91eli%C4%87eva_Street.JPG) shows the gables, shuttered attic windows, projecting sills and timber doors. Public KartaView images establish the [turn at Art Dekor](https://kartaview.org/details/588289/19), [Gardoška](https://kartaview.org/details/588289/24), [Njegoševa approach](https://kartaview.org/details/588289/50), [corner by the church](https://kartaview.org/details/588289/53) and [approach to Šaran](https://kartaview.org/details/588289/60). The views come from different years, so present-day paint and tenants may differ.

