# Kalemegdan from the Sava and Danube

The fortress package covers the Pobednik belvedere, its lower terraces, the protection institute, the Upper Town powder store and rampart masonry across nine streaming sectors. It retains the original Sahat gate and clock tower. The western cliff and little stretches of the brick parapet supply the silhouette from the river. A wider paved walk connects the gates through the bend in the path.

## Rebuild

At the repository root, with the original terrain binary in place, run

```sh
node scripts/landmarks/bake.mjs fort-victor fort-wall-a fort-wall-b fort-wall-c fort-wall-d fort-wall-e fort-wall-f fort-wall-g fort-wall-h fort-wall-i
node --import tsx scripts/landmarks/validate.mjs
```

The normal build collects the far meshes into the shared skyline archive. The model sources use procedural meshes, baked skylight and the common city materials. The reference photographs are not included in the assets.

## Placement and geometry

- `fort-data.mjs` contains local planar outlines from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), from the December 2026 [Geofabrik Serbia extract](https://download.geofabrik.de/europe/serbia.html), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Local coordinates run east and south from 44.81° N, 20.46° E. The file preserves OSM way IDs and negative relation IDs.
- `fort-ramparts.mjs` assigns complete bastion rings to a sector, triangulates their turf crowns and extrudes them down to the terrain. Separate polylines fill intervening stretches of masonry. Surveyed linework sometimes retraces the edges of the bastion areas. Those duplicate edges, gateway approaches and the vehicle road clearances are filtered during baking. The in-game renderer suppresses the original uniform city wall strips inside the survey boundary.
- The terrain grid places the base of the Victor at about 94.4 m, down the slope from the rest of Upper Town. `fort-victor.mjs` restores a local horizontal terrace at 115.8 m, matching the nearby plateau around the clock gate. It imports `pobednik.mjs` so the bronze figure, column and stepped stone base retain their original scale. The visual correction leaves the game's DEM and nearby drivable roads unchanged. The scarp has an off-road collision boundary.
- The individual grassy areas and irregular lookout apron follow the mapped boundaries. The timber-lined upper storey and red hip roof of the Institute for the Protection of Cultural Monuments occupy its mapped parcel. The smaller reliefs, benches, iron railings, masonry openings, planted beds, upper town model and lamp dimensions are visual estimates.

## Visual references

The [official fortress plan](https://www.beogradskatvrdjava.co.rs/инфо/интерактивна-мапа/?lang=en) and [Tourism Organisation of Serbia](https://www.serbia.travel/en/belgrade-fortress/) informed the layout and names. The [Blic aerial photograph](https://www.blic.rs/vesti/beograd/ko-brine-o-najlepsim-zgradama-u-beogradu-poznata-porodicna-gnezda-nicala-su-u-19-i-20/8n89zkq), [24sedam photograph by Goran Sivački](https://24sedam.rs/data/images/2021-11-19/208115_beograd-panorama-kalemegdan-pobednik-foto-sivacki_orig.jpg), and [Politika's February 2026 view](https://www.politika.rs/scc/clanak/730550/u-srbiji-danas-do-14-stepeni) show the steps, bridge, grass courts and retaining wall profiles. The [institute frontage on PlanPlus](https://www.planplus.rs/zavod-za-zastitu-spomenika-kulture-grada-beograda/2602) guided the upper galleries. [The Victor and the Sava](https://commons.wikimedia.org/wiki/File:The_Victor_and_the_Sava.jpg) provided a cross-check of the riverward skyline.

## Limits

This is a road-view model. Wall heights and step levels are estimates where the surveyed data lacks them. The belvedere and rim are scenery. The simulation does not offer a driveable upper deck, underground interiors, or a complete set of pedestrian tunnels. Other fortress buildings and nearby cathedral parcels retain the city's regular mapped building treatment. The terrain and tree placements can diverge from the real site at close range.

