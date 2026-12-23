# Cara Dušana west to Kapetan Mišina

The west extension adjoins the [Kneginje Ljubice section](./dusan.md) at 49a/51 and 66/68. Five near/far groups use 16 exact [December OpenStreetMap](https://www.openstreetmap.org/copyright) building and roof rings in [dorstreet-plots.mjs](./dorstreet-plots.mjs). The curb follows surface tile 0,−3, including the mouths of both service lanes. Ground heights come from the project's terrain. The projected façade dimensions, colours, canopy details and tree positions are visual estimates.

## Street references and uncertainties

[Beobuild page 115](https://forum.beobuild.rs/threads/rekonstrukcija-ulica-kraljice-marije-27-marta-d%C5%BEord%C5%BEa-va%C5%A1ingtona-i-cara-du%C5%A1ana.3986/page-115) shows the Kapetan Mišina corner and old row, [page 118](https://forum.beobuild.rs/threads/rekonstrukcija-ulica-kraljice-marije-27-marta-d%C5%BEord%C5%BEa-va%C5%A1ingtona-i-cara-du%C5%A1ana.3986/page-118) looks past the bathhouse courtyard and low tiled roofs. [Page 121](https://forum.beobuild.rs/threads/rekonstrukcija-ulica-kraljice-marije-27-marta-d%C5%BEord%C5%BEa-va%C5%A1ingtona-i-cara-du%C5%A1ana.3986/page-121) includes both directions of travel, the exterior of the clinic and bronze curtain wall. [Page 122](https://forum.beobuild.rs/threads/rekonstrukcija-ulica-kraljice-marije-27-marta-d%C5%BEord%C5%BEa-va%C5%A1ingtona-i-cara-du%C5%A1ana.3986/page-122) shows the arcaded corner, shop windows, tower, office and Meridian frontage. These photos predate some fitted shop signs. Models use the local business records for later changes and consist entirely of generated geometry.

| Address | Evidence and interpretation |
| --- | --- |
| 41 / Kapetan Mišina 25 | Blue-grey rendered corner and round cream canopies on pp. 115, 121 and 122. The extract still labels the restaurant Car. The updated [restaurant gallery](https://www.011info.com/restorani-u-beogradu/na-uglu-kod-kapetana-riblji-restoran) and [listing](https://www.planplus.rs/restoran-na-uglu-kod-kapetana/158643) support Na uglu kod kapetana, warm lights and white linen. Furniture layout is illustrative. |
| 43 / Kapetan Mišina 26 | Paired elevations on p. 122 with mixed blind and balcony treatments. The Cyrillic dental practice name is from node 13084980113. [Fero-Medika](https://www.planplus.rs/fero-medika-maloprodaja-rasvete/100965) is listed at 43. Lighting display and division between tenants are inferred. |
| 45, 45a, 45b | [Entrance detail](https://commons.wikimedia.org/wiki/File:Parno_kupatilo_braće_Krsmanović_1.jpg), [annex](https://commons.wikimedia.org/wiki/File:Parno_kupatilo_braće_Krsmanović_5.jpg), [full elevation](https://commons.wikimedia.org/wiki/File:Parno_kupatilo_braće_Krsmanović_8.jpg), [boiler chimney](https://commons.wikimedia.org/wiki/File:Parno_kupatilo_braće_Krsmanović_10.jpg), [Danas history](https://www.danas.rs/vesti/beograd/turski-amam-kao-spomenik-kulture/). The rendered street wing has two windows, the rusticated arched entrance and three more windows. The smaller return has a raised storey and its own arch. The red 45, Dunav plaque, two globe lamps, pilasters, transom grille and clay rooflights follow the photos. The gate follows p. 118. OSM node 7245320188 anchors the chimney. Its height, 45b courtyard elevation and entrance offset are estimates. The interior and proposed redevelopment are outside this model. |
| 47, 47a, 49, 49a, 49v | Low grey house with basement vents on pp. 115, 118. The dark café has the address and shop attachment of [node 12819729954](https://www.openstreetmap.org/node/12819729954). Pub signage, bottle racks and rear buildings are approximate. |
| 58 | [Official MediGroup Dorćol photos](https://www.medigroup.rs/lokacije/domovi-zdravlja/dom-zdravlja-dorcol-stari-grad/) and pp. 121–122. Turquoise and orange canopy, broad concrete steps, bronze glazing, garage opening. Current [AikBank](https://www.aikbank.rs/stanovnistvo/digitalne-usluge/zona-24-7/) and Dr. Max attachments follow the local extract. Tenant boundary and clinic signs are inferred. |
| 60 | [Balkan Bet listing](https://www.planplus.rs/balkan-bet-sportska-kladionica/74765), dark fascia and return sign on p. 122. Fourteen storeys from way 393057207. Balcony enclosures, upper shutters, rear elevation and plant room are estimated. |
| 62 and 64 | [University address](https://unt.edu.rs/o-univerzitetu/galerija/) and glazed cladding on pp. 121–122. The ground-level setbacks and passage follow the map and drivable widths. Lettering, office pattern and passage lighting are illustrative. |
| 66 | [Meridian](https://www.planplus.rs/meridian-sportska-kladionica/32853), the pastel vertical façade bands and shop windows on p. 121. Roller blinds and balcony details are inferred. |

## Verification

```sh
node scripts/landmarks/bake.mjs dorstreet-kapetan dorstreet-dunav dorstreet-pub dorstreet-medi dorstreet-union
node --import tsx scripts/landmarks/validate.mjs
node scripts/landmarks/dusan-check.mjs --west
```

The last command expects the local Vite game on port 5173. It writes 15 views from [dorstreet-views.mjs](./dorstreet-views.mjs) to `.cache/dusan`, including `portal.jpg`, `captain.jpg`, `passage.jpg` and `clinic-night.jpg`. The test checks the original ground-level walls, new planted and courtyard colliders, overhead geometry by upward ray casts and street clearance. At 10 cm intervals the tested centre-line clearance under roof 1279739583 is at least 4.47 m. Across 393057209 it is at least 4.79 m. The 6.8 m passage at 64 and 2.55 m setbacks along 62 and 64 preserve the service lane through the block.
