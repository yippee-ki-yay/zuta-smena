# Old Zemun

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

With the development server running on port 5194, capture the same eight views by day and night and sweep all lanes near the sites.

```sh
STREETS=1 GAME_URL=http://127.0.0.1:5194 node --import tsx scripts/taxi/scenery.mjs '^zemun-' artifacts/zemun/after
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

The building rings, addresses and point locations come from the local [OpenStreetMap extract](https://www.openstreetmap.org/#map=18/44.84804/20.41144), © OpenStreetMap contributors, via Geofabrik. The street rows follow the individual ground plans. Roof ridges, chimney positions, facade openings, shopfront lettering, clock faces, tree locations and the ruined wall heights are approximations. Heights follow the 16 m terrain grid. The castle yard is treated as a pedestrian area. These five models cover the two northern pickups. It does not include a bespoke market or Magistratski trg.

- The [City of Belgrade photograph](https://static.beograd.rs/api/v3/images/82798?ts=2025-08-01T12%3A24%3A48), [Zemun tourism aerial](https://www.turistickaorganizacijazemun.rs/img/DJI_0229.jpg), [entrance side](https://minicityhotel.com/images/zemungardos.webp) and [PlanPlus street elevation](https://www.planplus.rs/Image/Poi/178179) establish the contrasting front and rear silhouettes. [Bookaweb](https://bookaweb.com/sr/ad/2141) gives a nominal height of 36 m, used here to the crown below the lightning conductor.
- The [yellow bell tower](https://xdn.tf.rs/2025/06/18/img1049-460x0.webp), [wider view of the nave](https://www.sd.rs/sites/default/files/styles/news_full_desktop_2x/public/2025-06/crkva-svetog-nikole.jpg) and [Film in Serbia view](https://www.filminserbia.com/wp-content/uploads/2015/05/nikola-crkva9-853x1280.jpg) informed the church.
- The [restaurant corner](https://www.011info.com/uploads/Firma/2011/10/03/11859/1r.jpg), [entrance and standards](https://www.alanfraserinstitute.com/IMAGES/gardos-34-saran.jpg) and [side elevation](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/1d/d7/ee/f1/exterior-of-the-restaurant.jpg?h=1200&s=1&w=1200) informed Šaran.
- [Sinđelićeva](https://commons.wikimedia.org/wiki/File:Zemun_Sin%C4%91eli%C4%87eva_Street.JPG) shows the gables, shuttered attic windows, projecting sills and timber doors. Public KartaView images establish the [turn at Art Dekor](https://kartaview.org/details/588289/19), [Gardoška](https://kartaview.org/details/588289/24), [Njegoševa approach](https://kartaview.org/details/588289/50), [corner by the church](https://kartaview.org/details/588289/53) and [approach to Šaran](https://kartaview.org/details/588289/60). The views come from different years, so present-day paint and tenants may differ.

