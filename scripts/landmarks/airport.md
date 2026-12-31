# Aerodrom Nikola Tesla

Eleven sites on the old map, about 19 km by road from the start on Bulevar kralja Aleksandra. They are free to drive to and have no fares. The ground itself, with its runways, taxiways and aprons, is built by [scripts/airport](../airport/README.md).

| Site | Source outline | Modelled |
| --- | --- | --- |
| `airport-terminal` | [way 23926058](https://www.openstreetmap.org/way/23926058), [roof 1204311323](https://www.openstreetmap.org/way/1204311323) | The new glass front over the departures road, the grey link with the rooftop letters, the hall of 1962 (Terminal 1), four stands |
| `airport-c-istok`, `airport-c-zapad` | the same way, cut across the pier | Pier C with seven stands |
| `airport-a` | the same way, and [tower 638715057](https://www.openstreetmap.org/way/638715057) | Pier A with four stands, the old control tower |
| `airport-toranj` | [way 1125801002](https://www.openstreetmap.org/way/1125801002) | The new control tower, 75 m |
| `airport-kontrola` | [way 257264841](https://www.openstreetmap.org/way/257264841) | The control centre beside the tower |
| `airport-garaza` | [way 257265045](https://www.openstreetmap.org/way/257265045) | The open car park, three decks |
| `airport-muzej` | [way 23926095](https://www.openstreetmap.org/way/23926095) | Muzej vazduhoplovstva and the aircraft on its lawn |
| `airport-hangar`, `airport-hangar-2` | [way 271997639](https://www.openstreetmap.org/way/271997639), [way 258412204](https://www.openstreetmap.org/way/258412204) | The two large hangars with parked aircraft |
| `airport-stajanka` | none | Five aircraft on the apron opposite the terminal |

The terminal is one outline 650 m long. `part` in `airport-terminal-kit.mjs` cuts it at fixed distances along and across the runways, and leaves out the walls on the cuts. Only the hall removes the mapped building.

## References

- Street photographs on [Panoramax](https://api.panoramax.xyz/) from October 2024 and July 2025, CC BY-SA 4.0, show the terminal from the upper road, the tower, the control centre and the car park. They informed the shape of the glass, the rhombs on the grey wall, the letters on the roof, the zigzag canopy of Terminal 1, the seven white bands and the leaning cabin of the tower. No photograph is in the game.
- [Telegraf on the new control tower](https://www.telegraf.rs/english/3135555-belgrade-to-get-new-75-meter-tall-air-traffic-control-tower-its-a-job-worth-175-million-euros) gives its height.
- [N1](https://n1info.rs/biznis/nova-zgrada-aerodroma-nikola-tesla/) and [Kurir](https://biznis.kurir.rs/info-biz/4437832/aerodrom-nikola-tesla-pored-redizajna-zgrade-terminala-od-40000-kvadrata-sa-dodatnih-12-gejtova-povecao-se-i-broj-saltera) describe the glass front of the terminal, the name on it and the motifs of the Pirot kilim.
- [Wikipedia on the museum](https://www.wikipedia.org/wiki/Muzej_Vazduhoplovstva): Ivan Štraus, opened in 1989.

Outlines and the number of floors come from OpenStreetMap. Heights other than the new tower's, the backs of the buildings, the roofs, the cars and the places of the aircraft are estimates. Aircraft liveries are plain colours without the marks of any airline.

## Rebuild

```bash
node scripts/landmarks/bake.mjs airport-terminal airport-c-istok airport-c-zapad airport-a airport-toranj airport-kontrola airport-garaza airport-muzej airport-hangar airport-hangar-2 airport-stajanka
```

Then run `distant.mjs`, `validate.mjs` and `solids.mjs` as for any other landmark. `tests/airport.test.ts` covers the route, the paving and the search.
