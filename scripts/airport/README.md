# The airport on the old map

The old map used to end at x = −12288. These scripts add the strip west of it, to x = −15360, with Surčin and Aerodrom Nikola Tesla. Where the two overlap, the existing map wins.

1. Put OpenStreetMap extracts of the strip, `*.osm.pbf`, and the Copernicus GLO-30 elevation, `dem.tif`, in one folder outside `public`. The extracts must hold every way of the airfield, also the runway ends that reach east of the strip.
2. Compile the strip into a staging folder with the project's own compilers, compare it with the existing map, and add it:

```bash
.venv/bin/python scripts/airport/strip.py compile SOURCE .cache/airport
```

```bash
.venv/bin/python scripts/airport/strip.py check .cache/airport
```

```bash
.venv/bin/python scripts/airport/strip.py merge .cache/airport
```

3. Read the runways, taxiways and aprons into `src/airport/airfield.json`, then pave the tiles, level the ground and paint the distant view:

```bash
.venv/bin/python scripts/airport/airfield.py survey SOURCE
```

```bash
.venv/bin/python scripts/airport/airfield.py install
```

4. Clear the kerbs and pavement below the ends of the new bridges:

```bash
node --import tsx scripts/spans/ends.mjs
```

`merge` cuts back the houses of the strip that stand in a street, through `scripts/setbacks.py`. `overlaps.py` lists what is left. `install` can be repeated without changing the result.

The game treats the airfield as level with the roads that cross it. `src/airport/field.ts` holds its outline, `edges.ts` the concrete rim and `paint.ts` the markings and lights.
