# Novi Beograd landmarks

These seven scenery files are original meshes in metres. The scripts use the city's coordinate system and read the same terrain sample grid as the car. The road and building outlines, mapped parts, fountain edges, flagpoles and entrance paths come from the project's [OpenStreetMap extract](https://download.geofabrik.de/europe/serbia.html). [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). The reference photographs below informed the geometry, lettering and colors. The game does not download or include photographs of these sites.

## Rebuild and inspect

Run in the repository root with dependencies installed and `public/map/terrain.bin` present. The distributed `.lm` files contain both detail levels.

```sh
node scripts/landmarks/bake.mjs novi-arena novi-siv novi-siv-pool novi-usce novi-sava novi-blue novi-hotel
node --import tsx scripts/landmarks/validate.mjs
node_modules/.bin/tsc --noEmit
```

The [preview tool](README.md) accepts these local viewpoints. The final rotation in degrees compensates for the site orientation used in the city.

```sh
node scripts/landmarks/preview.mjs novi-siv,16,5,232,15,9,0,36,31.48 novi-arena,11,33,174,0,15,50,35,32
node scripts/landmarks/preview.mjs novi-usce,-132,10,99,-43,9,53,46,32.86 novi-sava,-146,8,45,-29,9,43,39,32.82
node scripts/landmarks/preview.mjs novi-blue,164,28,67,24,11,-1.4,36,32.9,68,118 novi-hotel,167,51,-78,-4,18,-11,41,32.66,123,-78
```

## Sites and references

### Palata Srbije and its reflecting pool

The [palace relation](https://www.openstreetmap.org/relation/20501339) and six mapped building parts give the splayed office wings, low links, central hall and roof shapes. The modeled main parapet sits 30.5 m above the central datum, based on the [Subotica conference paper, page 6](https://zbornik.gf.uns.ac.rs/doc/NS2021.49.pdf#page=6). Flagpoles and service plant rise higher. The courtyard has an elevated glass salon, side colonnades, offset covered drives and four barrel vaults over each end pavilion. See [Architectuul's rear view](https://architectuul.com/architecture/palace-of-serbia), the [Council of Europe Development Bank side view](https://coebank.org/en/partnering-with-donors/projects-and-beneficiaries/energy-efficient-government-buildings-in-serbia/), and [Kaleidoskop's aerial photographs](https://kaleidoskop-media.com/fotografija/palata-srbija-iz-drugog-ugla-foto-).

The [basin](https://www.openstreetmap.org/way/517798619) and 29 flags arranged in two rows are a separate mesh to retain precision over the full forecourt. The rim follows a softened version of the terrain slope and the two animated plume groups use estimated throws. Sources include the [front garden view](https://eupravozato.mondo.rs/energetika-i-zivotna-sredina/energetska-efikasnost/a14163/palata-srbija-treba-energetski-da-se-sanira-radi-se-na-studiji-izvodljivosti.html) and [street view from Bulevar Mihajla Pupina](https://www.svudapodji.com/novi-beograd-1/).

### Beogradska arena

The [arena outline](https://www.openstreetmap.org/way/146854025) and the elevated north and south footways 197144460 and 197144457 set the approach widths. The bowl has an oval-cornered cable roof, glazed entry caps, four city shields, blue bilingual lettering and the red vertical banners. The two long service drives pass under the entry decks. See the [City of Belgrade's overview](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a86103/Beogradska-arena-godisnje-ugosti-stotine-hiljada-posetilaca.html), [Zoran Mesarović's photographs](https://zoranmesarovic.com/novi-beograd-arena), [updated name and shields](https://www.telegraf.rs/vesti/beograd/3953645-sapic-zavrseno-postavljanje-cetiri-grba-grada-beograda-i-natpisa-beogradska-arena), and [exterior view](https://24sedam.rs/beograd/vesti/417209/saopstenje-beogradske-arene-povodom-novog-diretora/vest).

### Ušće Shopping Center

The [retail building](https://www.openstreetmap.org/way/38460862) has stepped frontage, a folded red band, angled ochre fins, a recessed entrance, a four-color corner mark and white UŠĆE lettering. The auxiliary footprints 1111552574–1111552576 and 1349586046 are represented as glazed pavilions. The two office towers are separate landmarks. References include [the southwest corner](https://www.blic.rs/slobodno-vreme/poceli-radovi-na-uscu-kako-ce-izgledati-omiljeni-beogradski-soping-centar/td52y80), [the entrance and lettering](https://www.blic.rs/slobodno-vreme/usce-zove-na-otvaranje-nove-gastro-zone-ne-propusti-dobru-hranu-nagrade-i/p8w18w4), [the aerial view](https://www.conciergebelgrade.com/sr/ponuda/atrakcije-i-ture/usce-soping-centar/394), [the stepped east frontage](https://www.blic.rs/slobodno-vreme/beograd-postaje-regionalni-centar-odrzive-gradnje-svecano-otvoren-usce-tower-two/5jzz7nk) and [the roof](https://www.creinternational.com/projects/commercial/usce-shopping-center/). Static light-box art, tenant lettering and pavilion uses are interpretations of the photographs and nearby shop nodes. The panels are not live advertisements or a current directory.

### Sava Centar, Plava dvorana and Crowne Plaza

[Congress building](https://www.openstreetmap.org/way/203161878) sections 1384340074–1384340085 set out the folded sunshades, inclined glazing and stepped roof. [The enclosed walkway](https://www.openstreetmap.org/way/203161799) crosses a working service lane to the hotel. The forecourt includes [the round fountain](https://www.openstreetmap.org/way/1222995924) with an animated plume, and a lattice sign tower placed near information node 9783176432. See [Telegraf's reconstruction views](https://www.telegraf.rs/vesti/beograd/3751332-prica-o-sava-centru-trijumf-arhitekture-stakla), [the main entrance](https://www.blic.rs/vesti/beograd/evo-kako-sada-izgleda-sava-centar-ovo-su-ekskluzivne-fotografije/8fk776k), [the sign tower](https://www.novosti.rs/drustvo/vesti/1299841/novi-pocetak-sava-centar-predstavio-novi-logo-svom-totemu) and [the full complex](https://www.poslovniturizam.com/mice-magazin/intervjui/kristina-milincic-u-2024-godini-sava-centar-je-samo-38-dana-bio-bez-odrzanog-dogadanja/4611/).

[Blue Hall](https://www.openstreetmap.org/way/1384308588) parts 166811342 and 1384308589–1384308593 supply the stepped stage house behind the splayed glass entrance. Low line lights pick out mapped garden beds 1223845755–1223845758. See the [Conventa view of the refurbished entrance](https://arhiva2025.conventa.si/news/hidden-guest-sava-centar/) and [glass detail](https://www.telegraf.rs/vesti/beograd/3751332-prica-o-sava-centru-trijumf-arhitekture-stakla).

The [hotel](https://www.openstreetmap.org/way/203161795) includes a stepped green glass podium, dark window bands, rooftop monograms, 20 flagpoles and a sheltered arrival lane. See [IHG's exterior](https://www.ihg.com/crowneplaza/hotels/us/en/belgrade/begcp/hoteldetail), [front elevation](https://www.ihg.com/crowneplaza/hotels/gb/en/belgrade/begcp/hoteldetail/hotel-offers), [the broken line of glazing](https://rio.bg/places/crowne-plaza-belgrade-belgrad) and [the arrival drive](https://www.sinergija.live/en/2025/accommodation-properties/1/crowne-plaza-belgrade).

## In-game checks and limits

The [registry](../../src/landmarks/novi.sites.ts) supplies placement, obstacle boxes, exclusions for generated scenery and both particle fountains. The generic outline collision is skipped for the palace, congress building and hotel because it would block covered roads. In Chrome, verify passage under the approaches on Arena ways 812584730 and 824390677, palace way 883183228, congress way 660602077, the walkway crossing 1112733767 and hotel drive 1109046496. Check the north face of the Arena from Bulevar Zorana Đinđića and the palace and mall from Bulevar Mihajla Pupina.

The city's drivable road graph omits the private upper driveway links 203161819, 203161821 and 220100019 at Sava Centar. The elevated landing and shortened ramps have visible closures and colliders. The lower through lane remains open. Building interiors, exact façade surveys and live changes to signs are outside these exterior meshes. Glass panels are opaque reflective surfaces. The hotel, mall, halls and Arena heights and details are estimated from the mapped levels and photographs. Service hardware, flags, badges, fountain plumbing and collision shapes are simplified.
