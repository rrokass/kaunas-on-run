# Phase 4 · Nature, water, terrain and atmosphere

Built on top of Phase 3. No building model, landmark, coordinate, road or bridge was redrawn. The Soboras model files are unchanged. Both renderers stay: WebGPU where available, WebGL 2 otherwise. There is no new dependency and no paid service.

## Build and run

```sh
node city/build_city.js
node city/portable.cjs
node city/test-build.cjs
node city/test-phase2.cjs
node city/test-stream.cjs
node city/test-architecture.cjs
```

The served page is `city/index.html`. The portable page is `city/Kaunas-3D.html`. `?gpu=webgl` or `?gpu=webgpu` forces a renderer.

## Modules

| File | Responsibility |
|---|---|
| src/trees.js | Species, trunks, branches, leaf cards, bark, impostors, placement and instance pools |
| src/plants.js | Grass blades, herbs, wildflowers, ferns, bushes, reeds and litter around the walker |
| src/water.js | River flow, water level, profiles, water material on both renderers, mirror pass |
| src/terrain.js | Six ground layers (mud, gravel, sand, litter, rock, dry grass), slope and bank blending |
| src/env.js, src/seasons.json | Wind, seasons, atmosphere presets, river mist |
| src/particles.js | Pollen, dust, insects, falling leaves, floating debris near the walker |
| build_city.js, Phase 4 block | Inserts the modules, moves shader compilation and landmark building behind the loading screen |

## Measurements

RTX 4090, 2560 x 1440, Ultra, average fps / 1 % low. Twelve fixed views, a short sample of each. "Before" is the build from the end of Phase 3. The "after" figures were taken just before two last small corrections: the memory leak fix, and keeping plants out of houses on chunk borders.

### With the display limit (what the player sees)

| View | WebGPU before | WebGPU after | WebGL before | WebGL after |
|---|---|---|---|---|
| Aleksotas bridge | 156 / 99 | 158 / 100 | 149 / 101 | 114 / 81 |
| Aleksotas panorama | 142 / 85 | 126 / 77 | 144 / 98 | 113 / 50 |
| Santaka | 240 / 152 | 235 / 145 | 239 / 108 | 233 / 107 |
| Nemuno sala | 217 / 150 | 197 / 97 | 195 / 32 | 231 / 99 |
| Ąžuolynas | 150 / 108 | 169 / 118 | 115 / 18 | 200 / 58 |
| Panemunės šilas | 240 / 162 | 170 / 89 | 220 / 72 | 217 / 70 |
| Laisvės al. | 232 / 150 | 159 / 114 | 187 / 32 | 204 / 91 |
| Žaliakalnis | 240 / 162 | 185 / 148 | 200 / 35 | 211 / 65 |
| Parodos kalnas | 235 / 153 | 138 / 52 | 188 / 32 | 199 / 84 |
| Kauno marios | 240 / 149 | 154 / 97 | 238 / 88 | 225 / 97 |
| Šilainiai | 240 / 178 | 167 / 131 | 218 / 41 | 240 / 151 |
| Kauno pilis | 214 / 133 | 123 / 89 | 219 / 48 | 202 / 98 |

### Without the display limit

| View | WebGPU before | WebGPU after | WebGL before | WebGL after |
|---|---|---|---|---|
| Aleksotas bridge | 185 / 144 | 158 / 103 | 146 / 93 | 113 / 61 |
| Aleksotas panorama | 185 / 128 | 129 / 85 | 142 / 92 | 103 / 73 |
| Santaka | 352 / 226 | 254 / 144 | 269 / 9 | 195 / 8 |
| Nemuno sala | 247 / 173 | 220 / 106 | 191 / 8 | 179 / 11 |
| Ąžuolynas | 173 / 131 | 174 / 126 | 119 / 3 | 158 / 9 |
| Panemunės šilas | 348 / 130 | 182 / 75 | 256 / 23 | 178 / 77 |
| Laisvės al. | 266 / 175 | 146 / 112 | 197 / 15 | 180 / 29 |
| Žaliakalnis | 331 / 230 | 203 / 122 | 244 / 10 | 233 / 14 |
| Parodos kalnas | 262 / 171 | 136 / 51 | 185 / 9 | 184 / 20 |
| Kauno marios | 397 / 283 | 171 / 118 | 355 / 6 | 172 / 5 |
| Šilainiai | 373 / 227 | 158 / 73 | 261 / 15 | 281 / 167 |
| Kauno pilis | 237 / 166 | 143 / 101 | 227 / 48 | 214 / 106 |

Without the display limit WebGL queues frames, so its 1 % lows in that table do not describe what a player sees.

- **Targets.** With the display limit every view is above 60 fps on average and above 45 fps in the 1 % low, on both renderers. This is a fixed camera on one fast graphics card. No weaker card was tested.
- **Price of the new nature on WebGPU.** Up to about 43 % fewer fps than before (castle, Parodos kalnas), and the same or more on the bridge and in Ąžuolynas.
- **Fast movement.** Ten crossings of the Aleksotas bridge at about 125 m/s: 16 to 20 ms per frame on WebGPU and 16 to 22 ms on WebGL, so about 45 to 60 fps. WebGPU had no frame above 100 ms, WebGL had two, both in the first crossing. A 40 s flight across the city at about 250 m/s had three frames above 100 ms on WebGPU and one on WebGL. The longest was 135 ms.
- **Memory.** Tracked GPU memory on WebGPU was 2.10 to 2.27 GiB at the twelve views. That is the program's own count, not a reading from the driver.
- **Separate budgets** (vegetation 3 ms, water 2 ms, terrain 2 ms) were not confirmed one by one. Only the whole frame was measured.
- **Plants inside houses.** Six districts, 3 174 plants: one is inside a building outline (Old Town, 258, -245). Of 126 792 floor samples two have grass.
- **30-minute run.** Both engines ran the 14-view tour side by side for 30 minutes (28 full passes each) on the build made before Mokslo sala, the fire station and Unity Square were remodelled: 0 errors, 0 exceptions, no reload. JavaScript heap at the same view of each pass stayed within 407–562 MB (WebGPU) and 374–533 MB (WebGL 2) without a rising trend.

Photos of the same places before (left) and after (right): [1](phase4-photos/before-after-1.jpg), [2](phase4-photos/before-after-2.jpg). Atmosphere presets and seasons: [photo](phase4-photos/atmosphere-seasons.jpg).

### Places added after the table above

Mokslo sala (outside and inside), the fire station and Unity Square were modelled last. Moving camera, Ultra, 2560×1440, without the display limit, one browser at a time. Mean frames per second:

| Place | WebGPU | WebGL 2 |
|---|---|---|
| Unity Square, on foot | 119 | 133 |
| Unity Square, from 30 m | 123 | 139 |
| Unity Square, amphitheatre | 98 | 112 |
| Fire station | 87 | 116 |
| Mokslo sala, inside the hall area | 88 | 101 |

A jump from far away can stop the picture once for 150–350 ms while blocks load. Flying in at 45 m/s, the longest pause near these places was 144 ms; the first creation of Soboras took 363 ms and its model was left as it is.

## Faults that were found and removed

- **First turn of the head.** Shaders were compiled when an object was first seen. One mesh of every material is now drawn once behind the loading screen.
- **Landmarks.** St George's church, the castle, the Freedom Fighter, the cathedral and others were modelled during the walk, up to 5 s at a time. Those within view are now built while loading. A jump to a distant place can still pause for landmarks that have not been built yet.
- **Automatic exposure on WebGL.** The brightness of the frame was read back synchronously and stalled the queue about four times a second. The read is now asynchronous.
- **Grass on WebGPU.** All blade rings shared the shader of the first ring built, so near grass vanished in some places. Each ring now has its own shader key.
- **Memory leak on WebGPU.** The renderer kept a record of every object in unloaded chunks, about 55 MB for each trip between two districts. It was there before Phase 4. Unloading now tells the renderer, and memory stays level.
- **Plants inside houses.** A house on a chunk border was unknown to the neighbouring chunk, so grass and a few trees stood inside it.
- **Overcast.** The preset kept a clear blue sky. It now has a closed cloud deck.
- **Cost.** Loading takes longer: about 16 to 22 s on the test machine at Ultra, against 3 to 4 s before. Compiling shaders in parallel was tried and dropped, because it crashed the browser's GPU process.

## Elevation sources

