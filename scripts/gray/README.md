# The gray map around the taxi zone

Outside the yellow line nobody has checked every street against photographs.
These passes fill the villages and suburbs there with what is mapped, and
rules in `src/gray` add what every village has. Nothing inside the taxi zone
changes.

## Data

The scripts read a folder of parquet files that is not in the repository:

| File | Source |
| --- | --- |
| `building.parquet`, `place.parquet`, `infrastructure.parquet` | [Overture Maps](https://docs.overturemaps.org/) 2026-12-16.0, cut to longitude 20.2655 to 20.5900 and latitude 44.6990 to 44.8840 |
| `nodes.parquet` | tagged points of OpenStreetMap in the same box, with columns `id`, `min_lon`, `min_lat`, `tags` |

They need Python with `pyarrow`, `shapely` and `numpy`. Run them in this order.
A second run adds nothing.

```bash
python scripts/gray/houses.py SOURCE
```

```bash
python scripts/gray/power.py SOURCE
```

```bash
python scripts/gray/shops.py SOURCE
```

- **houses.py** adds about 9,900 houses and sheds that the map did not have.
  Most outlines were read from satellite pictures by Microsoft. A house is
  left out if it touches a street, path, rail, water, the airfield or another
  house. Floors are estimated from the size of the outline. The ids start at
  10¹², so they never meet an id of OpenStreetMap.
- **power.py** writes `src/gray/power.json`: high-voltage lines with their
  pylons, village lines, tanks, silos and masts. A pylon that would stand on a
  carriageway or a house is left out and its wires stay.
- **shops.py** hangs names on façades and adds them to the search. A place of
  Overture Maps needs a confidence of .7. Shops can have closed since.

`--dry` tries houses.py and shops.py without writing.

## Rules of the game

`src/gray/village.ts` says where a village is: everywhere outside the taxi
zone, except in the surveyed neighbourhoods and blokovi that reach past it. There

- houses take their looks from the quarter `selo` in `src/quarters/rings.ts`,
- low houses stand behind a fence, a hedge or boards with a gate, a drive for
  the car and a fence to one neighbour (`src/quarters/fences.ts`),
- the ground round them is a mown garden instead of paving (`src/terrain.ts`),
- plums, walnuts and spruces grow in the gardens (`src/gray/yards.ts`),
- the street lamps hang on wooden or concrete poles, with wires from pole to
  pole (`src/gray/poles.ts`),
- few streets have rows of trees (`src/city-trees/rows.ts`).

These are plausible, not surveyed: no fence, fruit tree or street pole stands
where one was mapped.
