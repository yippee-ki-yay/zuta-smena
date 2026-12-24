# Novo groblje, Ruzveltova

The model covers the street front of the cemetery: the chapel of Sveti Đorđe, the arcade, the administration building, the main gate, the flower shops, the large chapel, 200 m of boundary wall and the memorial gate of the Liberators of Belgrade across the street. All geometry and lettering is drawn in code.

## Survey

* OpenStreetMap ways [792613413](https://www.openstreetmap.org/way/792613413), [187819712](https://www.openstreetmap.org/way/187819712), [187819690](https://www.openstreetmap.org/way/187819690), [792613410](https://www.openstreetmap.org/way/792613410) and [1037966926](https://www.openstreetmap.org/way/1037966926) supply the footprints.
* The carriage arch follows service way 26776233, which stays open. It sits about 0.4 m off the middle of the gate to clear the mapped lane.
* `grobljeBarrier` drops the generic map wall where this model replaces it.
* Wall panels step down with the terrain samples from `ground.mjs`. Building heights are estimated from photographs.

## Is it current?

Checked on 24 December 2026. [Priča o Novom groblju i okolini](https://www.youtube.com/watch?v=CyoOiUaZfAU), published on 7 December 2026, shows the buildings, gate, walls and memorial. A [drive along Ruzveltova from January 2024](https://www.youtube.com/watch?v=AY1_fdgg3zQ) shows the chapel and walls from a car.

## Visual references

Panoramax images by borovac from 8 March 2024 (CC BY-SA 4.0) follow the street: [1](https://panoramax.osm-hr.org/permanent/f9/72/a7/f0/3bba-4b97-ae1f-e13145dc35fd.jpg), [2](https://panoramax.osm-hr.org/permanent/a8/d7/6e/43/4e61-4417-86da-4cf878924fb1.jpg), [3](https://panoramax.osm-hr.org/permanent/3a/88/94/43/f147-48ac-9e81-6f18ec01f134.jpg) and [4](https://panoramax.osm-hr.org/permanent/7f/52/fe/20/d81c-41d7-8ca6-508b94e25443.jpg). The images and videos were only looked at. None of them is in the game.

The memorial reliefs are simplified figures, not copies of the sculptures. Arch counts, window rhythm and wall panel lengths are approximations.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs groblje`, then `node --import tsx scripts/landmarks/validate.mjs`. The `groblje-*` views in `scripts/taxi/scenery.mjs` show each part.
