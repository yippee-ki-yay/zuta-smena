# Slavija from Beogradska to Bulevar oslobođenja

The eastern approach models the hotel complex during the December 2026 reconstruction. The unfinished roof edge, exposed podium, partial installation of the vertical sun fins, blue curtain wall and openings in the glazing all belong to this stage. The neighbouring hotel still has the stepped granite and glass exterior under its triangular roof lantern.

## Rebuild

Run these commands at the repository root after changing a model. The game reads the committed assets directly. The parking command refreshes just the generated section of `src/landmarks/slavija-east.sites.ts` and is only needed after editing the layout. Rebuild the shared distant archive after all landmark bakes finish.

```sh
node scripts/landmarks/slavija-east-parking.mjs --write-layout
node scripts/landmarks/bake.mjs slavija-east-tower slavija-east-garni slavija-east-block slavija-east-bank slavija-east-maikhana slavija-east-parking slavija-east-court
node scripts/landmarks/distant.mjs
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
```

The site list also supplies collision boxes, 28 parking positions for the traffic layer and nine trees. The near models use the game's shop atlas for the view through the glazing. Each opening in `addSlavijaInteriors` is measured in the coordinate system of its corresponding model edge. Adjust those bounds if a doorway or a shop window moves. The tower and Garni use the scene's existing sky reflections.

| Model suffix | Places and reference geometry |
| --- | --- |
| `tower` | Hotel Slavija I, tower at 572.67, 884.19 and two-storey podium. OSM 1163791174 and 393207699 |
| `garni` | Hotel Slavija Garni and Intermezzo, OSM 393207693 |
| `block` | Hotel Slavija II, Maxi and Slavija Home on Makenzijeva, OSM 393207718 |
| `bank` | Bulevar oslobođenja 1, 3 and 5, OSM 393207676–393207678 |
| `maikhana` | Beogradska 4, 6 and 8, OSM 394372378, 394372377 and 394372376 |
| `parking` | Parkiralište Slavija 1 and 2, OSM 393230621 and 627500910. The normal road mesh keeps the parking aisles |
| `court` | Prote Mateje 5, 7, 9 and 10 and the rear of Beogradska 8a, OSM 394368987, 1218915171, 394368988, 393230622 and 394372379 |

## Visual references

All modelling and sign graphics were drawn in code. The linked photographs served as visual references. Building outlines, levels, addresses, parking access points and businesses use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data through the [Geofabrik Serbia extract](https://download.geofabrik.de/europe/serbia.html). The project’s main map credits and [modelling notes](README.md) describe the projected metre grid and asset format.

- Hotel Slavija I. The [16 December 2026 photographs by svrca](https://forum.beobuild.rs/threads/hotel-slavija.5664/post-1747334) show the [partial sun fins and exposed parapet](https://forum.beobuild.rs/attachments/img_9639-jpeg.300885/). The [November series by direktor](https://forum.beobuild.rs/threads/hotel-slavija.5664/post-1724641) shows the [vent windows, exposed truss and poster fence](https://forum.beobuild.rs/attachments/20261107_154510-jpg.297742/), [entrance lettering](https://forum.beobuild.rs/attachments/20261107_154215-jpg.297740/) and [renovation of the courtyard wing](https://forum.beobuild.rs/attachments/20261107_143038-jpg.297744/). See also the [hotel location](https://slavijahotel.com/kontakt/) and [RTS reconstruction report](https://www.rts.rs/lat/vesti/drustvo/5974117/hotel-slavija-rekonstrukcija-rokovi.html).
- Garni and Slavija II. [Jadran's project record](https://jadran-bg.rs/projekat/hotel-slavija-lux/), [the July 2026 view from Gradnja](https://www.gradnja.rs/wp-content/uploads/2026/07/fasada-hotel-slavija-04.jpg), [the hotel entrance](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/2e/34/f3/e2/caption.jpg?h=1200&s=1&w=1200), [the side elevation](https://bynder.onthebeach.co.uk/cdn-cgi/image/width%3D1400%2Cquality%3D80%2Cfit%3Dcover%2Cformat%3Dauto/m/44b0dc52dc5c6e06/original/Slavija-Garni-Hotel-Serbia-BELGRADE-General-view-3.JPG), [the two wings](https://www.danubeogradu.rs/2014/05/hotel-slavija/) and [Intermezzo kiosk](https://www.planplus.rs/kiosk-intermezzo/104487) informed their proportions.
- Bulevar oslobođenja. KartaView's [Garni approach](https://kartaview.org/details/1470442/478), [projecting sign and exchange](https://kartaview.org/details/1953653/273) and [Intesa and Tref frontage](https://kartaview.org/details/1552157/50) date from 2019. Shop names were checked against [VIP](https://en.vipsistem.rs/locations), [Banca Intesa](https://www.planplus.rs/banca-intesa/10508), [Tref](https://www.vivatref.com/maloprodaja) and [Leblebija](https://www.planplus.rs/en/leblebija-healthy-food-store/68294).
- Beogradska. The [end wall in 2019](https://kartaview.org/details/1956389/278), [twin banners and LED case in 2023](https://kartaview.org/details/7129177/968), and [street elevations](https://kartaview.org/details/7129177/974) are KartaView references. Compare [Maikhana](https://maikhana.rs/), [the entrance plaque](https://img3.restaurantguru.com/w550/h367/r7bd-Maikhana-The-Indian-cafe-bar-restaurant-interior-2025-08.jpg), [Cvrle's locations](https://cvrlehairshop.rs/lokacije-salona/), [shop colours and lettering](https://cdn.inndex.rs/assets/2015/11/large/cvrle-hairshop.jpg) and [Pošta 11104 Beograd 5](https://www.planplus.rs/posta-11104-beograd-5/16659).
- Prote Mateje. [Parking Servis](https://www.parking-servis.co.rs/lat/parkiraliste-slavija) supplied the references for the [two lanes and counter](https://www.parking-servis.co.rs/storage/6969/parkiraliste-slavija-2-galerija.jpg), [bays](https://www.parking-servis.co.rs/storage/6970/parkiraliste-slavija-3-galerija.jpg) and [pay machines](https://www.parking-servis.co.rs/storage/7755/Slavija-2022.jpg). The [2025 resurfacing report](https://www.parking-servis.co.rs/lat/vesti/parkiraliste-slavija-1-pusteno-u-rad) includes the [mural, screens and painted arrows](https://www.parking-servis.co.rs/storage/8667/Slavija_1-1.png). Compare the [City of Belgrade aerial view](https://static.beograd.rs/api/v3/images/63803?ts=2024-07-19T14%3A23%3A27) and [tree-lined street](https://kartaview.org/details/1563737/378).

## Interpretation

These are hand-built exterior reconstructions using photographs from different dates. Elevations, bay dimensions, weathering, partly hidden courtyard walls, door placement and rooftop equipment are estimates. The paired mineral-water banners, tourism display, Radio Beograd panel and construction posters are original illustrative artwork. Shop interiors use the game's existing material library and the tenant mix can change. The lots preserve access for gameplay with upright barrier arms, simplified bay layouts and decorative counters. Occupancy follows game traffic density. The fountain, lane geometry and northwestern streets have separate assets.

