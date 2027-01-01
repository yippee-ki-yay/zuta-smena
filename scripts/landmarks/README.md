# Belgrade landmark models

The game loads the baked files in `public/landmarks`. No build step or external model service is needed to play. The models are original parameterized geometry. The links below document the plans, measurements and photographic views used for visual study. The photographs are not part of the game.

## Neighbourhoods in the taxi zone

The release uses 444 distinct sites with near and distant meshes and replaces 1,412 mapped building or building-part outlines. Each site can replace several mapped structures or add a public space. Many other streets use generated elevations, window patterns and shop interiors on real footprints.

### Added in December 2026

These places were chosen because recent photographs or videos confirm how they look today: [Stadion Partizana](partizan.md), [Hala 1 at Beogradski sajam](sajam.md), [Novo groblje along Ruzveltova](groblje.md), [Pijaca Zeleni venac](zeleni-pijaca.md), [Hotel Metropol, Tehnički fakultet and Vukov spomenik](tehnicki.md), [Konak kneginje Ljubice](konak.md), [Pijaca Skadarlija](bajloni.md), [Pijaca Smederevski đeram](djeram.md), [the pools and park at Tašmajdan](tasmajdan.md) and [Autokomanda](autokomanda.md).

Roofs, awnings, paving, planting and shop windows at these places use the tiling images described in [finishes.md](finishes.md).

### Dedinje

[The roundabout and boulevard](dedinje.md) include RTV Pink, the shops around Maxi, the villa at Drajzerova, the café garden and the covered drive beneath Institut Dedinje.

### Požeška

[The Banovo brdo tram corridor](pozeska.md) adds nine groups covering 50 building outlines from Šumarski fakultet to the Trebevićka approach.

### Ada Ciganlija and Čukarica

[The entrance, rowing docks, beaches, cultural centre and Šumadijski trg](ada.md) add six groups covering nine mapped building outlines.

### Banjica

[VMA, SC Voždovac, Pijaca Banjica, the five towers and TPC Banjica](banjica.md) cover 24 building outlines between Crnotravska and Paunova.

### Rakovica

[Miška Kranjca, Kraljice Jelene, Patrijarha Dimitrija, Borska and TC Vidikovac](rakovica.md) cover 26 building outlines in six groups.

### Mali Mokri Lug and Kaluđerica

[The two clinics, Sveti Trifun, OŠ Dragojlo Dudić and the Kaluđerica market](mokri-lug.md) cover 29 building outlines. The school site includes the blue pedestrian bridge across Bulevar kralja Aleksandra.

### Voždovac and Zvezdara

[Šumice, Ustanička 112–126, Rudo and Cvetkova pijaca](ustanicka.md) add four models. The circle on Konjarnik passes under all three towers.

### Zemun and Medaković

[Glavna, Magistratski trg and Zemunska pijaca](zemun.md) have seven models, including the post office, Madlenianum, the two town halls and both market squares.

[Gradski park in Zemun](zemun.md) has four models covering Zemunska gimnazija, the church on Svetosavska, Nemanjina 1–13 and the park entrance. Search for **Zemunska gimnazija** to reach this block.

[TC Stadion](medakovic.md) stands near the Medaković stops.

### Jurija Gagarina in version 0.7.0

The 34 new models replace 170 mapped outlines. They share the same street, terrain and collision data as the taxi.

| Stretch | Sites | Outlines | Source notes |
|---|---:|---:|---|
| Station and offices | 13 | 42 | [BAS, Novi Beograd station, viaduct, BBC and workshops](jgs.md) |
| Belvil and A Blok | 5 | 31 | [Delta City, Jedro, towers and shops](jgd.md) |
| Blok 70 to Blok 45 | 16 | 97 | [Old market, fuel stations, local shopping centres and terminus](jgw.md) |

The station includes stationary coaches and a commuter train. Its architecture combines construction stages. The old Blok 70 market shows the pre-fire shops. Façade details and paving are visual interpretations. The [tram notes](../trams/README.md) explain the central reservation and platforms.

#### Capture the comparison galleries

Run the current dev server on port 5173. Supply a separate checkout of the version 0.6.0 tag as `BASELINE_ROOT` for the earlier captures. Both builds need installed dependencies. Run from the current project with Chrome available.

