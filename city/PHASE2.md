# Kaunas Phase 2 · streaming and level of detail

The reference is commit d7029aaa4375c76e1bec2f6acceaae3dd84600c6. A pre-edit archive is in phase1-backup.zip at the project root. No map, source pack, elevation image or Soboras model was edited. The portable page now takes the same landmark definitions as the served page.

## Build and run

From the repository root, run the following developer commands with Node and Git.

```sh
node city/build_city.js
node city/portable.cjs
node city/compare.cjs
node city/test-build.cjs
node city/test-phase2.cjs
node city/test-stream.cjs
```

Run-Kaunas.cmd starts the existing server on Windows. The regular entry is city/index.html. The portable city/Kaunas-3D.html embeds the map and elevation and can be opened in a browser. Both pages still import Three.js 0.187.0 and addons from jsDelivr. No new player installation or browser extension is needed. The existing WebGPU selection, WebGL 2 fallback, physical materials, sky, shadows, time controls and game input remain in place.

## Data flow and modified components

- build_city.js, phase2.cjs and portable.cjs assemble both builds and generate SHA-256 content identifiers. Rebuild both after changing data. The original source format stores decimetres in 500 m cells, grouped into 2 km packs.
- src/assets.js, partition.js and boot.js fetch three packs concurrently, parse geographic JSON and repartition in one Blob worker, prepare transferable grid indices and yield between startup blocks. A synchronous fallback handles disabled workers. Cache Storage uses a versioned namespace and file keys. A dataset change retires the previous namespace. Quota errors allow uncached reads. Portable map assets use gzip and DecompressionStream. The worker does not use a separate WASM runtime. Parsing and object ownership mainly operate on JS arrays. Measure structured clone cost before moving numeric work to WASM.
- src/sec1.js accepts ?chunk=192, 256, 384, 500 or 512. The default is 256 metres. Buildings belong to their original bounding-box centres, mapped trees to their points. For roads, streams and areas each destination tile gets a copy from exactly one overlapping source cell per feature. Source coordinates remain unchanged. The road builder still owns segments by midpoint.
- src/scheduler.js and stream.js select tiles every 250 ms by horizontal player distance to the nearest tile edge. Normal camera and player positions track each other. Four seconds of motion prediction are capped at 450 m. Teleports reset prediction. A pending load retains the existing tile until its replacement data arrives. One synchronous scene build and up to two retirements run per frame. Disposal respects shared geometry, releases terrain maps, masks and instance buffers and removes collision, carving and road samples by owner.
- src/ground.js and gpu.js use a 160 by 160 coverage mask on both renderers, shared terrain coordinates and 10 m skirts at mixed mesh densities. Existing DEM spacing is 20 metres. Water sampling changed from 6 to 5 m and the surface from 14 to 10 m. This refines sampling of existing data. The shoreline has no new survey data. streets.js and neighbourhood.js remove fixed tile assumptions around the bridge and basilica.
- src/graphics.js adds adaptive/manual resolution, view range, tree density, water reflections and shadow radius under P. Saved choices use localStorage with URL overrides. Adaptive range can shrink to 55% of the selected radius. Shadow map resolution, MSAA, tone controls and presets are retained.
- src/perf.js displays frame time and FPS traces, wall time on the main thread, WebGL elapsed queries where available, WebGPU queue latency, pack queue, cache hits, resident meshes, instance and LOD counts. Frustum counts are conservative cell bounds. Buffer and texture sizes estimate CPU arrays and uncompressed texels with mip overhead. They omit driver allocations and render targets. WebGPU queue latency is not GPU execution time.
- src/benchmark.js, compare.cjs and phase1-test.html provide paired runs. The test scripts above use Node built-ins only.

## Detail policy

| Level | Nominal horizontal distance | Treatment |
|---|---|---|
| 0 | 0–100 m | Full architecture, vegetation and approximately 2 m terrain |
| 1 | 100–300 m | Reuse buildings and materials, thin fine foliage, approximately 4 m terrain |
| 2 | 300–800 m | Reduced trim and roads, instanced tree crowns, 192 px terrain paint and 8 m grid |
| 3 | 800–2,000 m | Oriented instanced proxies for simple flat roofs, original complex footprints and pitched roofs, 96 px paint and 16 m grid |
| 4 | Beyond range | Retire geometry over the citywide terrain and overview |

