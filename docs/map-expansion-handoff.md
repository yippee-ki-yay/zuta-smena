# Belgrade map expansion handoff

Continue on `map-expansion` in `.claude/worktrees/map-expansion`. The latest map commit is `0e7db20`. Run `npm run dev`, press **M** and search **Neznanog junaka** to start near the Dedinje roundabout.

## What changed

- The taxi zone grew from 61.83 to 176.05 km² and from 112 to 175 stops. It now includes Zemun, eastern and southern Belgrade, and Ada Ciganlija.
- Added photo-based landmarks in central Zemun, Gardoš, Voždovac, Zvezdara, Mali Mokri Lug, Kaluđerica, Rakovica, Banjica, Čukarica and Banovo brdo. Restored Ada’s shoreline and rebuilt the Požeška corridor.
- In Krnjača, Kotež and around Višnjička, adjusted 348 building footprints and 41 road-width transitions. These gray streets remain driveable outside the fare zone.
- [Central Dedinje](../scripts/landmarks/dedinje.md) covers 18 buildings around RTV Pink, Maxi, the villa at Drajzerova and Institut Dedinje. The covered hospital drive is open in both directions.

## Verification and next steps

The production build and 642 tests passed. Lane sweeps found zero overlaps at 396,486 positions in the inner gray area and 14,538 around Dedinje. Local comparison viewers are in `artifacts/dedinje/index.html` and `artifacts/inner/index.html`.

Next, survey the royal compounds and remaining Dedinje villa streets. Most surrounding façades are procedural. [Serbian pickup lines](../src/taxi/pending-voices.json) still need recording.

Use the [landmark guide](../scripts/landmarks/README.md) to rebuild meshes, skyline and collisions. Follow the [map expansion guide](east-belgrade.md) for boundary changes.
