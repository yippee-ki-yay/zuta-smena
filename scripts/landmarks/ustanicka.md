# Šumice, Konjarnik and Cvetkova pijaca

Use **M** to find **Sportski centar Šumice** or **Cvetkova pijaca**. For the three towers, follow **Rudo** into the circular street on Konjarnik. Try looking west from the entrance to the circle, then driving under each tower. The tower ends and the road clearance use the same dimensions in `src/landmarks/rudo.ts`.

## Survey and photographs

The buildings use the December 2026 game extract from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The links below document the visual references. The game renders original geometry. The reference images stay out of the assets.

- **Voždovac.** The [Šumice outline](https://www.openstreetmap.org/way/134579246) and the [entrance photograph](https://arhiva2.alo.rs/upload/archive/images/2016-02-06/32600_sc-sumice-2-1000x0.jpg) inform the round columns, concrete bays, flags and arched canopy with the Cyrillic sign. The entrance sits on the low side of the site. The hall roof, back walls and balconies across Ustanička are estimates. The eight stepped apartment plots use ways 282127839 through 282127846. See [Ustanička near Šumice](https://panoramax.osm-hr.org/api/pictures/163377a8-8248-42ca-88ec-053a81a78895/sd.jpg) by BrackoNe, May 2024.
- **Konjarnik.** The [City of Belgrade](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a86114/Rudo-upecatljivi-oblakoderi-na-Zvezdari.html) gives 85 m and 28 floors. The [three towers from above](https://bankfoto.info/wp-content/uploads/2023/08/169278204164e5cdd9b333a.jpg) and the [approach from the east](https://panoramax.osm-hr.org/api/pictures/9c83b6ac-5806-4a70-8bba-11fb3e5db264/sd.jpg) by borovac, March 2026, informed the setbacks, precast panels and enclosed balconies. Each of the three footprints has two ground wings and an overhead section. The terrace depths, radio equipment, vegetation and individual balcony infills are approximate.
- **Zvezdara.** [The market boundary](https://www.openstreetmap.org/way/587768484), [the covered area](https://www.openstreetmap.org/way/1374867707), [Bulevar kralja Aleksandra](https://panoramax.osm-hr.org/api/pictures/8f757e30-401f-4c81-939b-007f88d61080/sd.jpg) by BrackoNe, May 2023, and [the produce counters](https://www.politika.rs/thumbs/upload/Article/Image/2023_07/904z509_cvetkova-pijaca-ms.jpg) informed the shop rows and white canopies. The stall layout, plants, colours and trade signs are illustrative. Older [market photographs](https://www.kudaukupovinu.rs/files/images/2016/1/31/zelena-pijaca-cvetkova-2.jpg) also show flowers and red roofs.

Panoramax photographs linked above are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The photographs span several years.

## Regeneration

```sh
node scripts/landmarks/bake.mjs vozdovac-sumice vozdovac-ustanicka istok-rudo istok-cvetko
node scripts/landmarks/distant.mjs
node --import tsx scripts/landmarks/validate.mjs
```

With the development server running, regenerate the solid outlines per the [landmark guide](README.md). The `east-` views in `streets-views.mjs` cover these four models.
