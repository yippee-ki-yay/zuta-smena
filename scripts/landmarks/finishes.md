# Surface finishes for landmarks

Ten small tiling images give the newer landmarks their surfaces: ribbed sheet, canvas, boards, yard asphalt, paving slabs, foliage, stocked shelves, clay tiles, bedding flowers and heaped fruit. Each is 512 px, and together they take about 440 KiB in `public/textures/finish`.

## Where they come from

`node scripts/landmarks/finishes.mjs` computes every image. No photograph is used as a source. The patterns, proportions and wear follow what the reference videos in the notes of each place show, for example the ribbed white cladding at Smederevski đeram and the square paving at the Tašmajdan pools. The script also writes `finishes.json` with the mean of each image.

## How a model uses them

```js
m.finish('sheet',()=>up(m,green,a,b,c,d))
```

Geometry drawn inside `finish` goes to its own mesh. The image multiplies the baked colour, so one image serves every colour of roof or awning. For `flowers` the baked colour belongs to the petals and the leaves keep their own green. `m.grain` turns paving and boards on level surfaces to follow the site.

## Cost

* One draw call per finish and site, only while the detailed model is shown.
* Distant models take the mean colour instead and need no image.
* Each image loads once, with the first site that uses it.
* Relief comes from the same image and is skipped beyond about 30 m. Paving, planting, stock and fruit cast no shadows.

Showing and hiding a whole market in the same view changed the frame time by about 0.3 ms, with a measurement noise of 0.5 ms. Fruit and flower textures replaced about 60,000 triangles of modelled heaps and petals at the two newer markets.

Add a finish by drawing it in `finishes.mjs`, appending its name to `finishes` in `kit.mjs` and its tile size to `finishes` in `src/landmarks/runtime.ts`, in the same order.