| Source | Finding | Decision |
|---|---|---|
| Existing terrain.png (SRTM and EU-DEM, 20 m grid, with the project's manual corrections) | In use since Phase 1 | Kept unchanged |
| National LiDAR or DTM through Geoportal.lt | The open data page lists no national LiDAR or DTM. The licence for redistribution could not be confirmed. The list on the Lithuanian page could not be read | Not imported |
| EuroDEM (EuroGeographics) | 1:100 000 scale, needs a token by e-mail | Coarser than needed, not imported |
| OpenStreetMap | No heights for terrain | Not usable for relief |

Land heights are the same as in Phase 3. Only the river bed next to the banks was lowered, and the water surface was smoothed so that it no longer climbs the banks.

## Approximate or incomplete

- Mokslo sala, the fire station and Unity Square follow the user's photos and OSM outlines. Heights are estimated from storeys and proportions. The museum's exhibits are simplified, its basement and planetarium are not modelled. The fire station has no interior and its yard side is plain because no photo shows it. On Unity Square the cafés, planting and fountain pattern are approximate, and the buildings have no walkable interior.
- OpenStreetMap gives tree positions but not species here. Species follow the habitat: oaks in Ąžuolynas, pines in Panemunė, limes on pedestrian streets, willows and alders on banks, birches and poplars in the Soviet districts.
- Trees between the mapped ones are filled in at the earlier density. They are not a survey.
- River current is a calculated potential flow, not a measurement. Depth is estimated from the distance to the bank.
- Waves are in the surface normals. The water mesh is flat.
- Reflections use a selective planar mirror. Screen-space reflections were not added.
- Ground textures reach 2K, not 4K. 4K cost about 500 MB of GPU memory with no visible gain.
- Riverbanks have materials, wetness, reeds and stones. Drain outlets, new stairs, flood walls and new retaining walls were not modelled.
- Sparse blades appear on worn cobbles at the edge of lawns. Weeds in pavement cracks as a separate feature were not added.
- There is no drivable vehicle in the project, so ground interaction covers the walker only. Tyre tracks and vehicle dust do not exist.
- Snow, rain and season transitions belong to Phase 7. The winter profile has bare trees and dry grass without snow.
- WebGL ambient occlusion fades out between 35 and 85 m, because plants are not in its depth pass.
- Textures are uncompressed. KTX2 and virtual texturing were considered and left out: every new texture is painted at start-up, and there is no source file to compress.
- WebGPU compute was considered for grass. The vertex shader already places the blades, and WebGL 2 needs the same path.

## Recommended for Phase 5

1. Cache compiled geometry of landmarks, so that loading becomes shorter.
2. Reduce material variants. About 100 pipelines are compiled for the main view and 100 for the mirror.
3. Obtain written permission for the national LiDAR terrain and replace the 20 m grid on the slopes of Aleksotas and Žaliakalnis.
4. Survey the species of the avenue trees on Laisvės alėja and in Vytauto parkas.

## City additions after Phase 4

- **Kaunas State Musical Theatre** (`theatre.js`, `theatre_rooms.js`, `theatre_hall.js`): walkable vestibule, foyer, two stair halls, upper foyer, balcony corridors, hall with three balconies, boxes, pit and stage. Plan from OpenStreetMap; heights and rooms were estimated from photographs. The wings and rear pavilions only have parallax rooms.
- **Parked cars** (`cars.js`): 32 models of 13 makes built from published lengths, widths, heights and wheelbases. Badges and plates are neutral. Cars never move. Kerb parking is generated (it is not surveyed) and skips Laisvės al. and Vilniaus g. Measured cost on Ultra with WebGPU: 4 to 5 fps. A model takes about 18 ms to build on first use, one model every fifth frame.
- **Rivers** (`water.js`, `particles.js`): streaks, slicks and foam lanes are averaged along the solved current and carried by it; debris rides the same current. The speed on screen is raised (factor 2.7) so that the flow can be seen; it is not a hydrological measurement.
- **War Museum fountain** (`karo.js`): ballistic drops, and a wave equation on a 100 x 100 grid in which each landing drop makes a ring that reflects from the rim. Fixed 1/60 s step, so the waves do not depend on the frame rate.
- Fixed: the ripple texture did not tile in one direction and drew straight lines on all water.
- Flight at 14 m over the centre, Ultra: WebGPU median 15.7 ms, p99 41.9 ms, worst 331 ms; WebGL median 13.4 ms, p99 35.4 ms, worst 174 ms. The worst frame falls on first arrival in a district; its cause has not been isolated.

### Furniture and rooms check (after the additions)

A geometric check splits every mesh of a building into its separate solids and lists those that cross a wall by more than 2 cm. It was run on the fire station, the theatre, the science island, the basilica and Soboras; nine other landmarks were scanned with a coarser limit of 8 cm.

During these checks the headless WebGPU browser lost its device twice (D3D12 out of memory while creating a pipeline) with about 27 GB of memory still free; the cause is not known. The page itself then continues on WebGL. It did not happen in the three later WebGPU runs.

- **Fire station:** the yard range behind the bend ran into the corridors, which left a window hanging in the first-floor corridor and its roof and two chimneys inside the second floor. The range, its roof and the chimneys now stop at the rooms. Benches, lockers, the workbench, the kitchen and four ceiling lamps follow the wall they stand at. Two rear windows moved clear of the garage columns. The west wall of the wing is blind, because the neighbouring house touches it. Nineteen lockers instead of twenty-two.
- **Theatre:** a missing piece of corridor wall by the stage boxes was added on both sides and floors, the stage boxes are shallower, and the corner sofa stands clear of the wall.
- **Basilica, science island, Soboras:** no furniture in the walls. Soboras was not changed.

## Karaliaus Mindaugo prospektas, the Nemunas and the island

- **Modules:** `prospektas.js` (levels, slope, path, passages, river banks), `prospektas_build.js` (road, markings, slope, wall), `prospektas_items.js` (signs, signals, gantries, lamps, stops, S. Daukantas bridge), `magnum.js` (Magnum, Arka, Sqveras, Circle K, Akropolis with its car park over the avenue). Lanes, bays, crossings, signals, stairs and trees come from OpenStreetMap through `prospektas.json`.
- **Level:** the avenue is one plane at 29.6 to 31.5 m, with a dip to 26.6 m below the M. K. Čiurlionis bridge. A straight slope leads to the walking and cycling path, which runs 3.3 km on a wall 3 m above the water (1.3 m at the east end).
- **River valley:** the elevation data sank the river about 6 m too deep, which made the embankment too high and steep. `valleyLift` in `boot.js` draws all ground below 26.5 m closer to that level (factor 0.4), city-wide. The Nemunas now lies at 20.4 to 21.6 m along the avenue. H. ir O. Minkovskių g. moved from 16.0 to 22.3 m with it, so the Aleksotas stair tower is shorter; its design is unchanged.
- **Water surface:** the drawn surface used to climb the embankment (up to 31 m) and had a 3.5 m hump by Akropolis. It now keeps the river level on the banks. No vertex along the avenue lies outside 20.2 to 21.75 m.
- **Nemunas island:** level with the water at the western tip, rising to a steep bank about 5 m high from the S. Daukantas bridge to Akropolis (`mpShore`). The shape follows photographs, not a survey.
- **Restored:** lawn cuts of several landmarks had been dropped by a later patch in `build_city.js`; grass no longer grows on their paving.
- **Approximate:** facades and storey heights of Magnum and Akropolis, positions of signs that no photo shows.
- **Checks:** walking test of the path, road, eight stairs, four passages and the S. Daukantas bridge; four automated tests; views on WebGL and WebGPU. WebGPU at three places on the avenue: 78 to 129 frames per second. The headless WebGPU browser lost its device twice more (D3D12 out of memory) and ran cleanly after a restart; the cause is still not known.

## The railway bridge by the station

- **Module:** `railway.js`. Axis, both tracks and the approach tracks come from OpenStreetMap; the two generic bridges on that line are switched off.
- **Bridge:** 349 m, rail level 31.6 m. Two beams over Juozapavičiaus pr., two lattice trusses of 76 m, two taller trusses of 67 m, one beam over the street in Freda. Published figures are 360 m and eight spans; seven spans are modelled, because photographs and the map did not show where the eighth is. Heights, pier size and member sizes were estimated from photographs.
- **Piers:** battered concrete along the current with an ice-breaking slope upstream; tussocks at the foot of two; they make wakes.
- **Access:** both footways and the tracks can be walked. The two stairs (median of Juozapavičiaus pr., Freda bank) are invented so that the bridge can be reached; the real footways are closed.
- **Ground:** embankments behind both abutments; the street in Freda dips to 25.8 m under its span to get headroom.
- **Tracks:** ballast, sleepers and rails near the bridge; everywhere else in the city the gravel strips now show sleepers and flat rails.
- **Riverside path:** its east end had a 1.9 m drop to the old footpath, which lay on the water. The ground was raised and the path runs on level.
- **Fixed, city-wide:** road cuttings were kept for 90 tiles and the oldest, that is the nearest, were dropped first. A few seconds after arrival the walking height no longer matched the drawn ground. Now the farthest tile is dropped (`carve.js`).
- **Checks:** walking test (stairs, footways, tracks, four streets below, riverside path, avenue and its stairs), four automated tests, views on WebGL and WebGPU. WebGPU at three places by the bridge: 139 to 204 frames per second at 1280 x 800, without a frame limit. One WebGPU start right after launching the test browser fell back to WebGL; later starts did not.

## Tunelio g. and Dainų slėnis (2026-12-23)

- **Heights.** The official Lithuanian contour lines (INSPIRE EL.ContourLine, inspire-geoportal.lt) replace the satellite heights around the street and the valley. `tools/patch_tunelio.js` rebuilds that part of `city/terrain.png` (backup: `tools/data/dem/terrain-before-tunelio.png`); nothing changes outside x 2900 to 4640, z -820 to 1160. `tools/make_tunelio.js` writes the street profile to `city/src/tunelio.json`.
- **Street** (`src/tunelio.js`, `src/tunelio_items.js`): 1.9 km, two carriageways, level across, steepest 5.5 %. Markings, kerbs, red cycle path, guard rail, lamps, trolley wires, signals, bus shelters, filling station canopy, footbridge at 44.4 to 45.3 m, car park by Radvilėnų pl. The pavement is narrowed beside two mapped houses that stand on its line.
- **Valley** (`src/dainu.js` terrain and collisions, `src/dainu_build.js` stands, `src/dainu_items.js` the rest): 54-row stand, 23-row choir stand, control booth, tree pockets, long stairs, arena, sculpture "Suktinis", service house, niche, cairn, lamps, entrance walk and car park. Ground level 52.2 m, top of the stand about 69 m.
- **Finer ground:** ground cells inside `GFINE` are split 4 x 4 (2.1 m), because the usual 8.3 m cells cannot follow the terraces.
- **Estimated, not surveyed:** row counts and sizes were read from photographs, contours and OpenStreetMap; the sculpture is simplified; positions of flower boxes, bins and some trees are approximate.
- **Checks:** walking test over the stairs, stands, booth, walk, car park, pavements and footbridge; four automated tests; day views on both engines, night views on WebGL only. Frames per second in the valley: WebGL 137 to 210, WebGPU 135 to 199 (RTX 4090, 1280 x 800, before the last small changes).
- **WebGPU device loss:** the headless test browser again lost its device (D3D12 out of memory while creating a pipeline) with about 14 GB of video memory free. After its own shader cache was deleted it ran cleanly in all later runs. That points to the cache, but does not prove it.

## Railway station, M. K. Čiurlionio g. and K. Baršausko g. (2026-12-23)

- **Streets** (`src/avenue.js`, `src/ciurlionio.js`, data from `tools/make_ciurlionio.js`): M. K. Čiurlionio g. from the bridge to Tunelio g. (about 630 m), the first part of Vytauto pr., K. Baršausko g. from Tunelio g. to VI forto žiedas, and the ring. One smooth height per street. The three streets share the end stations of Tunelio g.; the height difference at the join is 6 mm. Markings, arrows, signs, signals, lamps, trolley wires, stops.
- **Station** (`src/stotis.js` heights and collisions, `src/stotis_build.js` house and rooms, `src/stotis_yard.js` yard): transparent windows, great hall, vestibule, ticket wing, waiting room with café, end rooms. All of these are walkable.
- **Passage:** under Čiurlionio g. and under the tracks, with stairs to the forecourt, the platforms and two exits towards the city.
- **Trains (standing):** electric trains of 3 and 2 cars, a single railcar, a locomotive with 5 coaches, a locomotive with 12 freight wagons, and 4 wagons on their own.
- **Built in slices:** the station first stopped the picture for about 1 s. Its construction now runs a few milliseconds per frame, and so does the Musical Theatre's, which had the same pause. Longest pause measured on WebGL after the first second of a jump to the station: 0.16 s. The theatre hall: 0.30 s. For the first seconds after arrival parts of either building, collisions included, are not there yet; a visit from the menu is moved into place again when the work ends.
- **Lower cost of textures:** the speckle of the station's stone textures has 45 % of the first number of dots, each larger; the ballast has 5000 stones instead of 9000.
- **Underfoot:** a hidden 0.33 m drop beside the paving edges is passed over level (`avLip`).
- **Estimated:** wing rooms, passage and stair sizes, signs that no photograph shows, which train stands on which track, neighbouring facades. Two of the supplied hall photographs show Vilnius and one another station; they were used for style only.
- **Checks:** walking test (steps, doors, hall, wings, platforms, passage, city exits) and test along and across the streets; four automated tests; day views on both engines, night views of the station on WebGPU only. Frames per second at four places by the station, 1280 x 800: WebGPU 135 to 147; WebGL 103 to 157, measured before the slicing.

## Flags (2026-12-23)

- Every outdoor flag now moves, with one wind for all of them (`waveTownFlags` in `src/landmarks.js`). Before, the station's five flags moved only near the town hall, the fire station's two were rigid, and all others stopped beyond 420 m. They now move up to 1600 m from the viewer, in fewer steps when far away.
- Free-standing flags turn with the wind direction; flags on a wall or a slanting pole keep to their open side.
- The banner inside the Soboras stays still: it hangs indoors, and that model must not be changed.
- **Checks:** all flags found in the scene moved on WebGL and WebGPU; no free-standing flag reaches a wall or tree in the wind of any season.

## S. Daukantas footbridge (2026-12-23)

- **Model** (`src/daukanto.js`, replaces the simple bridge in `src/prospektas_items.js`): deck 157 m long, crest 38.1 m; pylon 23.2 m above the deck with granite band, "1988" medallion and emblem; arch of three steel tubes with ball; 16 stay cables in pairs, with light strings under the upper ones; railings, zigzag lamps, petunia bowls and troughs (spring and summer only); fluted piers; great granite stairs of 5 x 6 steps with ramps; two side stairs of 2 x 18 steps, each with new paving to the pavement.
- **Textures:** concrete, shuttered concrete, deck slabs and three granites, painted at about 5 mm per pixel with relief and gloss. Night: lamps, light strings, lit emblem, faint light on the pylon.
- **Position** from OpenStreetMap. **Estimated from photographs:** all heights, pylon and pier sizes, step counts, lamp spacing, the piers' positions, the shape of the emblem.
- **Removed:** a leftover mapped platform (13 x 3.5 m) that cut through the side stairs.
- **Built in slices**, longest single step about 0.18 s. The first jump to the bridge right after loading still has several longer pauses while the city around it is built (0.2 to 0.4 s in most runs, 0.84 s once).
- **Checks:** walking test over the deck in three lines, great stairs, ramps, narrow steps and both side stairs: free, largest step 0.35 m; railings, legs, arch and stair sides stop the walker. Four automated tests. Day views on both engines, night views on WebGL only. WebGPU at six places, 1280 x 800: 48 to 105 frames per second; the bridge itself costs about 12 of 75 seen from the air.
- **WebGPU device loss, more evidence:** in a series of starts the device was lost with "out of memory" while a pipeline was created, with 15 GB of video memory and over 30 GB of system memory free. It also happened with the version before this bridge, with this bridge left out, with an empty browser profile and in a second browser. Each shader compiled without error on its own. The later starts, in which the pipelines took about 9 s to compile, all ran cleanly; the lost ones were quick. That points to the shader cache of Windows or the driver; it is not proven. The game switches to WebGL by itself when it happens.

## BMW 5 (G30, 2020) – detailed model with suspension physics

Files: `src/bmw5_shape.js` (surfaces and parts), `src/bmw5_phys.js` (vehicle dynamics, no graphics), `src/bmw5.js` (materials, levels of detail, placement), `test-bmw5.cjs` (numbers of the dynamics).

- **Where:** the showpiece stands in the Song Valley car park (menu: "BMW 5 serija (2020)" and seven more views). Elsewhere the model replaces about 40 % of the parked BMW 3, BMW 5 Touring, Mercedes E and Škoda Superb (until the Audi and Toyota release it was, by a wrong index, the Honda Civic instead of the Superb); the other cars keep their places.
- **Shape:** published size 4963 × 1868 × 1479 mm, wheelbase 2975 mm. Side outline, windows, door gaps and lines were measured in the user's side photograph; front and rear details were judged from the other photographs. Widths across the car, the cabin and everything under the skin are estimates. Openings are cut out of smooth surfaces, normals come from the surface.
- **Levels:** up to 5 cars within 17 m in full (about 180 000 triangles with wheels), to 62 m a simpler copy of the same surfaces (about 51 000), farther the plain model. Built in slices, longest slice 27–85 ms, once per session. If building fails, the plain model stays and the game goes on.
- **Physics:** rigid body, four sprung wheels with their own mass, springs, separate bump and rebound damping, anti-roll bars, bump stops, tyres with combined slip that also hold on a slope, engine, 8 gears, brakes with ABS, steering, 600 steps a second; a still car sleeps. Masses, spring, damper and tyre rates are typical for the class, **not BMW data**.
- **Used today:** cars stand; walking into one rocks it; the "pakaba" view shows the skin transparent and presses the corners and drops the car from 11 cm. **Nothing drives yet.** For driving: `b5Sim(height).place(...)`, then set `in.throttle, in.brake, in.steer (−1…1, + is right), in.hand, in.gear` and call `step(dt)`; missing are controls, a camera, collisions with walls and other cars, and `height()` for all roads.
- **Numbers** (`node test-bmw5.cjs`): 0–100 km/h 7.8 s, 100–0 in 41 m, 239 km/h, 0.94 g sideways, 3.7° roll, body bounce 1.43 Hz, no creep on a 12 % slope.
- **Reflections:** car paint mirrors its own surroundings map (sky of the hour, a line of trees and houses), not the real street.
- **Colours:** every parked BMW (all five models) is black, white, silver, grey, blue or dark red, chosen evenly from its position, so a car keeps its colour when its area loads again. The showpiece stays dark blue as in the photographs. (`B5_PAINT`, `carPaint` in `src/bmw5.js`)

## Audi A6 (C7, 2018), Toyota RAV4 (2020) and Lithuanian number plates

Files: `src/cars5_shape.js` (builder shared by the new cars), `src/cars5_models.js` (measurements, front, rear and side of each), `src/bmw5.js` (now a list of detailed models, `DCM`), `src/regplates.js` (plates).

- **Models:** Audi A6 Avant S line, Audi A6 allroad quattro, Toyota RAV4 with the Adventure front. Published sizes: Avant 4943 x 1874 x 1461 mm, allroad 4940 x 1898 x 1497 mm, RAV4 4600 x 1855 x 1685 mm. Side outline, windows, door gaps, lamps and grilles were measured in or judged from the user's photographs. **Estimates:** widths across the car, cabins (one dashboard design, shared by the three, not the real one), everything under the skin.
- **Where:** showpieces in the Song Valley car park (menu: eight views each). Every parked Audi A6 is now one of the two (half each), every parked RAV4 the new one; they also take about half of the places of the A4 Avant and 35 % of Tiguan, GLC, Q5, Kuga and CR-V.
- **Colours:** Audi black, white, silver, grey, dark brown, dark blue, dark red; RAV4 grey-green, white, blue, silver, grey, army green, black, dark red, some with a roof in a second colour.
- **Levels:** at most 5 full cars of all detailed models together within 17 m (about 175 000 to 185 000 triangles), a simpler copy to 62 m (about 52 000 to 56 000), then the plain model. About 38 MB of geometry a model. Longest build slices 23 to 33 ms, once per model.
- **Physics:** same solver as the BMW with its own masses, springs, dampers, gears and share of drive to the front wheels; typical for the class, **not makers' data**. `node test-bmw5.cjs` checks all four cars. The test found the RAV4 stuck in second gear (shift speed equal to the rev limit); corrected. Nothing drives yet.
- **Plates:** 520 x 112 mm, EU strip with LT, three letters (no Q, W, X), sticker, three digits 001 to 999. The number comes from the car's position, so it stays the same when the area loads again; two cars could in theory share one, none of 102 checked did. Drawn front and rear for the 150 nearest cars of all models, in one draw call. Font: Arial Narrow, not the official one.
- **Cars sunk in the road, corrected:** along ordinary streets the asphalt is drawn 13 to 16 cm above the computed road height and parked cars of every model stood that much too low. Measured after the correction: within 1 cm on streets, within 5.5 cm in some courtyards with paving.
- **Checks:** five automated tests; day views on both engines, night on WebGL; five full cars side by side at 1280 x 800: 113 frames per second on WebGL, 75 on WebGPU.
- **WebGPU device loss:** happened once in the test browser ("E_OUTOFMEMORY" while creating a pipeline). At that moment Windows had 1.5 GB of 73.9 GB commit memory left (WSL 25 GB, the long-running test browser 14 GB), although 32 GB of RAM and 6 GB of video memory were free. After restarting the test browser it ran cleanly. Exhausted commit memory explains this case; whether it explains the earlier ones was not measured then.

## Audi Q7 (4M, 2020) and the count of plain cars (2026-12-23)

Files: `src/cars5_q7.js` (measurements, front, rear, side, cabin and its screens), `src/cars5_shape.js` (one new wheel, cabins of their own), `src/bmw5.js` (list, colours, places).

- **Model:** Audi Q7 S line, published size 5063 x 1970 x 1741 mm, wheelbase 2995 mm. The camera of the user's front, front three-quarter and white rear photograph was worked out from wheels and number plate; the heights of roof, windows, bonnet, grille, lamps and handles were then read from the pictures and the model compared from the same viewpoints. There was no straight side photograph. **Estimates:** side outline between the measured points, widths across the car, the third row, everything under the skin.
- **Cabin after the photograph** (the first detailed car with its own): digital instruments, two screens, vents across the dashboard, aluminium band with light line, flat-bottomed wheel, selector, steel pedals, quilted seats with light stitching, seven seats. The screens show still pictures, in Lithuanian.
- **Where:** showpiece in the Song Valley car park (menu: eight views). Elsewhere it takes every Audi Q5, 45 % of BMW X5, Lexus RX and Porsche Cayenne and 30 % of Mercedes GLC. The cars on the roof of Akropolis now also use the detailed models; before they did not.
- **Colours:** dark red, black, white, silver, grey, dark blue, dark grey.
- **Physics:** same solver, values typical for the class, **not Audi data**. `node test-bmw5.cjs q7`: 0 to 100 km/h 6.7 s, 43 m to stop, 0.87 g, 4.1 degrees of roll. Nothing drives.

### How many plain cars are left

Counted by building all 6248 blocks of the map one after another in the browser (`window.__block(key)`, only with `?gpudebug=1`). At six places the result was compared with what the game loads while walking (860 cars in 50 blocks): same totals.

| | cars | share |
|---|---|---|
| All parked cars on the map | 58 249 | 100 % |
| Detailed models | 14 931 | 25.6 % |
| **Plain, not replaced** | **43 318** | 74.4 % |

Detailed: Q7 4848, RAV4 4397, BMW 520d 2974, A6 Avant 1374, A6 allroad 1338.

Plain: Fiat Tipo 1863, Opel Insignia 1861, Toyota Yaris 1857, VW Golf 1854, Lexus IS 1843, Porsche Boxster 1843, Porsche 911 1832, BMW Z4 1830, VW Passat 1825, Honda Civic 1811, Fiat 124 1810, Škoda Octavia 1801, Ford Focus 1787, Mercedes C 1783, Fiat 500 1767, Toyota Corolla 1764, Opel Astra 1762, Honda CR-V 1227, Ford Kuga 1211, VW Tiguan 1187, BMW 3 1126, BMW 5 Touring 1116, Mercedes E 1086, Škoda Superb 1056, Lexus RX 1021, Porsche Cayenne 986, BMW X5 930, Audi A4 882, Mercedes GLC 597. That is 29 models without a detailed version.

A detailed car is drawn in full only near the viewer; beyond 62 m, or when more than 40 of one model are near, it is a plain copy as well.

### Checks of the Q7

- Five automated tests passed; the dynamics test now covers five cars.
- Views on WebGL and WebGPU without errors. WebGL, 1280 x 800: 144 frames per second beside the car, 92 with five full cars. Longest build slice 40 to 43 ms, once.
- **Speed on WebGPU not measured properly:** 5 to 11 frames per second were read while another program held the graphics card at 100 % and 23.4 of 24 GB of its memory. That number says nothing about the game and must be repeated on a free card. Night was not looked at.
- The compared pictures and the count come from the same build that is published.

## VW Golf VII (2017) and Passat Variant B8 (2019), new count of plain cars (2026-12-23)

Files: `src/cars5_vw.js` (measurements, front, rear, side, shared cabin, screens), `src/bmw5.js` (list, colours, places), `src/boot.js` (menu). `src/bmw5_shape.js` got an optional height for a gap line, `src/cars5_shape.js` can now build a car without roof rails.

- **Models:** published sizes 4258 x 1799 x 1452 mm and 4773 x 1832 x 1477 mm. The user gave no photographs, so photographs on Wikimedia Commons were used for measuring only; none is in the project. The camera of six pictures was worked out from wheels and number plate (error 1 to 7 thousandths of the picture width); outline, windows, gaps, lamps and lines were read from them and the models compared from the same viewpoints.
- **Photographs:** "VW Golf 2.0 TDI Highline (VII, Facelift) – Frontansicht / Heckansicht, 8. Oktober 2017, Düsseldorf", "VW Golf R Seite", "2017 Volkswagen Golf 5dr (VII Mk7 5G) facelift front / rear (gold) 1", "VW Passat GTE Variant (side)", "VW Passat Variant 2.0 TDI 4Motion R-Line Edition (B8, Facelift) – f / h 16022020", "2019 Volkswagen Golf Match EVO TSi 1.5 Interior", "Passat B8 Cockpit", "Passat B8 Active Info Display".
- **Estimates:** widths across the car away from the measured points, wheels (one general twin-spoke design for both), the Passat bumpers (the photographs show the R-Line, the model has the chrome trim of the ordinary car), rear seats, everything under the skin.
- **Cabins:** Golf: two round instruments, vents in pairs, screen with two knobs, three heater dials, manual gear lever. Passat: digital instruments, vent slats across the whole dashboard, aluminium band, wide screen, automatic selector.
- **Where:** they take every VW Golf and Passat and 40 % of similar plain cars (Golf: Fiat Tipo, Ford Focus, Opel Astra, Honda Civic; Passat: Mercedes C Estate, Opel Insignia, Škoda Octavia). Showpieces stand in the Song Valley car park (menu: eight views each). To fit them, the showpieces of BMW, A6, allroad and Q7 moved by one place.
- **Colours:** Golf yellow, white, black, silver, grey, blue, red; Passat blue grey, black, white, silver, dark grey, dark blue, brown.
- **Physics:** values typical for the class, **not VW data**. `node test-bmw5.cjs golf` / `passat`: 0 to 100 km/h 8.8 s, about 41 m to stop. Nothing drives.

### How many plain cars are left now

Same method as above: all 6248 blocks built in the browser, 0 errors; six places compared with what the game loads while walking (861 cars), same totals.

| | cars | share | before Golf and Passat |
|---|---|---|---|
| All parked cars on the map | 58 252 | 100 % | 58 249 |
| Detailed models | 23 670 | 40.6 % | 14 931 |
| **Plain, not replaced** | **34 582** | 59.4 % | 43 318 |

Three cars more in all, because the showpieces moved. Detailed: Q7 4848, Golf 4759, RAV4 4397, Passat 3980, BMW 520d 2974, A6 Avant 1374, A6 allroad 1338.

Plain, 27 models: Toyota Yaris 1857, Porsche 718 Boxster 1844, Lexus IS 1843, Porsche 911 1832, BMW Z4 E89 1830, Fiat 124 Spider 1810, Fiat 500 1768, Toyota Corolla Touring Sports 1764, Honda CR-V 1227, Ford Kuga 1211, Volkswagen Tiguan II 1187, Opel Insignia Sports Tourer 1135, BMW 3 serija F30 1126, BMW 5 serija Touring G31 1116, Fiat Tipo 1109, Opel Astra K 1088, Škoda Octavia Combi 1088, Mercedes-Benz E klasė W213 1086, Mercedes-Benz C klasė Estate S205 1068, Honda Civic 1062, Ford Focus 1059, Škoda Superb 1056, Lexus RX 1021, Porsche Cayenne 986, BMW X5 G05 930, Audi A4 Avant B9 882, Mercedes-Benz GLC 597.

### Checks of the Golf and Passat

- `test-build`, `test-phase2`, `test-stream`, `test-architecture`, `test-bmw5` (all seven cars): passed.
- WebGL 2 and WebGPU: both cars built and drawn, only the known `THREE.Clock` notice, no failed builds. Menu pictures looked at: front and rear on both, night (21:30) on WebGL only.
- Speed in the car park, test browser, other programs using part of the GPU: WebGL 150 fps with five detailed cars near; WebGPU 98 fps with four near (Golf and Passat among them). Longest build slice 39 ms (WebGL) and 53 ms (WebGPU), once per model.
- Not checked: phones, other graphics cards.


## Toyota Yaris (XP130, 2017) and Corolla Touring Sports (E210, 2019), new count of plain cars (2026-12-23)

Request: "Yaris ir Corolla". No photographs were given, so both were measured in pictures from Wikimedia Commons, looked at in the browser and not copied into the project:

- Yaris: "Toyota Yaris 1.33 Dual VVT-i Trend (XP130) – Seitenansicht, 3. März 2013, Ratingen.jpg" (side, older front and rear), "2017 Toyota Yaris 1.5 facelift Front.jpg", "2017 Toyota Yaris 1.5 facelift Rear.jpg", "2017 Toyota Yaris Design Hybrid VVT-i 1.5.jpg", interior "Toyota Yaris Hybrid - wnętrze (MSP17).jpg".
- Corolla: "Toyota Corolla TouringSports 2.0 premium Colour 1J6 03.jpg" (side), "Toyota Corolla Touring Sports Hybrid (E210) IMG 2661.jpg", "… IMG 2662.jpg", "… IMG 3882.jpg", interior "2019 Toyota Corolla Hybrid Hatchback Interior.jpg".

Published sizes: 3945 x 1695 x 1510 mm, wheelbase 2510; 4650 x 1790 x 1435 mm, wheelbase 2700. The camera of each picture was worked out from wheels and equal points left and right; the points fit to 1–2 units of a picture 1280 wide, in the side picture of the Yaris to 5 (its roof read about 4 % too high and was brought to the published height).

Code: `src/cars5_toyota.js` (`DC_YARIS`, `DC_COROLLA`, dashboards `dcToyDash`, screens `dcToyScreen`). Seats, tunnel and doors come from the cabin in `src/cars5_vw.js`. Two new wheel kinds, `pair` and `vee`, in `src/cars5_shape.js`.

**Estimates, not measured:** widths across the car away from the photographed points, parts under the skin, mass, springs, dampers and engine curve (class-typical; the engine is a plain torque curve with a gearbox, not a model of the hybrid drive), sizes inside the cabin, seats (shared shape with the VW cars), the dark triangle ahead of the front door of the Yaris (made as part of the window). Tyre writing is the same as on the other cars and does not give the real size.

**In the town:** every Yaris and Corolla is now detailed, and also half of the Fiat 500 and 30 % of the Honda Civic (Yaris), 40 % of the Lexus IS and of the Škoda Octavia and 30 % of the Audi A4 (Corolla). Seven colours each. Show cars stand in the first and the last bay of the car park at Dainų slėnis; the side view of the RAV4 now looks from the other side, because the Corolla stands where its camera was. Menu: eight views for each car.

| | cars | share | before |
|---|---|---|---|
| All parked cars on the map | 58 250 | 100 % | 58 252 |
| Detailed models | 30 653 | 52.6 % | 23 670 |
| **Plain, not replaced** | **27 597** | 47.4 % | 34 582 |

All 6248 blocks were built in the browser, 0 errors; six places compared with what the game loads while walking (863 cars), same totals. Two cars fewer in all, because the show cars need free bays beside them. Detailed: Q7 4848, Golf 4758, RAV4 4397, Passat 3980, Corolla 3699, Yaris 3285, BMW 520d 2974, A6 Avant 1374, A6 allroad 1338.

Plain, 25 models: Porsche 718 Boxster 1843, Porsche 911 1832, BMW Z4 E89 1830, Fiat 124 Spider 1810, Honda CR-V 1227, Ford Kuga 1211, Volkswagen Tiguan II 1187, Opel Insignia Sports Tourer 1135, Lexus IS 1132, BMW 3 serija F30 1126, BMW 5 serija Touring G31 1116, Fiat Tipo 1108, Opel Astra K 1088, Mercedes-Benz E klasė W213 1086, Mercedes-Benz C klasė Estate S205 1068, Ford Focus 1059, Škoda Superb 1056, Lexus RX 1021, Porsche Cayenne 986, BMW X5 G05 930, Fiat 500 884, Mercedes-Benz GLC 597, Honda Civic 518, Škoda Octavia Combi 411, Audi A4 Avant B9 336.

### Checks of the Yaris and Corolla

- `test-build`, `test-phase2`, `test-stream`, `test-architecture`, `test-bmw5` (all nine cars): passed.
- WebGL 2 and WebGPU: both cars built and drawn, only the known `THREE.Clock` notice, no failed builds. Menu pictures looked at: all eight views of the Yaris and seven of the Corolla (not the suspension view) on WebGL, front and rear on WebGPU, night (21:30) on WebGL only.
- Speed in the car park with five detailed cars near, test browser, while other programs also used the GPU: WebGL about 103 fps, WebGPU about 80 fps. Longest build slice 34 ms (WebGL) and 55 ms (WebGPU).
- Not checked: phones, other graphics cards.


## Mercedes-Benz C-Class Estate (S205, 2019) and E-Class (W213, 2021), new count of plain cars (2026-12-23)

Request: "Mercedes C ir E". No photographs were given; both were measured in pictures from Wikimedia Commons, looked at in the browser and not copied into the project: "2019 Mercedes-Benz C220 AMG Line Premium Diesel Estate 2.0 Front.jpg", "Mercedes-Benz C220d STATIONWAGON AVANTGARDE (S205).jpg", "Mercedes-Benz C 200 STATION WAGON Laureus Edition (S205) interior.jpg"; "2021 Mercedes-Benz E 200 front.jpg", "2021 Mercedes-Benz E 200 rear.jpg", "2022 Mercedes-Benz E350 white side.jpg", "Mercedes-Benz E 200 Sports (W213) interior.jpg".

Sizes: C 4702 x 1810 x 1457 mm; E 4935 x 1852 x 1460 mm (the height and the wheelbase of the E, 2939, were not confirmed by a second source).

Code: `src/cars5_merc.js`. Shared code changed in `src/cars5_shape.js` (wheels `amg` and `duo`, corner of the rear glass) and `src/cars5_vw.js`.

**Estimates, not measured:** widths across the car away from the photographed points, parts under the skin, mass, springs, dampers and engine curve, sizes inside the cabin. The corner of the rear glass of the E is closed with a small raised patch that reads as a seam.

| | cars | share | before |
|---|---|---|---|
| All parked cars on the map | 58 271 | 100 % | 58 250 |
| Detailed models | 35 883 | 61.6 % | 30 653 |
| **Plain, not replaced** | **22 388** | 38.4 % | 27 597 |

All 6248 blocks were built in the browser, 0 errors. Detailed: Audi Q7 S line (4M, 2020) 4847, Volkswagen Golf VII (2017) 4761, Toyota RAV4 (2020) 4396, Toyota Corolla Touring Sports (E210, 2019) 3702, Mercedes-Benz E klasė (W213, 2021) 3565, Toyota Yaris (XP130, 2017) 3286, Volkswagen Passat Variant B8 (2019) 3267, Mercedes-Benz C klasė Estate (S205, 2019) 3094, BMW 520d (G30, 2020) 2251, Audi A6 Avant (C7, 2018) 1376, Audi A6 allroad quattro (C7, 2018) 1338.

Plain, 23 models: Porsche 718 Boxster 1843, Porsche 911 1833, BMW Z4 E89 1830, Fiat 124 Spider 1811, Honda CR-V 1227, Ford Kuga 1212, Volkswagen Tiguan II 1186, Fiat Tipo 1108, Opel Astra K 1089, Ford Focus 1059, Lexus RX 1021, Porsche Cayenne 986, BMW X5 G05 930, Fiat 500 885, Mercedes-Benz GLC 598, BMW 5 serija Touring G31 567, BMW 3 serija F30 558, Škoda Superb 520, Honda Civic 519, Lexus IS 483, Škoda Octavia Combi 411, Opel Insignia Sports Tourer 376, Audi A4 Avant B9 336.

## BLC business centre, the Mamma bar and terrace, car deck, garage, sloping road (2026-12-23)

Request: the BLC building with interior, the Mamma Kitchen Stories bar on the ground floor with its terrace, parking, the slope on the War Museum side and the entrance of the underground car park; 18 photographs.

Sources: outline of the glass cube (70 x 33.5 m) and of the grey wing (57 x 7.7 m), the deck and the roads from OpenStreetMap; everything visible from the 18 photographs; address and architects from the web (K. Donelaičio g. 62 / V. Putvinskio g. 53; J. Audėjaitis, R. Giedraitis).

Code: `src/blc.js` (levels, floors, collisions, ground, views), `src/blc_build.js` (facades, wing, deck, roads, roof), `src/blc_rooms.js` (garage, courts, offices, bar, terrace). The simplified cube in `src/vienybe.js` was removed.

Built: five storeys, all walkable by two staircases; the court with black rails, paintings, green wall and blue sofas; the long court with glass rails and green meeting rooms; offices; garage with an entrance under the deck; deck with bays; steps from V. Putvinskio g.; bar and terrace. Eighteen views in the menu.

**Estimates, not measured:** the plan inside (which court lies where, stairs, office rooms, size of the garage and its link to the hall), storey heights (3.6 m, ground floor 4.15 m), ground levels round the building (city terrain smoothed by hand), the paved yard between the museum and the road, the kitchen (not modelled), paintings (invented patterns), shops behind the south front other than the "Grožio akademija" sign. The lift does not move; the shop doors are closed.

Shared code changed: `kGrade` in `src/karo.js` now passes through `blGrade`; finer ground cells round the building (`GFINE` in `src/tunelio.js`); inside the site only the walls of `blc.js` stop the walker, because the mapped outline knows no floors.

### Checks of both

- `test-build`, `test-phase2`, `test-stream`, `test-architecture`, `test-bmw5` (all eleven cars): passed.
- WebGL 2 and WebGPU, day and 21:30: only the known `THREE.Clock` notice, no failed car builds. Pictures of the main BLC views looked at on both.
- Walked by script with the real keys on WebGL: main door, hall, both staircases to the fifth floor, bar to terrace, garage to hall, deck to the first floor, street steps, sloping road, offices and wing on the third floor.
- Speed, test browser: WebGL 51–92 fps, WebGPU 58–77 fps in seven BLC views; the building itself costs 0–4 fps of that in the three views compared. Longest build step 106 ms, once; the building is put together in small steps on arrival.
- Not checked: phones, other graphics cards.

## VW Tiguan II (2017) and Honda CR-V Hybrid (RW, 2019), new count of plain cars (2026-12-23)

Request: "Tiguan ir CR-V". No photographs were given; both were measured in pictures from Wikimedia Commons, looked at in the browser and not copied into the project: "VW Tiguan 2.0 TSI BlueMotion Technology 4MOTION Sound (II) – Frontansicht / Heckansicht, 24. Dezember 2017, Düsseldorf.jpg", "Volkswagen Tiguan II 2.0 TDI en Valencia.jpg", "Volkswagen TIGUAN TDI 4MOTION R-Line (LDA-5NDFGF) interior.jpg"; "Honda CR-V 2.0 i-MMD Hybrid Lifestyle (V) – f 02012021.jpg / h 02012021.jpg", "Honda CR-V BNU-7301 left side ... 20251206 night.jpg" (side view of the facelift), "2019 Honda CR-V SR Hybrid eCVT 2WD 2.0 Interior.jpg".

Sizes: Tiguan 4486 x 1839 mm, wheelbase 2681; CR-V 4600 x 1855 x 1679 mm, wheelbase 2663. The camera of each photograph was found from the wheels, the number plate and pairs of equal points on both sides; lamps, grilles, windows, door gaps and trim were then laid from the pictures on the surface of the model.

Code: `src/cars5_suv.js`. Shared code changed: `src/cars5_shape.js` (wheels `rib` and `fork`, height of the sun visors), `src/cars5_vw.js` (dashboards of the two cars, Honda badge on the wheel), `src/bmw5.js` (list, colours, choice of model). The places of the Ford Kuga are shared between RAV4, Tiguan and CR-V. Menu: 16 new views.

**Estimates, not measured:** widths across the car away from the photographed points, parts under the skin, mass distribution, springs, dampers and engine curve, sizes inside the cabin.

| | cars | share | before |
|---|---|---|---|
| All parked cars on the map | 58 270 | 100 % | 58 271 |
| Detailed models | 39 508 | 67.8 % | 35 883 |
| **Plain, not replaced** | **18 762** | 32.2 % | 22 388 |

All 6248 blocks were built in the browser, 0 errors. Detailed: Audi Q7 S line (4M, 2020) 4846, Volkswagen Golf VII (2017) 4761, Toyota RAV4 (2020) 4396, Toyota Corolla Touring Sports (E210, 2019) 3702, Mercedes-Benz E klasė (W213, 2021) 3565, Toyota Yaris (XP130, 2017) 3285, Volkswagen Passat Variant B8 (2019) 3267, Mercedes-Benz C klasė Estate (S205, 2019) 3094, BMW 520d (G30, 2020) 2251, Honda CR-V 1844, Volkswagen Tiguan II 1783, Audi A6 Avant (C7, 2018) 1376, Audi A6 allroad quattro (C7, 2018) 1338.

Plain, 20 models: Porsche 718 Boxster 1843, Porsche 911 1833, BMW Z4 E89 1830, Fiat 124 Spider 1811, Fiat Tipo 1108, Opel Astra K 1089, Ford Focus 1059, Lexus RX 1021, Porsche Cayenne 986, BMW X5 G05 930, Fiat 500 885, Mercedes-Benz GLC 598, BMW 5 serija Touring G31 567, BMW 3 serija F30 558, Škoda Superb 520, Honda Civic 519, Lexus IS 483, Škoda Octavia Combi 410, Opel Insignia Sports Tourer 376, Audi A4 Avant B9 336.

Checked on WebGL 2 and WebGPU by day, on WebGPU also at night: no console errors, no failed car.

## Laisvės alėja, the fountain and the Central Post Office (2026-12-23)

Requests: detailed avenue with Pieno centras, the fountain, the post office and the other known buildings, even surface, smooth joints with the side streets, the middle alley of limes, benches and small items; then "fountain strange jumps. fix this and make central post office walkable inside"; then "remove tree from the middle of daukantas bridge".

Sources, only looked at and not copied into the project: OpenStreetMap (outlines, trees, house numbers), the user's photographs (post office outside and inside, fountain, Pieno centras, alley), Wikimedia Commons category "Laisvės alėja", Google Maps street view 2021–2025. Length and width of the avenue: Lithuanian Wikipedia (1621 m, 24–27 m). Post office: English Wikipedia, VLE, kaunas2022.eu.

Code: `src/laisves.js` (frame of the avenue s, d; level, floors, zones), `laisves_build.js` (materials, wall tools), `laisves_houses.js` (fronts on both sides), `laisves_items.js` (paving, trees, benches, lamps, fountain, statues), `laisves_post.js` (post office outside, steps, collisions), `laisves_pastas.js` (post office inside). Menu: 14 places.

- **Surface:** one height across the whole width; measured difference across at most 5 cm between s −67 and 1190; joints with side streets 5–9 cm (were up to 26 cm).
- **Fountain:** the "jumps" had two causes: every drop pushed the water only down, so the wave gained energy and grew to metres; and the pulse of the jets moved drops already in the air. Now a drop adds no volume, waves are damped and limited to ±5 cm, and each drop keeps the speed it left with. Measured for 18 s with a forced 4 s stall: water moves 4.3 cm (WebGL) and 4.4 cm (WebGPU) in all.
- **Post office inside:** vestibule (two black columns, coffered ceiling, phone booths, plaque, patterned tile floor) and the two-storey public hall (piers, ornament, frieze of stamps, leaded windows, arms and clock, counters with queue numbers, long writing table, seats, racks). Entrance by the middle door. Walked by script with the real W key: street – steps – vestibule – hall and back; table, columns and counters stop the walker.
- **Light inside:** the interior uses an even light map in place of real indirect light, dimmer at night, plus one lamp in the vestibule and three in the hall.
- **Daukantas bridge:** no trees on the sett path behind the island end (30 m long, 5 m to each side).
- **Ambient occlusion (WebGL):** no longer shows through leaves in front of a wall; the blend compares depths first.

**Estimates, not measured:** heights of most houses and of their storeys, depths of bays and balconies, number of small details; houses under scaffolding in the street view (Nos. 88, 44) and the Merkurijus building site; every size inside the post office (taken from the photographs against doors and people-size objects: vestibule 11 x 9.9 m, hall nave 10.6 x 19 m, 8 m high); the pictures on the stamps and in the leaded windows, the text of the plaque (shown as lines), what is behind the counters. Roof of the rear wing is higher than in reality. Rooms behind the counters, side doors and upper floors are closed.

### Checks

- `test-build`, `test-phase2`, `test-stream`, `test-architecture`, `test-bmw5`: passed.
- WebGL 2 and WebGPU, day and night views of the avenue and of the post office: no console errors.
- WebGPU walk along the whole avenue at 25 m/s: median frame 11–14 ms, worst single frames 290, 243 and 181 ms while new blocks load.
- **Open:** WebGPU in the test browser lost the graphics device twice with "out of memory" while another browser held about 8 GB on the same card; not seen again in later runs. The game then switches to WebGL.
- Not checked: phones, other graphics cards. Speed inside the post office (WebGL 2, median / worst frame): vestibule 12.8 / 104 ms, hall 11.4 / 26 ms.

## Bridges to Nemuno sala and the observation wheel (2026-12-23)

Request: "sutvarkyk tiltus i Nemona sala ... padaryk švelnius perejimus ... pridek nemono saloje apžvalgos ratą padaryk kad jis sukturi lėtai".

Sources, only looked at: the user's 20 photographs, OpenStreetMap, Google Maps satellite and street view, ArchDaily ("Bridge & Plaza", KILD), reidasofficial.lt (two articles on the new bridges), Sky View Creation (45 m wheel), kaunasin.lt, lrt.lt.

Code: `src/salos_tiltai.js` (five bridges, plaza, ramps, walking), `src/ratas.js` (wheel). Both are built once in small steps and then only shown and hidden.

- Bridge decks meet the paths and streets on ramps laid on the terrain, without steps; walked by script with the real W key.
- The wheel is 45 m high and turns 1.2 degrees a second, one turn in 5 minutes.
- WebGPU, median / worst frame: wheel 8.6 / 394 ms (while it was being built), wheel square 9.4 / 25, plaza 11.0 / 38, Mickevičius bridge 12.0 / 192, Freda bridge 8.4 / 19.
- **Estimates:** heights of the island and ramps, deck levels. The Freda bridge was still under construction in the sources, so it follows the published pictures, not a finished bridge.

## Cathedral of the Annunciation and the old Resurrection church (2026-12-23)

Request: "create Kaunas Cathedral of Annunciation near bus station with detailed interior and exterior plan environment object make church walkable in add all details".

Sources, only looked at: the user's 17 photographs (outside), Wikimedia Commons categories of both churches, a 360-degree picture of the interior (panoramas.lt), kaunas2022.eu, OpenStreetMap, Google Maps satellite.

**The interior follows the real cathedral, not all of the user's pictures.** Some of the interior photographs looked like other churches: the green icon screen like the Holy Spirit church in Vilnius, the pews and baroque altars like the Kaunas arch-cathedral. The 360-degree picture and the Commons photograph show turquoise vaults, a black and gold icon screen and a chequered floor, so these were built.

Code: `src/apreiskimas.js` (frame, tools, materials, painted icons), `apreiskimas_out.js` (outside), `apreiskimas_in.js` (inside), `apreiskimas_kiemas.js` (old church, yard, fence, walking, streaming). The generic houses on both outlines are skipped near the player. Menu: 12 places.

- **Outside:** west front with keel gables and two towers with square bulbs, porch on four swelling columns with the painted text and the Annunciation, side porches, five drums with onion domes and gilded crosses with chains, three apses, cellar stair, gutters.
- **Inside:** four piers, groin vaults, open drum, three icon screens, icon cases, two crucifixes, candle stands, chandeliers, candle shop, porch hall, choir gallery with its stair.
- **Yard:** brick paving, flower beds, old graves, green fence with gates, lamps, benches, trees, parked cars. The old church is closed, as in the sources, so only its outside is made.
- **Walked by script with the real W key (WebGL 2):** in by the west, north and south doors, up to the choir and down, to the steps of the great altar, to the door of the old church.

| Frame time, ms (median / worst) | WebGPU | WebGL 2 |
|---|---|---|
| West front, while loading | 11.9 / 191 | 9.6 / 140 |
| Nave | 9.0 / 26 | 8.0 / 22 |
| Choir | 8.9 / 14 | 8.2 / 17 |
| Old church | 9.1 / 14 | 8.6 / 14 |
| From the air | 8.7 / 18 | 8.1 / 23 |

**Estimates, not measured:** all heights (top cross about 23 m) and all sizes inside, taken from photographs against the outline; the place and shape of the choir stair; the arrangement of the furniture; everything behind the icon screens. The space behind the screens cannot be entered. The icons are simplified drawings of my own, not copies of the real ones, and the figures are stylised. Some cars and trees stand where the aerial picture shows them only roughly.

Checks: the five test files passed; day views on both engines, night views on WebGPU; no console errors. Not checked: phones, other graphics cards.

## Driving the parked cars (src/drive.js)

- Every car that stands in the town can be driven. On foot beside a car: E (or the button) gets in; W gas, S brake and reverse, A D steering, Space hand brake, C driver's view or view from behind, R back to the last good place, E stops and gets out. F, the map's travel and the menu leave the car where it is.
- The dynamics are b5Sim (src/bmw5_phys.js) with each model's own figures; where a model has no detailed chassis, springs and size are scaled from the BMW 5, but engine, gearbox, weight, brakes and grip are its own (see "How every car model really drives"). The suspension travel now has a hard limit, so a jump of the ground cannot blow the sum up. The earlier common limit of 150 km/h is gone: each model reaches its own top speed.
- The wheels stand on the drawn paving: each block keeps the triangles of its road strips (drvLay) and the cells of its slabs. Checked against the meshes at 140 random points: nearly all within 2 cm, single points up to 13 cm; bare steep slopes, where the terrain mesh is coarse, up to 47 cm.
- Ten points of the hull are tested against buildings, fences, bollards, other cars, trees and water. A driven car leaves its block's list and stands in the list DRV, so it keeps its place when blocks are unloaded and is not put back to its old one.
- Detailed models: cabin view, turning and steering wheels, moving suspension. Other models: view over the bonnet; body and wheels are split from the same geometry while driving. The steering wheel in the cabin does not turn, there is no sound and no damage, and other traffic does not move.
- Headlights at night are two of the six moving street lights, so no light and no shader was added.
- Old faults found on the way and corrected: below Parodos kalno gatve the road is drawn up to 1.8 m above the ground, one walked under it (walkY); on the Vytautas the Great bridge above Karaliaus Mindaugo prospektas the ground was that of the street below, one fell 6.7 m.
- Benches in front of the cathedral no longer cut into the stone bowls and steps.
- Tried with keys, WebGL: 28 models entered from two sides, wall, tree, river edge, exit, unloading and return, flight, night, Parodos kalno gatve, the bridges Vytauto, Mickeviciaus and Karmelitu. WebGPU: entering, wall, the hill, the Vytautas bridge.
- Frame times on the hill at 55 km/h, NVIDIA RTX 4090, median / 95 % / worst: WebGL 11.2 / 17.8 / 252 ms, WebGPU 13.6 / 21.8 / 217 ms; the car itself 0.3 ms per frame. The worst frames are blocks being built.
- Not tested: phones (there are no touch controls for driving), other graphics cards.

## Vydūno alėja (src/vyduno.js, 2026-12-23)

Request: "make viduno street clear and plane, surface of the street should be equal, no parking is allowed … add traffic signs and road marking as in reality. do transitions in other streets smoothe. make detailed view as in reality".

Sources, only looked at: the user's six photographs (the corner of K. Petrausko g. from the air, two dash-camera views, the street in rain with a bus stop, the maple alley), OpenStreetMap (axis, side streets, stops, crossings, lamps, trees, `parking:both=no`), the article of Kaunas municipality on parking offences near the stadium, which names Vydūno al. Where the photographs and the map differ, the photographs were followed.

Code: `tools/make_vyduno.js` (in the project's root) writes `src/vyduno.json`: axis and one smooth height every 4 m, 1196 m, steepest part 0.81 %. `VydunoAvenue` extends `Avenue`; `VyThroat` is the surface of one junction. Menu: 5 places.

- **Street:** one carriageway from K. Petrausko g. to Radvilėnų pl., kerbs, pavements, lawn strip, the walk between the two rows of trees, 274 trees, 28 lamps, four bus stops with yellow zigzag lines, zebras.
- **Junctions:** both ends and four side streets (Minties Rato, Gėlių Rato twice, Eglių) have round kerbs and a surface that runs from the height of the avenue to that of the other street. Give-way lines and triangles, edge and centre lines, a signal with a stop line at K. Petrausko g.
- **Square at K. Petrausko g.:** paving, two lawns, bollards, lamps, benches, trees in the paving, the concrete monument.
- **Parking:** no car is placed on Vydūno al. and Gėlių Rato g.; no-parking signs stand along the street.
- **Edges:** the pavements ran above the ground and left dark ditches; a sloping grass shoulder closes them. Driveways end in a ramp of 3.2 m.

| Checked in WebGL 2 | Result |
|---|---|
| Street, five lines across, every 0.5 m: obstacles on the carriageway | 0 |
| The same: parked cars within 6.5 m of the axis | 0 |
| Steps between points 0.25 m apart, driving through K. Petrausko, Minties, both Gėlių Rato and Radvilėnų junctions | 0.5 to 2.1 cm |
| Driveways at 87, 232 and 1109 m, after the ramps | 2.0, 4.1 and 4.8 cm |
| Driveway at 478 m; Eglių g. (18 and 21 cm before: holes in the wheel height at the borders of the 256 m blocks, `drvH` now asks the neighbouring blocks too) | 4.0 cm (kerb); 1.3 cm |

**Estimates, not measured:** the exact places of signs outside the photographs are set by rule (before crossings, after junctions, at stops); widths of lanes and lawns, heights of kerbs, the size of the monument, the arrangement of the square's furniture. No open official aerial picture was found, so nothing was measured from one.

## How every car model really drives (src/carspec.js, 2026-12-23)

Request: "pritaikyk visiems automobilių modeliams realias vairavimo charakteristikas: greitis, valdomumas, stabilumas, momentinis greitis pagal tikras charakteristikas".

One version was chosen for each of the 35 models, the one its badge names where it has a badge. The car is not moved by a curve of speed: b5Sim computes engine, gearbox, tyres, weight transfer, air and springs 600 times a second, and the speed on the panel is the result.

First number published, second reached by the simulated car; "held" is a limit by the car's electronics. The stop is the simulated distance from 100 km/h.

| Model | Version | kW | Nm | Kerb kg | 0-100 km/h, s | Top, km/h | Stop, m |
|---|---|---|---|---|---|---|---|
| Volkswagen Golf VII (2017) | 2.0 TDI, DSG | 110 | 340 | 1375 | 8.6 / 8.6 | 214 / 214 | 34.8 |
| Volkswagen Passat Variant B8 (2019) | 2.0 TDI, DSG | 140 | 400 | 1581 | 7.9 / 7.9 | 232 / 232 | 35.5 |
| Volkswagen Tiguan II | 2.0 TDI 4MOTION, DSG | 110 | 340 | 1650 | 9.3 / 9.3 | 200 / 200 | 36.0 |
| Mercedes-Benz E klasė (W213, 2021) | E 200, 9G-TRONIC | 145 | 320 | 1625 | 7.5 / 7.5 | 240 / 240 | 34.5 |
| Mercedes-Benz C klasė Estate (S205, 2019) | C 220 d 4MATIC, 9G-TRONIC | 143 | 400 | 1645 | 7.4 / 7.4 | 228 / 228 | 35.0 |
| Mercedes-Benz GLC | GLC 220 d 4MATIC, 9G-TRONIC | 143 | 400 | 1760 | 7.9 / 7.9 | 215 / 215 | 36.0 |
| BMW 3 serija F30 | 320d, Steptronic | 140 | 400 | 1450 | 7.2 / 7.2 | 230 / 230 | 34.8 |
| BMW 5 serija Touring G31 | 520d, Steptronic | 140 | 400 | 1655 | 7.8 / 7.8 | 225 / 225 | 35.2 |
| BMW X5 G05 | xDrive30d, Steptronic | 195 | 620 | 2110 | 6.5 / 6.5 | 230 / 230 | 35.5 |
| BMW Z4 E89 | sDrive20i, Steptronic | 135 | 270 | 1470 | 6.9 / 6.9 | 232 / 232 | 34.0 |
| Audi A4 Avant B9 | 2.0 TDI, S tronic | 140 | 400 | 1530 | 7.9 / 7.9 | 231 / 231 | 34.5 |
| Audi A6 Avant (C7, 2018) | 2.0 TDI quattro, S tronic | 140 | 400 | 1785 | 7.9 / 7.9 | 224 / 224 | 35.0 |
| Audi Q5 | 2.0 TDI quattro, S tronic | 140 | 400 | 1770 | 7.9 / 7.9 | 218 / 218 | 35.5 |
| Fiat 500 | 1.2, 5 pavaros | 51 | 102 | 940 | 12.9 / 12.9 | 160 / 159 | 37.5 |
| Fiat Tipo | 1.4 T-Jet, 6 pavaros | 88 | 215 | 1275 | 9.6 / 9.6 | 200 / 200 | 36.5 |
| Fiat 124 Spider | 1.4 MultiAir, 6 pavaros | 103 | 240 | 1050 | 7.5 / 7.5 | 215 / 215 | 35.0 |
| Lexus RX | RX 300 AWD, 6 pavarų automatas | 175 | 350 | 1960 | 9.5 / 9.5 | 200 (held) / 200 | 37.5 |
| Lexus IS | IS 300h, hibridas | 164 | – | 1620 | 8.3 / 8.3 | 200 (held) / 200 | 35.5 |
| Toyota Corolla Touring Sports (E210, 2019) | 2.0 Hybrid, e-CVT | 135 | – | 1440 | 8.1 / 8.1 | 180 (held) / 181 | 36.0 |
| Toyota RAV4 (2020) | 2.0 AWD, Multidrive S | 129 | – | 1615 | 9.9 / 9.9 | 190 / 190 | 38.2 |
| Toyota Yaris (XP130, 2017) | 1.5 Hybrid, e-CVT | 74 | – | 1085 | 11.8 / 11.8 | 165 / 165 | 37.5 |
| Ford Focus | 1.0 EcoBoost, 6 pavaros | 92 | 170 | 1280 | 11 / 11.0 | 193 / 193 | 35.8 |
| Ford Kuga | 2.0 TDCi AWD, 6 pavaros | 110 | 370 | 1702 | 10.1 / 10.1 | 194 / 197 | 36.5 |
| Opel Astra K | 1.4 Turbo, 6 pavaros | 110 | 230 | 1278 | 8.5 / 8.5 | 215 / 215 | 35.5 |
| Opel Insignia Sports Tourer | 2.0 CDTI, 8 pavarų automatas | 125 | 400 | 1591 | 9.2 / 9.2 | 220 / 220 | 35.8 |
| Škoda Octavia Combi | 2.0 TDI, DSG | 110 | 320 | 1299 | 8.7 / 8.7 | 213 / 213 | 35.8 |
| Škoda Superb | 2.0 TDI, DSG | 140 | 400 | 1480 | 7.7 / 7.7 | 235 / 235 | 35.5 |
| Honda Civic | 1.5 VTEC Turbo, 6 pavaros | 134 | 240 | 1307 | 8.2 / 8.2 | 220 / 220 | 35.5 |
| Honda CR-V | 2.0 i-MMD AWD, hibridas | 135 | – | 1672 | 9.2 / 9.2 | 180 (held) / 180 | 37.0 |
| Porsche 911 | Carrera, PDK | 283 | 450 | 1505 | 4.2 / 4.2 | 293 / 293 | 31.3 |
| Porsche Cayenne | 3.0 V6, Tiptronic S | 250 | 450 | 1985 | 6.2 / 6.2 | 245 / 245 | 34.0 |
| Porsche 718 Boxster | 718 Boxster, PDK | 220 | 380 | 1365 | 4.9 / 4.9 | 275 / 275 | 32.5 |
| BMW 520d (G30, 2020) | 520d, Steptronic | 140 | 400 | 1560 | 7.5 / 7.5 | 235 / 235 | 34.8 |
| Audi A6 allroad (C7, 2018) | 3.0 TDI quattro, S tronic | 160 | 500 | 1890 | 7.1 / 7.1 | 231 / 231 | 35.5 |
| Audi Q7 (4M, 2020) | 50 TDI quattro, tiptronic | 210 | 600 | 2135 | 6.1 / 6.1 | 241 / 241 | 35.8 |

- **Published or catalogue figures:** power, torque and their engine speeds, driven wheels, kind of gearbox, 0-100 km/h, top speed, most kerb weights. Catalogues (mostly auto-data.net, some makers' sheets) often differ by some 0.1 s, a few km/h and up to about 100 kg; one value inside their range was taken. For some models no matching weight was found or another one was used (Yaris, Astra, Civic, Lexus RX, A6 Avant, Fiat 500).
- **Measured stops found:** Golf 34.8 m (TCS), Porsche 911 31.3 m (ADAC, open version), about 34 m for a BMW 520d, Mercedes E 220 d and Audi A6 (Auto Bild, not all the same versions), RAV4 over 38 m (ADAC, plug-in version). The other stops are set near the ADAC average of 36.4 m by class.
- **Usual for the class, not measured:** sideways grip, weight shares, most turning circles, steering ratios, height of the centre of mass, springs and dampers. Gear ratios are the maker's for the Porsche 911; the others are those usual for the gearbox, in part adjusted so that the top speed falls into the right gear.
- **Hybrids and CVT:** no steps; power at the wheels, limited pull from standstill.
- **Electronics:** ABS, traction control (less gas when driven wheels spin), stability control (brakes one wheel when the car turns more or less than steered), speed limiter. The steering lock follows from the turning circle; at speed it is limited by the grip of the model.

`node tools/tune_cars.cjs write` finds five numbers per model (drive that reaches the wheels, air drag, grip along and across, reaction to steering) until the whole car meets the figures. They also absorb what the model leaves out: for the Fiat 500 and the 911 slightly more than the engine's nominal power reaches the wheels (1.035 and 1.008), and for the Civic and Yaris the drag is about 1.3 times the value from cd and area.

Checks: `node test-bmw5.cjs [names or numbers]` drives all 35 models: 0-100 within 4 %, top speed 3 %, stop 5 %, sideways grip 6 %, plus standing, drop from 12 cm, bump, kerb, slope and a double lane change at 60, 70 and 80 km/h (no spin, no roll-over, side slip up to 2.9 degrees). 700 of 700 checks passed in about 8 s. The lane change uses a simple computed driver on a flat dry road; wet roads, trailers and loads are not modelled.

## Stop lights and collisions

**Stop lights** (`src/carlights.js`). Every model that can be driven has working stop lamps, a third stop lamp, tail lamps after dark and white reversing lamps. The light is a thin layer on the model's own lamp shapes; the four materials are shared and only change colour, so no light source is added. The brake pedal lights them; the hand brake alone does not. On four open or low cars (Z4, 124 Spider, 911, Boxster) the place of the third lamp is a guess.

**Collisions** (`src/carhit.js`). A parked car that is hit gets an impulse from the real kerb masses of both cars (`CSPEC`), at the point of contact, so it is pushed, turned, and slides on locked tyres until friction stops it; the driving car loses the same momentum. Struck cars hit each other, stop at walls and kerbs, keep their new place when their block is unloaded and loaded again, and can be entered and driven.

| Checked in the game (WebGL and WebGPU) | Result |
|---|---|
| 520d at 100 km/h into a Yaris, off centre | 56 km/h left; the Yaris leaves at 62 km/h, slides 12 m and turns 29° |
| 520d at 30 km/h into a Yaris | the Yaris moves 5.6 m |
| Fiat 500 at 60 km/h into a much heavier car | 16 km/h left; the heavy car moves 5.1 m |
| the same pair the other way round | 39 km/h left; the Fiat slides 20 m and turns 48° |
| 911 at 245 km/h | 116 km/h left; the struck car slides 144 m |
| slow push at 6–12 km/h | moves 1.0 m |
| entering the struck car, driving it away, coming back after 1.7 km | works; one car at the new place, none at the old one |

`node test-carhit.cjs`: 17 checks (momentum, energy, chain, wall, kerb, masses). Limits: bodies are not dented, and a struck car leans but never rolls over.


## Kovo 11-osios g. (src/kovo.js, 2026-12-23)

The whole street, about 2.3 km from VI forto žiedas to Savanorių pr., in three parts (`ka`, `kb`, `kc`) joined by Draugystės žiedas and the ring at V. Krėvės pr.

| File | What it holds |
|---|---|
| `src/kovo.js`, `src/kovo.json` (`tools/make_kovo.js`) | road, kerbs, cycle track, pavements, side streets, driveways, marking, signs, signals |
| `src/kovo_net.js`, `.json` (`tools/make_kovo_net.js`) | the four junctions at the ends of the parts |
| `src/kovo_items.js`, `.json` (`tools/make_kovo_items.js`) | trolleybus poles and wires, lamps, shelters, railings, benches, trees, bushes |
| `src/kovo_houses.js` | 33 apartment houses along the street |
| `src/girstutis.js` | the Girstutis centre, no. 26, with its forecourt, gallery and lobby |

- **Height:** one height across the whole width, from the terrain model of the city, smoothed along the street: 63.5 m in the south, 68.3 m at Draugystės žiedas, 71.0 m at V. Krėvės pr., 74.8 m at Savanorių pr. The steepest place outside the hollow is 1.6 %.
- **Hollow at Girstutis (2026-12-24):** from house no. 29 (68.0 m) the street goes gently down to the southern entrance of the Girstutis centre (64.1 m), 2.0 % at the steepest, and stays low towards the south. The levelling of the town (`tools/level_terrain.js`) had left only 2.2 m of this. Source: the satellite heights (68.7 and 64.5 m, with trees and roofs) and the end of the official 65 m contour line 49 m west of the street at s 625 (INSPIRE EL.ContourLine); the exact shape between them is a smooth curve, not a survey. `tools/patch_kovo.js` lowers the ground on both sides by the same amount up to 40 m from the street and by nothing beyond 240 m (479 cells of 20 m, at most 1.8 m; copy of the map before: `tools/data/dem/terrain-before-kovo.png`). The Girstutis centre moved down by 1.55 m with it and its gallery pavement follows the street. Measured along both lanes: at most 0.6 cm per 0.3 m, which is the slope itself.
- **Surfaces:** newly laid asphalt without patches (also on Vydūno al. now); a cycle track of asphalt and a pavement of paving stones side by side on the west; paving on the east; large slabs before Girstutis; yellow studded slabs at the crossings; kerbs dip at driveways.
- **Where it comes from:** course, lanes, crossings, signals, stops and side streets from OpenStreetMap; colours of the houses 112 and 114, the Girstutis building, poles, signs and marking from the user's photographs, which were only looked at.
- **Approximate:** widths of the pavements and of the verge, exact places of most signs, tree rows, benches and drains, the looks of all houses except 112 and 114, all heights and the back and the lobby of Girstutis. No drawings of the street's reconstruction were found on the internet.

| Measured in the game (2026-12-24) | Result |
|---|---|
| Largest height change between points 0.3 m apart along the lanes of `ka`, `kb`, `kc` | 0.3 cm; 1.3–1.4 cm where the parts begin |
| The same along the lanes of the two rings and at VI forto žiedas | up to 1.8 cm (V. Krėvės pr. from the west, where the old street lies higher) |
| Driveways | kerbs of 3–5 cm |
| Wheel tracks of the whole route both ways | no step over 4 cm, except the refuge island on Savanorių pr. that the test route cuts |
| Driven both ways through all junctions, in overlapping stretches (WebGL northwards, WebGPU southwards; 60 km/h on straights, about 25 in the rings) | no hits except with a car the test itself had left |
| Frame time along the southern part | WebGL 17.4 ms mean, 26.5 ms p95, 140 ms worst; WebGPU 19.3, 27.0, 80 |
| Frame time through Draugystės žiedas | WebGL 17.0 ms mean, 21.8 p95, 62 worst; WebGPU 18.4, 23.0, 73 |

Trade-off: building the surface of Draugystės žiedas takes about 45 ms in its heaviest block (aim was 15 ms), seen as single long frames when the block loads. West of the ring at V. Krėvės pr. the joining street slopes 6 %, because the old terrain there lies about 2 m higher. The trolleybus wires end about 60 m past Savanorių pr.

## Sixteen new detailed cars, few Porsches (2026-12-24)

Asked for: far fewer Porsches, Seat and Cupra in their place, then VW Sharan, Ford Kuga, Lexus RX and NX, BMW X5, X3, X6, Mercedes GLC, GLA, GLB, Volvo XC60 and XC90; model years 2010–2026; much detail and real figures. BMW Z4 and Fiat 124 Spider were made with them.

| Car | Size mm (wheelbase) | Version | 0–100 s | Top km/h | File |
|---|---|---|---|---|---|
| Seat Leon FR (2017) | 4282 × 1816 × 1444 (2636) | 2.0 TDI, 110 kW | 8.4 | 213 | `src/cars5_seat.js` |
| Cupra Formentor VZ (2021) | 4450 × 1839 × 1511 (2680) | 2.0 TSI 4Drive, 228 kW | 4.9 | 250 | same |
| VW Sharan (2016) | 4854 × 1904 × 1720 (2919) | 2.0 TDI, 110 kW | 10.3 | 198 | `src/cars5_van.js` |
| Ford Kuga (2017) | 4531 × 1838 × 1703 (2690) | 2.0 TDCi AWD, 110 kW | 10.9 | 190 | same |
| Lexus RX 450h (2016) | 4890 × 1895 × 1690 (2790) | hybrid, 230 kW | 7.7 | 200 | `src/cars5_lexus.js` |
| Lexus NX 300h (2018) | 4640 × 1845 × 1645 (2660) | hybrid, 145 kW | 9.2 | 180 | same |
| BMW Z4 sDrive20i (E89, 2012) | 4239 × 1790 × 1291 (2496) | 135 kW, roof open | 6.9 | 232 | `src/cars5_roadster.js` |
| Fiat 124 Spider (2016) | 4054 × 1740 × 1233 (2310) | 1.4, 103 kW, roof closed | 7.5 | 215 | same |
| BMW X5 (G05) | 4922 × 2004 × 1745 (2975) | xDrive30d, 195 kW | 6.5 | 230 | `src/cars5_bmwx.js` |
| BMW X3 (G01) | 4708 × 1891 × 1676 (2864) | xDrive20d, 140 kW | 8.0 | 213 | same |
| BMW X6 (G06) | 4935 × 2004 × 1696 (2975) | xDrive30d, 195 kW | 6.5 | 230 | same |
| Mercedes GLC (X253, 2020) | 4656 × 1890 × 1639 (2873) | 220 d 4MATIC | 7.9 | 215 | `src/cars5_mercx.js` |
| Mercedes GLA (H247, 2020) | 4410 × 1834 × 1611 (2729) | 200 d, 110 kW | 8.6 | 208 | same |
| Mercedes GLB (X247, 2020) | 4634 × 1834 × 1658 (2829) | 220 d 4MATIC, 140 kW | 7.6 | 217 | same |
| Volvo XC60 (2018) | 4688 × 1902 × 1658 (2865) | D4 AWD, 140 kW | 8.4 | 205 | `src/cars5_volvo.js` |
| Volvo XC90 (2015) | 4950 × 1923 × 1776 (2984) | D5 AWD, 165 kW | 7.8 | 220 | same |

- **Where:** all 16 stand in the car park of Tunelio g. (menu, eight views each) and are spread over the town. The start of that car park moved 13 m, because its first bays lay under a house.
- **How many (whole town, 58 204 parked cars):** 50 256 (86 %) are now of a detailed model, before 39 508 (68 %). Porsches 39, before 4 662. Leon 2 736, Formentor 2 690, Kuga 1 876, Sharan 1 273, RX 1 094, X5 940, GLC 798, NX 737, XC60 620, XC90 616, Z4 593, 124 538, GLB 525, GLA 477, X6 426, X3 415.
- **Published:** sizes, power, torque, weight, 0–100, top speed, most turning circles; braking of Formentor, GLB, GLC, GLA and XC90 from tests. **Estimated:** braking and grip of the others, frontal areas, steering ratios of most, springs and dampers, gear ratios of Formentor, X3, Kuga (six-speed VW box used for it) and partly X5/X6, front overhangs of Leon, X3, Sharan, Kuga, Z4 and 124, widths across the body between the photographs, cabins under the visible surfaces, paint colours. Sources disagree about the weight of XC60, X6 and Sharan and the height of the Kuga.
- **Memory:** `dcIndex` shares equal corners (26 → about 7 MB per car); `dcDrop` frees models that have no car within 180 m when more than 12 are built.
- **Glare:** the reflection of a low sun in clear coat could reach 60 000 and flooded the picture through the bloom, or left it black. Both engines now stop at 96 and drop invalid pixels (`src/render.js`, `src/gpu.js`); the sun itself looks the same.
- **Stop lamp of low cars:** the third lamp of the two roadsters sits at 0.9 m; `src/carlights.js` looks for it from 0.8 m on cars lower than 1.31 m.

### Checks

| Check | Result |
|---|---|
| All 16 in the menu, front (WebGPU) and rear (WebGL) | no warnings; no failed model |
| Every one driven on Vydūno al. (WebGL): in, 0–100, full stop, reverse, out | 0–100 within 0.2 s of the figure (the street slopes); reverse works |
| Stop, tail and reversing lamps at 21:30 | all 16 in WebGL; GLA, 124, Formentor also in WebGPU |
| Four crashes between new models at 16–60 km/h | both move, none turns over, all stay on the road surface |
| `test-bmw5` (45 models, 900 checks), `test-carhit`, `test-build`, `test-phase2`, `test-stream`, `test-architecture` | pass |

| Frames per second, before → now | WebGL | WebGPU |
|---|---|---|
| Tunelio car park full of new models | 108 → 61 | 111 → 57 |
| Vydūno al. | 113 → 189 | 165 → 163 |
| Centre | 73 → 109 | 103 → 88 |
| JavaScript memory after the tour, MB | 2 529 → 1 505 | 4 114 → 2 683 |

One run each, so differences of some tens of per cent are noise. Trade-off: beside many detailed cars the picture is slower than beside plain ones, but stays at about 60. Known limits: the plainer version seen from 17 m has 54–67 thousand triangles (aim 45), a few hairlines show on it close up; tyre walls of all cars read 245/40 R19.

### Sources

Seat/Cupra: auto-data.net (Leon 27056, 36478; Formentor 41174), km77.com, autozeitung.de (Formentor VZ test), auto-motor-und-sport.de (Formentor). Sharan: auto-data.net 38846, topgear.com. Kuga: auto-data.net 25773, ultimatespecs.com 107748, carsguide.com.au, parkers.co.uk. Lexus: media.lexus.co.uk technical sheets, auto-data.net 32700, carsales.com.au, ultimatespecs.com 74254. BMW: auto-data.net 33266, 29859, 37407, 21257, newsroom.bmwgroup.com, ultimatespecs.com 117958. Fiat: auto-data.net 22709. Mercedes: auto-data.net 36838, 39076, 37270, adac.de, auto-motor-und-sport.de and autozeitung.de tests, gearboxlist.com. Volvo: auto-data.net 36234, 21061, ultimatespecs.com 109546, Volvo technical sheet XC90 2015, auto-motor-und-sport.de.

Photographs on Wikimedia Commons were only looked at and measured, none is in the project; the main ones: "Moscow, SEAT Leon FR Mk3 red, Aug 2025 05", "Cupra Formentor Front-/Heckansicht", "Cupra Formentor, PIA(1)", "VW Sharan 2.0 TDI IQ.Drive (II, Facelift)", "2017 Ford Kuga Titanium TDCi 2.0 Front/Rear", "LEXUS RX450h 2016 JAPAN", "Lexus NX 300h Supreme AYZ10 FL", "BMW X5 (G05) China (31)/(32)", "BMW X3 (G01) China (79)/(80)", "BMW G06 IMG 3715/3716", "BMW Z4 E89 interior", "2011 BMW Z4 23i sDrive M Sport", "Fiat 124 Spider (side)/(front)/(rear)", "Mercedes-Benz GLC 220d 4MATIC (X253)", "Mercedes-Benz GLA 200d 4MATIC (H247)", "Mercedes-Benz GLB 200d (X247)", "2017 Volvo XC60 Momentum T5 AWD", "2018 Volvo XC90 T8 Inscription", "Volvo XC90 II, August 2014".

## Aleksotas (Vytautas the Great) bridge: smooth deck under the wheels (2026-12-24)

- **Cause.** The driving height of a bridge came from 4 m pieces with rounded ends; neighbouring pieces overlapped and the higher one won, so the falling half of the deck was a staircase (steps from 1 cm in mid-span to about 10 cm at Veiverių g.).
- **Bridge.** `vytBridgeFloor` (`src/bridge.js`) returns the drawn deck itself: carriageway, pavements and the asphalt and pavement corners towards Veiverių g. `groundAt` asks it first.
- **Other bridges.** `deckAt` uses the piece one stands over; rounded ends count only where there is no piece.
- **Side streets.** `Strip.add` (`src/streets.js`) puts a section exactly at the edge of a more important carriageway, so a side street or path no longer lifts a ridge into it (there was one of up to 1 m at the kerb of Veiverių g., x 131 z 525). Applies to the whole city.
- **Town end.** The deck comes down 30 cm over its last 14 m (it ended in a 35 cm step), and wheels no longer sink through its last metres.
- **Measured (WebGL).** Lanes 3 m either side of the middle line, every 0.3 m: from the bridge to Veiverių g. both ways at most 4.4 cm per 0.3 m, which is the slope of the street, and no sudden change over 2 cm. Eight other bridges: at most 2.9 cm per 0.5 m.
- **Driven.** Seat Leon at 55 km/h: town to Veiverių g. and back, no jolt on the deck; the turn west also in WebGPU.
- **Town side junction.** Done on 2026-12-27, see the next section.

## Junction at the town end of the Aleksotas bridge (2026-12-27)

- **Before.** Bridge, avenue and the cobbled street to the west were separate pieces that did not meet: bare ground between them, steps of 4-7 cm, and west of the avenue drawn paving and driving height up to 1.4 m apart (the avenue's floor went on level for 8 m over falling ground).
- **Now.** `src/tiltgalis.js`: one surface with kerb lines, asphalt, cobbled street, pavements and dotted lines from the bridge's middle to the avenue's. `vjJ` gives its height for drawing, walking and driving alike; `vjGrade` shapes the ground under and around it. The street west falls 1.3 m evenly over 24 m.
- **Avenue.** Its southern pavement and lane markings now begin 17.5-18 m from its western end, where the corner of the bridge ends. The underpass at 17 m keeps its floor.
- **Measured (WebGL), twelve lanes, every 0.3 m.** Bridge to avenue both ways: at most 1.5 cm, no jumps, drawn and driven height equal within 2.5 cm. To the west: no jumps in the junction itself; where the new surface meets the old paving of the square (x 65 and x 46) 4-6 cm remain.
- **Driven (Seat Leon, 35 km/h).** Bridge to avenue and back, bridge to west in WebGL: no jolts on the first two, one of 2.5 m/s2 at the edge of the square. West to bridge in WebGPU: at most 3.5 m/s2, in the tight bend.

## Planar street reflections, emissive bloom, volumetric light, colour grading (2026-12-27)

Before this change the game had a planar mirror for the river only, a bloom driven by brightness, a screen-space sun blur and one fixed grade. Both engines now share the following.

- **Street reflections** (`src/mirror.js`). One mirror plane follows the ground, slope included, in front of the walker. The near blocks are drawn once more from below it (540 lines high on High, every second frame while moving) and laid over every standard surface that lies in the plane: puddles, a damp film, polished indoor floors. It works from the fog step of the materials, so no street or floor needed code of its own; lawns, soil and foliage are left out. A 512 px picture from straight above keeps the ground dry under roofs, bridges and cars, and tells the game whether the walker is indoors.
- **Emissive bloom** (`src/grade.js`). The alpha of the picture is 1 plus the light a surface emits, so lamps, windows, signs and tail lamps glow and white walls do not. No extra render target. Bright glints still bloom weakly. Indoors the emitted part is cut by 78 %, because walls there use emission to stand in for room light. Transparent emitters are not marked.
- **Volumetric light** (`src/volumetric.js`). Half-resolution march against the scene depth: the nearest 8 / 12 / 16 street lamps, headlights of the driven car, and the sun through its own shadow map (not on Low and Medium). Lamp beams are not shadowed by objects.
- **Colour grading** (`src/grade.js`). Four looks (Natural, Cinematic, Warm, Cool), each blended between day, golden hour, dusk and night. Default: Cinematic. Natural is close to the old picture.
- **Menu.** At once: Street surface (Dry, Damp, Wet, After rain; default Damp), Colour grading, Bloom. After a reload: Street reflections, Volumetric light. The Low preset switches both passes off.
- **Freeze at nightfall fixed.** Spare lamp lights were made invisible, which changed the number of lights and rebuilt every shader. They now wait below the ground. Worst frame after switching to 22:00 on WebGPU: 6348 ms before, 148 ms now.

Median frame time in ms, old -> new, High preset, fixed resolution, 1280 x 800, each browser alone, one run each:

| Place | WebGL | WebGPU |
|---|---|---|
| Laisvės alėja 14:00 | 24.0 -> 22.9 | 20.6 -> 21.5 |
| Laisvės alėja 22:00 | 12.8 -> 14.9 | not comparable (freeze) -> 23.9 |
| Čiurlionio g. 22:00 | 28.8 -> 28.7 | 27.1 -> 26.9 |
| Čiurlionio g. 14:00 | 17.5 -> 18.8 | 18.8 -> 18.8 |
| Walk of 130 m | 14.9 -> 15.4 | 15.8 -> 15.1 |

Differences of about 1 ms are within the spread between runs. The WebGPU walk still has one long frame when a new block arrives (866 ms before, 1087 ms now); new materials enter the mirror two at a time to keep it from doubling. The WebGL column was measured before that last step.

## Photographed sky, soft shadows, noise, instancing, bridges, material and lens work, smoke, ripples, rain (2026-12-27)

All of it runs in WebGL 2 and WebGPU. Settings are in the graphics menu; "after a reload" where noted there.

- **HDRI sky** (`src/hdri.js`, `sky/*.webp`, 1.2 MB). Eight CC0 panoramas from Poly Haven, blended by the height of the sun; the same picture lights the city and colours the far fog: `qwantani_sunrise`, `qwantani_late_afternoon`, `qwantani_sunset`, `qwantani_dusk_2`, `qwantani_night`, `kloofendal_28d_misty`, `kloofendal_48d_partly_cloudy`, `kloofendal_overcast` (all `_puresky`). Stored as 8-bit pictures with the sun drawn by the game. Trade-off: photographed clouds do not drift. Sky: Computed brings the old sky back.
- **Soft shadows** (`src/softshadow.js`). The edge widens with the distance to what casts the shadow.
- **Procedural noise** (`src/noise.js`). Tone patches, stains, runs on walls and near grain from the position in the town. The Soboras, glass, metal, plants, cars and flags are left alone.
- **Instancing** (`src/instance.js`). Repeated street furniture is one `BatchedMesh` per material. `?inst=0` draws the old way.
- **Aleksotas bridge.** Lane lines meet those of the road; the direction sign stands over its own lanes.
- **Arena bridge and Karmelitų bridge** (`src/privazos.js`). Rounded kerbs, joined pavements and one soft slope at both ends; ground, walking and driving use the same height.
- **The twelve points.** Procedural noise, ambient occlusion, detailed cars and clear coat (High and Ultra) were there already and were kept. New or changed: normal maps on stones (`rockNormal`) and asphalt; roughness .85 dry, .2 wet, .03 in puddles; reflections blurred by that roughness; button "14° sun" (hour 20.03) with a warm low sun; height fog with sun rays; motion blur per object (`src/motion.js`: camera plus the moving cars; the car one drives stays sharp); bloom from emitting surfaces only; colour grading before the ACES film curve, which is now last. There are no flames in the game, so the bloom rule serves lamps, signs and car lights.
- **Volumetric smoke** (`src/plume.js`). Exhaust, tyre smoke, dust and spray are born on the CPU and moved by the vertex shader. Each puff is marched through 3D noise fixed in the world, so puffs join into one cloud; the cloud shades itself, takes the shadow of houses and is lit by lamps and headlights. The exhaust was cut to a faint wisp on request.
- **Ripples** (`src/ripple.js`). A wave equation on 192 / 256 / 384 cells over 24 / 32 / 40 m that travels with the walker. Steps, wheels, struck cars, rain, fish and bridge piers push it; puddles and the river read its slope. Lawns no longer hold puddles. Limits: rings exist only near the walker and not when flying above 40 m; both fountains keep the wave tanks they had.
- **Rain.** New choice under Street surface: falling streaks, a closed sky, puddles with drop rings. It stops indoors. The earlier weather returns afterwards. There is no rain sound.
- **Freezes in WebGPU.** Pipelines of city objects are now made in the background, at most two new materials enter per picture, and an object is left out until its shader is ready; so new things may appear a moment late. The sky-light textures are filled again instead of replaced, which used to rebuild every shader at each change of the hour. Longest frame: walk 2891 -> 563 ms, Laisvės al. at 22:00 1221 -> 42 ms, starting the rain 2739 ms -> none over 90 ms.
- **Black flicker fixed.** The automatic resolution resized the canvas after drawing, which left it empty for one picture. It is resized before drawing now. Checked in WebGL, over 1000 pictures: 6 empty ones before, none after.

Frame time in ms, median / 95 % / worst, High preset, 1280 x 800, each browser alone, one run each. "Before" is the state before this section.

| Place | WebGL before (median) | WebGL now | WebGPU before (median) | WebGPU now |
|---|---|---|---|---|
| Laisvės alėja 14:00 | 22.9 | 23.1 / 48.5 / 110.7 | 21.5 | 25.4 / 71.7 / 91.9 |
| Laisvės alėja 22:00 | 14.9 | 20.6 / 67.9 / 324.8 | 23.9 | 17.3 / 26.2 / 41.7 |
| Čiurlionio g. 22:00 | 28.7 | 26.8 / 38.7 / 45.1 | 26.9 | 29.4 / 43.4 / 50.0 |
| Čiurlionio g. 14:00 | 18.8 | 19.1 / 29.6 / 91.2 | 18.8 | 19.3 / 31.5 / 97.8 |
| Walk of 130 m | 15.4 | 16.1 / 27.6 / 1642.6 | 15.1 | 17.7 / 33.9 / 562.6 |

The WebGL walk still has one long frame when a new block arrives. The ripple simulation costs about 0.3-0.8 ms of CPU time, about 1 ms in rain. These figures were taken before the last two small changes (gentler rain, resize before drawing).
WebGPU lost its device once in a test browser that had been open for hours; it did not happen again in later runs. The game then switches to WebGL by itself.

## White screen after loading: crash of the browser's graphics process (2026-12-27)

- **What happened.** Twice in twelve seconds Chrome's graphics process crashed inside the shader compiler of the NVIDIA driver (`nvgpucomp64.dll`, WebGL). A canvas whose graphics process is gone stays white. In WebGPU the process crashed in one load of three, always at the same place in Microsoft's compiler (`dxcompiler.dll`), or reported a false "out of memory".
- **Shaders in small groups.** `warmSlowly` (`src/instance.js`) prepares ten objects at a time behind the loading screen and waits for the graphics card before the next ten. Before, several hundred shaders were asked for at once. WebGPU loads that failed: 4 of 12 before, 0 of 12 after. Price: loading takes about 6 s longer in WebGL and 5 to 15 s longer in WebGPU.
- **Restart by itself.** `graphicsLost` (`src/graphics.js`) shows a message and starts the game again at the same place and hour; at the second loss WebGPU gives way to WebGL; after the third in ten minutes it waits for a click. Tested by killing the graphics process on purpose in both engines.
- **Memory.** Chrome kept a page that had been left, with all its graphics memory (4 to 6 GB each time). It is now released at once on leaving or reloading.
- **At 4K** (3813 x 1827, all processor cores): 0 of 7 WebGL and 0 of 4 WebGPU loads failed. Ready after 23 s in WebGL (63 s the first time) and 58 s in WebGPU (80 s the first time).
- **Later the same day:** the crash was repeated; see the next section, which also replaces "ten objects at a time" as the rule for WebGL shaders.

## Freezes while moving, and the crash repeated (2026-12-27)

- **What froze the picture (WebGL).** The page stood still while the driver made new shaders (3 to 7 s when a street with new kinds of material arrived). Smaller stops: theatre textures painted in one go (0.3 to 0.4 s), whole blocks built in one picture (0.1 to 0.2 s), grass heights, ambient shade drawing the far town, ripples.
- **What was changed.** An object is drawn only when its shader is ready (`LAZY`, `src/instance.js`). Blocks, ground and landmarks are built in slices of 5 ms a picture (`src/slices.js`), landmark textures one piece a picture (`paintLater`, `src/soboras.js`).
- **Measured in WebGL at 4K, driving 32 m/s, the settings High with motion 2, volumetric light 3, ripples 3, refraction 3.** Computer otherwise free: typical picture 17.9 ms before, 13.5 ms after; longest 577 ms before, 149 ms after; resolution ratio at the end 0.7 before, 1.2 after. With a second copy of the game running on the same card: typical 19.2 and 17.6 ms, longest 3914 and 205 ms. One or two drives each.
- **Crash repeated.** With the graphics process held on one processor core the old loading crashed in 9 of 12 to 14 loads, on any core, inside `nvgpucomp64.dll`; unpinned but with two browsers side by side in 4 of 7. The new loading (each shader alone, nothing drawn meanwhile): no crash in 9 pinned loads; side by side, 4 loads finished and 2 had not finished after 90 s, none crashed. Why the driver fails is not known.
- **WebGPU.** The device was lost with "out of memory" (E_OUTOFMEMORY) in several drives and one load. It did not happen every time in the old version either. Pipelines of the city are now made in the background, four side by side. No loss in 15 starts, 3 of them 35 s drives at 4K. The cause is not proven: Windows had as little as 3 GB of free commit memory during some of the tests, so a real shortage may have played a part.
- **WebGPU still stutters more than WebGL**: longest picture about 0.5 s while three.js builds the code of a new material on the page itself. WebGL is the smoother engine for now.
- **Trade-offs.** New objects may appear a moment late (a new street in WebGPU: 2 to 4 s after a jump). Ambient shade reaches 90 m. Ripples move 30 times a second. The very first WebGL load after a driver or game update can take over a minute (68 s measured); later ones 12 to 35 s.
- **Checked.** The six tests; pictures of the theatre, Soboras from two sides and Dainų slėnis, old WebGL beside new WebGL and new WebGPU: the same.

## Wheel particles only off the paved streets, motion blur removed (2026-12-27)

- **Wheels** (`src/plume.js`): dust, crumbs and torn grass appear only on lawn, soil and gravel or dirt tracks. On asphalt, stone paving and bridges the wheels throw up nothing: no fine dust, no spray in the rain, no tyre smoke when sliding. Exhaust smoke is unchanged. Gravel tracks come from the map (`CK.gravel`, `src/streets.js`).
- **Motion blur** is gone from both engines and from the graphics menu (`src/motion.js` deleted; an old `motion=` in the address or the saved settings is ignored). This replaces what the sections above say about it.
- **Not tested**, at the user's request: only the build's syntax check was run. The tests and measurements of the section above were made before these two changes.

## J. Mačiūno aikštė: Parodos g. x K. Donelaičio g. x Vytauto pr. (2026-12-28)

- **One surface.** The whole junction is one `KovoNet` (`src/maciuno.js`) from kerb to kerb; before, three street models overlapped there, with a grass triangle and a zebra across the foot of Parodos g. Its level is one plane that bends evenly into the hill. The foot of Parodos g. (s below 118 m) now belongs to the junction (`src/parodos.js`).
- **Markings** follow the photographs of the user and the national aerial photograph (© geoportal.lt / NŽT; only looked at, nothing copied): lanes, stop lines, arrows, guide lines through the junction (1.1 m dashes, 0.9 m gaps, measured in the photograph), the double line of Vytauto pr., the barred triangle and the round Fluxus face (`src/maciuno_face.js`, drawn by code, 11.8 m across).
- **Signals and posts.** Bowed masts on Parodos g. (down and up), K. Donelaičio g. and Vytauto pr., lights for the crossing on K. Donelaičio g., lane boards, no-right-turn and priority signs, the name post, posts with chains, lamps. Parodos g. and Vytauto pr. go while K. Donelaičio g. waits. There is no zebra at the foot of Parodos g.
- **Joins.** Feet and wheels run about 18 cm lower than the drawn asphalt on plain streets, which gave a jolt at the end of every junction of this kind. `KovoNet.lip` now eases it over 14 m, also on Kovo 11-osios g. Three yard lanes got proper mouths through the pavement.
- **Measured.** Along four routes (955 m) no point lies more than 2.2 cm off the line through its neighbours 1 m away, and no step remains; before the easing there were steps of 17 to 22 cm at the three joins. A Fiat 500 driven over it (WebGPU: Donelaičio to Parodos; WebGL: Parodos to Vytauto): its body heaved 1.2 cm and 0.3 cm at most over 1 m, nothing hit.
- **Checked** in WebGL and WebGPU, no error messages; the six tests pass. Once, in the first run, the WebGL picture froze while a second copy of the game was loading; two repeats of the same route ran clean, the cause is not known.
- **Estimated:** the arrows of the middle and southern lanes of K. Donelaičio g. (OpenStreetMap; not readable in the photographs), places of posts to about 1 m, the climb of the yard lanes. The houses around the junction are the general city models, not copies.

## White ground while flying (2026-12-28)

"White" was no texture but a hole: the ground tile was not drawn, the far landscape was already cut away under it, and the sky showed through from below. Two causes, both found by flying at 200 m/s and counting the tiles in every picture:

- `warmBlock` (src/instance.js) hides whatever has a new material and lets it in one per third picture. Every ground tile has a material of its own, so in a fast flight up to 121 tiles waited and up to 96 % of the near ground was missing (WebGPU only). Ground tiles (`userData.own`) do not wait any more; all of them share two shaders, and those are kept for good (`usedTimes` in `lineUp`). What still waits is let in faster the longer the queue is.
- `farMask` (src/ground.js) counted blocks per cell. A block replaced by a finer or coarser one was counted twice and taken away once, so its place in the far landscape stayed cut open until the page was reloaded (both engines). It is yes or no now.

`__holes()` (with `?gpudebug=1`) gives [cells cut open, of them without a visible ground, blocks]. The same 22 s flight of 4.3 to 4.7 km in WebGPU, in turn: with only the first fix 65 of 118 and 105 of 152 cut cells were bare at the end, 92 and 42 pictures per second; with both fixes none in any picture, 107 and 43 pictures per second (the spread comes from other load on the computer, not from the change). WebGL: none in any picture. Three jumps across the town in each engine: none. Six tests pass.

## McDonald's on Savanorių pr. and Kalniečių parkas (2026-12-29)

- **Files.** `src/kalnieciai.js` (land, water, paths, floors), `src/kalnieciai_items.js` (everything that stands in the park), `src/mcd.js` (restaurant outside, McDrive, Cube offices, Circle K), `src/mcd_rooms.js` (inside), `src/kalnieciai.json` made by `tools/make_kalnieciai.js` from OpenStreetMap. 20 new entries in "Go to…".
- **Restaurant.** Green roof with the white beams, brick walls, terrace, tall M sign, parking, McDrive lane with a 2.7 m gate, order boards and windows. Inside: hall, kiosks, counter with menu screens, kitchen, cold room, drive-through room. The rooms are built when the player is nearer than 130 m and drawn nearer than 48 m.
- **Park.** Pond with fountain, ducks and willows, café, glass reading dome, main walk with tulip beds, round glowing benches that change colour, playgrounds (tower with tube slides, net pyramid, swings, carousel), courts, table tennis, BMX, parkour, fitness, hill, sculptures, dog park, lamps, park sign.
- **Sources.** OpenStreetMap for outlines, paths and pitches; the user's 20 photographs and the official plan of the park for looks and places (only looked at, nothing copied); the city height data, levelled as on the plan.
- **Estimated:** the whole restaurant interior apart from what the photographs show, place of the dome, single trees and lamps, shapes of the smaller sculptures and equipment, details of Cube and Circle K, the hill's exact shape.
- **Streaming fix** (`src/scheduler.js`): after a jump the data of a block still being built could be thrown away and the game froze (`chunkData`, "reading 'j'"). They are kept until the block is finished. The fault was older than this work.
- **Walked** (WebGPU, W key): both entrances, hall, kitchen, drive-through room, dome, playground tower base, hill. **Driven:** a Fiat 500 through the McDrive lane, 69 m at 13 km/h, nothing hit. On the first, tighter line it caught the gate; the gate was moved to the corner of the pavement.
- **Frame times**, 1920 x 1080, WebGPU, before -> after (one run each): restaurant forecourt 20.5 -> 19.9 ms, hall (before: the empty place) 10.4 -> 11.7 ms, pond 8.8 -> 7.6 ms, main walk 7.9 -> 7.9 ms. WebGL after: 19.8, 8.2, 5.7, 5.4 ms.
- **Checked:** the six tests, pictures by day and night in WebGPU and of five places in WebGL, no error messages. Once the test browser stopped by itself during the walk up the hill, without a crash report or a Windows event; the same sequence repeated ran through. The cause is not known.
- **Not tested:** walking and driving in WebGL, climbing the tower and sliding, the BMX track, the portable file in a browser.

## K. Donelaičio g., E. Ožeškienės g. to Parodos g. (2026-12-29)

- **Files.** `src/donelaicio.js` (axis, kerbs, levels, junctions, paint), `src/donelaicio_items.js` (signs, signals, trolleybus line, stops, boards, chains, benches, trees, Studentų skveras south of the street), `src/donelaicio_houses.js` (the photographed houses), `src/donelaicio.json` made by `tools/make_donelaicio.js` from OpenStreetMap. Ten entries in "Go to…".
- **Street.** One surface from kerb to kerb, 1.2 km, with all side streets eased into it. One-way eastwards with three lanes from Maironio g.; the short part west of it has two directions, as on the map. Parked cars and marked bays only along the War Museum garden, no-parking signs elsewhere (as the user said).
- **Houses** on their map outlines: Nos. 83, 81, 79, 77, 75, 71, 58, 52 (university library with the seal), the hall with the relief wall beside it, 33, 19, 17, 15, 11, and Gedimino g. 43, 45, 48. `dnhBuild` classifies the sides of an outline; ordinary fronts use the grammar of Laisvės al.
- **Sources.** OpenStreetMap (places), the national aerial photograph (paint, posts, lawns; © geoportal.lt / NŽT, only looked at), the user's nine photographs (looks). Nothing copied from pictures; the seal is drawn by code.
- **Estimated:** sides of houses the photographs do not show, all of Nos. 77 and 75, floor heights, single signs, posts to about 1 m, tree heights, the relief on the white wall. Not copied: the cream house on Maironio g. behind No. 83, the modern building beside No. 71, the grey building with the mural east of the library; they are general city models.
- **Driven** from s 56 to 1190 m in four stretches with a Fiat 500 at 55 km/h (WebGPU three, WebGL the last): the body heaved 4 mm at most over 1 m, nothing hit. **Walked** (WebGPU): pavements, the crossing at S. Daukanto g., the square, Gedimino g. junction, the front of the library.
- **Frame times**, 1920 x 1080, one run each, WebGPU / WebGL: Maironio g. 21.9 / 31.1 ms (repeat in WebGL 15 to 20 ms), square 15.5 / 13.5, library 14.2 / 11.8, Gedimino g. 23.0 / 19.0. There is no measurement from before the change; hiding the new street at Maironio g. saved about 1 ms.
- **Checked:** the six tests, pictures by day and night in both engines, no error messages in the final version. Once WebGPU reported E_OUTOFMEMORY for one pipeline in a test browser that had run for a long time; after a restart it did not come back.
- **Not tested:** the portable file in a browser, walking in WebGL.

## Cafe-bar "Kultūra" and the picture gallery, K. Donelaičio g. 16 (2026-12-29)

Files: `src/kultura.js` (building, forecourt, terrace, collision, light, menu), `src/kultura_rooms.js` (bar inside, built step by step when nearer than 110 m, drawn when nearer than 60 m). Hooks at the end of the Kalniečiai block in `build_city.js`.

- **Sources.** Outline from OpenStreetMap; forecourt from the aerial photograph; looks from the user's eight photographs. All pictures on the walls (tentacle, toys, fossils, chalk board, posters) are drawn by code; no photograph is in the project.
- **Built.** Concrete gallery blocks on pillars with the overhanging upper storey, roof lights, glass strip with the lobby behind it; stairs in two flights with a landing, stairs from the west, walls of split stone, two flower beds, seated statue on its block, tree with lamps, steel pavilion; terrace with pyramid ceiling, terrazzo, lamp strings, furniture as in the photographs; bar room with counter, taps, bottles, books, sofa, record players.
- **Street.** The pavement net of K. Donelaičio g. now ends at 11.6 m between s 1137 and 1168, and `kgApron` carries the same slabs up to the stairs and walls; grass on the slope to Žemaičių g. The old statue, three benches and a bin in this place were replaced. House No. 14 got its own description (`donelaicio_houses.js`) with a blank west wall.
- **Ground.** The height model put a hill of 5–8 m into the forecourt; `kgGrade` cuts it back to the pavement and blends over 7 m.
- **Correction, same day.** The open end of the statue terrace over the lower stairs and the corner by the lower flower bed were closed, the surplus bottom steps removed, the paving along the foot levelled, granite and split stone given finer grain.
- **Second correction.** The tentacle was redrawn so that its curl stays on the wall above the opening; No. 14 got a saddle roof on its real outline (`dnhRoof14`) and a wall without windows towards the gallery.
- **Estimated, not from a source:** the bar room behind the glass (no photograph of it), prices on the menu board, heights of the storeys, the lobby of the gallery, the number of steps to within one or two, front and roof of No. 14.
- **Checked.** WebGPU and WebGL 2: pictures by day and night without messages, stairs → terrace → bar walked, terrace → street walked in WebGL, west stairs in WebGPU, all six menu entries stand on the floor. Frame times WebGPU / WebGL: street 10.9 / 18.7 ms, terrace 12.5 / 10.3 ms, bar 13.0 / 10.7 ms. Six test programs pass. Not checked: the portable file in a browser.

## Žemaičių g., V. Putvinskio g. and the hill of Gedimino g. (2026-12-29)

- **Files.** `tools/zemaiciu_profiles.js` (axes and heights) and `tools/make_zemaiciu.js` make `src/zemaiciu.json`; `src/zemaiciu_hill.js` (slope), `src/zemaiciu.js` (levels, kerbs, junctions), `src/zemaiciu_laiptai.js` (arched stairs with the fountain), `src/zemaiciu_items.js` (paint, signs, posts, railings, cars). Nine entries in "Go to…".
- **Hill.** The height model was 5 to 12 m wrong here; `zmHill` replaces it with the contours of the national topographic map (TOP50LKS, geoportal.lt, only read). Steepest: Žemaičių g. 12.4 %, Gedimino g. about 11 %.
- **Joints with Donelaičio g.** Same level on both sides (difference 0.000 m). After the user's picture the axes, widths and pavements were fitted to the mouths: kerbs differ by 2 cm at Gedimino g. and at most 15 cm at Žemaičių g.; the lane to the yard is now part of the same net.
- **Paint** redrawn from the aerial photograph after the user's correction. The first version had diamonds mirrored, arrows and a dotted line that do not exist, and the bays on the wrong side. Chequered hump only by the stairs, as in the user's photograph.
- **Cars.** The new bays use six kinds of car. With all kinds mixed, building the detailed models took 16.7 s with single steps up to 485 ms (frames of 130 ms meanwhile); now 2.9 s and 49 ms. The builder (`updateBmw5`) also rests after a step longer than 9 ms, everywhere in the city.
- **Estimated:** what the white blocks in the middle of the lanes are (seen only as blocks from above), the paint in the shade of the houses and in the part of the upper street that the photograph does not show, places of single signs, the ordinary houses (general city models), heights of the stairs.
- **Driven** with a Fiat 500: Gedimino g. up and the lower Žemaičių g. down in WebGL without a hit; Žemaičių g. up and the turn into Putvinskio g. and down Gedimino g. in WebGPU without a hit, stopped by the time limit of the test. At 38 km/h the test driver cut the sharp turn and hit the island; at 22 km/h not. **Walked** (WebGL): both flights, upper stairs, both side steps; from all nine menu places.
- **Frame times**, settled, before -> after, WebGPU: forecourt 13.1 -> 16.4 ms, fork 15.2 -> 16.3, junction 15.1 -> 14.7. WebGL after: 11.6, 14.1, 14.3. Another program used the graphics card meanwhile.
- **Checked:** six tests, day in both engines, night in WebGPU, no messages. **Not tested:** walking in WebGPU.
- **Second correction of the paint, Gedimino g.** The line in the middle came from two nets and did not meet near Donelaičio g.; it is now one line from the crossing up. Stop line, rounded hatched area and the first bay were moved to where the aerial photograph shows them. Driven again in WebGPU.

## E. Ožeškienės g., the Choral Synagogue and the Philharmonic (2026-12-29)

- **Files.** `tools/ozeskienes_profiles.js` (axes and heights) and `tools/make_ozeskienes.js` make `src/ozeskienes.json`; `src/ozeskienes_hill.js` (slope), `src/ozeskienes.js` (levels, kerbs, junctions, paint), `src/ozeskienes_items.js` (signs, signals, lines, stops, trees, cars), `src/ozeskienes_houses.js` (houses by number), `src/oz_kit.js` (shared walls, rooms, light), `src/sinagoga.js`, `src/sinagoga_rooms.js`, `src/filharmonija.js`, `src/filharmonija_rooms.js`, `src/oz_hooks.js`. Twenty entries in "Go to…".
- **Street.** One surface from Laisvės al. to Maironio g. with L. Sapiegos g. and Jeruzalės skg. The height model counted roofs and tree tops as ground at the upper end (up to 11 m too high); the contours of the national map replace it.
- **Junction with K. Donelaičio g.** Redrawn as one place: kerbs, islands, stop lines, hatched areas, crossings and arrows from the national aerial photograph (only looked at), checked against the user's photographs. Both nets have the same level where they meet; measured every half metre over 125 x 85 m there is no step in the road surface.
- **Joins at the ends** (corrected after measuring): the edge to Laisvės al. was 11 cm high and now has no step in the road (a gap of half a metre by the north kerb is closed); Maironio g. dropped 60 cm underfoot and now runs through; the turn into Maironio g. had a ridge of up to 17 cm per half metre, now none.
- **Synagogue.** Outside, yard, fence and memorial, hall with galleries, ark, bimah, lustres. **Philharmonic.** Round portico with eight columns, drum and dome, side fronts; lobby, foyer, stairs, rotunda, Great Hall with stage.
- **Houses.** Thirty by number on their map outlines. Nos. 3, 5, Donelaičio g. 78 and L. Sapiegos g. 12 follow the user's photographs.
- **Estimated:** the whole interior of the Philharmonic (no photograph), the Synagogue's stairs, vestibule, back annex and the shape of the memorial, most fronts of the other houses and the Reformed church (outline and storeys from the map, roofs from the air), single signs and posts to about 1 m.
- **Driven** with a Fiat 500 at 38 km/h: Maironio g. to the junction, junction to the Synagogue (both engines), Synagogue to Laisvės al. and Donelaičio g. through the junction (WebGL). The body heaved 7 mm at most over 1 m when in lane, nothing hit in lane; on a line along the parking bays it touched parked cars. **Walked** (WebGL): street to lobby, up to the stage; Synagogue rooms and the steps to the ark.
- **Frame times.** 1920 x 1080, before -> after, fresh browser each time. WebGL (previous version three runs, new version one with the shadow change): junction 33.7 -> 39.5 ms, by the Synagogue 26.1 -> 25.9, by No. 45 17.7 -> 22.4, Laisvės end 13.1 -> 14.0. WebGPU (three runs / one): junction 36.1 -> 44.3 ms, 30.0 -> 29.6, 23.2 -> 27.5, 16.8 -> 18.0. The 6 to 8 ms at the junction are the price of the new buildings and street parts (some 550 more draws); no single part stands out. Lamp lenses, windows and roof seams no longer cast shadows, everywhere in the city, which gave about 1 ms in WebGL and nothing measurable in WebGPU.
- **Memory.** About the same as before (graphics card 5.2 GB against 5.4 GB for the same five views at night). After many reloads in one browser WebGPU again reported E_OUTOFMEMORY for single pipelines; from a fresh start it did not.
- **Checked:** the six tests, pictures by day and night in both engines. The portable file was opened in both engines. **Not tested:** walking in WebGPU.

### E. Ožeškienės g.: lanes, bays and the bend corrected (2026-12-29)

- **By K. Donelaičio g.:** the third lane opens on the right only after the last bay (before, it ran through the bays); the south kerb moved out by up to 2.8 m, so the left lane has its full width; lane lines, arrows, diamonds and stop lines were read again from the straightened aerial photograph (ORT10LT).
- **One-way part:** the lane line moved by up to 1.4 m, with dashes as in the photograph; arrows and diamonds that the photograph does not show were removed. Bays: 49 slanting ones at 22 degrees, some 2.9 m apart along the kerb, with the gaps of the photograph; about four in five are taken, each car a little off its neighbours.
- **Bend before Maironio g.:** the lane line follows the kerbs; the cars stand one behind the other in one marked row of eight and a single place after it.
- **West of the junction:** centre lines moved 0.3 m (up to 1 m by the Philharmonic); four diamonds that do not exist removed.
- **Estimated:** the white frames of the row along the wood, and arrows that lie in the shadow of the houses. The crossing by No. 45 is in OpenStreetMap but not in the photograph; it was kept, as the map may be newer.
- **Checked:** pictures by day (both engines) and night (WebGPU), a drive from Maironio g. to the junction in WebGL (no hits, heave 3 mm), the six tests. Frame times in WebGL, before -> after: junction 38.5 -> 39.8 ms, middle 26.0 -> 26.8, east 21.4 -> 21.6, west 13.7 -> 14.1.

### F. Rotušės aikštė: slabs and the cobbled streets round it (2026-12-29)

- **Files:** `src/rotuse.js`, `src/rotuse_stone.js`, `src/rotuse_build.js`. Granite slabs in lanes of different widths, one pattern from edge to edge (at the user's wish without the dark lines and the half circle of setts that the real square has); cobbled streets on all four sides with a kerb, filled up to the rounded corners of the square. All stone is painted by procedural noise; no photograph is used as a texture.
- **Changed 2026-12-30, at the user's wish:** the rows of slabs run across the square, at a right angle to the long side of the town hall (before: along it). Joints of neighbouring rows are kept apart where possible. Checked in both engines.
- **Checked:** day in both engines, night in WebGPU, a drive over the kerb and across the square, small map.

### G. Prieplaukos krantinė, T. Daugirdo amphitheatre, J. Tumo-Vaižganto house (2026-12-29)

- **Files:** `src/krantine.js` (outlines, levels, ground), `src/krantine_build.js` (surfaces, walls, seats, pontoons), `src/vaizgantas.js` (Aleksoto g. 10 and the brick houses T. Daugirdo g. 2).
- **Riverbank:** one smooth cobbled slope from the street to the flat bank, three long steps, concrete promenade, quay wall, two pontoons with gangways. Above it the terrace with granite posts, benches, limes and the brick pavilion; the lane sinks between fieldstone walls with granite coping. Cobbled Aleksoto g. runs down to the river.
- **Amphitheatre:** eight rows in four blocks with grating stairs between them, concrete stairs with brown handrails at both ends, stage with a roof on the bank.
- **Vaižgantas house:** chamfered corner with the carved door and two balconies, stair bay with the tall window, blind windows, memorial plaques, plinth that follows the falling street.
- **Changed elsewhere:** the terrace outline of Vytautas church follows the mapped wall, so that the lane fits south of it, and its wall has the same fieldstone; yard bushes keep off the new surfaces.
- **Estimated:** all levels over the river, the heights of the house, the inside of the pavilion. The inscription on the attic of the house could not be read in the photographs, so the panel is blank.
- **Speed**, 1920 x 1080, before -> after, fresh browser each time. WebGL: bank 9.4 -> 10.2 ms, lane 9.9 -> 10.7, house 7.1 -> 7.9, square 7.6 -> 8.0, street 10.2 -> 11.1. WebGPU: 12.7 -> 12.9, 12.9 -> 12.9, 9.6 -> 10.1, 10.4 -> 10.3, 14.4 -> 14.5.
- **Checked:** the six tests, day in both engines, night in WebGPU, walking (slope, seats, steps, gangway, walls) and driving (Aleksoto g. to the promenade, street and lane) in WebGL. **Not tested:** walking and driving in WebGPU, night in WebGL, pictures of the portable file. WebGPU again reported E_OUTOFMEMORY for single pipelines on a second load in one browser; from a fresh start it did not.

### H. Steeper lane at Aleksoto g., corners of the square (2026-12-29)

- (Levels replaced on 2026-12-30, see J.) **Lane between the fieldstone walls:** falls 1.8 m (25.6 -> 23.8 m), at most about 10 %; before it was 0.5 m. Aleksoto g. runs evenly 28.6 -> 23.8 -> 21.8 m through the crossing, and the lane south of the church rises gently again. All levels are smooth curves (`krM` in `src/krantine.js`).
- **Source:** shape of the fall from the European elevation model EU-DEM (25 m; 26.5 m at x -45, 24.2 m from x -20 on, 29.8 m at z 232). Its absolute heights are too high between houses (34.1 m at the corner of Rotuses a., 28.23 m in the laser scan of geoportal.lt), so the levels are **fitted** to the ground of the game, not copied. The 1 m laser model needs a login and was not used.
- **Rotuses a.:** corners rounded with a radius of 3 m instead of the wider mapped curve, at the user's wish.

### I. Speed (2026-12-29)

`src/speed.js`. "?occ=0" switches the hidden-group test off for comparison.

- **Hidden groups are not drawn:** occlusion queries on a box round each block and landmark, both engines. Shadows and the river mirror still contain them. On the move a group must be out of sight for 24 pictures and stays for 1.5 s once seen; after a jump or when the answers get old everything is drawn.
- **One builder in a picture:** blocks, landmarks and detailed cars share one slice (5 ms, 10 ms for the block one stands before) instead of a slice each. The trade-off: when several wait at once, details of landmarks and cars arrive somewhat later.
- **Shadows once in a picture;** the ambient occlusion pass used to draw them again. **River mirror** only while water is in sight. Flags out of view keep still. Plain tinted glass is drawn in one pass.
- **Two reads from the graphics card removed or cut (WebGL 2):** "is there a roof over the walker" stopped the game for up to 0.2 s and is now an occlusion query; the brightness was measured about 25 times a second instead of 4, because a comment had swallowed the line that resets its timer. The exposure now follows the four measurements smoothly.
- **Long steps split:** trimming of the mapped streets, avenues, coat of the Mercedes cars, stairs in Zemaiciu g.
- **Standing, 1920 x 1080, mean ms, before -> after.** WebGL: square 7.9 -> 6.0, Laisves al. 14.9 -> 8.6, riverside street 13.2 -> 9.8, Ozeskienes g. 18.2 -> 10.4. WebGPU: 10.1 -> 7.9, 17.4 -> 14.2, 16.1 -> 12.9, 21.0 -> 13.8.
- **Trip of 57 s at 86 km/h through the centre.** WebGL: mean 17.0 -> 11.4 ms, pictures over 33 ms 101 -> 45, over 50 ms 25 -> 16. WebGPU: mean 19.9 -> 15.6 ms, 166 -> 76, 32 -> 21. Short hitches remain (longest 0.13 s), mostly memory clean-up of the browser and new blocks.
- **Checked:** six tests, six pairs of pictures with and without the hidden-group test (WebGL, day), five views in WebGPU, inside of the basilica. While driving at 72 km/h and turning the head, a hidden box could have been seen in 25 of 103,000 cases, one picture each (WebGL). **Not tested:** night, driving in WebGPU, the portable file opened, other computers. E_OUTOFMEMORY for a single WebGPU pipeline came in some fresh starts, in the old version as well.

### J. Terraces and slope at Vytautas church, park up to the Aleksotas bridge (2026-12-30)

- **Files:** `src/krantine.js` (surfaces and levels), `src/krantine_build.js` (walls, railings, steps, stones, plants), `src/vytautas.js`, `src/prospektas_build.js`.
- **Levels:** the terrace lies level with the foot of the church (27.75 m), the terrace west of the lane was raised to 27.2 m, about half a metre lower. Aleksoto g. falls between them from 27.6 m to 23.6 m at the crossing and to 21.9 m on the court. The grass bank south and east of the church starts flat at the court and gets steeper towards the top.
- **Park:** slab path with cobbled strips, raised lawn with limes, spruce and bushes, steps on both sides, two benches, two garage doors, retaining wall and parapet up to the bridge, two floodlight poles, about 300 stones in the grass, railings with granite posts and pointed iron arches.
- **Estimated:** all heights (fitted to the ground of the town model and to the user's pictures), number and places of the stones, kinds of the bushes. "Landmark" was read as the raised lawn with its walls; no monument was added, for none could be made out.
- **Older fault found:** in WebGPU all walls with painted decoration over brick shared one compiled material and took the picture and brick size of the first; Vytautas church had giant bricks and no white niches. Each wall has its own key again. Sharing one shader with a lookup per wall was tried and lost the bricks altogether.
- **Checked:** walking down the lane, both flights of steps, the bank; walls and railings stop the walker (two railings west of the lane let one through between the posts, now closed). A Golf drove the lane from the court to Aleksoto g. at up to 12 km/h, no hit, wheels at most 5 cm from the ground. Pictures in both engines by day. **Not tested:** walking and driving in WebGPU, night.

### K. Smoother loading, step 1 of the plan (2026-12-30)

- **Finished work is kept (`src/diskwork.js`):** bodies, wheels and number-plate places of the detailed cars are stored in the browser (Cache API, gzip, about 55 to 75 MB after a trip through the centre) and read back by a worker at the next visit. The name of the store holds a hash of the car sources, so a changed car is built anew. `?disk=0` switches it off. A page opened as a file, such as `Kaunas-3D.html`, has no store and builds as before.
- **Painting beside the game:** surface pictures of the landmarks are drawn by a second worker. If something cannot be passed on, or takes over 6 s, the old way takes over. `?paint=0` switches it off.
- **Split steps:** trimming of streets, Ozeskienes g., Laisves al., Magnum, Philharmonic, Synagogue, Kalnieciu park, station and Donelaicio g. are built in small parts. Brightness is measured every 0.7 s instead of 0.25 s while a block is being built.
- **Fixed on the way:** a block waited for every picture in the queue, also those of far landmarks, and could stand still until one moved on. It now waits only for its own.
- **Trip of 42 s through the centre, 1920 x 1080 (mean; pictures over 33 ms; over 50 ms; longest).** Same browser, one after the other, WebGL: first visit 14.3 ms, 23, 10, 128 ms; old version 17.4 ms, 58, 16, 131 ms; second visit 15.2 ms, 30, 11, 144 ms. WebGPU: old version 24.4 ms, 154, 27, 134 ms; new 20.9 ms, 68, 19, 211 ms. Each from a fresh browser: old 33.8 ms, 485, 232, 187 ms; new 19.5 ms, 62, 18, 154 ms. Single runs, so the size of the gain is uncertain; the direction was the same each time.
- **Goal not reached:** "no hitch over 50 ms". About 10 (WebGL) to 18 (WebGPU) are left in 42 s: memory clean-up of the browser, first use of a shader, waiting for the graphics card. In a browser that had already made many trips WebGPU was far worse (173 over 50 ms), mostly memory clean-up.
- **After a jump** the blocks around are ready about as fast as before (13.1 s against 12.2 s for four jumps).
- **Checked:** six tests; eight pairs of pictures old and new in WebGL; cars from the store with plates and colours in both engines; no warnings except the known one about THREE.Clock. Once the test page was found back at its start screen; it did not happen again and the game had left no trace of a lost graphics context. **Not tested:** other browsers and computers, the portable file opened.

### L. Vytautas' church outside and inside, its yard, steps from the bridge (2026-12-30)

- **Outside (`src/vytbuild.js`, `src/vytautas.js`):** rebuilt after the user's pictures: eight-sided tower with spire, nave, two chapels with stepped gables, chancel with three-sided apse, sacristy, buttresses, blind lancets, stone bands. All windows are real openings with leaded glass that one sees through. Entrances: the white portal in the tower and the porch towards the river, both open.
- **Inside (`src/vytvidus.js`, `src/vytstat.js`):** vestibule, three naves with four piers under cross vaults, star vaults in brick over chancel and chapels, benches, organ gallery, altars, tomb of Vaizgantas, statue and picture of Vytautas, stations of the cross. It is built when the walker comes near. **Estimated:** which things exist follows published descriptions; where they stand, their size and all pictures and figures are drawn anew. Heights of the church are read from photographs, not measured.
- **Yard (`src/vytyard.js`):** path of slabs under the wall of the car park, falling from 27.5 m at the street to 25.8 m at the court, wall with ledge, coping and ivy, stairs to the car park, fan paving before the portal, walk along Aleksoto g., bed, hostas, thuja, bronze statue of Vaizgantas on his bench with the dachshund. Levels are estimated from pictures and the surrounding terrain.
- **From the bridge to the garden:** eleven steps along the wall with a slanting concrete parapet, joined to the pavement above and to the sett path below.
- **Fixed:** green line of grass across the garden stairs; loose wall ends over the river (now a stone pier); doors of the Vaizgantas museum fill their opening and the plinth no longer crosses it; holes in the church porch; chapel roofs that reached into the vaults; a slit at the corner of the south chapel; the old footprint that closed the tower to walkers.
- **Checked:** pictures from about 30 places in WebGL, 8 of them (and the general views) also in WebGPU; ten routes point by point for height and obstacles; walked with the W key from the street through portal, nave, south chapel and chancel, from the car park down the path, and from the bridge down to the lawn; six tests; no warnings except THREE.Clock. Standing still in WebGPU at 2542 x 1218, ratio 1.5: yard 29.7 ms (before 32.0), river 30.9 ms (before 32.7), single runs, so equal within the noise. Four pictures at 21:36 in WebGPU: light comes out through portal and windows. **Not tested:** the portable file opened, other computers.

### M. Fewer draw commands, step 2 of the plan (2026-12-30)

- **Shared buffers (`src/pool.js`) are now on in WebGPU:** still shapes with the same material go to the card together, and in the shadow pass everything of a page is one command. `?pool=0` switches it off. In WebGL it stays off (`?pool=1` switches it on).
- **Measured, 1920 x 1080, fresh browser each time, off and on in turn, two runs each, frame time in ms.** WebGPU: church yard 13.7 / 13.9 off, 12.6 / 12.4 on; river 10.8 / 10.7 off, 9.8 / 9.7 on; Laisves al. 16.0 / 15.6 off, 15.4 / 14.6 on. WebGL: 8.1 / 7.7 off, 7.6 / 7.2 on; 7.6 / 7.6 off, 7.1 / 7.1 on; Laisves al. 7.8 / 7.5 off, 8.2 / 8.2 on.
- **Trip through the centre, 42 s, WebGPU, while the computer was busy with other work:** 45.1 ms off, 43.0 and 42.6 ms on. An earlier run without the pool on the quiet computer gave 19.6 ms, so load from other programs matters far more than this change.
- **Pictures:** seven pairs off and on in WebGPU looked the same by eye; six more around and in the church with the pool on. **Not tested:** a long play, many jumps, weak graphics cards with little memory.
- **Not done:** one draw for the river, one shared material for plain colours, the 48 shapes of the Prisikelimo basilica that are drawn from far away.

### N. Simpler distant models, step 3 of the plan, and repairs (2026-12-30)

- **Distant models (`src/far.js`, `?far=0` switches them off):** cars from 190 m are 86 triangles in three shapes, three draws for the whole town (before: about 2,000 triangles and one draw for every kind, some 40 draws). From 450 m the Prisikelimo basilica is drawn without bells, furniture and rooms: 5 draws instead of 47. The river more than 4.2 km from the centre is in pieces of nine tiles: 27 draws instead of 65 in one view. Grass blades, about 1 M triangles, are not drawn where no lawn is within their reach.
- **Trade-off:** a plain car has no details of its make; at 190 m and beyond it was not told apart by eye. The step from one to the other can be seen if one looks for it with a zoom.
- **Measured, 1920 x 1080, WebGPU, standing still, fresh browser each time, off and on in turn, two runs each, frame time in ms:** church yard 13.1 / 13.1 off, 10.2 / 10.6 on; river 9.6 / 9.7 off, 8.6 / 8.7 on; Laisves al. 14.7 / 14.7 off, 12.5 / 13.4 on. WebGL, one run each: 8.1, 7.8, 7.7 off; 7.5, 7.4, 6.4 on.
- **Trip through the centre, 42 s, WebGPU, one run each:** mean 19.6 ms off, 18.8 on; pictures over 50 ms 16 off, 21 on; longest 195 off, 123 on. **Goal not reached:** hitches over 50 ms are as frequent as before. Most of the long ones are shaders being built the first time a material is seen.
- **Repairs after the user's pictures:** pavement by the garden wall before the Vytautas bridge in one strip (`src/tiltgalis.js`), cobbles of the squares laid 1 m apart on uneven ground (`src/paving.js`); porch and steps of Vytautas' church (`src/vytbuild.js`); gaps at the river wall and at the foot of the garden steps, grass over the edge of the garden wall (`src/krantine.js`).
- **Parking:** no cars at the fork of Gedimino g. and V. Putvinskio g. Parked cars now ask the street nets for the height under each wheel; before they took the ground under the asphalt, up to 0.3 m lower.
- **K. Donelaicio g. at Kultura:** the two lane lines were drawn by two nets with 11 m missing between them; now one line each, about 3 m per lane through the bend (even width is an estimate, not read from a photograph).
- **Checked:** six tests, pictures in both engines, wheel heights of some 180 cars near Gedimino, Donelaicio, Ozeskienes, Laisves al. and Kovo 11-osios g. (the few that differ stand by a kerb or lawn), routes point by point through the porch and along the pavement, no warnings but THREE.Clock. **Not tested:** other computers, a long play, driving over the repaired places.

### O. Better light, step 4 of the plan (2026-12-30)

- **Bounced light (`src/bounce.js`, `?gi=0` switches it off):** around the walker stands a lattice of 96 x 96 x 8 points, 4 m apart. From each point the graphics card follows 40 rays over a raster of heights (2 m) taken from a picture of the town from above: is the sky open there, or does the ray meet a wall or a street, and does the sun shine on it? So a narrow street gets less sky, and a wall in the shade is lit by the sunny wall across the street. It is worked out in small parts, one per picture, anew after a walk of 24 m, when the sun moves or when new blocks arrive. Between 150 and 190 m it fades out. At night it counts for 40 %.
- **Shadows near and far (`?farsh=0` switches the far ones off):** the sharp map now covers 60 m to each side instead of 100 with the same number of points, so one point is 5.9 cm instead of 9.8. A second map of 450 m to each side takes over at the edge of the first; before, everything beyond about 100 m stood in full sun. It is drawn in sixteen parts, one per picture. Trees are plain crowns in it.
- **Estimated, not measured:** two average colours for all walls and all streets (the colour of a single house does not tint its neighbour); the light that comes back is counted twice for what goes to and fro between walls; the sky gives 1.28 times the light it gave before, since houses now take their share of it.
- **Limits:** the raster knows only the height of a place, so what lies under a bridge or an arch gets no bounce; trees do not take sky light from the ground; lamps and lit windows do not bounce. With quality Low both are off, with soft shadows off there is no far map.
- **Both engines:** the same steps in GLSL and TSL. The largest WebGL shader now reads 13 textures; 16 are allowed.
- **Measured, 1920 x 1080, WebGPU, off and on in turn, frame time in ms:** standing in the church yard 10.6 / 10.4 off, 10.8 / 11.1 on; river 8.6 / 8.4 off, 8.9 / 8.7 on; Laisves al. 13.2 / 13.8 off, 13.8 / 14.0 on. WebGL, one run each while the computer was busy: 27.1, 32.0, 25.9 off; 28.5, 31.7, 26.3 on. Trip through the centre, 42 s, WebGPU, quiet computer: mean 17.3 / 17.1 off, 17.9 on; pictures over 50 ms 15 / 14 off, 16 on. A run right after the build, with all shaders new and the computer busy, gave 51 ms.
- **Trade-off:** about 0.3 to 0.8 ms a picture for the new light. The goal of no hitch over 50 ms is still not reached.
- **Checked:** six tests; pairs of pictures with and without at 14:00, 17:36, 20:00 and 21:36 in WebGPU and at 14:00 in WebGL; five rooms (Prisikelimo basilica, Vytautas' church, synagogue, McDonald's, Kultura), which look the same with and without; no warnings but THREE.Clock. **Not tested:** other computers, driving with the far shadows watched from the car, overcast weather, long play.
- **The same trip while the computer was slower (before the light work was split into smaller parts), two runs each:** mean 42.8 / 41.5 off, 44.2 / 43.9 on; pictures over 50 ms 178 / 171 off, 208 / 200 on. The standing times in WebGPU were also taken before the last small changes. The cause of the single run with 51 ms was not looked into.
- **Seen, not caused by this step:** a white haze low over the pavement of Laisves al. near the viewer; it is there with `?gi=0&farsh=0` as well. Cause not found yet.

### P. White haze, post office, pauses while moving (2026-12-30)

- **White haze on Laisves al. (`src/laisves_build.js`):** it was the pools of light under the street lamps. By day they are black and add nothing, but their blend rule also added to the alpha channel, and alpha above 1 means "this surface gives off light" to the glow pass, so the pavement under every lamp glowed all day. Now they leave alpha alone and are not drawn by day; the same for the pools of the bridges to Nemuno sala and of the wheel.
- **Central Post Office (`src/laisves_post.js`):** vestibule and hall were built only when the block started at the nearest level of detail, that is after a jump to it. Whoever came on foot got the block one level lower, and from there only the ground is refined, so the doors stayed shut. The rooms are now built at both near levels.
- **Shader texts within a budget (`src/instance.js`, `STX`, WebGPU only, `?turn=0` switches it off):** pipelines were already made in the background, but three.js writes the text of every new shader on the spot, about 5 ms on average and up to 25. Several in one picture made the pauses of 0.1 to 0.25 s. Now a picture spends 7 ms on it (9 in the six seconds after a jump), then the rest waits for the next picture; what the walker sees goes before mirrors and water. The maps for light and far shadows are exempt.
- **Trade-off:** a new kind of object can appear some pictures later than before, up to about a second after a jump.
- **Yard of Vytautas' church (`src/paving.js`):** the net of cobbles that runs in under the yard has points 1 m apart; beside a step in level a point on the high side pulled it up through lawn, path, stairs and wall foot. Every covered point now takes the lowest surface within one metre. Puddles no longer stand on slopes steeper than about 3.5 to 6 % (`src/mirror.js`), which gave white stripes on the path.
- **Measured, trip of 42 s, WebGPU, 1920 x 1080, fresh browser each time.** Before: 16 / 16 pictures over 50 ms, 7 / 6 over 100 ms, mean 17.4 / 17.5 ms, and one of 337 / 341 ms right after the jump that starts the trip. After: 9, 6 and 12 over 50 ms, 1 over 100 ms each, mean 18.2, 17.4 and 17.4 ms, first picture 73 to 85 ms. The run with 6 was made just before the last small change to the light pictures. Two further runs, in which everything took about twice as long for a while, gave 55 and 116 over 50 ms, one of them a single pause of 918 ms; other load on the computer is likely but was not proven.
- **Left over:** two pauses of 70 to 120 ms per trip in which the browser waits for its graphics process. No shader was being built in those pictures; the cause is not known. Painting all canvases on the processor removed both in a single run, but that run was 2 ms slower per picture and had another pause of 118 ms, so it was not kept.
- **WebGL, known fault, not solved:** NVIDIA's shader compiler (nvgpucomp64.dll) can crash while the shaders are made for the first time after an update. Forced with an empty cache: build before step 4 1 load of 4, build before this section 1 of 2, this build 1 of 2. Without forcing it, this build lost the graphics three times in its first four loads and then loaded cleanly in four of five; in the other one the whole test browser crashed (chrome.dll). In play the game notices a lost context and starts again by itself; that was not tried here.
- The trip was measured before the change of the yard and the puddles.
- **Checked:** six tests; yard, stairs, Laisves al. and post office in both engines; the way into the post office on foot from 290 m along the avenue with the W key (WebGPU); night on Laisves al. (WebGPU). **Not tested:** other computers, long play, driving.

### Q. Savanorių pr. and Taikos pr. along their whole length (2026-12-30)

- **Files:** `src/prospektai.js`, `src/prospektai.json` (`tools/fetch_prospektai.js` -> `tools/data/dem/savanoriu-taikos.json` -> `tools/make_prospektai.js`). Each avenue is one `KovoNet`: 7.6 km of Savanorių pr. and 8.0 km of Taikos pr. with the first 38 to 62 m of every side street and driveway. The crossing with Kovo 11-osios g. and Draugystės žiedas stay in `kovo_net.js`. VI forto žiedas was already modelled (`src/ciurlionio.js`) and was not changed.
- **From OpenStreetMap:** course, lanes, one-way parts, pavements, crossings, signals, where trolley wires hang. **Estimated:** all widths, lamp posts (every 36 m), stop lines, places of the signal posts.
- **Height:** the town's ground along the axis, single bumps removed, evened out over some 100 m, one height across the street. Steepest: 10.4 % on the hill of Savanorių pr. (from the height model, not surveyed), 1.3 % on Taikos pr. Side streets run out to their old level over 32 to 54 m.
- **Joints measured:** Taikos pr. into Draugystės žiedas at most 2 cm per 0.5 m on three of the four roads, 15 cm at one place 32 m outside on the fourth (east, outbound), not looked at; Savanorių pr. at Kovo 11-osios g. 0 cm east, 12 cm at one place west of it, 20 m inside the older net. Ends of side streets: 12 of 124 and 1 of 89 have a step over 10 cm, most of them on the hill by x 1100 to 1480. 8 side streets have no eased joint, for another road lies too close.
- **Houses:** all but 7 of the 1347 mapped buildings beside the avenues were in the town already (the 7 may only have another outline); they keep their general looks and were not modelled one by one.
- **Pipelines tried again (`src/instance.js`, WebGPU):** a false "out of memory" of the shader compiler left an object invisible for good. Now up to three more tries. The fault showed in the build before this one too; in the runs after the change it did not come up, so the second try has not been seen at work.
- **Measured, 42 s flight along Savanorių pr., WebGPU, 1920 x 1080, two runs each:** before 12.0 / 10.1 ms mean, 8 / 0 pictures over 50 ms; after 12.6 / 11.2 ms, 8 / 2. The second pair includes the second tries.
- **Not done:** bus stops, lane arrows, single houses, WebGL views of the avenues beyond two pictures, driving and walking the whole length.

### R. Lanes, paint, signs and signals of Savanorių pr. and Taikos pr. as mapped (2026-12-30)

- **From OpenStreetMap, lane by lane:** lanes for each direction, turn arrows (also U-turn and merging lanes), lanes for buses on Taikos pr. (3.4 km), places and direction of signals, kind of every crossing (zebra, signalled, unpainted), refuges, 40 bus stops with or without shelter, speed limits.
- **Compared with the national aerial photograph** (© geoportal.lt / NŽT, only looked at, 13 places on Savanorių pr., none on Taikos pr.): the stop line stands about 7 m before the middle of a crossing; the middle line opens round a refuge; the right lane has the dense line of a bus lane out of town from x 3080 and into town from x 3330 to Kovo 11-osios g. The map lacks these; they were read by eye. The hatched middle at x 2450 was seen and is not drawn.
- **By rule, not by survey:** "main road" at signalled stop lines, "give way" and its triangles where a named street without signals joins, "no entry" against one-way streets, boards with lane arrows, places of posts, kerb radii, solid lines for the last 20 m. Signs that are on no map (parking, warnings, directions) are missing.
- **The game stood still for good (WebGPU, `src/instance.js`):** the note "shader text not written yet" could be thrown from outside the place that catches it and ended the picture loop. Seen once in a test with jumps. Now only an object whose drawing is caught there may be put off. After it: 24 jumps along both avenues in each engine without a stop.
- **Side streets** that branch within their first metres ended in a kerb; they now join the old street (145 and 103 joints; 13 and 5 with a step over 10 cm, most 26 cm; 10 without a joint).
- **Line ends:** `.gitattributes` keeps files as they are. Git for Windows had changed line ends on a branch switch and `build_city.js` no longer found its places.
- **Checked:** six tests, pictures at 8 places, both engines. `test-phase2.cjs` crashed inside Node itself in 3 of 7 runs with the same input (two segmentation faults, one trap) and passed in the other 4; an unsteady processor is likely (i9-14900KS, see the Windows log).

### S. Taikos pr. compared with the national aerial photograph (2026-12-31)

- **How:** the lines of `prospektai.json` were laid over 60 cut-outs of the newest orthophoto (© geoportal.lt / NŽT; only looked at, none kept in the project) at every mapped crossing with signals or zebra, all 21 bus stops and places between. Road edges and lanes agreed within about half a metre on straight parts. What was read is in `AIR` in `tools/make_prospektai.js`.
- **Corrected:** 17 stop lines moved to their painted place (6 to 15 m before the crossing instead of a flat 7); one double line removed; rhombs on every lane about 19 and 38 m before a zebra, 23 and 43 m before a signalled crossing (79 rows); solid lines for the last 20 m before a zebra; dense lines beside lanes for turning, leaving and joining; hatching at four places on the middle line and on the painted median (x 4066 to 4092, 4999 to 5184), which was grass before; bays with their line at 13 bus stops; zebras with signals at x 7750 to 7775.
- **A narrowing that does not exist (both avenues):** where a two-way street divides, both halves started on its middle line. They are now set apart by their own width (`make_prospektai.js`; on Taikos pr. at x 4064).
- **Left-turn lanes** widen the carriageway towards the median only.
- **Read by eye:** offsets of about half a metre are possible. Shaded places, places under cars and new paint since the photograph can differ.
- **Not done:** the hatched wedge at the eastern end (x 9840), widths of single driveways, parking pockets, the yellow marks at bus stops, signs (they cannot be seen from above).
- **Checked:** no height step over 6 cm along the lanes of Taikos pr.; three of 7 to 8 cm at the far end of one carriageway of Savanorių pr. (`m1`, s 4711); 18 jumps in each engine without a stop; six tests.

### T. Savanorių pr. compared with the national aerial photograph, levelled, and the hill (2026-12-31)

- **How:** as in S, 79 cut-outs of the orthophoto (© geoportal.lt / NŽT; only looked at, none kept) along the whole avenue. What was read is in `AIR.svp` in `tools/make_prospektai.js`.
- **Corrected:** the street up the hill was half as wide as in reality (now 13 m, the width in OpenStreetMap) and has pavements at the kerb; hatched middle lanes at six places between x 2307 and 3028; ten stop lines at their painted place; rows of rhombs; a bay at x 5031; hard shoulders, bars and a guard rail on the dual carriageway east of x 5866. The avenue now runs through the junction with Taikos pr. as the main street.
- **Level:** the hill follows the 30 to 70 m contour lines of the national map (`KVN.svp.hill`), at most 6.8 %. Past the hill the street is evened out over some 400 m: at most 0.84 % in 10 m. The height model had a hump of 4 m at the foot of the hill; `svFoot` (`carve.js`) takes it away.
- **Side streets:** the surface underfoot had a gap of up to 0.54 m where a side street starts (Žemaičių g.); Jeruzalės skg. ended in a strip of grass across E. Ožeškienės g.; ground and a piece of verge lay on the avenue at its other end. All three are gone.
- **Black picture (WebGPU, `src/instance.js`):** an object whose drawing had been put off and which then left the town was counted out of the uniform buffers it shares, though it had never been counted in. three.js destroyed the buffer under the others ("parameter 1 is not of type 'GPUBuffer'") and the picture could stay black. 1180 such cases in 46 jumps; no error since.
- **Measured:** no step over 8 cm along the lanes of either avenue; ground nowhere above the asphalt at 95 900 points; the last full walk over 143 side joints left 12 with a step of 12 to 36 cm, all at yard entrances, kerbs or steep side streets. Six tests; jumps in both engines without a stop.
- **Open:** the graphics device was lost twice while loading (WebGPU); the game went on in WebGL, once with a white picture. One WebGL run of several showed black walls and streets; the same run repeated was right. Neither is explained; an unsteady processor (see R) is likely, not proven.
- **Not done:** real traffic signs, single driveways, parking pockets.

### U. Splashes from puddles instead of waves (2026-12-31)

- **Waves:** wheels, struck cars and steps no longer push the surface (`src/ripple.js`). Rain, fish and the current at the bridge piers still do.
- **Splashes** (`plumeSplash`, `plumeFeet` in `src/plume.js`): drops fly to the side in an arc, drawn out along their flight, with a little mist; more and farther with speed, and a burst when a wheel comes in. A foot throws up a few drops. Only in puddles; damp asphalt gives nothing, nor does a lawn, a slope or a street under a roof. They follow the setting Particles and need reflections on, for without them there are no puddles.
- **Where a puddle lies** is now worked out by the same sums in both engines and on the processor (`puddleAt`, `src/mirror.js`), so puddles have moved to other places once.
- **Checked:** both engines, 20 to 78 km/h and on foot; drops appear only while a wheel is in a puddle; six tests. One WebGL run of five came up white (see T, open); the next runs with the same steps were right.

## V. "Akropolis": the sign, the car park, the inside (`akropolis.json`, `akropolis.js`, `akropolis_build.js`)

- **Sources.** Floor plans of akropolis.lt/kaunas (four floors: shops, alleys, voids, kiosks, escalators, entrances 1A..4C) traced to polygons and laid over the orthophoto of geoportal.lt; the outer outline from OpenStreetMap, its south-west side corrected by the plans. The pictures were only looked at and are not kept here. The fit is within a few metres.
- **Read from photographs, so approximate:** storey heights (floors at 0 / 5.7 / 9.5 / 13.3 m, the same as the parking decks), facades, skins, the vault. **Invented:** what stands inside the shops, the skins of the shop fronts, benches and plants. Shops whose name is printed on the plan carry it in a plain typeface (no logos); all the others only say what is sold ("AVALYNĖ", "KAVINĖ"), chosen by number, not by the real tenant.
- **The sign** used to stand on the end of the deck, behind the terracotta box. It now stands on three columns in front of the facade, z 530..574, as on the orthophoto.
- **Entrances:** Maxima, Griunvaldo, Verslo centras, Gedimino yard, 1A 1B 1C from the ground car park, 2A..4C over roofed bridges from the decks.
- **Car park:** ground + two decks + roof, double rows across the avenue every 16.6 m, one ramp from the ground (south end) and stacked ramps at both ends with dark roofs, all of which can be driven. The number of cars is set in `akpCars` (27 / 15 / 10 / 7.5 % of the places, more near the mall).
- **How it works:** `akpFloor` gives the floor below the feet (voids, escalators, ramps, decks, roofs); `akpBlocked` looks up wall segments with a lower and an upper height in 4 m cells; `akpOn` marks where only these count. The shell is built with the block, the inside beside the game (steps of at most 8 ms). `AKP.group` hangs on the scene, not on the block, so it does not vanish while a finer block is built. Shelves of floors two or more away are not drawn.
- **Check:** a flood fill on foot from the Maxima entrance reaches both sides of every door, all four floors, the three decks and every shop.

### W. Underside of the S. Daukantas footbridge (2027-01-01)

- The box girder and both kerbs were modelled from the start, but the faces made by `loft` (`src/daukanto.js`) were turned inwards, so they were not drawn from outside: from below one looked through the deck, and the spouts and anchor blocks hung in the air. The order of the triangles is turned round; shape, measures and materials are unchanged.
- **Checked:** six views (from the avenue, the side, the river arm, on the deck) before and after in WebGPU, after also in WebGL; six tests.

### X. S. Daukanto g. from K. Donelaičio g. to the footbridge (2027-01-01)

- **Files:** `src/daukg.js` (the frame u south / v east, levels, zones), `src/daukg_items.js` (paving, trees, lamps, signals, furniture, menu), `src/daukg_houses.js` (the houses and the university). Map extract: `tools/data/daukanto_osm.json` (© OpenStreetMap contributors).
- **Street:** one level line from Donelaičio g. over Laisvės al. and Kęstučio g. to the stairs of the bridge (largest step 2.5 cm); field of big slabs, pale band, channel of setts, side paving; two rows of clipped limes with grates, lamps, benches between planters, bins, racks, scooters, kiosk, advertising column, drinking fountain, the sculpture for Č. Sugihara (simplified), building-site hoarding.
- **Kęstučio g. crossing:** one-way road with two lanes, cycle paths, tactile strips, bollards, signals on masts with a 40 s cycle and a countdown for people on foot. The signals are shown only: they do not steer the traffic.
- **University (No. 28):** hall on pillars, panels, glazed ground floor, round relief with the ring of letters (the relief is a height field after the photograph, not a survey), link, wing, three flags. **Kęstučio 53 and 55** after the photographs.
- **Estimated:** the fronts of all the houses without a photograph, storey heights, shop contents, the frame on the building site at Laisvės al. 60.
- **Sources (looked at only):** the user's four photographs, AUTC, Kaunas architecture guide, orthophoto of geoportal.lt.

### Y. The fountain of Laisvės al.: water with physics (`src/fountain.js`) (2027-01-01)

- **Drops:** up to 9 000 parcels, each with place, speed and size. Weight, air drag by size (Cd .5), wind with gusts; a jet leaves as a smooth stream and breaks into unequal drops after .2 - .45 s. They meet the granite blocks, the balls (swept, so fast drops do not pass through), the rim and the paving; part stays on a block as a film and drips off its edge, the rest splashes into smaller drops.
- **Basin:** 96 x 96 cells; waves run at sqrt(g · depth) = 1.5 m/s and turn back at the walls and drums. Each drop pushes the surface by its volume and speed and leaves foam, which spreads and fades. The floor is seen through the water at its apparent depth, shifted by the slope and brightened where a wave gathers the light (strengthened five times, otherwise too faint on this grid).
- **Drawing:** one streak per drop, as long as it moves in the exposure, never thinner than a pixel but then fainter. Masks instead of see-through pictures (these turned dark in WebGL); thin water is left out of the WebGL occlusion pass.
- **Cost:** 0.8 ms of script per picture close by with 5 000 - 6 000 drops; fewer beyond 45 m and 90 m, still beyond 150 m; follows the "particles" setting. Not simulated: drops meeting each other, water pressure in the pipes.
- **Speed of both (X + Y),** a 20 s run along the street in WebGPU, 1920 x 1080, one run each: mean 21.1 ms (before 19.9), 95 % under 35.2 (33.7), pictures over 50 ms 9 (8).
- **Checked:** pictures in WebGPU and WebGL, by day and (fountain, WebGL) by night; six tests.

### Z. Step 5: photographed grain on the surfaces (`src/scan.js`, `scan/*.webp`) (2027-01-01)

- **What:** eight CC0 photographs of Poly Haven (24 JPG, 18.7 MB) repacked to 2.9 MB. Painted pavings, markings and fronts stay; the photographs add what is seen from a step away. Asphalt, granite, concrete, plaster and old plaster are five layers of one texture array (tone, two slopes, 1024 px for 1 - 2.4 m); turf and forest floor replace the painted tiles of the lawn, the bark goes on all trunks that had furrowed or ridged bark (birch, pine and poplar keep the painted one).
- **How:** world position gives the place in the picture, the pixel's own colour and lie choose the layer (dark ground asphalt, light ground granite, brick concrete, other walls plaster, here and there old). It changes tone, normal and roughness before the light falls, so sun and lamps shade it and puddles cover it. Broad stains of `noise.js` stay, its computed fine grain is replaced. Fades out between 18 and 46 m. Glass, polished and metal surfaces and green ground are left out.
- **Settings:** "Surface noise" 2 and 3 (High, Ultra); 3 adds a second, finer look within 7 m. `?scan=0` brings the former grain back. Files missing: computed grain in the same layers (tested by blocking them).
- **Simplified:** the layer is chosen by colour, so a dark painted wall gets granite grain and painted wood plaster grain; roughness follows the tone, the roughness photographs are not used; large stains of the photographs were filtered out, so that they do not repeat.
- **Speed:** 20 s run along S. Daukanto g., WebGPU, 1920 x 1080, one run each: mean 22.1 ms against 21.5 with `?scan=0`, 95 % under 37.4 (36.5), pictures over 50 ms 10 (12). About 27 MB more on the graphics card. Loading time unchanged.
- **Checked:** pictures with and without in WebGPU and WebGL, High, Ultra (WebGPU) and Medium with grain (WebGL, night); no messages in the console; six tests.

### AA. Step 6: calm edges, every picture is mixed with the earlier ones (`src/calm.js`) (2027-01-01)

**Problem.** The 4x smoothing (MSAA) works inside one picture only. Leaves, railings, wires, grass and far windows are thinner than a pixel, so they came and went as the camera moved.

**How it works, the same in WebGL 2 and WebGPU:**
1. The view is shifted by a different fraction of a pixel in every picture (8 places, then again).
2. From the depth of the picture it is worked out where each surface stood in the previous picture. The car being driven has its own movement, so its body stays sharp.
3. The earlier result is fetched from there and held within the range of colours now found around the pixel; whatever does not fit any more is dropped, so nothing leaves a trail. A tenth of the new picture is mixed in at rest, a quarter in fast movement, over 40 % in the rain (drops are in a new place every time).
4. A light sharpening gives back the fine grain. All this happens before the bloom, so the glow is calm too.
5. Trees that change their detail are dotted in and out. The dots now move in every picture, and the mixing turns them into real transparency.

**Setting.** Graphics settings, Environment, "Calm edges": Off / On / Strong; works at once and is remembered; `?calm=Off|On|Strong` in the address. On by default, Off at Low quality.

**Flicker, measured** (average change of brightness from picture to picture that is not plain movement, 1920 x 1080, High; the share of pixels that jump is in brackets):

| Place | Movement | Off | On |
|---|---|---|---|
| S. Daukanto g., WebGPU | slow turn | 1.02 (0.93 %) | 0.49 (0.01 %) |
| S. Daukanto g., WebGPU | walking | 2.93 (4.82 %) | 1.65 (1.59 %) |
| Park, WebGPU | slow turn | 2.03 (2.94 %) | 0.59 (0.03 %) |
| Park, WebGPU | walking | 4.26 (11.4 %) | 2.06 (3.55 %) |
| S. Daukanto g., WebGL | slow turn | 1.58 (2.34 %) | 0.56 (0.01 %) |
| Park, WebGL | walking | 4.13 (10.6 %) | 2.01 (3.05 %) |

**Cost.** WebGPU, High, standing on S. Daukanto g.: 12.5 ms per picture without, 12.9 ms with (median of eight spells of 2 s each, in turn; the graphics card was also busy with another program). Three extra half-float pictures of the screen size, about 50 MB at 1920 x 1080.

**Also repaired.** In WebGPU the invisible halo of an unlit street lamp wiped out the "these are leaves" mark behind it, which left a dark square in the crown.

**Limits.** Only the camera and the car being driven have a known movement. Flags, fountain drops and leaves in the wind rely on step 3: single drops look a little softer. A thing that first comes into view needs a few pictures to become calm.

### AB. Step 7: ordinary houses that differ from each other (`src/variety.js`)

What the map gives (plan, height, pitched or flat) stays. What it does not give is chosen from the place of the house, so it is **invented, not measured**, but it is the same on every visit and at every level of detail. Houses built by hand, landmarks and churches are not touched. `?vary=0` shows the old houses, to compare.

- **Roofs.** 97.3 % of the 63,696 pitched plans are cut into rectangles and each gets its own roof (gable, hip, half-hip, mansard), the lower one runs under the ridge of the higher one. Before, every house with an L or T plan had a tent with one point. Tiles, metal sheet and slate; eaves with boards, chimneys, aerials, dormers, windows in the slope, solar panels on the sunny side. The remaining crooked plans keep the simple roof. Flat roofs have vents, air conditioners and lift houses.
- **Walls.** Two new kinds: painted boards (Žaliakalnis, Šančiai, Vilijampolė, Panemunė, Aleksotas most of all) and light silicate brick; more plaster colours; some blocks of flats have coloured end walls. Walls that ended in the middle of a window row are made higher or lower, mostly by less than 1.3 m (low walls on a slope by up to 2.5 m).
- **Doors** with steps and a canopy on the wall nearest to a street; they do not open.
- **Balconies.** Blocks of flats: five arrangements, four railings, glazing, curtains, washing and flowers by flat. Brick and plastered houses: one column with one of four railings.
- **Curtains**, nets, blinds and plants for each window, drawn in the shader of the rooms (`src/rooms.js`), no extra shapes. **Shops:** sixteen fronts in place of eight, awnings of four kinds, signs that stand out from the wall. The names are general words, not real firms.

Measured at 1920×1080, High, WebGPU, with another program using the card at 99–100 %. Drive of 25 s through Šančiai at 35 m/s, right after loading and again: old 9.8 / 9.7 ms, new 10.2 / 10.0 ms (median), pictures over 50 ms: old 4 / 0, new 1 / 1. An earlier pair of drives with the new houses gave 30 and 4 such pictures, the worst 495 ms, started while the card was still overloaded (6 fps); it did not happen again and the cause is not proven. Graphics memory the same (2.36 GB). The number of small boxes in view of a place in Šančiai rose from 57,000 to 90,000.
Seen in both engines by day; at night and from the air only in WebGPU. Twice the browser gave no WebGPU and the game went on in WebGL by itself, as before this step. Traffic and people are not part of this step.

### AC. Moving traffic (`src/traffic.js`, `src/traffic.json`, `../tools/make_traffic.js`) (2027-01-01)

Cars drive along the lanes, stop at red lights, give way, keep their distance and mind the player. Graphics settings: **Traffic** Off / Light / Normal / Dense (0 / 18 / 34 / 54 cars within 300 m; fewer where there are few streets). `?traffic=Off` switches it off.

- **Where.** Only streets whose direction is known from map files already on this disk: 627 km of lanes, 940 junctions. Nothing was downloaded, by the user's decision, so most small streets of the centre have no traffic. Dead ends of small streets, and lanes that run into something solid or climb more than one metre in three, get no cars. Made by `node tools/make_traffic.js` (10 s).
- **Estimated.** Lanes follow the painted ones on Savanorių, Taikos, Kovo 11-osios, Vydūno, Karaliaus Mindaugo, Čiurlionio, Tunelio, Parodos and K. Donelaičio; elsewhere they come from the mapped middle line, the number of lanes and the width. Between J. Mačiūno a. and the station Vytauto pr. is taken as two lanes each way. Turning shares and the number of cars are invented. Where the map files end, cars turn round.
- **Signals.** Every signal head drawn in the game reports its place, direction and group, so the cars obey the lamps one sees. The crossing of S. Daukanto g. has no traffic.
- **Driving.** Distance and speed by the "intelligent driver" rule; slower in bends; priority by size of street, roundabout first, then the right-hand rule and left turns; a car that has waited long gets its turn; lane changes past slow cars; round a car left on the lane.
- **The player.** Cars stop for a walker (nearest 2.25 m in the test) and one cannot walk through them. A hit car is pushed with its own speed, and drives on after some seconds if it still stands on its lane. A standing one can be entered with E.
- **Lamps.** Stop lamps, at night tail lamps, headlights and a patch of light on the road: two extra draws for all cars, no new light sources.
- **Calm edges.** The six nearest moving cars now have their own movement in `src/calm.js`; without it they were smeared.
- **Trade-off.** No car is parked at the kerb where it would stand in a traffic lane.

Measured at 1920×1080, High, in turns without and with traffic on the same page, the card 97–99 % busy with another program (median ms per picture, off / on): WebGPU Savanorių 11.2 / 10.8, Donelaičio 13.3 / 13.1, Taikos 10.0 / 11.0; WebGL 11.9 / 13.9, 16.4 / 15.4, 10.2 / 11.8. The traffic itself takes 0.3 ms of the processor. The first time cars appeared in WebGL there was one pause of 472 ms.

**Limits.** In six minutes of simulated driving (one at each of six places, 34 cars) four pairs of cars touched for a moment at junctions. Queues form at VI forto žiedas. No indicators, buses, lorries or walkers. Cars farther than the six nearest can look slightly soft while moving.
Moving at 60 m/s along Savanorių pr. (WebGPU, in turns): off 19.9 / 16.3 ms, on 17.6 / 16.1 ms; pictures over 50 ms: off 13 / 6, on 2 / 2. The order of the runs explains part of it, so this only shows that traffic adds no pauses there.
