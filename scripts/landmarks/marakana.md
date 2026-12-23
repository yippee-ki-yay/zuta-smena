# Stadion Rajko Mitić

The model combines the stadium bowl, west offices, ticket gates, Red Star Shop, painted supporters’ wall and a small service building. The near and distant meshes share a footprint and use the game's existing landmark materials for diffuse surfaces, glass and lighting. Only the baked geometry is distributed. All lettering, motifs and structures were drawn in code.

## Survey

* [OpenStreetMap stadium relation 138185](https://www.openstreetmap.org/relation/138185) supplies the outer envelope and inner opening. The west office block uses the surveyed breaks in the outer ring. The shop wall sits 0.93 m behind the survey line to accommodate projecting trim beside service way 697880974.
* [Football pitch 26775287](https://www.openstreetmap.org/way/26775287) and [running track 2513741](https://www.openstreetmap.org/relation/2513741) determine the centre, angle, field dimensions and track contours. The pitch is centred at (387.17, 2980.94) in the city projection. Its long axis turns 18.01 degrees east of south.
* [Wall 1374269170](https://www.openstreetmap.org/way/1374269170) and [service building 1374269169](https://www.openstreetmap.org/way/1374269169) follow the mapped approach along Ljutice Bogdana. The original service-building and stadium collision outlines remain in use. The supporters’ wall and striped kiosk have their own boxes.
* Heights use the cropped terrain samples from `ground.mjs`. The rendered field sits just above the highest point of the inner ring so the uncut terrain stays hidden. This approximates the buried bowl. The game does not simulate the 12 m excavation described by the club. The ticket gates remain shut.

## Visual references

[The club’s stadium history and photographs](https://www.crvenazvezdafk.com/en/klub/stadion-rajko-mitic) show the red track, seating, floodlights and cantilevered press roof. [Gradnja’s architectural overview](https://www.gradnja.rs/marakana-kako-je-izgradjen-najveci-stadion-u-srbiji-ukopan-12-metara-u-zemlju/) includes a useful aerial view of the existing Belgrade stadium and the long scarlet trusses. The north and east seating inscriptions follow the unoccupied bowl photograph on the club’s page. [The club store directory](https://www.redstarshop.rs/en/prodavnice) identifies the retail frontage.

Street details use BrackoNe’s May 2024 Panoramax panoramas of the [west entrance and three-star shield](https://panoramax.osm-hr.org/permanent/2d/3d/ba/6a/e1dc-476f-815e-068ddbd2f168.jpg), [ticket windows](https://panoramax.osm-hr.org/permanent/54/2f/c1/e7/b293-4319-9644-0cec64e48351.jpg), [office panels and striped shop](https://panoramax.osm-hr.org/permanent/fd/9b/13/9f/3603-49e0-b336-451eb944af34.jpg) and [northern approach](https://panoramax.osm-hr.org/permanent/a6/9b/ea/99/59e3-404a-aeaa-fa7266630c27.jpg). The stadia and shop photographs span different years. Gate spacing, wall text, heights, the service kiosk and gallery openings are architectural approximations. Continuous rows stand in for individual seats and the pitch has a baked floodlight contribution to limit runtime lighting cost.

## Rebuild and checks

Run `node scripts/landmarks/bake.mjs marakana` then `node --import tsx scripts/landmarks/validate.mjs`. The baked file uses about 255 KiB for 42,067 near and 3,912 distant triangles. Inspect both lighting states from the Rajka Mitića taxi stop at (267.56, 3052.84), the entrance from (234.17, 3004.15), and the shop from (234, 2968).
