# Jurija Gagarina, north frontage

Five groups cover 31 mapped outlines between the western end of A Blok and the 12a–12b pair in Belville. All coordinates are in the game's local metre grid. The generators read the existing [OpenStreetMap](https://www.openstreetmap.org/copyright) building tiles and preserve the mapped collision footprints. Consecutive units share a facade where the upper storeys form a continuous wall. Retail names come from those tiles and visible signs in the references below.

## Visual references

- **Delta City** at 16. The [architect's gallery](https://m-y-s.com/Delta-City-Mall) shows the sloping corner, raised roof, two advertising walls and cinema volume. [MPC Properties](https://mpcproperties.rs/delta-city-shopping-center/) and [Politika](https://www.politika.rs/scc/clanak/668852/posle-usca-petar-matic-renovira-i-delta-siti) show the enclosed cafe, rounded soffit, entrance canopy, ceramic panels and two-part blue mast. [PlanPlus](https://www.planplus.rs/delta-city/13430) shows illumination on the east end.
- **Jedro** at 14. [MediGroup](https://www.medigroup.rs/lokacije/domovi-zdravlja/dom-zdravlja-jedro-novi-beograd/) shows the low turquoise glazing, upper office bands, street entrance and flags. [Credo](https://www.credo.co.rs/en/opis/dzjenb.html) shows the stepped footprint, columns under the curved rear wing and rooftop sign.
- **Belville** at 14a–14nj and 12a–12b. [Mašinoprojekt](https://www.masinoprojekt.co.rs/reference/belville-stambeno-poslovni-kompleks-novi-beograd), [Halo Oglasi](https://www.halooglasi.com/clanci/nekretnine/stambeni-prostor/belville-naselje-koje-pruza-idealne-uslove-za/4129) and [BeoApartman](https://beoapartman.com/apartmani-novi-beograd-belvil) show the different slab ends, flower plaques, stair glazing, shop links and continuous upper balconies.
- **A Blok** at 20–22. [GCM](https://gcm.rs/project-gallery.php?i=projekti-ablok.php) shows the twin stair cores, terracotta walls, pergolas and street podium. [Gradnja](https://www.gradnja.rs/ablok-novo-novobeogradsko-naselje-u-bloku-67a/) and the [construction gallery](https://forum.beobuild.rs/threads/ablok-blok-67a-stambeno-poslovni-kompleks-137-000-m%C2%B2.2036/page-119) show the return elevations and the later glazed block.

The models combine visual references from several dates. Heights between mapped roof levels, material colours, window and balcony spacing, rooftop equipment, planting and individual display bays are estimates. Advertising artwork and store interiors were drawn in code. No photographs or Street View textures are included. The list of tenants is illustrative.

## Rebuild

```sh
node scripts/landmarks/bake.mjs jgd-delta jgd-jedro jgd-belville jgd-iris jgd-ablock
node --import tsx scripts/landmarks/validate.mjs
```

The two Belville sites share the slab builder in `jgd-belville.mjs`. The site definitions in `src/landmarks/jgd.sites.ts` must use the same origins as the matching `around()` calls. Rebuild the game's distant landmark asset after changing the geometry.
