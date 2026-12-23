# Bulevar kralja Aleksandra at Madera

Five original, procedurally built landmarks form the opening approach to the first fare. Their local frame starts at the western corner of the high wing of number 43, with the positive station measured southeast along the boulevard. Distances across the street increase toward the tram line. Heights follow the same 16 m terrain samples as the car.

| Mesh | Architectural features | OpenStreetMap ways |
| --- | --- | --- |
| `madera` | Modernist galleries, roller blinds, hanging brass letters, polished portal, black canopy and the two food counters at number 43 | 393068104, 1382415612 |
| `madera-park` | Raised garden deck, radial fabric shades, open skylight, cast metal frames, linen tables, lamps, hedge and street bollards | Freestanding detail |
| `madera-pandora` | The chamfered Svetozara Markovića corner with bowed balustrades, dormers and jewelry cases, then the shops toward numbers 46, 44 and 40 | 392693800, 392693818, 392693817, 392693816 |
| `madera-maxi` | The weathered corner slab and recessed loggias of number 50, leather shop, arched galleries and mixed retail frontage to number 56 | 394125694, 394125693, 394125692, 394125691 |
| `madera-vulkan` | Numbers 38 to 28, including the stepped fronts, covered gallery and bookshop arcade, latticed loggias and the six-bay office tower on Resavska | 394120453, 394120451, 394120447, 394120441, 394120438 |

## Rebuild and test

Run from the repository root with the existing terrain and landmark kit.

```sh
node scripts/landmarks/bake.mjs madera madera-park madera-pandora madera-maxi madera-vulkan
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
```

The project-wide distant archive also needs its normal rebuild when shipping changed far meshes. Coordinates, suppression polygons, trees and collision boxes are in `src/landmarks/madera.sites.ts`. The building footprints remain available to the city collision builder. The terrace is treated as one inaccessible planting bed. Its posts and the two street trees are outside the opening pickup and door path.

Reproducible viewpoints for the in-game camera are the original taxi position at (792.04, 204.24), heading −0.8755 radians, and the first stop at (771.31, 186.94), heading 5.40768 radians. From the latter, look right at the gold sign, left at the Pandora corner, and along the boulevard toward Resavska. The park-side dining garden is visible along the service lane and from the footpath near (805, 129). The museum arcade can be checked from (648, 105) and Bulevar 28 from (628, 78).

## Reference study

The building rings and retail positions come from the local [OpenStreetMap extract](https://www.openstreetmap.org/#map=19/44.80848/20.46944), © OpenStreetMap contributors. The following links were used for visual research and location checks. The meshes contain geometry and colors authored in the landmark kit. They contain no downloaded street photography, product art or models.

- At [Madera](https://www.planplus.rs/restoran-madera/8449), [KartaView 1521237/77](https://kartaview.org/details/1521237/77) and [1517682/88](https://kartaview.org/details/1517682/88) show the hanging polished letters, steel canopy, striped window drapes, stone joint spacing and door recess. The [eastern corner](https://kartaview.org/details/1517682/87) and [Zlatni bik entrance](https://kartaview.org/details/1563037/49) establish the black fascia and white door metalwork. [Gorilla Burger Bar](https://www.planplus.rs/burger-bar-gorilla/146081) and its [street photograph](https://img02.restaurantguru.ru/c8a4-Restaurant-Gorilla-Burger-Bar-exterior.jpg) show the newer frontage and the horizontal strips of the flats.
- The [Concierge Belgrade view](https://www.conciergebelgrade.com/images/gallery/61/Restoran-Madera-basta-iz-vazduha.jpg) shows the stepped upper floors along the lane, glazing, terrace hedge and side lamps. [Kuda na klopu](https://kudanaklopu.com/storage/app/uploads/public/5e7/66d/790/5e766d7903315943825974.jpg.webp) and [Apartmani u Beogradu](https://s3.eu-central-1.amazonaws.com/apartmani-u-beogradu/uploads/firms/16/en/main/madera-belgrade-restaurants-palilula.jpg) show the radial canopy, central glazed opening, truss ring, dark chair frames and green table skirts.
- [KartaView 1593917/378](https://kartaview.org/details/1593917/378) gives a clear elevation of the [Pandora](https://www.pandorashop.rs/rs/radnje) return above the number 2 address plate. The [approach](https://kartaview.org/details/1593917/373) shows the light stonework, tiered bays and upper balusters. The retail studies include [Multilens](https://en.uniarchdesign.com/media/products/171020-1834-multilens-shop-dizajn-enterijera.jpg), the [IDEA listing for number 44](https://mojkatalog.rs/prodavnice/beograd/idea/bulevar-kralja-aleksandra-44) and [Fofa's shop treatment at a different branch](https://www.belgradewaterfront.com/static/uploads/2024/08/fofa-pite-store-min-1-640x480.jpg).
- [Number 50 at the intersection](https://kartaview.org/details/1593913/231), its [weathered return](https://kartaview.org/details/1959313/3042), [Maxi Go fascia reference](https://forum.beobuild.rs/attachments/212843/) and [Optiplaza window](https://kartaview.org/details/1959313/3046) informed the nearer corner. The [Mister Li frontage](https://kartaview.org/details/1959313/3049) and [ornament over the jeweler](https://kartaview.org/details/1593929/1037) place the arched gallery before the [plainer frontage at 56](https://kartaview.org/details/1959313/3051). The [Manual Co.](https://themanualco.com/kontakt/) and [Fiera](https://www.zlatarafiera.rs/kontakt-2/) give addresses for the leather and jewelry displays.
- The western group uses [Oculus at number 38](https://oculusoptika.rs/prodajna-mesta/bulevar-kralja-aleksandra-38/), the [narrow perfume shop](https://kartaview.org/details/1593929/1019), [the bowed apartment balcony](https://kartaview.org/details/1959313/3025) above [Afrodite](https://amcafrodita.rs/prodavnice/), and the [Resavska corner](https://kartaview.org/details/1593913/218). The [museum gallery](https://www.novosti.rs/data/images/2022-09-28/271238_2809-2022-muzej-grada-beogr_f.jpg) and [second entrance view](https://www.k1info.rs/data/images/2022-09-14/10285_muzej-grada-beograda-1_f.jpg) establish the tall columns, double signage, recessed glass, bookshop and drugstore. [Marera Properties](https://mareraproperties.com/objekti/bulevar-28/) and its [elevation photograph](https://mareraproperties.com/wp-content/uploads/2025/02/1-min.jpg) document the reconstructed Bulevar 28.

## Fidelity and limits

Street photographs showing the original masonry and proportions date primarily to 2019. Newer venue and office photographs and the local business extract informed the storefronts. Tenants change over time. Unnamed displays, interiors, goods, awning details, upper-storey shutters, garden dimensions, roof equipment and obscured rear elevations are interpretations. Some branch colors are based on other outlets. The façades use simplified glazing, procedural lettering and approximate dimensions. There is no traversable building interior.
