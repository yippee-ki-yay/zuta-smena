# The hills above the Sava: BIGZ, Skyline, the Clinical Centre, Prokop, Ineks

Seven models, drawn by `shl-*.mjs` and listed in `src/landmarks/sava-hills.sites.ts`.
Outlines come from OpenStreetMap; heights were measured in the photographs and
are good to about 3 m. Photographs were used for looking only.

| Site | OSM outlines replaced | Seen in |
| --- | --- | --- |
| `shl-bigz` BIGZ and the chimney beside it | 36896244 (chimney 1422986400) | street panoramas of 17 Sep 2024, press photo of June 2026 |
| `shl-skyline` AFI Tower, Tower A, AFI Home, link | 883424567, 640639582 (parts 1421006997, 1421006998), 1039198985 (part 1281821560), 883424566 | street panorama of 17 Sep 2024 |
| `shl-kcs` University Clinical Centre and its garage | relation 13104412, 436421134 | aerial photo of 25 Dec 2022 |
| `shl-prokop` station hall, wings, middle of the deck | 309442446, 1213608110, 1213608111, 1213608112 | photos of Oct 2023, press photos of 22 Feb and 20 Mar 2024 |
| `shl-prokop-west` garage, four office houses | 1225428386 to 1225428390 | undated aerial, newer than Oct 2023 |
| `shl-prokop-east` four office houses | 1424881341 to 1424881344 | the same aerial |
| `shl-ineks` Ineks tower, 27. marta 37 | 395468050 | dashcam pictures of 19 May 2023 |

The station takes three sites because a model may reach only 180 m from its
centre. `shl-prokop-kit.mjs` holds the deck, the offices and the fin screens.

What to look for:

- BIGZ: five ribbons of windows on the front, four round the west corner,
  curved corners, a storey of tall windows under a thin slab, the louvred tower
  with the glazed stair, pink columns on the street.
- Skyline: only the two rounded drums and the ellipse are tall; the wings are
  three or four storeys. Two storeys of the AFI Tower open like an eyelid
  towards Mostar.
- Clinical Centre: the ward slab stands on a sixth of the mapped outline.
- Prokop: one screen of rust-red fins from end to end, higher at both ends than
  in the middle, cut away in a bow whose crown lies east of the middle.
- Ineks: a slab 15 m deep, not the whole 48 m plot.

Estimated or left out:

- The red ring on the BIGZ tower stands in for an emblem that is not copied.
  The advert on the Ineks block is an invented pattern.
- Heights of the station garage (20 m) and of the brick chimney (32 m), the
  back of BIGZ, the side of the Clinical Centre towards Višegradska and the
  northern side of the station come from aerial pictures or a single view.
- AFI Home was seen only from afar: its window pattern is a guess.
- The southeast annex of the Clinical Centre was a building site in the newest
  picture and is drawn as plain podium storeys.
- The retaining wall with a painted slogan below the hospital is not modelled.
- Tracks and platforms under the station deck are hidden by a dark wall 5 m
  behind its edge, so trains cannot run through.

Rebuild with `node scripts/landmarks/bake.mjs shl-bigz shl-skyline shl-kcs shl-prokop shl-prokop-west shl-prokop-east shl-ineks`,
then `node scripts/landmarks/distant.mjs`.
