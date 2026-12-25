# Facades by neighbourhood, east of the Sava

Every generic house east of the Sava takes its look from its neighbourhood, floors, footprint, position on the street and map id. Photographs of 2020 to 2026 were used for study only. None of them, and no crop of one, is in the game.

## Files

- `src/quarters/rings.ts`: 21 neighbourhoods with the share of each family by number of floors. An `estate` dresses all its apartment houses in one kit of parts. Beograd na vodi is left out.
- `src/quarters/looks.ts`: colours, houses placed at an address, rules by year and the choice itself (`lookOf`).
- `src/quarters/families.ts`: the painted cells and the 19 wall skins cut from them. Their material kinds follow those of Novi Beograd.
- `src/quarters/plots.ts` and `surroundings.ts`: which wall faces a street, a yard or a neighbour, also across the seam of two map tiles.
- `src/quarters/gables.json`: the gable each stairwell of Medaković III shares with its row, from `scripts/quarters/gables.py`.
- `src/quarters/roofs.ts`, `details.ts` and `fences.ts`: roofs, balconies and garden walls.
- `weather()` in `src/materials.ts`: soot, streaks, ground floor finish, fallen plaster, window bars and tags.

## Families

| | Walls | Found |
|---|---|---|
| F1 | ornate front, about 1880 to 1914 | centre, Savamala |
| F2 | plain rental house of the 1920s | centre, Palilula |
| F3 | smooth render, 1930s and 1940s, framed or banded windows, rounded corners | all central streets |
| F4 | rendered infill, 1955 to 1980 | Vračar, Neimar, Palilula |
| F5 | brick slab, 1960 to 1980 | Palilula, Banovo brdo |
| F6 | concrete block and tower | ten floors and more, Donji Dorćol |
| F8 | brick terrace with a mansard | Dunavski kej only |
| F9 | investor block, 1990 to 2008 | Voždovac, Autokomanda, Karaburma |
| F10 | stone cladding, 2003 to 2014 | Vračar |
| F11 | luxury block since 2015 | around the Temple |
| F12 | white render since 2012 | Vojvode Stepe, Autokomanda |
| F13 | low street house | Palilula, Đeram, Dorćol |
| F14 | villa behind a wall or hedge | Senjak, Dedinje, Neimar, Profesorska kolonija |
| F15 | self-built family house | Karaburma, Voždovac, Banovo brdo |

F1 and part of F2 stay on the older ornate sheets. F6 uses the concrete systems of Novi Beograd. F7 is not used.

An address rule wins over a mapped year, and a mapped year wins over the draw. The draw hangs on the map id, so a house never changes. Landmarks, `addresses.ts`, glass offices, sheds and churches keep their own look.

A garden wall is only built where the house leaves room for it, at least 2.2 m from a carriageway and clear of footpaths, houses and other gardens. It has a gate before the door and a collider.

## Rebuild

```
node --import tsx scripts/quarters/facades.mjs   # public/textures/quarter*.webp
node --import tsx scripts/quarters/survey.mjs    # src/quarters/known.json, needs .cache/areas.ndjson
.venv/bin/python scripts/quarters/gables.py      # src/quarters/gables.json
node --import tsx --test tests/quarters.test.ts
```

Both facade scripts paint with `scripts/novi/relief.mjs`. A change there changes the sheets of Novi Beograd as well.

## What is an estimate

- The shares are estimates from about 100 street pictures, not a survey. Only footprints, front lengths and part of the floor counts are mapped.
- No open recent picture was found for the side streets of upper Dorćol, Kalenić, Požeška and inner Banovo brdo, the villa streets of Senjak and Kotež Neimar, and the workers' housing in Karaburma. Their rules are carried over from similar streets.
- Cara Dušana was seen in 2020. Three pictures of Profesorska kolonija are from 2020 and one from 2016.
- Medaković III follows [a photograph of May 2021](https://commons.wikimedia.org/wiki/File:Медаковић_III.jpg): orange brick between pale piers and one long gable for each row. The slope of a third and the rise of at most 9.6 m are read from that picture. The map gives every stairwell eight floors.
- Konjarnik follows [a view of May 2021](https://commons.wikimedia.org/wiki/File:Konjarnik_2021.jpg) and Braće Jerković the foreground of [the stadium picture](https://commons.wikimedia.org/wiki/File:Стадион_Вождовац.jpg) from the same month. No photograph of Medaković I and II was found: their beige panels and brick ends are carried over from the blocks beside them. The colours of single blocks are drawn.
- Window sizes, storey heights and the position of garden walls and gates are typical values, not measurements.