```sh
BASELINE_ROOT=../zuta-smena-060 node scripts/landmarks/gagarina.mjs http://127.0.0.1:5173/ jurija060
node scripts/landmarks/gagarina.mjs http://127.0.0.1:5173/ jurija070
node scripts/render/compare.mjs jurija060 jurija070 --gagarina
BASELINE_ROOT=../zuta-smena-060 node scripts/landmarks/gagarina.mjs http://127.0.0.1:5173/ branko060 . --branko
node scripts/landmarks/gagarina.mjs http://127.0.0.1:5173/ branko070 . --branko
node scripts/render/compare.mjs branko060 branko070 --branko
```

Outputs are local in `artifacts/Jurija-Gagarina.html` and `artifacts/Brankov-most.html`. On the boulevard the camera transforms must match. On the bridge the same driving position and view settings follow the revised road height.

### Streets in version 0.4.0

The 118 additions replace 333 outlines. For this count the five groups on Kralja Petra north of Uzun Mirkova belong to Dorćol. The offline comparison, `artifacts/Belgrade-streets.html`, pairs day and night views of 0.3.0 and 0.4.0. The 82 viewpoints are in-engine renders. Links to [Google Maps](https://developers.google.com/maps/documentation/urls/get-started#street-view-action) specify a requested eye location and direction computed from the game's camera coordinates. Maps selects the available panorama independently. No Google images, textures or derived geometry are packaged.

| Area | Sites | Outlines | Street references |
|---|---:|---:|---|
| City centre | 54 | 134 | [Vasina, Studentski trg, Uzun Mirkova and Pariska](vasina.md), [Kolarčeva](kolar.md), [Makedonska](press.md), [Nušićeva](nusic.md), [Francuska and Braće Jugovića](francuska.md) |
| Dorćol | 37 | 89 | [Upper Kralja Petra](vasina.md), [Zmaja od Noćaja to Gospodar Jovanova](petar.md), [Petar Drapšin](drapsin.md), [western Cara Dušana](spoj.md), [tram corridor](dusan.md), [other side of Cara Dušana](dorstreet.md) |
| Novi Beograd | 27 | 110 | [Novi Merkator and Blok 30](pupin.md), [Blok 29 and Blok 32](blok30.md), [YU Biznis Centar](yubc.md), [Šest kaplara and the Meandar](kaplari.md) |

The source notes identify photographed details, historic tenants and planned completions. Each near mesh carries the small lettering, stock and lights. The [ground plans](../../src/landmarks/ground-plans.ts) can differ from the upper footprint where a lane passes beneath a building. To test driveable space, run `node --import tsx scripts/landmarks/streets-clearance.mjs` while serving the game locally. Add `--near bajloni,tasmajdan` to sweep every mapped lane within 190 m of the named sites, yard and service ways included; a service way is swept along its middle and the car stops at its last node. This tests sampled lane positions near the 118 sites, including street furniture and trees. Use the individual checks below for the smaller service lanes.

To refresh the comparison, serve the two versions on separate ports and run `scripts/taxi/scenery.mjs` using the camera list from [streets-views.mjs](streets-views.mjs). Use the **same** list, width and lighting for both versions.

```sh
angles=$(node --import tsx scripts/landmarks/streets-guide.mjs --filter)
GAME_URL=http://127.0.0.1:4188/ STREETS=1 WIDTH=1440 LIGHT='day night' node --import tsx scripts/taxi/scenery.mjs "$angles" artifacts/streets/before
GAME_URL=http://127.0.0.1:5173/ STREETS=1 WIDTH=1440 LIGHT='day night' node --import tsx scripts/taxi/scenery.mjs "$angles" artifacts/streets/after
BEFORE=before AFTER=after node --import tsx scripts/landmarks/streets-guide.mjs
node scripts/landmarks/streets-guide-check.mjs
```

Run `node --import tsx scripts/landmarks/streets-index.mjs` to rebuild the address and source index, `artifacts/Belgrade-buildings.md`, from the registry. To record the street preview, `artifacts/Zuta-Smena-streets.mp4`, serve the development build on port 5173 and run the commands below. The first pass checks the camera paths for collisions. The second captures the actual simulation in seven takes with the HUD hidden. FFmpeg mixes the recorded engine and street sounds with the original Dorćol 7 cassette. The weather and light are staged independently for each take using in-game settings.

```sh
node --import tsx scripts/landmarks/streets-film.mjs --proof
node --import tsx scripts/landmarks/streets-film.mjs
node scripts/landmarks/streets-encode.mjs
```

### Other neighbourhoods

- [Ada Mall, Beteks, Maxi and Bioskop Roda in Banovo brdo, with Stankom, the racecourse, the Čukarički stadium and Radnička](banovo.md)
- [TC Piramida and Gandijeva storefronts in Novi Beograd](blok.md)
- [SC 25. maj, its restaurant, swimming pools and parking in Dorćol](dorcol.md)
- [Pionir, the ice rink, the seminary and the Karaburma tower](istok.md)
- [BIGZ, Skyline, the Clinical Centre, Beograd Centar and the Ineks tower](sava-hills.md)
- [Historic churches, palaces and museums from the old town to Topčider](old-town.md)
- [Aerodrom Nikola Tesla, its control towers and Muzej vazduhoplovstva](airport.md)
- [Surčin, Ostružnica, Ovča, IKEA and the national stadium, outside the taxi zone](gray.md)
- [Kalenić market](kalenic.md) and [the Nikola Tesla Museum in Vračar](vracar.md)
- [Opština Voždovac, the faculties, churches, markets and memorials along Vojvode Stepe and in Banjica, Kumodraž and Jajinci](vojvode-stepe.md)
- [Hotel Srbija in Voždovac](vozdovac.md) and the [Rajko Mitić stadium](marakana.md)

[Gardoš and the Zemun waterfront](zemun.md) have twelve models covering the hill, stairs, old port, restaurant row and promenade. The Victor is included in the fortress model.

## Adding a site

1. Find the outline and possible building parts in the local OSM extract. Project longitude and latitude in degrees as `x = (lon - 20.46) * 79100` and `z = (44.81 - lat) * 111130`. Positive x goes east, positive z goes south, positive y goes up. All units are metres. Choose a centre close to the main entrance if the street slopes steeply. The city sets y from the terrain at this point plus 0.115 m. Sink the foundations below grade. The largest local coordinate is 180.2 m.
2. Add `scripts/landmarks/yourid.mjs` exporting a default function that takes a MeshBook. For example, a small stone pavilion with glazing can be built as follows.

```js
import { rad } from './kit.mjs'

export default function pavilion(m) {
  m.at(0, 0, 0, 25 * rad, () => {
    m.dressed(() => m.box(0xdec9ae, 0, 2, 0, 15, 10, 8))
    m.reflect(() => m.wall(0x344255, 0, 3, 4.03, 11, 4))
    if (m.near) for (const x of [-4, -2, 0, 2, 4]) {
      m.box(0x806954, x, 3, 4.08, .11, 4, .16)
    }
  })
}
```

3. Run `node scripts/landmarks/bake.mjs yourid` at the repository root. Pass multiple IDs to bake a group. With no arguments this rebuilds all existing .lm files. The baker indexes geometry, projects shadow maps over a hemisphere to estimate ambient occlusion, then writes a gzip-compressed BLM2 stream with separate vertex, normal, color and index planes. Each site contains a high and a low detail mesh.
4. Register `site('yourid', 'Name', x, z, nearRadius, [wayId, -relationId])` in `src/landmarks.ts`. Include all building and building part IDs that the city should omit. Keep their originals available for the collision generator. Give each site a distinct name and ID. For parallel contributions, use a separate `src/landmarks/yourarea.sites.ts` with `import {site} from './runtime'` and `export const yourArea = [site(...)]`. Coordinate the one-time import and spread of each list with the owner of the central registry. Leave shared helper files untouched while others are baking.
5. Run `node --import tsx scripts/landmarks/validate.mjs` to decode all registered files through the runtime and check bounds, identifiers, LODs, vertex attributes and indices. Run `node scripts/landmarks/preview.mjs parliament,0,3,103,0,15,22,45,42.76` to inspect models individually. Each space-separated view consists of comma-separated ID, camera x y z, target x y z, vertical FOV, yaw in degrees to undo the baked plan rotation, and optional sunshine x z. The images go in `.cache/landmarks`. Set CHROME_PATH if Chrome is outside the standard macOS installation.
6. Run `node scripts/landmarks/solids.mjs` with the dev server on port 5173. A model is only drawn: this outlines its steps, terraces, pedestals and planters in `public/landmarks/solids.bg`, so that a taxi cannot drive into them. Lanes, taxi stops and pump bays stay open, and leaves and hedges give way. `--check` lists what is still open.

## Geometry notes

The local front looks along +z. Positive plan angles rotate local +x toward +z. Use `m.at(x, y, z, yawRadians, fn)` to place details. A box is centred and takes color, x, y, z, width, height, depth, and an optional string of faces to skip (`fbrltd`). A wall is a single +z quad. Use `m.plan(col, pointsXZ, baseY, topY, roofCol, holes)` for footprints with no repeated end point. Use `m.lathe` for mouldings and domes, `m.radial` for repeated columns, `m.rod` for tapered beams. See kit.mjs for signatures. Keep counters deterministic with `m.random()`. A given site uses a single draw per active material, including the optional `m.reflect(fn)` for glazing and `m.dressed(fn, style)` for limestone (2), marble (3), red stripe brickwork (4) green roof tile (5), red brick (6), patinated copper tile (7) and weathered travertine (9). Use `m.lit(fn)` for illuminated display faces (8). Calls to `sign` from lettering.mjs support a small Latin and Cyrillic character set. Watch for missing glyph warnings in the bake log. Use `m.near` to leave small ornament out of the far view. Make glazing and trim stand at least a few centimetres clear of the wall to avoid flickering.

## Source credits and references

Building footprints, site coordinates and many heights are derived from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL via the [Geofabrik Serbia extract](https://download.geofabrik.de/europe/serbia.html). Reference photos are credited to their linked publishers or individual creators. Details, colors, storefronts, relative roof heights and sculptural poses are approximations based on the listed views.

- Dom Narodne skupštine — [National Assembly photo galleries](https://www.parlament.gov.rs/gradjani/edukativni-centar/multimedija/galerije-fotografija.3739.html), [Government of Serbia](https://www.srbija.gov.rs/static/en/69921/0/img_69921.jpg), [aerial view](https://kofer.info/wp-content/uploads/2020/02/national-assembly-republic-serbia-aerial-view.jpg), [Tourist Organization of Belgrade, horse sculptures](https://www.tob.rs/images/tekstovi/spomenik-igrali-se-konji-vrani.JPG)
- Glavna pošta — [Dvorci Srbije, Pošta Srbije, Ustavni sud and Narodna banka](https://www.dvorcisrbije.rs/wp-content/uploads/2024/02/Posta-Srbije-Ustavni-sud-Narodna-banka-jedna-zgrada-14-min.jpg)
- Hram Svetog Save — [City of Belgrade, main dimensions](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a85804/Hram-Svetog-Save-simbol-Beograda-jedinstvene-arhitekture.html), [Beobuild aerial view](https://forum.beobuild.rs/attachments/dji_0872-jpg.231301/)
- Crkva Svetog Marka — [City of Belgrade](https://www.beograd.rs/cir/zivot-u-beogradu/beogradska-riznica/a85594/Crkva-Svetog-Marka-odise-posebnim-duhom-kruna-je-Tasmajdanskog-parka.html), [PhotoHound](https://www.photohound.co/images/1000834m.jpg)
- Kula Beograd — [Structural design study](https://scindeks-clanci.ceon.rs/data/pdf/2217-8139/2021/2217-81392104269M.pdf), [Beobuild](https://forum.beobuild.rs/attachments/img_6090-jpeg.218105/)
- Zapadna kapija Beograda — [DOCOMOMO Serbia survey](https://www.docomomo-serbia.org/code/uploads/2024/05/2-UNC-RS-011-b-0003-Genex-Kula.pdf), [Marko Jovanović, aerial view](https://xdn.tf.rs/2021/06/10/helikopterska-jedinica-foto-marko-jovanovic-104-1200x630.jpg)
- Beograđanka and Ušće — [Wikimapia street view](https://photos.wikimapia.org/p/00/01/71/45/61_big.jpg), [ACO Serbia, Ušće 2](https://www.aco.rs/fileadmin/_processed_/8/8/csm_Usce_2_-_ACO_referentni_objekat_slika_6_3a3635249e.jpg?fileVersion=1662633394)
- Hotel Moskva and Terazijska česma — [Pavle Kaplanec, Terazije](https://www.segwaybeograd.rs/images/attractions/33/Terazije-terazijska-cesma-i-hotel-Moskva-1-Pavle-Kaplanec.jpg), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Hotel_Moskva_in_Belgrade.jpg), [Dvorci Srbije](https://www.dvorcisrbije.rs/wp-content/uploads/2024/01/Moskva-4-min.jpg)
- Slavija — [Savski venac municipality, fountain installation](https://www.savskivenac.rs/lat/vesti-i-saopstenja/veceras-generalna-proba-muzicke-fontane-na-slaviji-dodjite-da-uzivamo-zajedno)
- Pobednik — [City of Belgrade](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a85266/Spomenik-Pobednik-najfotografisaniji-simbol-Beograda.html), [Radio Slobodna Evropa, conservation measurements](https://www.slobodnaevropa.org/amp/30207699.html)
- Sahat kapija and kula — [PlanPlus](https://www.planplus.rs/MWThumb/post/720/906), [Tripadvisor gate view](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/2f/b8/8d/e5/caption.jpg?h=900&s=1&w=900)
- Narodni muzej Srbije — [National Museum technical inspection, pp. 51 and 60](https://www.narodnimuzej.rs/images/Konkursna-dokumentacija-tehnicki-pregled.compressed.pdf), [City of Belgrade, front elevation](https://static.beograd.rs/api/v3/images/62951?ts=2024-06-12T12%3A03%3A26), [aerial view](https://static.beograd.rs/api/v3/images/63303?ts=2024-07-01T14%3A04%3A17)
- Prince Mihailo monument — [City of Belgrade](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a85255/Spomenik-knezu-Mihailu-cuveno-mesto-susreta-kod-konja.html), [Pavle Kaplanec, side view](https://www.011info.com/uploads/Magazin/2018/12/19/438/900x600_Trg-Republike-i-spomenik-Knezu-Mihailu-foto-Pavle-Kaplanec.jpg), [Politika](https://www.politika.rs/thumbs/upload/Article/Image/2019_11/906z513_spomenik-Knezu-Mihailu.jpg)
- Narodno pozorište — [Wikimedia Commons, front elevation](https://commons.wikimedia.org/wiki/File:Zgrada_Narodnog_pozorista_u_Beogradu_1.jpg), [City of Belgrade aerial view](https://static.beograd.rs/api/v3/images/64203/medium?ts=2024-08-06T13%3A18%3A04), [Hoću u pozorište](https://hocupozoriste.rs/slike/pozorista/narodno-pozoriste-cover.jpg), [Srđan Ilić, aerial view](https://insajder.mpanel.app/image/cache/extra-large/files/images/narodno-pozoriste-iz-drona-26-maj-2025-03-srdjan-ilic.jpg?crop=true)
- Palata Albanija — [Dvorci Srbije, building history and dimensions](https://www.dvorcisrbije.rs/palata-albanija/), [storefront view](https://www.dvorcisrbije.rs/wp-content/uploads/2024/02/Palata-Albanija-4-min.jpg), [DPC Networks, 18 by 3 metre LED display](https://www.dpcnetworks.rs/en/lokacija.php?IDLokacija=522), [Max Mara store directory](https://store.maxmara.com/en/serbia/beograd). The travel artwork on the display is an original illustration for the game.
- Hotel Balkan — [hotel and restaurant](https://hotelbalkanbeograd.com/en/), [Sofija B. Jovanović, architectural history](https://doi.fil.bg.ac.rs/pdf/journals/ms_zmslu/2023-51/ms_zmslu-2023-51-12.pdf), [MoreHotelier street view](https://www.morehotelier.com/images/clients/30/Balkan.jpg), [Vanada Tours, entrance and inscription](https://m.vanada-tours.bg/images/hotel-Balkan--Belgrade/438777894_17883110112044210_7496334097473891727_n.jpg)
- Palata Igumanov — [Dvorci Srbije, long elevation](https://www.dvorcisrbije.rs/wp-content/uploads/2024/01/Palata-Sime-Andrejevica-Igumanova-4-min.jpg), [corner and inscription](https://www.dvorcisrbije.rs/wp-content/uploads/2024/01/Palata-Sime-Andrejevica-Igumanova-5-min-scaled.jpg), [Ministry of Foreign Affairs, sculpture installation](https://www.mfa.gov.rs/sites/default/files/2021-04/IMG_0176.JPG), [Tamara Antonović Petrović, Alta Bank storefront](https://xdn.tf.rs/2024/10/28/alta-bankapalata-igumanovtamaraantonovicpetrovic47.jpg?ver=567442)
