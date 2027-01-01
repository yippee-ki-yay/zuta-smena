# Rakovica

Six groups use the game's building and road coordinates, height samples and collision rings. The photographs served as visual references for original meshes. The game loads no photo data.

## Central Rakovica

* **Miška Kranjca 12**. [Street approach](https://panoramax.osm-hr.org/api/pictures/8d1f234d-402d-47a6-b0f5-4f68a60b2c79/sd.jpg), [town hall façade](https://upload.wikimedia.org/wikipedia/commons/7/78/Zgrada_op%C5%A1tine_Rakovica.jpg) and [forecourt](https://me.ekapija.com/thumbs169/opstina_rakovica_1_260923_tw1024.jpg). The stepped office wings follow three outlines. The portico has paired sloping supports, a planted approach, flags and a stone sign. The red roof storey runs above the concrete window bands.
* **Kraljice Jelene 22**. [Clinic street address](https://www.planplus.rs/dom-zdravlja-rakovica/3352), [façade](https://s3-us-west-2.amazonaws.com/ogledalofirme-images/8e7d9fa0-ec07-492d-8aa9-e3c1fd69608c-normal.jpg) and [entrance](https://ocdn.eu/images/pulscms/ZGE7MDA_/1da23d7ca8d4ab3a7a9a817c5dba36c4.jpeg). The plaster frontage steps back at the ramp. The roof has a dark window band. The two nearby blocks use estimated elevations.
* **Patrijarha Dimitrija**. [Factory and railway panorama](https://panoramax.osm-hr.org/api/pictures/7436d488-8478-4bf5-86ea-2a29d7708391/sd.jpg), [retaining wall](https://panoramax.osm-hr.org/api/pictures/52f5cc06-428e-43ee-9da9-a4d19c7a89e2/sd.jpg) and [southbound approach](https://panoramax.osm-hr.org/api/pictures/98859224-f557-4f2a-91bc-24575ecbddb4/sd.jpg). The long building has projecting stair towers, workshop glazing and roof lights. The wall, railings and overhead lines follow the road grade. Track details are scenery. The rail station itself remains outside this pass.

## Borska and Vidikovac

* **Kanarevo brdo**. [Borska at the crossing](https://panoramax.osm-hr.org/api/pictures/f1df81a3-c395-4402-910f-43b86fa0d71f/sd.jpg), [food kiosks](https://panoramax.osm-hr.org/api/pictures/96a5998d-87e5-4131-8dc0-f750fac28302/sd.jpg) and [market approach](https://panoramax.osm-hr.org/api/pictures/63f99778-bdad-48ec-a137-776ebefd95d4/sd.jpg). Five kiosks step along the east side, with the mini market between the shops. The Maxi building and smaller shop opposite follow separate outlines.
* **Miljakovac**. [The triangular corner at number 44](https://panoramax.osm-hr.org/api/pictures/8e6f0b12-34f3-4ad4-8617-9fd210212c10/sd.jpg), [nearer view of the bank](https://panoramax.osm-hr.org/api/pictures/d3569eb5-102e-4e9f-ac5c-5c750ed99567/sd.jpg) and [Borska looking north](https://panoramax.osm-hr.org/api/pictures/cd74f176-a503-4fc6-a3e8-e629c485a3da/sd.jpg). The rows on both sides keep the different shop thresholds, short balconies and projecting window bays.
* **TC Vidikovac**. [Kneza Višeslava](https://panoramax.osm-hr.org/api/pictures/ac78b455-e4be-4265-a106-de9e64edb568/sd.jpg), [brick arcade](https://photos.wikimapia.org/p/00/00/59/46/65_big.jpg) and [north corner](https://www.planplus.rs/AutoThumb/poi/400x400/176558). The tile for [relation 6746307](https://www.openstreetmap.org/relation/6746307) includes an inner ring. Both the model and collision code keep the court open.

Panoramax photos by BrackoNe cover February 2021 and March 2025. The Kneza Višeslava drive is by borovac, March 2024. These photos are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Signs reflect different dates. Heights, unseen elevations, shop spacing and planting are approximations.

## Verification

Run `node scripts/landmarks/bake.mjs rak-opstina rak-zdravlje rak-industrija rak-borska rak-miljakovac rak-vidikovac` and follow the [landmark guide](README.md) for distant meshes and collision outlines. With the development server running, capture the 24 street and overview angles with `STREETS=1 LIGHT='day night' node --import tsx scripts/taxi/scenery.mjs '^rak-' artifacts/rak/after`. The lane sweep takes `--near rak-opstina,rak-zdravlje,rak-industrija,rak-borska,rak-miljakovac,rak-vidikovac`.
