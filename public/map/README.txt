ŽUTA SMENA   /   DATA AND ATTRIBUTION

City map

© OpenStreetMap contributors
https://www.openstreetmap.org/copyright

Source extract from Geofabrik GmbH
https://download.geofabrik.de/europe/serbia.html
OpenStreetMap snapshot 2026-12-21, 21:22:51 UTC

The OpenStreetMap-derived database distributed in this directory is available
under the Open Database License 1.0 (ODbL). The different rights for elevation
data, photographs, music and independent game assets still apply to those works.
https://opendatacommons.org/licenses/odbl/1-0/

The compiled database is included alongside this notice. Files ending in .bg
are gzip-compressed JSON in UTF-8. roads.bg contains the street graph, names
and flags. turns.bg stores mapped turn rules. places.bg and districts.bg hold
search and neighbourhood records. outline.bg contains water and park polygons.
horizon.bg holds coarse outlines of tall buildings. b/ and s/ are tiled
building and surface data. Tile names are X_Z.bg. Tiles measure 512 m on each side.
coverage.json gives the exact perimeter of the taxi zone in projected metres,
the bounds of the whole map in grid and of the city in cityGrid. Beyond the
taxi zone lies the older, wider map. It is less accurate: its bridges and
buildings have not been checked against recent photographs. places-old.bg
holds its search records and terrain-old.webp its distant ground. In the part
around Medaković the bridges have been levelled again and side streets
narrowed to fit between the mapped houses.

The bus routes and platform positions in the game bundle are derived from
the same OpenStreetMap extract and are included under the same ODbL 1.0.

World x increases east and z increases south. To convert a position in metres
back to degrees, use longitude = 20.46 + x / 79100 and latitude = 44.81 - z /
111130. Most vectors use decimetres, relative to tile origins for the b and s
files. The build scripts and type declarations in src/geo.ts give the full
formats. The extract has been filtered, simplified, projected and clipped.
Estimated heights, names associated with nearby facades, road widths,
connectivity adjustments, approximate lane profiles and visual details serve
gameplay. It is a simulation. Do not use these routes for real driving.

Beyond the taxi zone

Houses with an id from 1000000000000, some shop names, and the power lines,
tanks and masts come from Overture Maps, release 2026-12-16.0. Its buildings
combine OpenStreetMap with Microsoft ML Buildings and are available under the
ODbL. Its places are available under CDLA-Permissive-2.0 and come from Meta,
Microsoft, AllThePlaces and others, those of Foursquare under Apache-2.0. Some shop names there come from an
OpenStreetMap extract of November 2024 in the Daylight Map Distribution.
We filtered them, estimated floors, doors and façades, and moved names to the
nearest wall.
https://docs.overturemaps.org/attribution/
https://github.com/microsoft/GlobalMLBuildingFootprints
https://cdla.dev/permissive-2-0/

Street entrances and addresses

In each building record, optional index 10 contains the local edge number,
offset in thousandths, confidence category and mapped house number. A value
of 2 identifies a tagged entrance. A value of 1 identifies an address on a
wall. With 0 we estimated the entrance from a house number, street name and
nearby street segments. Number plates use only the source labels. Door
designs, exact widths, shop interiors and ornamental details are artistic
interpretations. Building and retail data can be incomplete or outdated.

Estimated building levels

Generated using European Union's Copernicus Land Monitoring Service information.
Urban Atlas Building Block Height 2012, 10 m grid. We cropped and adapted the
European Environment Agency layer for Belgrade on 22 December 2026.
https://doi.org/10.2909/42690e05-edf4-43fc-8020-33e130f62023
https://land.copernicus.eu/en/products/urban-atlas/building-height-2012
https://image.discomap.eea.europa.eu/arcgis/rest/services/UrbanAtlas/UA_BuildingHeights_2012_10m/ImageServer

This layer supplies a related height class for buildings with sufficient
coverage and no known later construction date. The game estimates missing
levels from that class, nearby development and footprint characteristics.
Estimates are uncertain and may reflect older buildings. Mapped floor and
height attributes take precedence. Hand-built landmarks have separate geometry.

Elevation

Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM
https://doi.org/10.5270/ESA-c5d3d65

The GLO-30 N44 E020 cell is filtered for buildings and vegetation, resampled
every 16 m, and adjusted around the rivers, road structures and civic plazas.
terrain.bin is a gzip-compressed grid of unsigned 16-bit little-endian samples
in centimetres above 60 m, with 1601 columns and 1281 rows beginning in the
northwest. The ground of Aerodrom Nikola Tesla is levelled.
The boulevard to the airport is mapped as under construction (OSM, 31 December
2026) and drawn as finished. terrain-far.webp uses the mapped land cover.

Additional art and sound

Modelled streets in central Belgrade, Dorćol and Novi Beograd follow the
same OpenStreetMap survey. Visual references include public KartaView and
Panoramax photographs. For details, see ../landmarks/credits.txt.

Poly Haven supplies the HDR skies and CC0 surface textures. The middle six
layers in textures/city-surfaces.webp combine their OpenGL normals and
roughness maps for concrete, clay tiles, asphalt, pavement and grass. The
other layers are estimates from the game's art or procedural data.
https://polyhaven.com/license
https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky
https://polyhaven.com/a/kloppenheim_06_puresky
https://polyhaven.com/a/clean_asphalt
https://polyhaven.com/a/asphalt_04
https://polyhaven.com/a/clay_roof_tiles_02
https://polyhaven.com/a/leafy_grass
https://polyhaven.com/a/concrete_pavement_02
https://polyhaven.com/a/concrete_wall_004

Architecture texture sets include original images created with OpenAI
image generation. The sources, model scripts and reference notes are included
in the project. See ../audio/credits.txt for sound sources and ../audio/tapes.txt
for the original Narodna and cassette instrumentals. Optional internet radio uses direct
live streams from the respective broadcasters.
https://rts.rs/lat/radio/frekvencije.html
https://www.playradio.rs/
