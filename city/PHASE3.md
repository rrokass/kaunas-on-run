# Phase 3 · Architecture and streets

This is a partial implementation on the existing city. The pre-edit baseline is Git commit `6de8ae1`. Its source archive is `phase2-museum-backup.zip`. Two further source snapshots, `phase3ab.zip` and `phase3cd.zip`, preserve incremental work. The original source packs, player physics, vehicles, controls, terrain and Soboras builder are unchanged.

## Running and building

Open `city/Kaunas-3D.html` in Chrome. It embeds geographic data and still needs network access or cached resources for Three.js and fonts. The served build is `city/index.html`. Use the existing project launcher on Windows. The portable and served pages share code. Press P, change settings, then apply to reload. Query parameters override saved preferences. Append `?gpu=webgl` to force WebGL 2. Automatic mode tries WebGPU where available.

Run these from the repository root with Node and Git. The source of truth is the build script and source modules. Direct HTML edits will be overwritten.

```sh
node city/build_city.js
node city/portable.cjs
node city/phase3-baseline.cjs
node city/test-build.cjs
node city/test-phase2.cjs
node city/test-stream.cjs
node city/test-architecture.cjs
```

## Audit and implementation

The baseline uses Three.js 0.187.0, a TSL path for WebGPU and GLSL plus EffectComposer for WebGL. It already had PBR, image-based lighting, a shadow map, ambient occlusion, atmospheric rendering, asphalt cracks, procedural landmark meshes, separate monument glass, apartment balcony stacks and shops. Its ordinary windows were part of a repeating four-by-four texture. Its landmark height-map parallax method simulated surface relief, without room depth.

| Component | Responsibility |
|---|---|
| build_city.js | Inserts the new builders into the existing template. Fails when a patch point is ambiguous or missing. |
| src/architecture.js | Shared material registry and physical properties for 20 surfaces, building profiles and reproducible painted room atlas. Only requested materials allocate GPU resources. |
| src/bays.js | Records eligible outer walls after special-building exclusions. Reuses wall UV offsets, dimensions and shop masking. Creates frames, sills, cornices, gutters, siding, joints and occasional projecting casements. |
| src/rooms.js | Indexed pane batches. GLSL and TSL both transform the camera ray into window coordinates, intersect the sides or rear of a virtual room and sample an inset atlas tile. A grazing-angle sky tint and seeded emissive response emulate glazing. |
| src/ridge.js | Fits a hip ridge to sufficiently rectangular, elongated, already pitched footprints. Nonmatching shapes keep their old construction. Religious type 5 retains its original profile. |
| src/neighbourhood.js | Storey-dependent balcony enclosures, glazed panels, rail details and entrance cabinets. Retains the old entrance, parking, antenna and air conditioner routines. |
| src/arena.js | A dedicated assembly of mullions, floor edges, glass and recessed supports on the mapped arena perimeter. The approximate interior is a shallow concourse. The collision ring and roof remain mapped. |
| src/landmarks.js and src/castle.js | Adds a clock rim and emissive dial at Town Hall. Changes brick tiling and preset-dependent pixel density on castle masonry. |
| src/streets.js and src/streetscape.js | Historic street material selection, aggregate grain, surface repairs, drain covers, tactile strips, racks, benches, bollards and utility cabinets. |
| src/perkunas.js | Uses the existing house outline and height to place a Gothic gable, bay, stair, brick walls with actual openings and a partial interior. The perimeter remains the collision shape. The stair is an obstacle. Select Perkūno namas from Go to or use ?legacyHouse for the old building. |
| address-index.cjs and src/plates.js | Exact OSM ring matching yields 7,400 addresses. Non-lite eligible buildings get a locally batched number plate. The nearest plausible wall is inferred. |
| src/graphics.js and src/render.js | Saved quality, exposure and glazing settings. |
| build_city.js radar patch | Reuse a stationary minimap until movement, orientation, waypoint or tile lifetime changes. |
| src/benchmark.js, phase3-baseline.cjs and report-phase3.cjs | Shared camera and timing harness, archived portable baseline and paired screenshot report. |
| test-architecture.cjs | Verifies winding, bay placement, shop cases, deterministic output, heights, overrides, ridge guards, one ring per custom building, settings, minimap invalidation and address coverage. |

### Detail ownership and cost

The source coordinates remain decimetres in 175 packs. The worker partitions into 256 m cells by default. The older 100, 300, 800 and 2,000 m scheduler thresholds stay in place with a nine percent retreat margin and configurable view range. The new architecture is an additional near layer. Each non-lite owner groups external walls by midpoint on a 48 m grid. A bounding radius accounts for a wall that extends outside the grid. The closest unbuilt group within the quality radius plus 14 m is prepared each frame. It has at most one frame instancing draw and one pane draw per pass. Completed groups stay attached to their chunk with a 12 m visibility margin and are disposed with it. Shared unit geometry and atlas materials survive eviction. This trades bounded local memory for reuse. The shader does not create one transparent object or light per window.

The generator uses centre coordinates rounded to decimetres and source type for override keys. Populate `archOverrides` before the first build. Use `era`, `condition` and `interior` for dimension-independent choices. Coincident parts can share a key. These are local keys, not OSM identifiers. Wall styles come from the legacy type map. District, height, pitch and stable seeds inform trim and condition. These inferences are visual suggestions and do not establish construction history or occupancy.

| Setting | Low | Medium | High | Ultra |
|---|---:|---:|---:|---:|
| frames | 0 | 1 | 2 | 3 |
| ao | 0 | 8 | 12 | 16 |
| arch | 0 | 1 | 2 | 3 |
| rooms | 0 | 1 | 2 | 3 |
| wear | 0 | 1 | 2 | 3 |
| facadeSize | 512 | 1024 | 2048 | 4096 |
| glass | 8 | 14 | 20 | 28 |
| furniture | 30 | 60 | 85 | 100 |
| filtering | 2 | 4 | 8 | 16 |
| Shared near range in metres with default pair | off | 48 | 76 | 108 |

