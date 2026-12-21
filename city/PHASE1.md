# Kaunas 3D | Phase 1 rendering audit

## Running the city

Serve the existing project root over localhost or HTTPS and open /city/index.html. The city runs entirely in the browser. Node is only needed to regenerate index.html with `node city/build_city.js` after source edits. The builder combines game.html with city/src modules. Edit those sources, since the next build overwrites index.html.

Press **P** or click the FPS badge. Escape releases the mouse. Apply and reload carries position, heading, travel mode, waypoint and time through session storage when available. Settings stay in the URL. The backend switch also reloads. Use ?gpu=webgl to force classic WebGL 2 or remove the query for automatic selection.

| Preset | Pixel ratio cap | Shadow map | MSAA | AO samples |
|---|---:|---:|---:|---:|
| Low | 0.8 | off | off | off |
| Medium | 1 | 1024 | off | 8 |
| High (default) | 1.5 | 2048 | 4x | 8 |
| Ultra | 2 | 4096 | 4x | 16 |

Normal play adapts resolution to frame rate and device pixel ratio. Shadows, MSAA and ACES, Neutral or Reinhard tone mapping can be set independently.

## Architecture and changes

- The generated city already used Three.js 0.187.0 via a jsDelivr import map. The older base template version is superseded during generation. Kept r187 and repaired its experimental WebGPU integration. The CDN requires network access on first use.
- WebGPU uses Three.js WebGPURenderer, TSL and RenderPipeline. WebGL 2 uses WebGLRenderer, EffectComposer and GLSL. Missing WebGPU selects WebGL 2 directly. Startup failures, unusable adapters, validation or allocation errors and device loss can trigger a reload into WebGL 2. A browser with neither API cannot render this city.
- Shared MeshStandardMaterial PBR surfaces use the existing time-dependent sky filtered by PMREM for HDR environment lighting. Added glass roughness and partial reflections to eligible near landmarks, with perspective interior mapping behind solid facades. Preserved existing transparent windows and modeled frames. The Resurrection Basilica candle and star art glass is an interpretation. Room imagery does not create accessible interiors.
- The city streams about 99,000 OSM buildings across 11 districts in 500 m chunks grouped into packs. Full detail near the player and lighter distant chunks keep the whole city out of the active scene. Flight expands visibility. Terrain combines elevation data, a coarse ground surface and local detail. Geometry merging and instancing already cover repeated buildings, trees and street furniture.
- Repeated Aleksotas bridge box sections now share geometry through instancing. This trades more submissions for less duplicated geometry. With the new glazing included, the WebGL bridge view uses 11 fewer geometry resources, 48 more draws and two more textures. Overall estimated scene memory barely changed. There is no separate active drivable vehicle or moving traffic renderer in the city entry point to benchmark.
- The two pipelines share requested settings, but WebGPU reconstructs AO normals from depth and lacks the separate WebGL denoise stage. WebGL multipass counters include repeated geometry submissions. Different renderer bookkeeping and effects prevent interpreting lower counters as fewer buildings or a proportional speedup.

## 2560 × 1440 test

Run `node city/benchmark.cjs city/phase1-before.html` to instrument the archived pre-change city. Open each address separately in the foreground on the same machine and wait for Benchmark complete.

1. /city/baseline-test.html?benchmark=1&gpu=webgl
2. /city/index.html?benchmark=1&gpu=webgl
3. /city/index.html?benchmark=1&gpu=webgpu

Check the reported backend and render size. The harness fixes the render buffer, pixel ratio 1, 16:9 camera, procedural seed, time 17:36, 4096 PCF shadows, 4x MSAA, 16 AO samples and ACES. It disables adaptation and player motion. Both cameras share the same 32 loaded spawn chunks. View 1 looks over Aleksotas bridge from (85,48,425), yaw 0, pitch -0.24. View 2 covers Old Town from (35,64,100), yaw 0.32, pitch -0.44. Each warms for 3.5 seconds and samples 8 seconds of browser frame intervals. These include scheduling and submission, not isolated GPU execution.

| View | Pipeline | Frames | FPS | Mean ms | p95 ms | Draws | Triangles | Textures | Geometries | Tracked GPU MiB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Bridge | Original WebGL 2 | 1053 | 131.61 | 7.60 | 9.90 | 2286 | 16,493,905 | 343 | 973 | unavailable |
| Bridge | Updated WebGL 2 | 1076 | 134.49 | 7.44 | 8.90 | 2334 | 16,520,089 | 345 | 962 | unavailable |
| Bridge | Updated WebGPU | 594 | 74.29 | 13.46 | 16.60 | 1182 | 8,262,887 | 326 | 961 | 893.6 |
| Old Town | Original WebGL 2 | 1318 | 164.85 | 6.07 | 7.80 | 1638 | 16,407,951 | 343 | 974 | unavailable |
| Old Town | Updated WebGL 2 | 1410 | 176.23 | 5.67 | 6.50 | 1642 | 16,414,071 | 345 | 963 | unavailable |
| Old Town | Updated WebGPU | 971 | 121.38 | 8.24 | 11.00 | 836 | 8,209,878 | 333 | 962 | 908.5 |

Final runs in the local in-app browser, one per configuration. GPU model and driver were not recorded. An earlier original WebGL run reached 94.71 and 132.22 FPS respectively, so run variability exceeds the small WebGL improvements. The original build used WebGL by default. Its experimental WebGPU path could not provide a valid native baseline.

Resource counts are end-of-view snapshots across passes. The shared estimator counts unique scene attribute arrays and approximate material texture bytes including mipmaps, excluding render targets and driver overhead. It measured 620.7 MiB before and 620.6 MiB after in each view. WebGPU tracked allocations overlap with this estimate. Do not add them. Total physical VRAM usage is unavailable. GPU queue latency measures time until submitted work finishes, including queued frames.

## Validation and limits

Regenerated the city and checked module syntax. Exercised launch, forward movement, flight, map, landmark travel, time changes, dashboard, preset and backend reloads, and recovery from WebGPU initialization errors. Device removal and every district, collision, vehicle and control combination were not tested.

Both fixed scenes cleared 60 FPS on average. WebGL 2 was faster on this machine. A live jump to the basilica briefly fell to about 7–11 FPS before recovering. The stationary benchmark excludes that streaming cost. Profile chunk generation, shader compilation and GPU uploads during travel before claiming sustained 60 FPS throughout the city.
