# Dedinje

Search for **Neznanog junaka** to start facing the roundabout. The existing Dedinje taxi stop remains on Belocrkvanska. Five groups replace 18 mapped outlines, using the game's [OpenStreetMap](https://www.openstreetmap.org/copyright) footprint and terrain data.

## Street references

* **Teodora Drajzera and the boulevard.** BrackoNe’s May 2024 Panoramax views show [the Kafeterija garden and yellow railings](https://panoramax.osm-hr.org/derivatives/5a/ad/21/dd/9332-41f7-8c29-362cbf2b4175/sd.jpg), [the villa from the north](https://panoramax.osm-hr.org/derivatives/5f/f9/90/c5/a3fb-4277-80bc-32e89ca00c6f/sd.jpg), [the white garden wall](https://panoramax.osm-hr.org/derivatives/de/5c/00/ba/5f34-4afe-a290-176e82dd724b/sd.jpg) and [the tower and arcades](https://panoramax.osm-hr.org/derivatives/fa/b8/2b/d1/3e34-4e09-a5d5-09e3e4214136/sd.jpg). Photos under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
* **Neznanog junaka 1.** The [street elevation](https://xdn.tf.rs/2020/10/15/zgrada-tv-pink-670x447.jpg) and [earlier studio photograph](https://arhitekturabezbeograda.wordpress.com/2010/08/24/turbofolk-zgrada-turbofolk-televizije-pink/) informed the silver drum, raked glass and curved roof frame of RTV Pink.
* **Roundabout and Maxi.** DPC Networks shows the [view toward the shop](https://www.dpcnetworks.rs/htdocs/Image/07933/s.jpg) and the [reverse direction](https://www.dpcnetworks.rs/htdocs/Image/07935/z.jpg). The other storefronts and post office use mapped businesses. Their frontage, the island planting and the block north of Pink are approximations.
* **Institut Dedinje.** The [contractor's photograph](https://www.wdconcordwestdoo.com/multimedia/content/institut_za_kardiovaskularne_bolesti_dedinje_2_2_1686515110.jpg), [Politika's view of the older façade](https://www.politika.rs/sr/clanak/499896/institut-za-kardiovaskularne-bolesti-dedinje-2-u-martu-prima-prve-pacijente) and [project illustration](https://www.gradjevinarstvo.rs/upload_slike/vesti/ba5ff292-2e99-4a27-8a0d-806c58d8ac91.jpg) informed the panel colours, glazing and hospital sign. The mapped private drive 1262022104 runs below the ward. The model and contact walls share the two corners in `src/landmarks/dedinje-drive.json`.

The meshes are original. Heights, unseen elevations, roofing and setback details are estimates. The rest of Dedinje retains its previous scenery.

## Rebuild and verify

Run `node scripts/landmarks/bake.mjs ded-pink ded-centar ded-vile ded-park ded-institut` followed by the skyline and collision steps in the [landmark guide](README.md). With the local game running, use `node --import tsx scripts/landmarks/streets-clearance.mjs --near ded-pink,ded-centar,ded-vile,ded-park,ded-institut` to sweep the surrounding lanes. Capture the 17 camera positions with `STREETS=1 LIGHT='day night' node --import tsx scripts/taxi/scenery.mjs '^ded-' artifacts/dedinje/after`.