Exposure scales automatic adaptation between 70 and 130 percent. Opacity controls the new balcony and arena panes from 25 to 75 percent, with slightly clearer house glazing. Adaptive performance can reduce AO to eight samples. The largest of the architecture, frame and interior ranges controls a group, measured from its horizontal extent. Room quality also controls atlas dimensions. Only high and ultra include shop interior overlays. The façade slider affects colour maps including paving. Asphalt retains at least its original 1K resolution. Height, packed roughness and normal maps retain their original sizes. Detail layers use original procedural sources. Some coarse noise is magnified. No 8K or photographic texture pack is included.

## Reproducing comparisons

Run each page alone in the foreground on the same display. Keep the hardware, browser, preset and visibility constant. These query strings save one local HTML capture per run. The extended mode also offers a JSON stability report when the timer expires.

```text
city/phase2-test.html?benchmark&architectureTest=before&gpu=webgl&full&quick
city/Kaunas-3D.html?benchmark&architectureTest=after&gpu=webgl&full&quick&soak
```

Use the matching saved paths as arguments to `node city/report-phase3.cjs BEFORE.html AFTER.html [STABILITY.json]`. Reports go into `city/phase3-results`. Remove quick for 3.5 s of warm-up and at least 8 s of measurement per view. Quick uses 1.2 s then 2.2 s. The sample starts after the requested cells reach their levels. It excludes most loading spikes. The harness forces Ultra, 1,300 m, 2560 × 1440, pixel ratio one, the same seeded random sequence and camera projections. It saves reduced JPEGs after measurement. The 60-view matrix uses ten locations, three camera heights and two hours. Repetition in soak mode records timings, estimated scene bytes, optional browser heap and captured errors. This is a camera-cut endurance test. It does not constitute a driving, collision or input replay. The 1% lows use the slowest one percent of animation-frame intervals. GPU time and allocated VRAM cannot be inferred from FPS. Capture overhead and timing can vary between runs.

The city comparison in phase3-results uses the archived baseline and the release build. Add &release to name the release capture. The 30-minute test uses the earlier 3C/D snapshot and includes the initial pass. Later work added the house, address plates, graphics overrides and stationary radar reuse. Append &house to both non-soak URLs to run the two supplemental locations. Pass those captures separately to the same report command. They are excluded from the ten-site averages.

## Release checks

The local test machine reported an NVIDIA GeForce RTX 4090, driver 621.47. See phase3-results/results.md for WebGL 2 timings. Across 60 paired quick samples, mean FPS fell from 181.08 to 175.92. All met the mean FPS target, none met the 45 FPS low target and 17 stayed below 1,000 draws. Treat the 1% lows as a warning about frame pacing. Each quick sample has only a handful of frames in that tail. The stability run predates the final room atlas orientation fix as well as the additions above.

The playable Chrome WebGPU session near Perkūno namas opened in walking mode with High window geometry. The dashboard recorded 1,071.2 MiB tracked GPU memory, 844.1 MiB estimated in scene, 222 chunks and 43,743 instances at 2,000 m. This single reading is separate from the WebGL comparison. It cannot certify peak device memory. The portable page bypasses the earlier loopback timeout. It still imports the renderer from a CDN. No end-to-end vehicle test was performed.

## Outstanding work

- Material recipes are defaults, not twenty delivered scanned material sets. Glass on ordinary buildings is an opaque parallax approximation with a Fresnel-like tint. There are no measured probes or screen-space reflections. The frame reveals project outward. Ordinary walls have no enterable room cutouts.
- District styles are heuristic. No inferred abandoned buildings, unverified street numbers or new claims about exact historical details. Dedicated Gothic, Renaissance, Baroque and industrial roof kits, verified mansards, modernist curved corners, accessible entrances, satellite dishes, courtyards, gardens and garages need more reference data.
- The arena uses a verified map anchor and material references. Bay spacing, framing and internal dimensions are approximations. The House of Perkūnas uses a rectangular approximation of a nearly rectangular ring. Its room divisions and decorative dimensions are inferred. The castle and Town Hall changes are refinements. Existing church, museum and other landmark builders remain. There is no new survey of the Cathedral, Vytautas Church, Resurrection Basilica, Perkūnas House, Central Post Office, Pažaislis or the Priority B set. A camera name denotes a location, not certification of a bespoke model.
- Furniture placement, wear and repairs are inferred. Street props use clearance tests and simple obstacles. Actual utilities, potholes, lane arrows, transit lanes, curb ramps, all street signs and corner cases at cell boundaries still require survey and collision review.
- Near visibility switches with hysteresis. It does not cross-fade every detail. GPU instancing limits draw submission but still processes hidden back-facing building details in an intersecting group. On-demand preparation remains main-thread work. No new occlusion system, cascaded shadows, triplanar shader, lightmap bake or global six-level mesh set was introduced.
- Old texture sources and optional GLB delivery remain intact. Newly painted canvases are uncompressed. Full source and licence inventory is in ASSETS-PHASE3.md.

## Recommended next work

Resolve the highest frame-time outliers before increasing vegetation density. Trace worker transfers, scene preparation, shadow passes and first uploads separately. Measure a compressed façade set on both renderers, including the 1% lows. Record real driving and walking replays before approving new collision shapes. For Phase 4, use the same camera matrix to check canopy occlusion, terrain seams, water edges and bridge clearance. Prioritize measured riverbank elevations and tree placement around Nemunas Island.
