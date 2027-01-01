# Phase 3 asset register

This update adds source generators and tests to the existing repository. It introduces no external runtime dependencies or downloaded building meshes. No reference photographs are shipped as textures. The city data, pre-existing code and old artwork retain their original terms. This register records the known sources and flags gaps before redistribution.

## Geographic and design sources

| Asset | Origin and use | Status |
|---|---|---|
| 175 city packs, mapped buildings, roads, district data and address subset | Existing project extracts. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Preserve attribution in the game and exported views. | The address build joins 11 existing OSM extracts by full decimetre ring, excludes ambiguous keys and exposes only street plus number. Coverage is confined to the available southern tiles. The plate location is procedural. Retain the data licence and review database sharing obligations before publication. |
| Terrain and vegetation | Existing terrain.png and project generators. The UI credits SRTM and EU-DEM. Check tools/build_dem.js and original elevation tile provenance. | No elevation sources changed. Original tile rights and any separate vegetation imagery have not been independently cleared. |
| Existing landmarks, museum, flags, cars and scenery | Original repository at 6de8ae1, including LTU_Kaunas_flag.svg and existing procedural textures | Retained. Verify original artwork ownership and attribution, especially heraldic artwork, before distributing. |
| Žalgiris Arena | [Arena design account](https://archyvas.zalgirioarena.lt/en/naujienos/2011/09/07/zalgiris-arena-messages-encoded-within/), [curtain wall contractor](https://kgcgroup.com/home/projects/zalgiris-arena/), [mapped footprint](https://mapcarta.com/W106050077) | Used as visual and material references for original geometry over the city ring. Spacing and floor construction are inferred. |
| Perkūno namas | [AUTC architectural description](https://autc.lt/architekturos-objektas/?id=939) and [VLE](https://www.vle.lt/straipsnis/perkuno-namai/) | Original procedural two-storey brick model, five pinnacles, intersecting arches, east bay and south stairs. Local dimensions derive from the existing mapped ring. Window positions, relief and interior are approximate. No survey mesh. |

## Graphics and software

| Resource | Files and use | Terms or limitations |
|---|---|---|
| Three.js r187 and add-ons | CDN import map, WebGPU, TSL, WebGL, geometry utilities and optional model loaders | [MIT notice](https://raw.githubusercontent.com/mrdoob/three.js/r187/LICENSE). Retain notices for distributed copies. Audit optional decoder binaries separately if bundled. |
| Barlow and Barlow Condensed | Existing Google Fonts stylesheet | SIL Open Font License 1.1, [Barlow](https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/OFL.txt) and [Barlow Condensed](https://raw.githubusercontent.com/google/fonts/main/ofl/barlowcondensed/OFL.txt). Address plates use the browser's sans serif fallback. |
| Shared PBR recipes | src/architecture.js defines brick, weathered brick, plaster, moulding, panel, concrete, granite, stone, limestone, tile, zinc, rust, paint, siding, timber, glass, asphalt, cobble, pavement and marking | New project code. These are scalar starting values. Only active materials are created. Existing special materials retain their own maps. |
| Façades, rooms, glass and signs | src/architecture.js, rooms.js, bays.js, plates.js, neighbourhood.js, perkunas.js and arena.js | Generated canvas artwork, buffered panes, instanced trim and original geometry. A 4 × 4 atlas contains eight room themes with two variations each. Individual use depends on the building profile. No texture pack added. |
| Roads, walkways and props | src/streetscape.js and streets.js | Generated grain and patches over original project surfaces, coloured instance batches for furniture. No imported photographs. |
| Photographed grain (`scan/*.webp`, 2.9 MB) | [Poly Haven](https://polyhaven.com/textures), 1K JPG, downloaded 2027-01-01 with the user's consent: [clean_asphalt](https://polyhaven.com/a/clean_asphalt) (Dimitrios Savva), [granular_concrete](https://polyhaven.com/a/granular_concrete) (Dario Barresi, Michael Jenkins), [gravel_concrete_03](https://polyhaven.com/a/gravel_concrete_03), [leafy_grass](https://polyhaven.com/a/leafy_grass), [bark_willow_02](https://polyhaven.com/a/bark_willow_02) (Charlotte Baglioni), [plastered_wall](https://polyhaven.com/a/plastered_wall) (Amal Kumar), [white_plaster_02](https://polyhaven.com/a/white_plaster_02), [forrest_ground_01](https://polyhaven.com/a/forrest_ground_01) (Rob Tuytel). Repacked as tone, slope and height; used by src/scan.js | CC0. Attribution is not required, kept as a courtesy. |
| Validation captures | phase3-results | Browser renders of the project. Carry the map credit when extracting individual JPEGs. Timings are local observations. |

## Authoring evaluation

- Use Blender for surveyed monument proportions and manual silhouette checks. Use Geometry Nodes for repeated bays and roof profiles, then export simplified meshes with real metre units and explicit pivots.
- Use Substance 3D Painter for one-off damage masks, Designer for tileable material graphs, or Material Maker for procedural source graphs without a proprietary authoring requirement. Keep source graphs and high-resolution masters separate from delivery files.
- Evaluate Poly Haven and ambientCG for calibrated brick, plaster and asphalt. Record the individual asset URL, creator, licence version, dimensions and file hash before accepting any material. None were imported here.
- Use OpenStreetMap for footprint identity. Compare Geoportal.lt layers and licensed LiDAR against the same horizontal and vertical datum before inferring ridges. Use permission-cleared photogrammetry for carved details. Keep uncertain geometry optional and retain its original collision footprint.
- The existing models.cjs workflow checks self-contained GLB files, then uses glTF Transform and Meshoptimizer for geometry and KTX2/Basis for texture variants. See src/models.js for browser decoding. Run authoring tools outside the game, validate every output, and test a fallback on both backends. Archive source versions before replacing a manifest. No new compressed set was generated. Canvas textures remain uncompressed. Compare their actual memory cost against GPU-compressed variants before moving to 8K.
