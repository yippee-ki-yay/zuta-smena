# Vračarski plato

Rebuild only this set with

```sh
node scripts/landmarks/bake.mjs hram-library hram-parish hram-chapel hram-monuments hram-terraces
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
```

Rebuild the shared distant atlas with `node scripts/landmarks/distant.mjs` after merging any parallel landmark work. The registry, custom ground cover and tree and box placements are in `src/landmarks/hram.sites.ts`. The large temple is the existing `sava` asset. Coordinates are in the driving map's projected metres, with positive Z south. Each object samples the current driving terrain. Three existing OSM building outlines remain the walls for collision detection. Raised plinths, lamp posts, planters and pool edges use low box proxies.

## Survey and interpretation

* [OpenStreetMap around Vračar](https://www.openstreetmap.org/#map=18/44.7980/20.4681) and the local OSM extract supply the library 393648544, parish 89808916, small church 393650029, park 192156389 and memorial nodes 1801457232, 6297757140 and 7897392590. © OpenStreetMap contributors, ODbL.
* [National Library of Serbia](https://nb.rs/zgrada/?pismo=lat), [main hall](https://www.belgrade-beat.com/photos/venues/153/c-1527599087.jpg), [east elevation](https://upload.wikimedia.org/wikipedia/commons/2/21/National_Library_of_Serbia%2C_Belgrade.jpg), [wing from Skerlićeva](https://www.espreso.co.rs/data/images/2024/11/07/13/1540966_66783_ff.jpg?ver=1730981968) and [February 2026 aerial](https://static.beogradsad.rs/api/v3/images/66288?ts=2026-02-13T10%3A48%3A30) informed the standing seam roof, rose stone base, deep concrete mullions, main doors, office wing and slim connecting gallery.
* [Small church west porch](https://3.bp.blogspot.com/-i0uPMZ-tPV4/Tv3Thc4oYFI/AAAAAAAANFw/myWH-qH-ShE/s1600/IMG_6952.jpg), [south elevation](https://me.ekapija.com/thumbs169/mala_crkva_svetog_save_vracar_beograd_1_210124_tw1024.jpg) and [side of the bell tower](https://www.planplus.rs/AutoThumb/Poi/400x400/171367) inform the shallow green copper roofs, octagonal clerestory, bronze door leaves and white stucco ornaments.
* [KartaView sequence 1956357, frame 358](https://kartaview.org/details/1956357/358), [December 2025 field photograph](https://n1info.rs/media/images/2025/12/1765879593_hram_svetog_save_plato_n1.width-1200.webp) and [March 2026 city aerial](https://static.beogradsad.rs/api/v3/images/66636?ts=2026-03-26T14%3A51%3A16) show the existing presbytery. Its square windows, projecting side volumes and roof lantern are retained.
* The city describes the dimensions of the [3.2 m Karađorđe bronze](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a87444/Spomenik-Karadjordju-bronzana-skulptura-visa-od-tri-metra.html) and [5.2 m Sveti Sava](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a87451/Spomenik-Svetom-Savi-na-Vracaru.html). The [Tesla half figure](https://media.mojahercegovina.com/2016/07/spomenik_tesla_tanjug_1-.jpg) faces away from the library. These are simplified sculptural interpretations.
* [City project update](https://www.beogradsad.rs/lat/gradske-inicijative/a95009/Radovi-na-platou-i-podzemnoj-garazi-kod-Hrama-Svetog-Save.html), [design revision](https://vreme.com/drustvo/svetosavski-plato-hram-svetog-save/) and [October site photos](https://forum.beobuild.rs/threads/hram-svetog-save.1018/post-1706932) guide the new stone paving, 6.5 m approach, stepped edge, fountain basins, white stone seats and replanted grove. Tree positions and sizes are illustrative. The newly paved spaces combine phases of the 2026 work, with the route open. The pools have a reflective surface. Individual stone steps are decorative, following the driving surface. Exact concealed roof structures, unseen elevations, ornament, signage and interiors are approximated. The Skerlićeva excavation and opposite shop fronts are outside this first group.

All geometry is procedurally authored for the game. Reference photographs are not embedded in any asset. Checked the baked models in a local Chrome session at ground level, on the approaches and overhead.