The default range is 2 km. There is a 9% downgrade margin, plus an 80 m retirement margin. Selected landmark tiles use a 1.6 distance multiplier set in boot.js. The city retains existing shared facade atlases and instance batches for panel details, signs, lamps, benches and fences. Three.js performs per-mesh frustum culling. Distant chunk casters are suppressed. Transparent surfaces receive a later default order. No citywide merging. Occlusion queries were deferred because delayed results can hide landmarks after rapid turns and would require separate backend validation. The terrain and entire building tiers still swap discretely. Fine foliage thins progressively. Changes in procedural tree positions and visible transitions are possible.

## Optional model authoring

No source GLBs, glTF files or KTX2 textures were present. Existing city assets remain procedural. models.cjs accepts a separate source directory through node city/models.cjs SOURCE_DIRECTORY. It uses glTF Transform CLI and Khronos KTX tools on an authoring machine. Set GLTF_TRANSFORM_JS to the CLI JS entry if needed on Windows. The script validates inputs and outputs, requests Meshopt, UASTC Basis/KTX2 with the encoder's mip chain, and writes 1024, 2048 and 4096 size variants and a hashed manifest under city/models. Originals remain outside the output directory. src/models.js provides loadCityModel(manifest[id], level) with lazy Three.js loaders and the Meshopt and Basis decoders. No current landmark calls it. The CLI, encoder and sample model were unavailable here. Validate the optional path and inspect generated mip counts before deploying imported models.

## Before and after

Measured in Node on the same geographic samples at 1,300 m. Each figure averages 100 calls to the extracted selection routine after ten warmups. This isolates empty-residency selection with pack I/O stubbed, no actual scene construction and no GPU. Timing varies by machine. The moving sample advances 6.4 m per call without real-time pacing. Full area counts whole tiles in the highest two tiers versus Phase 1's full tier, without subtracting empty land or water.

| Sample | Phase 1 ms | Phase 2 ms | Phase 1 full km² | Phase 2 full km² |
|---|---:|---:|---:|---:|
| Bridge | 0.034 | 0.183 | 3.25 | 0.590 |
| Old Town | 0.030 | 0.174 | 3.25 | 0.655 |
| Laisvės | 0.037 | 0.168 | 3.00 | 0.655 |
| Žaliakalnis | 0.031 | 0.173 | 3.25 | 0.655 |
| Šilainiai | 0.031 | 0.161 | 3.00 | 0.590 |
| Aleksotas vegetation | 0.034 | 0.162 | 3.00 | 0.721 |
| Historical architecture | 0.030 | 0.160 | 2.75 | 0.590 |
| Moving sample | 0.033 | 0.173 | 3.125 | 0.624 |

Selection costs increased. Old Town requires 101 tiles versus 32 at matched range and 224 at the new 2 km default. The smaller full-detail area does not establish an FPS improvement. All 175 packs retained 98,967 building records and 3,208 mapped trees at all five sizes. Synthetic cross-pack ownership, grid bounds, shared terrain samples, portable asset equivalence and syntax checks passed. The scheduler simulation tested movement, eviction, cache reuse and worker/fallback decoding with in-memory browser APIs and stub scene builders. Both runs ended at 107 resident cells and four cache hits.

## Browser verification and Phase 3

The browser refused localhost connections during this run. No current 1440p frame rates, GPU timings, extended memory results, visual checks or full gameplay regressions are verified. The older PHASE1.md results used a different harness.

Use city/phase1-test.html and city/index.html with ?benchmark&gpu=webgl and then ?benchmark&gpu=webgpu. Verify the reported backend. Both use the same seeded views, Ultra, 2560 × 1440, pixel ratio 1, 1,300 m, 3.5 s warmup and 8 s sample. The final pass moves the camera at 80 m/s for 640 m. It simulates traversal rather than driving a vehicle. Run three paired trials per backend, separately with cold and warm caches. Compare median FPS, p95 frame time, draw calls, triangles and tracked memory. Require sustained 60 FPS and check against 16.7 ms. Verify walking, jumping, flight, teleport, map, waypoints, time of day, collision, bridge stairs, landmark interiors and repeated district changes on both renderers.

Prioritize profiling long synchronous tile builds and GPU upload spikes. Move independent numeric mesh work into transferable buffers and split remaining work by frame budget. Compare per-tile draw costs at 256 and 384 m. Follow with continuous terrain edge morphing, measured occlusion trials and a 30-minute repeated route with memory snapshots. Test one representative compressed model before expanding the pipeline.
