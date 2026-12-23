# Slavija from Nemanjina to Kralja Milana

The northwest skyline uses four locally generated meshes. Each includes a simplified distance model. Reference photos and plans were used for visual study. The game renders original geometry, including lettering and the perspective drawing on the construction wrap.

| Mesh | Game coordinates in metres | OSM building | Detail |
| --- | --- | --- | --- |
| `slavija-nw-plaza` | 451, 772 | [907660540](https://www.openstreetmap.org/way/907660540) | Dimitrije Tucović plateau, glass pavilion, timber seating, garden, street lights, bronze bust and freestanding #БЕОГРАД letters |
| `slavija-nw-bank` | 375, 718 | [393651889](https://www.openstreetmap.org/way/393651889) | National Bank of Serbia, terraced glazing, vault, granite projections, revolving entrances and colonnade |
| `slavija-nw-kings` | 429, 656 | [1416945536](https://www.openstreetmap.org/way/1416945536) | King’s Circle high corner, Kralja Milana frontage and west wing, crane, site fencing, insulation, display wrap and façade installation |
| `slavija-nw-court` | 390, 649 | [1487668008](https://www.openstreetmap.org/way/1487668008) | Narrow construction wing on Svetozara Markovića, light well, hoist and yellow debris chute |

## Site geometry

Building footprints, the [pedestrian area](https://www.openstreetmap.org/way/503365844), [main planting bed](https://www.openstreetmap.org/way/539317505), [rear planting bed](https://www.openstreetmap.org/way/539317507), [construction block](https://www.openstreetmap.org/way/1201120405) and tree positions come from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via the [Geofabrik Serbia extract](https://download.geofabrik.de/europe/serbia.html). The local survey used `.cache/areas.ndjson` and `.cache/nodes.ndjson`. Rebuilding the models requires only the checked-in generators and city elevation grid.

`src/landmarks/slavija-nw.sites.ts` defines the placements, replacement IDs, terrace collision boxes, a street-object exclusion polygon and saplings for the normal tree renderer. The city's automatic wall around the information pavilion is disabled because it would block the raised terrace. The bank and residential wings retain their OSM perimeter collisions. The large window graphics, scaffolding, hoarding and hanging equipment are decorative. The terrace and plantings use the tile elevation plus a local slope, with clearance for the parking approach behind the pavilion.

## Visual references

- The [DT Plateau project and plan by 4of7 and the Institute of Transportation CIP](https://architectures.jidipi.com/j00025867/en/dt-plateau) show the triangular hardwood seating, tapering joints, light strips, garden and relation to the bank. The [city-centre design competition](https://slavija-manjez.konkurs.rs/sr/opste-karakteristike-prostora) provides additional aerial views of the block. The [PlanPlus sign view](https://www.planplus.rs/Image/Poi/171361) and [Novosti close-up](https://www.novosti.rs/upload/images/2018b/11/24n/novina/BEOGRAD-NATPIS-.jpg) establish the lettering, color split and orientation. The sign faces people on the terrace with the fountain behind them, so drivers passing the back see reversed letters.
- The [National Bank visitor centre](https://centarzaposetioce.nbs.rs/en/o_zgradama_narodne_banke_srbije) and [Nemanjina street photograph](https://commons.wikimedia.org/wiki/File:Народный_банк_Сербии_\(2017\).jpg) show the distinct glass and stone wings, stepped roof and entrances.
- [Gradnja, 18 August 2026](https://www.gradnja.rs/king-s-circle-slavija-radovi/) describes the four residential wings and thirteen-floor high point. [Beobuild, 25 September 2026](https://forum.beobuild.rs/threads/kings-circle-residences-stambeni-kompleks-48-000-m%C2%B2.5529/post-1696701) shows the [large scrim facing Slavija](https://forum.beobuild.rs/attachments/47485-jpg.293159/), [courtyard masonry](https://forum.beobuild.rs/attachments/47488-jpg.293160/) and [hoist and yellow chute](https://forum.beobuild.rs/attachments/47490-jpg.293162/). [Beobuild, 4 October 2026](https://forum.beobuild.rs/threads/kings-circle-residences-stambeni-kompleks-48-000-m%C2%B2.5529/post-1701549) shows [the pale fins and framed glazing on the Manjež side](https://forum.beobuild.rs/attachments/screenshot_20261004_165623_com_hihonor_photos_slotalbumactivity-jpg.294014/). The [developer’s project](https://www.kingscircle.rs/) was used for the finish palette.

These construction models depict the latest dated views located in the survey, from September and October 2026. Changes by December have not been independently verified. The exact progress on unseen walls, crane location, façade panel sequence, individual window conditions, advertising graphics, landscaping and fine architectural dimensions are estimates. The bust is a small stylized sculpture. The game uses static architecture and day/night lighting.

## Rebuild and check

Run from the repository root after installing the project dependencies.

```sh
node scripts/landmarks/bake.mjs slavija-nw-plaza slavija-nw-bank slavija-nw-kings slavija-nw-court
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
node scripts/landmarks/preview.mjs slavija-nw-plaza,0,56,39,0,0,0,51,-48.5 slavija-nw-bank,120,4,15,6,19,0,44,39.33 slavija-nw-kings,111,9,67,29,21,16,48,39.33 slavija-nw-court,-58,8,13,0,16,0,54,40.6
```

In development, compare the broad skyline from `game.go(542,875,5.61)`, the corner wrap from `game.go(494,730,5.49)`, the terrace from `game.go(439,820,6.19)` and the bank on Nemanjina from `game.go(382,770,5.8)`. The camera may snap the car to a nearby valid road orientation. Turn toward the building to check façades at curb level.
