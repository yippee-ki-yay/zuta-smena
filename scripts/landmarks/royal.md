# Stari dvor, Novi dvor and the palace grounds

These four original exterior scenes use the game's east and south metre grid. All ornament, masonry, windows, fountain hardware, planting and figures are generated from geometry. Photographs were used as visual references only.

## Geometry and references

* **Stari dvor** replaces [OSM way 389518634](https://www.openstreetmap.org/way/389518634). The model distinguishes the Kralja Milana caryatids, the garden loggias, the formal entrance facing the Assembly and the postwar roof with a small eagle-topped dome. References include the City of Belgrade's accounts of [the original palace](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a87672/Stari-dvor-kao-simbol-Kraljevine-Srbije.html) and [its current appearance](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a87687/Danasnji-izgled-Starog-dvora.html), [Dvorci Srbije](https://www.dvorcisrbije.rs/zgrada-starog-dvora/?pismo=lat) and [Robot8A's Panoramax street view](https://api.panoramax.xyz/api/collections/7866238c-deab-421a-a02d-8e0f28a1240f/items/b74f6d90-b378-46bd-b041-0466e728e70b).
* **Novi dvor** replaces [OSM way 39679534](https://www.openstreetmap.org/way/39679534). Features include a projecting street cupola, patinated roof, Ionic columns, a recessed checkerboard terrace, the park entrance and a rounded bay on the promenade. Sources include [Dvorci Srbije](https://www.dvorcisrbije.rs/en/the-building-of-the-new-palace/), [Pavle Kaplanec's photographs for 011info](https://www.011info.com/en/attractions-in-belgrade/old-town/new-palace) and [Zoran Mesarović's aerial series](https://zoranmesarovic.com/centar-novi-dvor).
* **Andrićev venac** uses mapped hedge lines and bench positions, four branched globe lamps, a circular flowerbed, [the pool between the palaces](https://www.openstreetmap.org/way/670980759) and [the long cascade](https://www.openstreetmap.org/way/608391128). The aerial photographs guide the planting pattern. The pool outline and fountain lengths follow the OSM polygons. The eight drops along the marble stream, the spacing of promenade furniture and the number of jets are estimates. Water levels descend with the terrain. The tree placement is handled by the shared street vegetation system.
* **Pionirski park** adds the three formal beds on [the City Hall axis](https://www.openstreetmap.org/way/23078486) and [the park fountain](https://www.openstreetmap.org/way/674384725). The stepped rock island, simplified bronze figure and tilted jug follow the [city's monument record](https://www.beograd.rs/cir/zivot-u-beogradu/beogradska-riznica/a87751/Spomenik-Devojka-sa-krcagom-u-Pionirskom-parku.html) and [011info's view of the park](https://www.011info.com/upoznaj-beograd/pionirski-park-zeleni-svedok-istorije-beograda). The rest of the park uses the city map's paths, planting and park furniture.

Map geometry and the projected extract in `royal-beds.mjs` are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License. The elevation samples come from the existing game terrain. Heights, façade relief, colours, sculptural details and seasonal flower patterns are visual approximations. The façades have no modelled interiors. The park and garden jets animate at close range. The cascade and the jug stream use fixed geometry.

## Rebuild and verify

Run from the project root with the map terrain present.

```sh
node scripts/landmarks/bake.mjs royal-old royal-new royal-garden royal-park
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
```

| Asset | Close triangles | Distant triangles | Switch distance |
| --- | ---: | ---: | ---: |
| royal-old | 63,449 | 3,777 | 180 m |
| royal-new | 65,052 | 4,811 | 188 m |
| royal-garden | 34,812 | 4,994 | 161 m |
| royal-park | 16,930 | 1,239 | 168 m |

Checked the four sites together in the local game in Chrome through Playwright. Street-level and overhead views covered Kralja Milana, both courtyards, the east service road, the formal beds and the three pools. The close models add 1,625 and 416 spray points in two draw calls. Their offsets in `royal.sites.ts` are measured relative to the baked pool water levels and should be checked after any terrain replacement.
