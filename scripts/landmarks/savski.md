# Savski trg

Seven original exterior models share the coordinate system and materials in [the landmark kit](README.md). The station clock faces the square along a local axis rotated −60.08° in the world XZ plane. The plaza, steps and shop entrances sample the same terrain grid as the driving simulation. Rebuild the group if that grid changes.

## Reference material

Plans, addresses and surveyed positions come from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL via [Geofabrik Serbia](https://download.geofabrik.de/europe/serbia.html). The linked photography and project illustrations informed the geometry and colors. The game ships no source photographs.

- **Stara železnička stanica** follows way 23653372. [24sedam, front entrance](https://24sedam.rs/beograd/vesti/155360/jedan-od-simbola-beograda-obelezava-138-godina-postojanja-sa-ove-zeleznicke-stanice-krenuo-je-prvi-voz-ka-zemunu/vest) and [the restored building](https://24sedam.rs/beograd/vesti/336504/stara-stanica-postaje-sediste-istorijskog-muzeja-srbije/vest) informed the bilingual signs, Roman date, clock, woodwork and lanterns. [Mondo, aerial photograph](https://mondo.rs/Info/Drustvo/a1428029/spomenik-stefanu-nemanji-savski-trg.html) informed the roof and window rhythm.
- **Savski trg** includes kiosk 916773075, the two groups of twelve mapped trees, curved seating and radial paving based on [Belgrade Waterfront](https://www.belgradewaterfront.com/en/amenities/sava-square/) and [ACO Serbia](https://www.aco.rs/reference/savski-trg-beograd).
- **Stefan Nemanja** stands at node 8287534001. The 23.5 m interpretation of Alexander Rukavishnikov’s monument uses the [city description](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a86269/Spomenik-Stefanu-Nemanji-najvisi-u-Srbiji.html), [Savski venac tourism office](https://www.tosavskivenac.rs/sr-latn/znamenitosti/spomenik-stefanu-nemanji) and [Telegraf photographs](https://www.telegraf.rs/foto/24sata/3294057-spomenik-stefanu-nemanji-na-savskom-trgu-pogled-pod-dnevnim-svetlom-a-nocu-izgleda-velicanstvenije). Facial features, bronze folds, helmet reliefs and charter marks are stylized.
- **Belgrade City Hotel**, Savski trg 7, follows way 394417319. [Hotel exterior](https://www.readytotrip.com/hotels/Serbia/Central%20Serbia/Belgrade/Savski%20Venac/belgrade-city-hotel/), [guest photographs](https://www.tripadvisor.com.pe/Hotel_Review-g294472-d1674885-Reviews-Belgrade_City_Hotel-Belgrade.html) and [Savamala restaurant](https://www.portal-srbija.com/restoran-savamala) informed the ironwork, balcony flowers, rooftop lettering and restaurant and club windows.
- **Specijalna bolnica Sveti Sava**, Nemanjina 2, follows relation 2337317, including its inner court. The pharmacy panels and faceted corner follow [P-portal’s architectural study](https://p-portal.net/srpsko-hrvatske-graditeljske-veze) and [Politika’s photograph](https://www.politika.rs/sr/clanak/482827/predsednik-srbije-obisao-novu-angio-salu-u-bolnici-sveti-sava).
- **Stara pošta Beograd 6** uses way 112567562. The model depicts the planned reconstructed Korunović exterior from [the published front elevation](https://n1info.rs/vesti/poceli-radovi-na-bivsoj-posti-u-savskoj-novi-muzej-i-dve-pozorisne-scene-do-kraja-2026/) and [Savska perspective](https://n1info.rs/vesti/beograd-na-vodi-radovi-na-zgradi-stare-poste-pocinju-u-januaru/). The local map records construction. The completed appearance is an interpretation, and temporary site works are omitted.
- **JŽ 11-022**, the preserved Blue Train steam locomotive, follows historical way 186398966. [The public design brief](https://www.savskitrg-konkurs.rs/opste-i-posebne-karakteristike-prostora/), [a 2016 side view](https://commons.wikimedia.org/wiki/File%3AJZ_11-022_belgrade_2016-06-10.jpg), [front view](https://oruzjeonline.com/2021/08/06/plavi-voz/), [cab detail](https://www.srbijaplus.net/zeleznica/zeleznicka-stanica-beograd-XXI-vek.htm) and [class dimensions](https://en.wikipedia.org/wiki/M%C3%81V_Class_424) informed the 20.79 m exhibit, 4-8-0 running gear and preserved livery. Its paint is presented in good condition.

Rear elevations, roof heights, glazing, small fittings and ground finishes are estimates. Shop occupancy reflects the reference dates. Interiors are omitted. Collision geometry is handled by the city separately from these display meshes.

## Reproduction and verification

Run from the project root with the map data already installed.

```sh
node scripts/landmarks/bake.mjs savski-station savski-nemanja savski-plaza savski-hotel savski-hospital savski-post savski-locomotive
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
node scripts/landmarks/preview.mjs savski-station,0,3,96,0,8,0,50,-60.08 savski-hotel,0,3,43,0,8,0,43,88 savski-hospital,0,3,51,0,10,0,46,149.7 savski-post,-60,5,47,0,15,-12,42,-150.25 savski-locomotive,14,2.8,11,2,2,0,35,-60.08
```

The seven files total 1,306,151 bytes. The validator counted 262,935 detailed and 16,040 distant triangles. Validation and TypeScript checks passed. Chrome checks included individual models and the integrated square from hood height, on foot, from above, and after dark. A useful daytime view faces the station from world XZ (−245, 221) at 2.6 m above the ground. The tram bend near (−312, 262) faces the post office, and (−367, 242) looks along the locomotive.
