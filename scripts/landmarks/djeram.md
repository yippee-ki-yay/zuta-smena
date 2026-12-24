# Pijaca Smederevski đeram

The model covers the market on Bulevar kralja Aleksandra: the meat and dairy halls, the cabins along the inner alleys, the kiosks on the boulevard, Pekara Škrbić on the corner, three rows of plywood stalls below grey sheeting, the gate board and the timber pole with the cables that feed the cabins. All geometry is drawn in code.

## Survey

* OpenStreetMap ways 762869542 to 762869570, without 762869569, supply 28 footprints. They are stored in `djeram-plan.json`.
* The stall rows are in `pijace.json` and also serve as collision boxes.
* The blocks north of the market, ways 762869571 to 762869579, were not seen in the footage. They keep their generated form.
* Part of the boulevard here lies outside the driving boundary. The lane check skips those stretches.

## Is it current?

Checked on 24 December 2026. A [film about the market](https://www.youtube.com/watch?v=vtUihy6L56Y) from 30 January 2026 shows the gate board with the name "Смедеревски ђерам", the bakery, the alleys and Tezga 54. Videos from [29 January 2026](https://www.youtube.com/watch?v=5aUeH8NtxJk) and [26 April 2026](https://www.youtube.com/watch?v=vCF65aNvfP0) show the stalls and the boulevard side.

## Visual references

The January film gave the white ribbed cladding of the cabins, the stone and timber plinths below the windows, the striped green awnings, the blue fishmonger's front and the cables above the gate. The videos were only looked at. None of them is in the game.

Signs that could not be read have short generic names. The order of the fronts in the alleys, the cable runs and the produce are approximations.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs djeram`, then `node --import tsx scripts/landmarks/validate.mjs`. The `djeram-*` views in `scripts/taxi/scenery.mjs` show each part.
