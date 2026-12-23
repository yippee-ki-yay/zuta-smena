# Kralja Petra from Gospodar Jovanova to Strahinjića Bana

This continuation of [the upper street](petar.md) covers both sides of the intervening block, the bakery and school at Gospodar Jovanova, and the corners at Strahinjića Bana. Ten individual building ways from the project’s December [OpenStreetMap](https://www.openstreetmap.org/) extract are listed in [drapsin-plots.mjs](drapsin-plots.mjs). These follow the decimetre rings in `b/-1_-3.bg`. Entrances and shops use the edge and fraction fields from the same records. Pavement overlays stop inside the mapped kerbs on `s/-1_-3.bg` and sample the terrain. The walls continue beneath the downhill side of each level shop window.

Each asset is original geometry. No source pictures are packaged. The strongest photographic matches are the Petar Drapšin façade, Berba shopfront and Dorian Gray terrace. Elsewhere the footprints, storey counts and shop positions provide the primary evidence. Exact heights, materials, roofs, stock, typography, incidental signs and most balcony configurations remain estimates. Some business records describe different periods and cannot establish simultaneous occupancy.

## Evidence and estimates by address

| Address | Interpretation |
| --- | --- |
| 79 | [San Marina](https://www.planplus.rs/cokolaterija-san-marina/32258) and [shop directory](https://www.mirandre.com/san-marina-cokolaterija). Chocolates and wrapped boxes under an estimated red canopy. Exact modern façade and roller shutters are inferred. |
| Gospodar Jovanova 20 | [Residential address](https://www.kaza.rs/zgrada/beograd/gospodar-jovanova/20). The mapped door faces Jovanova. Plain shop bays on Kralja Petra are left unnamed, upper loggias estimated. |
| 83 | [Petar Drapšin dormitory](https://roditeljsrbija.com/dom-ucenika-srednjih-skola-petar-drapsin-beograd/) and [two exterior photos](https://www.booking.com/hotel/rs/petar-drapsin-hostel.html). The cream and pink state was chosen over the older yellow upper floors. Seven main and three side ground arches, fan glazing, grilles, central shield, tricolour, raised wings, small arched upper row, broad dentil course and stair head. The heraldry, plaster ornament, tone and plaques are simplified. |
| 85, 85a and Strahinjića Bana 30 | [Apoteka Beograd](https://www.planplus.rs/apoteka-mladen-stojanovic/5828) on the mapped chamfer. The worn adjoining render and small windows are visible beyond the school. Its corner displays, fascia, rear annex 85a and side street elevation are inferred. |
| 72 and Gospodar Jovanova 27 | [Skroz dobra pekara](https://www.planplus.rs/skroz-dobra-pekara/72848), [Eleven](https://www.planplus.rs/kineski-restoran-eleven/151096) and [Mali Kalenić](https://wolt.com/sr/srb/belgrade/venue/mali-kaleni-centar). Tref and Hrana ispod sača use local OSM shop positions. The diagonal face carries the bakery. The wraparound sign, lanterns, shop divisions and all upper windows are estimates. |
| 74 | The [Berba photograph](https://www.journal.rs/lifestyle/gastro/vinoteka-berba-beograd-dorcol-vino/) documents a black canopy and gold pull beside a light pier with a diamond emblem. Bottle rows are illustrative. [Nolit](https://www.planplus.rs/knjizara-nolit/142164) sits on the shallower street wall with a Cyrillic sign. [Takinaksava](https://www.planplus.rs/takinaksava-piercing-studio/156411) is represented by a panel and window beyond the shared entrance. Its exact unit and the apartment glazing are uncertain. |
| 76 | [Premium Pet](https://premiumpet.life/prodavnica/pet-shop-beograd/kralja-petra-76), [HomeArt](https://www.eponuda.com/homeart-prodavnica/poslovnice). Faceted plan and ten-storey count from OSM. The wraparound display, stripes, balconies and lamp shop interior are interpretive. |
| 78 and Strahinjića Bana 31 | [San Panino](https://sanpanino.rs/) lists Kralja Petra 78 and [Fluo](https://www.planplus.rs/veganski-sladoled-fluo/149300) lists the intersecting address. OSM puts both shop windows on the same short façade, entrance on its long return. Fascia colours and fabric shade are approximate. |
| 87–89 and the bakery at 91 | [Dorian Gray terrace](https://www.restoranibeograd.com/en/news/spring-flower-fair-in-belgrade/), [night gallery](https://www.gdeizaci.com/restorani-beograd/restoran-dorian-gray), [King Petar](https://de.restaurantguru.com/King-Petar-Bistro-Belgrade) and [Pekarska radionica](https://www.planplus.rs/pekarska-radionica/100493). The return uses a steel awning, lanterns, trees, flower urns, chairs and arched door. Exact seats, shade panels and projected width are estimated. The project’s OSM extract has the first two businesses on adjacent walls and the bakery on this same building. No separate door for 91 or claim about current occupancy. |

## Rebuild and check

```sh
node scripts/landmarks/bake.mjs drapsin-san drapsin-student drapsin-apoteka drapsin-berba drapsin-premium drapsin-gray
node scripts/landmarks/petar-check.mjs --drapsin http://127.0.0.1:5173
```

The second command uses a running developer server and local Chrome. The camera list is in [drapsin-views.mjs](drapsin-views.mjs). It produces 24 driver, chase, street and roof views under `.cache/dusan/dp-*.jpg`. Coordinates below are [world x, world z, metres above local terrain] and vertical field of view in degrees.

```
dp-school day [-115.97,-1361.89,3.331] -> [-119.77,-1390.65,9.544] 48
dp-drapsin day [-122.96,-1372.95,2.814] -> [-116.22,-1393.62,6.986] 49
dp-eleven day [-102.5,-1352.87,2.427] -> [-105.23,-1364.99,3.113] 42
dp-nolit day [-115.06,-1385.22,2.096] -> [-101.08,-1386.55,3.52] 43
dp-berba night [-92.23,-1406.76,2.125] -> [-93.25,-1390.71,2.948] 36
dp-table day [-84.98,-1444.83,1.927] -> [-75.08,-1446.69,2.354] 44
dp-gray night [-76.09,-1434,2.142] -> [-72.7,-1446.79,2.382] 43
dp-bana day [-82.12,-1416.45,2.994] -> [-61.64,-1444.21,4.326] 35
```

Six pairs total 79,546 detailed and 4,657 distant triangles, about 0.36 MiB compressed. The game loaded the six groups and retained all ten original collision IDs. The two terrace tree trunks and dining platform collider had at least 2.689 m clearance to the vehicle surface. At 10 cm intervals, the nearest walls were at least 6.91 m from the Kralja Petra centreline and 4.802 m from the tested side street centrelines. The terrace reserves pedestrian space. Six generated tree placements are filtered in front of the school, its neighbouring pharmacy and the café corner.
