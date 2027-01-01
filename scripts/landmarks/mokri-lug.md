# Mali Mokri Lug and Kaluđerica

These five sites follow the existing roads, terrain, stops and cadastral rings. The photos linked below informed the original meshes. They are not part of the game download.

## Mali Mokri Lug

* **Bosanska 29**. The [architect's photographs](https://www.superprostor.com/projekti/zdravstvena-stanica-mali-mokri-lug) show the two wings, long dark windows, cantilevered entrance and yellow planter. [Bosanska from the south](https://panoramax.osm-hr.org/api/pictures/210ae57d-d8ff-4f65-bed5-09b39e968f14/sd.jpg) shows how the frontage meets the slope.
* **Dvadesetog oktobra 13c**. [Zvezdara's directory](https://zvezdara.rs/verski-objekti/) identifies the church. The [junction photograph](https://panoramax.osm-hr.org/api/pictures/39bedd07-40a3-4b55-bf8e-8b1069980dc8/sd.jpg) shows the gate, chapel and brick house opposite. The [west elevation](https://www.b92.net/news/pics/2022/02/04/53748175261fd3cd3ed69a042571333_640.jpg) shows the belfry and central drum. The drum and nave share one site.
* **OŠ Dragojlo Dudić**. The [steps and school](https://www.espreso.co.rs/data/images/2017/11/21/08/287877_dragojlo-dudic-skola_share.jpg) and [blue bridge](https://panoramax.osm-hr.org/api/pictures/27518391-cd2c-4e78-b664-429e9b06e87e/sd.jpg) face Bulevar kralja Aleksandra. The bridge follows the span of [way 291963618](https://www.openstreetmap.org/way/291963618). The flights and deck height are estimates.

## Kaluđerica

* **Kopaonička**. The [street photograph from Novosti](https://www.novosti.rs/upload/images/2015/05/15/Kaludjerica-03-0111-2012.jpg) shows Maxi before the formal market opened. The [opening report](https://www.kurir.rs/vesti/beograd/1957445/lepa-vest-otvorena-prva-zelena-pijaca-u-kaluderici) gives 38 stalls at this intersection. Their arrangement and coverings are approximate. The market occupies [area 675547575](https://www.openstreetmap.org/way/675547575). The [Šumadija Market frontage](https://sumadijamarket.rs/wp-content/uploads/fwergthyuj7654.webp) sits farther south.
* **Kralja Petra I**. The [health station photograph](https://ocdn.eu/images/pulscms/NjI7MDA_/720c4a28e5130be3cfc74e7ee0c0b1d7.jpg) shows the red portal, canopy, glass corner and masonry base. A [nearby drive](https://panoramax.osm-hr.org/api/pictures/09006254-c73d-4faf-a5b4-84aef4a3b4c5/sd.jpg) provides context only. The adjacent supermarket and houses follow the mapped outlines. Their elevations, the smaller shop signs, fences, wires and side streets use local examples where a direct view was unavailable.

Panoramax references are by BrackoNe (Bosanska) and borovac (junction, bridge and Kaluđerica), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Rebuilding and checking

Run `node scripts/landmarks/bake.mjs lug-bosanska lug-trifun lug-dragojlo lug-pijaca lug-petra`, then rebuild distant meshes and collision outlines as described in the [landmark guide](README.md). With the dev server running, use `STREETS=1 LIGHT='day night' node --import tsx scripts/taxi/scenery.mjs '^lug-' artifacts/lug/after` to review the street angles. Use `--near lug-bosanska,lug-trifun,lug-dragojlo,lug-pijaca,lug-petra` with `streets-clearance.mjs` to sweep the lanes.
