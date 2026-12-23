# Southwest Slavija

The five models replace nine mapped footprints from Nemanjina 38 through the square to Bulevar oslobođenja 6. They use original geometry and the game's shop interiors. No photo pixels or external meshes ship with these models. Plans, street locations and storey counts use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL through [Geofabrik](https://download.geofabrik.de/europe/serbia.html).

## Build

```sh
node scripts/landmarks/bake.mjs slavija-sw-villa slavija-sw-caribic slavija-sw-stem slavija-sw-futura slavija-sw-bulevar
node scripts/landmarks/slavija-sw-data.mjs
node --import tsx scripts/landmarks/validate.mjs
```

The data step regenerates only the marked table in `src/landmarks/slavija-sw.sites.ts`. Regenerate the shared skyline atlas with the other areas as described in the main project. Keep original footprint colliders. Additional boxes around the McDonald’s enclosure, counter, freezers and news kiosk have been checked against the mapped kerbs and tram routes.

## Visual references

- Deligradska 2 uses [Wikimedia Commons](https://upload.wikimedia.org/wikipedia/commons/f/f5/McD_Slavija%2C_Beograd_1.JPG), [011info](https://www.011info.com/uploads/Magazin/2019/08/31/708/Wki%20Mek.jpeg), [eKapija](https://www.ekapija.com/thumbs/mcdonalds_slavija_beograd_210124_tw1024.jpg) and [24sedam](https://24sedam.rs/data/images/2022-03-17/258950_img-26255d746f4eb8a57aded9b30fe335c2-v_f.jpg?timestamp=1687816800) for the portal, pilasters, pediments, logos and roof.
- [Caribic](https://www.caribic.rs/kontakt) and [KartaView](https://kartaview.org/details/1956357/251) informed the green building, food counter and projecting freezer cases opposite. The redrawn lettering and window contents are approximations.
- Nemanjina 46a is based on the five bays, three roundels and balcony stack visible across the [square in 2025](https://www.ekapija.com/thumbs169/trg_slavija_beograd_1_230925_tw1024.jpg), [KartaView](https://kartaview.org/details/1470442/477) and [Stem](https://www.planplus.rs/butik-stem/102117).
- Bulevar oslobođenja uses the [Profi Optik entrance](https://firma.co.rs/uploads/listing_images/5da9d0835c713dc96fc3dd160a3ad7f8.jpg), [5àsec](https://www.planplus.rs/hemijsko-ciscenje-i-pranje-5asec/85002), [City Brides](https://www.planplus.rs/salon-vencanica-city-brides/151480) and [KartaView tram stop](https://kartaview.org/details/1470442/485). The green optician panel and kiosk graphics were drawn in code.
- Nemanjina 38–42 uses [Panoramax by BrackoNe](https://panoramax.osm-hr.org/#focus=pic&pic=71fa6c2e-a7d4-4dd2-884d-a711cba40703) from 2020, [KartaView](https://kartaview.org/details/7129177/959), [Benu](https://benu.rs/benu-526-slavija-nemanjina), [Optika Denić](https://www.011info.com/en/optics/optics-denic), [VIP](https://en.vipsistem.rs/locations) and [Pizzopevac](https://www.planplus.rs/pizzopevac/146838).

Reference years vary. Tenant state and signage can change. Building heights, recessed courts, hidden façades, roof pitches and the position of the newsstand and trees are estimated. The lower section of Deligradska beyond the two corner buildings retains the procedural map.

