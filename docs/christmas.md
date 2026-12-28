# New Year mode

Snow, decorations, slippery streets, Santa hats, a dressed-up taxi and a radio station of its own. The Santa hat turns it on and off, on the start screen and among the buttons at the top while driving. It is never on by itself.

## What Belgrade looks like, winter 2026/27

Checked on 28 December 2026 against press photographs and reports from the same month. The pictures were only looked at. None of them, nor any part of them, is in the game.

| Place | Seen in the photographs | In the game |
|---|---|---|
| Trg republike | A big lit tree with strands of lights running from the top to all sides | Tree of 19 m with 14 strands on the open paving |
| Trg republike | Golden walk-through star with arcs of shooting stars | The same, five lines on each side |
| Palata Albanija | Golden figures 2027, the zero tall enough to walk through | The same; the year follows the calendar |
| Knez Mihailova | Warm curtains of light with two golden garlands, stars and snowflakes | A curtain every 24 m where both fronts are close enough |
| Knez Mihailova | Wooden stalls with green garlands | Stalls beside every third curtain |
| Delijska česma | About six angels with trumpets | Six angels round the fountain |
| Trg Nikole Pašića | Red, gold and silver tinsel balls with bows in the plane trees, some on the ground | The same |

Sources:

- [Danas City Magazine, the new decorations and the tree](https://citymagazine.danas.rs/scena/aktuelno/beograd-je-dobio-novu-novogodisnju-dekoraciju-tu-je-i-cuvena-jelka-od-83-000-evra-i-sve-izgleda-malo-kic/)
- [Blic, the city with its lights on, 25 December 2026](https://naslovi.net/2026-12-25/blic/foto-video-beograd-zasijao-kako-izgleda-prestonica-kada-se-upali-novogodisnja-rasveta/42788788)
- [Novosti, Trg Nikole Pašića](https://www.novosti.rs/beograd/vesti/1679181/zasijao-trg-nikole-pasica-nastavljeno-postavljanje-novogodisnje-dekoracije)
- [Nova, the reactions to the decorations](https://nova.rs/magazin/prica-se/beograd-je-dobio-novu-praznicnu-dekoraciju-i-mnogi-su-besni/)

### Invented or estimated

- No source gives the height of the tree or the exact spot of the tree, the star and the figures. They stand where the paving in the game has room.
- The star or snowflake under each street lamp is this game's own. The same goes for every street outside the places above.
- Zeleni venac, Slavija and Novi Beograd are decorated in reality too, but the reports do not say how. They have only the lamp motifs here.
- The spacing of the curtains and stalls, and what the taxi wears, are made up.

## How it works

- `src/winter/season.ts` holds the switch and the uniform for the snow cover.
- `src/render/snow.ts` adds snow to every opaque standard material, by the slope of the surface. Roads keep dark wheel tracks. The taxi, glass, people and rivers stay clear.
- `src/winter/snowfall.ts` draws all the flakes in one call. The showers of the forecast become heavier snow.
- `src/winter/decorations.ts` places the pieces. Everything that glows is one of two point clouds, without real lights. They show in the reflections on the taxi, which are drawn with a flipped camera, so their size uses the absolute vertical scale. Four entries in the street-lamp atlas light the ground.
- The big pieces are solid, and pedestrians walk around them.
- A snowy street has 34 percent less grip and open ground 46 percent less. Tunnels stay dry. Riders are 18 percent more patient.
- The melodies of **Božić** on the radio are older than any copyright. See `scripts/radio/winter.py`.
- Santa flies across the sky in front of the taxi as soon as the mode is switched on, or as soon as the shift begins when that was done on the start screen. That first flight begins in the middle of the picture and waits for open sky. He comes again every 75 to 150 seconds. The sleigh, eight reindeer in pairs and a ninth with a red nose are modelled in `src/winter/santa.ts` at three times life size, since they pass 300 metres away. Of up to eight ways across he takes the one that the houses hide least. He keeps clear of towers and stays away while the taxi is in a tunnel.

## Speed

Measured once in one page at the Balanced setting, switching the mode on and off at the same spot, on the development Mac. Middle value of 50 frames, mean of two rounds:

| Place, at night | Off | On | Extra draw calls |
|---|---|---|---|
| Trg republike | 11.0 ms | 11.3 ms | 10 |
| Trg Nikole Pašića | 11.5 ms | 12.6 ms | 11 |
| Knez Mihailova | 9.7 ms | 10.1 ms | 6 |

Later rounds, after the balls in the trees got a simpler shape and the bare trees their own shadow, also at night, with middle values of 30 frames, first round and second:

| Place | Balanced, off | Balanced, on | Low, off | Low, on |
|---|---|---|---|---|
| Trg republike | 12.2, 12.7 ms | 13.0, 12.1 ms | 7.3, 9.9 ms | 10.6, 7.1 ms |
| Trg Nikole Pašića | 12.2, 12.5 ms | 14.1, 12.4 ms | 6.3, 6.5 ms | 7.9, 8.1 ms |
| Knez Mihailova | 10.6, 11.1 ms | 10.3, 11.2 ms | 7.0, 9.8 ms | 10.0, 10.3 ms |

Santa in view changed nothing outside the spread of the rounds: 10.3 to 13.6 ms with him, 10.2 to 12.4 ms without, for about 14,600 triangles in five draw calls. Phones were not measured. Low has fewer flakes, bulbs and balls.
