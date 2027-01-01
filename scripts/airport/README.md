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

5. Build the boulevard to the airport, then clear its lanes of power poles and houses:

```bash
.venv/bin/python scripts/airport/boulevard.py
```

```bash
.venv/bin/python scripts/gray/power.py SOURCE
```

```bash
node --import tsx scripts/setbacks.mjs --box -12300,-1700,-8000,1500
```

`power.py` reads the sources of [the gray map](../gray/README.md), not those of this strip.

`merge` cuts back the houses of the strip that stand in a street, through `scripts/setbacks.py`. `overlaps.py` lists what is left. `install` can be repeated without changing the result.

The game treats the airfield as level with the roads that cross it. `src/airport/field.ts` holds its outline, `edges.ts` the concrete rim and `paint.ts` the markings and lights.

## The boulevard

The new road to the airport is still being built. On 31 December 2026 OpenStreetMap has it as `highway=construction`, which the compilers leave out. The game shows it finished. `boulevard.json` holds the mapped ways, and `boulevard.py` explains each change to the streets around them.

- **As mapped:** both circles, the two new carriageways, their two lanes and the link to the terminals.
- **Assumed:** the old road carries only the traffic to the airport, everything at the motorway end goes round the circle, and the old road from the terminals can turn both ways. The lanes near Vojvođanska and in the northern bend are moved apart by 2 to 3 m, so that a strip fits between them.
- **Left out:** the widening of Vojvođanska and Surčinska towards Novi Beograd, which has no lanes mapped yet.

To go back to the road as it was, restore `public/map` and `src/gray/power.json` from before the pass.

## Airport road and flight checks

For the three Autoput za Zagreb tiles with missing asphalt, rebuild the carriageways and kerbs from the shipped road graph. This preserves the land, paths and points of interest. It is intended for these non-tram tiles before any hand-cut kerb changes.

```bash
.venv/bin/python scripts/tiles.py --roads-only -14,-5 -13,-5 -12,-5
```

With the dev server running, drive the Yugo from the normal shift start to the upper departures lane in free drive. The automated driver uses the game physics and streamed static obstacles. Moving traffic and pedestrians are excluded. The trace goes to `artifacts/airport/drive.json`.

```bash
node scripts/airport/drive.mjs http://127.0.0.1:5173/
node --import tsx --test tests/airport.test.ts tests/kerbs.test.ts tests/flights.test.ts
```

The airliners follow a fictional schedule with a new arrival every 92 seconds. They approach over the airport access road, land on 12R and taxi via D6, A and B for departure on 12L. The path tests check the wheel positions against the paved airfield and the spacing at the runway crossing. The aircraft are scenery and have no traffic or fare logic.
