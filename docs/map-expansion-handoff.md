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
- Nobody parks within 10 m of a corner, or where the lane drifts towards the kerb before a wider stretch (`besideTraffic` in `src/traffic.ts`). On 27 streets a parked car could hold up traffic for good.
- A driver who has stood face to face with the taxi for five seconds backs up 5 m, with those behind, and lets it by (`src/traffic/stand-off.ts`).
- Cars make room the same way for a tram that stands in front of them. On Vojvode Stepe at Save Maškovića the track crosses the lane at a narrow angle, and a car and a tram waited there for each other until the whole junction was full.
- People on a crossing walk through the lane that is kept clear before a pickup. They used to stop in the middle and block the street for good.

A bot played 66 full rides in live traffic, from pickup to receipt. In the last run 64 finished. Traffic is random, so the result differs a little each time.

Still open:

- Three tight right turns in Gardoš need a wide swing.
- The ride from Stepa to Banjica often fails. The bot gets stuck in dense traffic at Vojvode Stepe and Save Maškovića, or in the narrow crossing of Paunova and Plitvička.
- Baštovanska is a two-way street 3 m wide. A taxi that meets a column of cars there has to back out.

## Verification and next steps

The production build and 696 tests passed. Lane sweeps found zero overlaps at 396,486 positions in the inner gray area and 14,538 around Dedinje. Local comparison viewers are in `artifacts/dedinje/index.html` and `artifacts/inner/index.html`.

Next, survey the royal compounds and remaining Dedinje villa streets. Most surrounding façades are procedural. [Serbian pickup lines](../src/taxi/pending-voices.json) still need recording.

Use the [landmark guide](../scripts/landmarks/README.md) to rebuild meshes, skyline and collisions. Follow the [map expansion guide](east-belgrade.md) for boundary changes.
