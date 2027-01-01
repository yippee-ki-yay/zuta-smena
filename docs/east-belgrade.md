# Belgrade map expansion

Open **M** and search for **Cvetkova pijaca**. From the market, try **Mali Mokri Lug** and **Kaluđerica** in turn. For the northern branch, choose **Astronomska opservatorija**, then **Mirijevo**. Search accepts Serbian Cyrillic and Latin, including `Kaludjerica`.

For Zemun, follow [Glavna](../scripts/landmarks/zemun.md) past the post office and Madlenianum, or search for **Magistratski trg** and **Zemunska pijaca**. From **Gardoš**, follow the river to **Kej oslobođenja**. In the south, try **TC Stadion**, **Medaković**, **Banjica**, **Rakovica** and **Vidikovac**. The old dotted line around Medaković has been removed.

The detailed area grew from 61.83 to 86.92 km² in the east, then to 173.59 km² with Zemun and the south. The [Ada Ciganlija and Čukarica update](../scripts/landmarks/ada.md) brings it to 176.05 km². It includes 2,537.09 km of mapped road, 123,774 search records, 178 mapped stops and 88 usable filling stations. The detailed map boundary follows the road network and covers parts of several municipalities. Zemun Polje, Borča, Železnik and Resnik remain outside it. The outer grid stays the same.

The yellow line on `patch` still marks the original 61.83 km² service area. Drivers can explore the expansion using map search and manual navigation. All 66 additional stops are excluded from dispatch. The [fare boundary](../src/taxi/service-ring.json) controls which roads and stops can be used for rides.

## How the stops were chosen

| Area | New stops | Reference |
| --- | --- | --- |
| Zvezdara and Konjarnik | KBC Zvezdara, Zvezdara teatar, the observatory, Cvetkova pijaca, SC Olimp, Ustanička terminus, Pijaca Konjarnik | The [observatory](https://www.aob.rs/en/contact-us-en/general-inquiries) lists Volgina 7. The [municipal directory](https://zvezdara.rs/zvezdarski-adresar/) locates the hospital and sports facilities. |
| Mirijevo | Staro Mirijevo, Mirijevski venac, Pijaca Mirijevo, Mirijevo IV | District, street, market and terminus points in the game's [OpenStreetMap extract](../public/map/README.txt). |
| Mali Mokri Lug | Clinic, church, OŠ Dragojlo Dudić | The [municipal directory](https://zvezdara.rs/zvezdarski-adresar/) gives Bosanska 29 for the clinic and 20. oktobra for the church of Sveti Trifun. [Line 309](https://www.mapbg.com/linije/309) links the school with the market and Kaluđerica. |
| Zemun | 14 stops from Magistratski trg and Gardoš to Nova Galenika and Altina | The [municipal tourism strategy](https://www.zemun.rs/cms/sites/default/files/Strategija%20razvoja%20turizma_0.pdf#page=31) covers Gardoš. See also the [waterfront models](../scripts/landmarks/zemun.md). |
| South | 34 stops including TC Stadion, FON, VIŠER at Trošarina, Saobraćajni fakultet, Žarkovo, Cerak, Vidikovac, Rakovica, Petlovo brdo, Kumodraž, Jajinci and Veliki Mokri Lug | [Opština Rakovica](https://rakovica.rs/kontakt/) lists Miška Kranjca 12. The map supplies the market, station and community centre locations. |
| Kaluđerica | Market, health station, centre, terminus | [The 309 stop list](https://www.planplus.rs/beograd/autobus/linija-309-zvezdara-pijaca-kaludjerica/45) and [local guide](https://kaludjerica.com/lat/vodici/autobus-309-stajalista-u-kaluderici) distinguish the centre from the terminus. |

The [anchors](../scripts/taxi/stops-anchors.mjs) use the project's December 2026 OpenStreetMap geometry. The [stop generator](../scripts/taxi/stops.md) chooses a nearby kerb with space for the car and passenger. A stop may be on a side street. The 309 is a geographic reference only. No bus service or timetable was added.

Most buildings use procedural façades on mapped footprints. Search for **Zemunska gimnazija** to see the [individually modelled park frontage and Nemanjina 1–13](../scripts/landmarks/zemun.md). The new stops have destination captions and [Serbian scripts awaiting recording](../src/taxi/pending-voices.json).

## Incremental map build

The last expansion added two tight crossings. The height solver reserves extra clearance for traffic under Marije Bursać and for trams under Beranska. On Autoput za Niš, the median paint follows the narrow bend where the estimated carriageway widths overlap.

Use this process when expanding a previously finished atlas with the same OSM snapshot. Save the preceding `src/area.json` as `.cache/previous-area.json` before editing it. Start with the preceding release's tiles and choose an unused staging directory. The staged map supplies the new indexes and distant ground. Keeping the installed road graph and tiles preserves earlier street repairs.

```sh
.venv/bin/python scripts/focus.py .cache/focus/wide .cache/focus/east-stage
node scripts/old-map.mjs .cache/focus/wide .cache/focus/east-stage
cp .cache/focus/east-stage/{coverage.json,places.bg,places-old.bg,districts.bg,terrain-far.webp} public/map/
node --import tsx scripts/spans/levels.mjs
node --import tsx scripts/spans/landings.mjs
node --import tsx scripts/spans/roadbeds.mjs
node --import tsx scripts/spans/roadbeds.mjs
node --import tsx scripts/spans/smooth.mjs
node --import tsx scripts/spans/finish.mjs
node --import tsx scripts/setbacks.mjs
node --import tsx scripts/alleys.mjs
node --import tsx scripts/kerbs.mjs --expand .cache/previous-area.json
node --import tsx scripts/spans/ends.mjs
.venv/bin/python scripts/median-beds.py
node --import tsx scripts/fuel/stations.mjs
node --import tsx scripts/taxi/stops.mjs --list
```

The setback pass needs Shapely; set `PYTHON` to use an interpreter outside `.venv`. It updates `in_zone` in `buildings.json` from the new coverage file and counts doors on the installed tiles. Run the landing, smoothing and kerb passes once. `roadbeds.mjs` runs twice, since the hills of the wider zone keep a fifth more leaning streets after a single pass. The ground moves by up to a metre beside some landmarks. If `tests/landmark-grades.test.ts` fails, add the block to `graded` in `scripts/landmarks/ground.mjs`, bake its models again and rebuild `distant.bg` and `solids.bg`. To adjust tapers, start again from the previous surface tiles so rounding does not accumulate. See [bridge levels](../scripts/spans/README.md) and [taxi checks](../scripts/taxi/stops.md) for the geometry and browser tests.
