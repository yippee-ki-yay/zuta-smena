# Western Jurija Gagarina

The western set covers 97 building and roof outlines in 16 streamed sites. Each mesh has separate driving-distance and skyline geometry. Streets, tracks, platforms, pedestrians, shops outside the listed sites and trees come from the city's other systems.

## Geometry and reconstruction

The outlines, shop names, entrance positions, road centre lines and addresses come from the project's [OpenStreetMap](https://www.openstreetmap.org/copyright) extract. The baking scripts read the same decimetre rings as the city and measure heights against its terrain. The finished meshes contain original geometry and lettering. Photographs were visual references only. No street photographs, map screenshots or third-party 3D models are packed into these meshes.

The references span several years. The city presents the old Blok 70 market as an active shopping district, including its original pitched roof, before fire damage and subsequent redevelopment. Pavement wear, displayed goods, posters, fuel prices, secondary signs, roof plant, blind positions, balcony conversions and shop colours are illustrative. Stalls and openings share their underlying building collision shape. The market halls do not have playable indoor aisles.

### Key references

- [Old Kineski TC entrances](https://www.blic.rs/vesti/beograd/blok-70-ce-uskoro-biti-grad-duhova-a-razlog-je-nikad-veseliji/xd6y0lr) and [market shop bays](https://www.espreso.co.rs/vesti/hronika/1439587/kradja-kineski-trzni-centar) informed the repeated green gables, enamel discs, upper gallery and awnings. The [aerial view of Blok 70](https://www.blic.rs/vesti/hronika/helikopteri-koji-su-gasili-pozar-u-kineskom-trznom-centru-blic/fpdg1e3) shows the plan, the newer light-coloured hall and the red-end apartment towers. [Redevelopment reporting](https://nova.rs/vesti/biznis/energoprojekt-preuzeo-parcelu-u-bloku-70/) gives context for the changing area.
- The [KFC cladding project](https://lamex.rs/kfc-ventilisane-fasade/) informed the projecting white window frames and red corner sign. The petrol canopies use the mapped roof outlines. Pump arrangement, fuel boards and lamps are designed to keep the service lanes clear. The [198a Euro Petrol listing](https://yandex.com/maps/org/211098759718/) and [Euro Petrol identity](https://rs.linkedin.com/company/euro-petrol-doo) informed the western station.
- [Pijaca Blok 44 roof drawing](https://www.blic.rs/vesti/beograd/otvorena-rekonstruisana-pijaca-u-bloku-44/xzbn61w), [entrance cladding](https://24sedam.rs/beograd/vesti/109393/bura-na-mrezama-zbog-izlivanja-kanalizacije-na-pijaci-u-bloku-44-a-evo-kako-sve-izgleda-na-licu-mesta-foto/vest), [night illumination](https://belgrade-beat.com/attractions/block-44-market) and the [city market plan](https://www.bgpijace.rs/wp-content/uploads/2020/04/Blok-44.pdf) informed the paired masts, green edge lighting, curved canopy and poster bank. The secondary mall at Nehruova 51 uses mapped tenants and an inferred three-storey elevation.
- [Petica construction view](https://imovina.rs/projekti/stambeno-poslovni-kompleks-petica/175) and [Stepenice](https://www.espreso.co.rs/vesti/beograd/1492903/naselje-je-poznato-kao-oficirsko) informed the curved corner at the intersection, the tall white office fins and the three lines of stepped housing. [Neighbouring precast housing](https://www.telegraf.rs/vesti/beograd/3586052-soliter-u-bloku-62-poceo-da-se-rusi-ko-je-nadlezan) informed aged concrete, air conditioners and enclosed balconies. Storey counts favour the mapped levels except where the photographs clearly show a different silhouette.
- [Azzaro Business Center](https://www.kancelarijainfo.rs/kancelarije-poslovne-zgrade-za-iznajmljivanje/Beograd/Novi-Beograd/Azzaro-Business-Center-63), [Euromedik at 36d](https://euromedic.rs/lokacije/) and [Gandijeva corner](https://advokatnovibeograd.wordpress.com/kontakt/) show glass curtain walls, the clinic ribbon and the bronze panels at the IDEA store. [Skroz dobra pekara at 28a](https://skrozdobrapekara.rs/otvaranje-skroz-dobra-pekara-jurija-gagarina/) and [Gigatron Novi Beograd](https://www.linkedin.com/posts/gigatron_gigatron-novibeograd-megastore-activity-7124736276536147969-qmUw) informed the shop signs.
- The [TC Enjub owners' association](https://enjub45.rs/kontakt/), [front elevation](https://forbes.n1info.rs/biznis/kako-nas-je-prica-o-sankcijama-za-srpske-kompanije-dovela-do-princa/), [gable close-up](https://24sedam.rs/beograd/vesti/276742/pogledajte-kako-izgleda-trzni-centar-enjub-posle-pozara/vest) and [gallery rails](https://www.halooglasi.com/nekretnine/prodaja-lokala/novi-beograd-blok-45-t-c-enjub/5425644008453) informed the twin pediments, red framing and upper signs at 227–231. The other retail blocks at 164–166a and 219–225 use surveyed building rings and mapped tenants with inferred secondary elevations.

## Rebuild

Run from the project root. The first command rewrites only the marked parking and collider section in `src/landmarks/jgw.sites.ts`. The four OMV fuel islands are listed directly in that file.

```sh
node scripts/landmarks/jgw-forecourt.mjs --layout
node scripts/landmarks/bake.mjs jgw-market jgw-omv jgw-petica jgw-44 jgw-70 jgw-70east jgw-70west jgw-63 jgw-gate jgw-gandijeva jgw-corner jgw-enjub jgw-45 jgw-terminal jgw-164 jgw-219
```

The main game build refreshes the shared distant archive. The two service stations have open canopies and individual pump obstacles. Sixty-four marked positions can receive ordinary fleet cars when the player is nearby. Traffic density, other cars and safe distances determine actual occupancy.

## Driving checks

Check both daytime and night with a dry road. The depot, market and fuel lanes should remain open with normal traffic. These positions are game metres, with +Z pointing south.

| Place | Camera near (x, z) | Look towards (x, z) |
|---|---|---|
| Blok 70 gallery | −5286, 723 | −5262, 739 |
| OMV through lane | −5470, 743 | −5443, 741 |
| Pijaca Blok 44 | −6045, 859 | −6075, 926 |
| Petica | −6285, 927 | −6214, 844 |
| Azzaro | −5810, 780 | −5855, 731 |
| Gandijeva corner | −5726, 756 | −5771, 697 |
| Gagarin Cafe | −6745, 1163 | −6735, 1106 |
| TC Enjub | −6830, 1242 | −6787, 1277 |
| Euro Petrol | −6912, 1269 | −6904, 1230 |
