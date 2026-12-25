# Sava waterfront and The Bristol

Four original meshes cover the Galerija complex, the arrival plaza of the St. Regis, the crescent Selfi most and the restored Bristol. The existing `kula` landmark still provides the tower and podium. The public files contain geometry, baked vertex colours, normals and material tags. No reference photographs, third-party models or map tiles have been copied into these assets.

## Rebuilding

Run from the repository root with the project's Node dependencies installed.

```sh
node scripts/landmarks/bake.mjs waterfront-regis waterfront-galerija waterfront-galerijasava waterfront-bristol
node scripts/landmarks/waterfront-data.mjs
node --import tsx scripts/landmarks/validate.mjs
node --import tsx scripts/landmarks/waterfront-qa.mjs
node_modules/.bin/tsc --noEmit
```

The second command derives storefront windows, tree positions and physical boxes from the same transforms as the baked models. It replaces only the marked survey section in `src/landmarks/waterfront.sites.ts`. Rebuild the shared distant skyline with `node scripts/landmarks/distant.mjs` after changing any massing.

## Map and reference material

The base footprints and promenade paths are from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via [Geofabrik's Serbia extract](https://download.geofabrik.de/europe/serbia.html). The plan stores projected metres, east and south positive. Way 542341429 spans two mesh origins because its long axis exceeds the encoder's range. It retains one building collider. The glass rotunda uses way 972051365 and the elevated pedestrian connection uses 1263886804. The Bristol uses relation 9589185 including its courtyards. The plaza fountain, crescent bridge and paths follow ways 1372728199, 1372728198, 1201763412, 1231180440 and 1281269694.

* [The Galerija design brief](https://www.belgradewaterfront.com/en/news/belgrade-waterfront-appoints-gradina-company-as-main-contractor-for-bw-galerija-shopping-mall/), [aerial view](https://www.creinternational.com/images/projects/010/01.jpg) and [evening exterior](https://retailsee.com/wp-content/uploads/2021/03/Galerija-Belgrade-1920x1279.jpg) informed the rotunda, long rooflights and roof parking.
* [Entrance 2](https://www.mermeriradic.rs/wp-content/uploads/2021/11/Galerija-Belgrade-1024x768.jpg), [boulevard frontage](https://forum.beobuild.rs/attachments/img_2649-jpeg.207408/), [river elevation](https://xdn.tf.rs/2023/09/14/bw-i-galerija.-foto-aca-matic-670x447.jpg) and [ACO Serbia's project photographs](https://www.aco.rs/reference/galerija-belgrade-trzni-centar-beograd) informed the shop bays, perforated panels, signs, brass doors, parasols and awnings.
* [SWA Group's Kula plaza](https://www.swagroup.com/projects/kula-belgrade/) and [the blue butterfly and promenade rail](https://forum.beobuild.rs/attachments/img_6090-jpeg.218105/) informed the stone paving, furniture and river approach.
* [The Bristol](https://the-bristol.com/belgrade), [the hotel exterior](https://the-bristol.com/content/the-bristol-belgrade-a-symbol-of-elegance-recognized-worldwide), [Beobuild's renovation coverage](https://beobuild.rs/vesti/otvoren-rekonstruisan-hotel-bristol/) and [a 2026 street view](https://forum.beobuild.rs/attachments/20260306_150557-jpg.270476/) informed the post-restoration cornices, masks, lanterns, marquee, balconies and turret profiles.

## Scope

The mesh follows mapped footprints and terrain. Elevations, ornamental carving, plant species, skylight positions and doorway sizes are visual estimates. Tenant signs and their relative positions reflect the mapped shops and dated photographs. Occupancy can change. The display windows reuse the game’s shop atlases, including a cropped apparel window. The entrance lobbies, garage portals and restaurant displays are scenery. The plaza jets are static sculpted water. The pedestrian bridge sits above the river and has entrance bollards. It does not create a road or vehicle crossing.

## River banks and verification

The ground shader masks the top of the terrain at each shoreline while the water mesh sits below it. The resulting gap used to reveal sky. `src/shore.ts` closes the gap with a stone face sunk into both surfaces. It follows the exact streamed water polygon including island edges and interpolates the water height between the same vertices as the water mesh. Artificial edges along the eight-metre tile margin and internal edges shared by bodies of water are omitted. The bank uses the existing street material. Drive heights and bridge profiles are unchanged.

Some bridges are split into several mapped ways. The tile generator's endpoint pads created small rings of pavement under midspan joints. Fully submerged closed curb loops now leave the water mask intact. On the Galerija stretch the retaining face is below the public path and the local mesh adds the sloped railing above it. A commercial facade correction in `src/addresses.ts` enables the existing mapped restaurant windows on former warehouse 38575551 at Beton Hala.

On the working extract the QA command inspected 534 water polygons and 41,112 bank sections, including Zemun, Beton Hala and Savska promenada. It found three submerged curb loops, two at Brankov most. Nine probes on each of 357 physical boxes and 98 tree positions cleared the non-elevated road corridors and reserved taxi boarding areas. The minimum sampled road clearance was 1.13 m. Local browser checks covered daylight and evening river approaches, the quayside, plaza, mall and both Bristol elevations. The last two corrections for the submerged loops and restaurant boards were verified against the generated geometry in Node.

## The new quarter, Linijski park and the marina

The towers of Beograd na vodi, the ground between them, Linijski park, the marina and the estate on Dunavski kej are not baked landmarks. They are built with the map tiles by `src/waterfront/` and join the two building batches of each tile, so they add no mesh and no material.

* `plan.json` holds the surveyed shapes. `python scripts/waterfront/survey.py` compiles it from the cached OpenStreetMap extract and `public/map/roads.bg`. Run it again after a new extract or a change of the road graph.
* `ground.ts` paints the lawns and building plots into the control map of the terrain. The map tags this land as residential, industrial or construction, which elsewhere means paving. Blue near .43 in the control map is bare ground, and red runs from dug earth to a compacted haul road. Plots with a hoarding end behind the footways, so the slabs between fence and kerb stay.
* `towers.ts` raises the masses. The common builder still makes the street level with its shops, doors and colliders. Every `building:part` with its own number of floors is one mass. Towers mapped as a single outline are cut in `survey.py` where photographs show a step.
* `designs.ts` describes each tower as a row of strips, a base, a set-back top, a crown, slab edges and terraces. One line per building is enough. Add a family here instead of a mesh.
* `facades.ts` draws the windows in the wall shader from a table of numbers. The vertex colour is the wall. Face kinds start at 140, after the facade kits of Novi Beograd and the old quarters.
* `scenery.ts` holds hoardings, concrete frames, cranes, cabins, flower beds, the trails and furniture of the park, the green footbridge, the white ramp, the boats, the coal gantry and the chimney of the heating plant. A place that must stay free of trees is also listed as `OPEN` in `survey.py`.
* `kej.ts` lists the mansard blocks between the park and the Danube for `src/quarters/looks.ts`.

Railings, soffits and small furniture go to the detail batch, which is only drawn near the car. Slab edges, frames and cranes go to the shell. The distant skyline takes the same masses from `silhouette()`.

The look follows photographs taken between April 2025 and November 2026. These parts are estimates: the footprints and floors of the concrete frames, the positions of cranes, cabins, beds and young trees, the exact line of the gravel walks, the height of the chimney (100 m) and the depth of the balconies. Hoardings carry no lettering. Victoria is shown finished, since no photograph of its present front was found.

`node --import tsx --test tests/waterfront.test.ts` checks that every mass has a design, that fronts are filled, that the triangle count stays within bounds and that frames, cranes, cabins and trees stand clear of one another.
