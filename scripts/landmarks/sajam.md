# Beogradski sajam, Hala 1

The model covers the raised deck, the glazed drum with its slanted columns, the overhanging upper gallery, the ribbed dome and the orange number. All geometry is drawn in code.

## Survey

* [OpenStreetMap way 37050608](https://www.openstreetmap.org/way/37050608) supplies the centre and the outer circle.
* The deck, drum and roof heights (4.45, 12.9 and 20.65 m) are estimates from photographs, scaled to the mapped diameter.

## Is it current?

Checked on 24 December 2026. Parts of the fairground are being redeveloped. Hall 1 is a protected monument, and [halls 2 and 3 are reported to stay as well](https://vreme.com/drustvo/vlast-ipak-odustala-od-potpunog-rusenja-sajma-hale-2-i-3-ostaju-menja-se-namena/). [Beogradske rs, 8 October 2026](https://www.youtube.com/watch?v=j2gP6LifTTs) shows the whole hall from the air, and a [video from 23 December 2026](https://www.youtube.com/watch?v=INgeXuWVoec) shows the outside gallery. Only Hall 1 was modelled for this reason.

## Visual references

* [Hala 1 on Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Hala_1_Beogradskog_sajma), for the façade and column details.
* BrackoNe's [Panoramax view from the boulevard](https://panoramax.osm-hr.org/permanent/4c/ac/f1/8d/c690-4803-ac8a-d68a2b0bd7dc.jpg) (CC BY-SA 4.0).

The images and videos were only looked at. None of them is in the game. Advertising banners are left out because they change.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs sajam-hala1`, then `node --import tsx scripts/landmarks/validate.mjs`. The `hala-*` views in `scripts/taxi/scenery.mjs` show each side.
