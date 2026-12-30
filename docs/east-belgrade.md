# Eastern Belgrade

Open **M** and search for **Cvetkova pijaca**. From the market, try **Mali Mokri Lug** and **Kaluđerica** in turn. For the northern branch, choose **Astronomska opservatorija**, then **Mirijevo**. Search accepts Serbian Cyrillic and Latin, including `Kaludjerica`.

The yellow taxi zone grew from 61.83 to 86.92 km². It now includes 1,450.73 km of mapped road, 71,950 search records, 130 taxi stops and 55 usable filling stations. The outer grid stays the same. Streets beyond the yellow line, including Veliki Mokri Lug and most of Medaković, remain open for free driving. The line follows connected roads and the game's streaming limits. It does not represent municipal boundaries.

## How the stops were chosen

| Area | New stops | Reference |
| --- | --- | --- |
| Zvezdara and Konjarnik | KBC Zvezdara, Zvezdara teatar, the observatory, Cvetkova pijaca, SC Olimp, Ustanička terminus, Pijaca Konjarnik | The [observatory](https://www.aob.rs/en/contact-us-en/general-inquiries) lists Volgina 7. The [municipal directory](https://zvezdara.rs/zvezdarski-adresar/) locates the hospital and sports facilities. |
| Mirijevo | Staro Mirijevo, Mirijevski venac, Pijaca Mirijevo, Mirijevo IV | District, street, market and terminus points in the game's [OpenStreetMap extract](../public/map/README.txt). |
| Mali Mokri Lug | Clinic, church, OŠ Dragojlo Dudić | The [municipal directory](https://zvezdara.rs/zvezdarski-adresar/) gives Bosanska 29 for the clinic and 20. oktobra for the church of Sveti Trifun. [Line 309](https://www.mapbg.com/linije/309) links the school with the market and Kaluđerica. |
| Kaluđerica | Market, health station, centre, terminus | [The 309 stop list](https://www.planplus.rs/beograd/autobus/linija-309-zvezdara-pijaca-kaludjerica/45) and [local guide](https://kaludjerica.com/lat/vodici/autobus-309-stajalista-u-kaluderici) distinguish the centre from the terminus. |

The [anchors](../scripts/taxi/stops-anchors.mjs) use the project's December 2026 OpenStreetMap geometry. The [stop generator](../scripts/taxi/stops.md) chooses a nearby kerb with space for the car and passenger. A stop may be on a side street. The 309 is a geographic reference only. No bus service or timetable was added.

Buildings in this pass use the existing mapped footprints and procedural façades. The new stops have destination captions and [Serbian scripts awaiting recording](../src/taxi/pending-voices.json).

## Incremental map build

Use this process when expanding a previously finished atlas with the same OSM snapshot. Save the preceding `src/area.json` as `.cache/previous-area.json` before editing it. Start with the preceding release's tiles and choose an unused staging directory. The staged map supplies the new indexes and distant ground. Keeping the installed road graph and tiles preserves earlier street repairs.

```sh
.venv/bin/python scripts/focus.py .cache/focus/wide .cache/focus/east-stage
node scripts/old-map.mjs .cache/focus/wide .cache/focus/east-stage
cp .cache/focus/east-stage/{coverage.json,places.bg,places-old.bg,districts.bg,terrain-far.webp} public/map/
node --import tsx scripts/spans/levels.mjs
node --import tsx scripts/spans/landings.mjs
node --import tsx scripts/setbacks.mjs
node --import tsx scripts/kerbs.mjs --expand .cache/previous-area.json
node --import tsx scripts/spans/ends.mjs
.venv/bin/python scripts/median-beds.py
node --import tsx scripts/fuel/stations.mjs
node --import tsx scripts/taxi/stops.mjs --list
```

The setback pass updates `in_zone` in `buildings.json` from the new coverage file and counts doors on the installed tiles. Run the landing and kerb passes once. To adjust tapers, start again from the previous surface tiles so rounding does not accumulate. See [bridge levels](../scripts/spans/README.md) and [taxi checks](../scripts/taxi/stops.md) for the geometry and browser tests.
