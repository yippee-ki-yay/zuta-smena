# Street furniture and surfaces east of the Sava

`src/city-things/` draws the small things of the streets of the old city. Novi Beograd keeps its own set in `src/novi/props.ts`; only the kiosks and the bus stops are the same on both banks, because they are the same in the city.

| File | What it holds |
| --- | --- |
| `streets.json`, `lists.ts` | Way ids of the sett, cobble and trolleybus streets |
| `sites.json` | Pedestrian streets with granite, container sites, taxi ranks |
| `streets.ts`, `ground.ts`, `surface.ts` | Which finish a street has, how it is painted into the control map of a tile, and the shader that draws it |
| `zones.ts` | Parking zones |
| `models.ts`, `layout.ts` | The models and the rules for placing them |
| `paint.ts` | Yellow zigzags at stops, bays of taxi ranks |

The JSON files come from OpenStreetMap (ODbL). Rebuild them after a new extract with

    .venv/bin/python scripts/city-things.py

`public/map/roads.bg` is not touched. A street gets another surface when its way id is in the lists.

## The control map

On paving the blue channel selects slabs, granite, small blocks or patched asphalt. On the carriageway it holds the wheel tracks, up to 0x70. Setts are 0x78 and cobbles 0x74, and red then holds the direction of the street over half a turn, so that courses run across it.

## Cost

Models go into the two meshes of the streetscape and paint into the lane markings, so there is no new draw call and no new texture. The busiest tiles gain about 19,000 triangles, mostly posts along Karađorđeva at 13 each. A tile is laid out once, a few milliseconds a frame, when the taxi comes within 285 m.

## What the photographs confirm

Pictures from 2023 to 2026 show the black kiosks, the flat grey shelters, the upright blue stop sign, the two-post timetable, the yellow stop marking, the tall parking plates, the rows of grey containers, the slanted posts, the name blades, the galvanised lamps, the lantern and stones of Kosančićev venac, the paving blocks of Zeleni venac, the fence on Nebojšina, the barriers by Pionirski park and the fountain on Kneza Mihaila.

Not confirmed by a dated picture:

- The sett streets come from the `surface` tag alone.
- Zone borders are drawn by hand after press reports of July 2025. Their numbers and SMS codes are placeholders.
- Wires follow the trolleybus routes in the extract. Height and spacing are the usual ones, not measured.
- Taxi ranks are mapped, but their bays and signs are generic.
- Containers stand two at a site where the map has a single point.
- The fence on Nebojšina and the barriers are temporary and may be gone.

Lettering on kiosks, posters and in the tags is invented.

## Comparison with street photographs, December 2026

146 places in the taxi zone were looked at in the game, 92 on main streets and 54 on side streets. For 72 of the main-street places Panoramax has a picture, dated August 2022 to August 2026, most from June 2024 on. The pictures were only looked at. None of them is in the game.

What they changed across the map:

- Daylight is clearer. From Brankov most and Most na Adi the towers of the other bank can be seen.
- Dry asphalt is mid grey, not near black. Wet asphalt is as before.
- Lamp posts and signal posts are galvanised grey.
- Land tagged as residential or industrial was one field of slabs. Now only the yards round the houses, the footways and the stops are paved, and the rest is dry grass and trodden soil. The inner city keeps its full paving.
- Lawns vary in colour and length in the whole city, not only in Novi Beograd.
- Streets have about twice as many parked cars. The limit is 232 cars at once, and still 150 on Low graphics.
- Wide roads have hoardings on one post. In Novi Beograd the street name boards are smaller and stand beside their post.
- A narrow median of the motorway holds one rail without gaps, and the hard shoulder is asphalt on both sides of the Sava.

Estimates, not surveyed: where each hoarding stands, how far the paving reaches round a house (9.5 m, or 7 m in Novi Beograd), and which kerbs are full of cars. The advertisers are invented.
