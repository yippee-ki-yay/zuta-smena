# Beyond the taxi zone

Eight sites on the old map, away from the airport. They are free to drive to and have no fares. `src/landmarks/gray.sites.ts` lists them, and `gray-kit.mjs` holds the shared roofs, fences, windows and stairs.

| Site | Source outline | Seen in photographs | Estimated |
| --- | --- | --- | --- |
| `surcin-opstina` | [351483843](https://www.openstreetmap.org/way/351483843), [351483847](https://www.openstreetmap.org/way/351483847) | The town hall with its name, the balconies, Šećer sokak with its tower, dome and gable, the monument, the planters | The sides away from the square, the figures of the monument |
| `surcin-petka` | [351445217](https://www.openstreetmap.org/way/351445217) | The tower above the first cornice, the colours, the tiled roof | The nave and its windows, hidden by trees |
| `surcin-trojstvo` | [474662188](https://www.openstreetmap.org/way/474662188) | The street front, the tower, the fence | The sides |
| `surcin-stadion` | [1387616260](https://www.openstreetmap.org/way/1387616260) | None, see below | |
| `ostruznica-crkva` | [549710281](https://www.openstreetmap.org/way/549710281), and the small house 1006153929687 | The front, the courses of red, the side windows | The apse |
| `ovca-crkva` | [426681408](https://www.openstreetmap.org/way/426681408) | The north side, the dome, the bell tower | The south side, a mirror of the north |
| `ikea` | [514435708](https://www.openstreetmap.org/way/514435708) | The car park side, the south-west wall, the letters, the loading side from afar | The plant on the roof |
| `avala-restorani` | [1227349266](https://www.openstreetmap.org/way/1227349266), [1046882860](https://www.openstreetmap.org/way/1046882860), [1206287321](https://www.openstreetmap.org/way/1206287321) | McDonald's, KFC and Restoran Balkan with their signs, the IKEA pylon | Heights and places of the pylons, from the bearings of three photographs |

The photographs are street views on [Panoramax](https://api.panoramax.xyz/) from 2022 to 2025, CC BY-SA 4.0. They are references only and none is in the game. Outlines, names and floors come from OpenStreetMap. Heights are read off the photographs or estimated from the floors.

## The national stadium

The stadium is under construction. The model shows it finished, as designed by Fenwick Iribarren Architects.

- [N1](https://n1info.rs/vesti/nacionalni-stadion-surcin-projekat/) describes the design: a round building with four rings on slanting cables, planted with green, and stands in three tiers for about 52,000 people.
- [Novosti](https://www.novosti.rs/sport/fudbal/1268997/nacionalni-stadion-srbija-ekspo-2027-gradnja-fudbalska-reprezentacija-najnovije-vesti) and [StadiumDB](https://stadiumdb.com/news/2025/10/serbia_serbias_national_stadium_plan_hit_by_rising_costs_and_delays) report on the dates.

The height is about 51 m. The colours of the seats, the pattern of the cables, the gates and the spacing of the rings are estimates.

## Rebuild

```bash
node scripts/landmarks/bake.mjs surcin-opstina surcin-petka surcin-trojstvo surcin-stadion ostruznica-crkva ovca-crkva ikea avala-restorani
```

Then run `distant.mjs`, `validate.mjs` and `solids.mjs` as for any other landmark. `tests/gray-sites.test.ts` covers the outlines and the search, and `tests/landmark-solids.test.ts` keeps the models off the roads.
