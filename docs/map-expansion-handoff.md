# Belgrade map expansion handoff

Continue on `map-expansion` in `.claude/worktrees/map-expansion`. The latest map commit is `0e7db20`. Run `npm run dev`, press **M** and search **Neznanog junaka** to start near the Dedinje roundabout.

## What changed

- The taxi zone grew from 61.83 to 176.05 km² and from 112 to 175 stops. It now includes Zemun, eastern and southern Belgrade, and Ada Ciganlija.
- Added photo-based landmarks in central Zemun, Gardoš, Voždovac, Zvezdara, Mali Mokri Lug, Kaluđerica, Rakovica, Banjica, Čukarica and Banovo brdo. Restored Ada’s shoreline and rebuilt the Požeška corridor.
- In Krnjača, Kotež and around Višnjička, adjusted 348 building footprints and 41 road-width transitions. These gray streets remain driveable outside the fare zone.
- [Central Dedinje](../scripts/landmarks/dedinje.md) covers 18 buildings around RTV Pink, Maxi, the villa at Drajzerova and Institut Dedinje. The covered hospital drive is open in both directions.

## Playability pass

Every street and legal turn of the zone was swept with the outline of the taxi, and every new stop ran for four minutes with traffic, trams and people.

- `scripts/setbacks.mjs` now clears the overhang of the car at bends and dead ends in the taxi zone as well, left turns from the inner lane, corners just past the boundary and ramps at the height of a ground floor. 237 houses moved back, by 5 m² or less each, except one that stood across a ramp off Vuka Vrčevića. Set `PYTHON` to use an interpreter outside `.venv`.
- Houses whose garage walls are moved by number in `src/landmarks/setbacks.ts` keep their outline. Redrawing one stops its whole neighbourhood from loading.
- Drivers who meet nose to nose in a crossing take turns to edge past each other after nine seconds (`takeTurns` in `src/yielding.ts`). Ustanička and Rimska, Borska and Vareška, and the five-way corner in Kaluđerica used to lock up for good.
- A driver who was hit hard but still stands in the lane drives on after six seconds. A car spun across the street stays.
- Nobody parks within 10 m of a corner.

Still open: three tight right turns in Gardoš that need a wide swing, and full rides played by a bot. 23 of the first 25 rides finished. The other two stuck behind a crash on Dinka Tucakovića and on Matice srpske, and 41 of the 66 planned rides have not been played yet.

## Verification and next steps

The production build and 642 tests passed. Lane sweeps found zero overlaps at 396,486 positions in the inner gray area and 14,538 around Dedinje. Local comparison viewers are in `artifacts/dedinje/index.html` and `artifacts/inner/index.html`.

Next, survey the royal compounds and remaining Dedinje villa streets. Most surrounding façades are procedural. [Serbian pickup lines](../src/taxi/pending-voices.json) still need recording.

Use the [landmark guide](../scripts/landmarks/README.md) to rebuild meshes, skyline and collisions. Follow the [map expansion guide](east-belgrade.md) for boundary changes.
