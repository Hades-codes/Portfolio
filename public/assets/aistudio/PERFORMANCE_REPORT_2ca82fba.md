# Performance Report — VINEET // NEXUS (The Signal City)

## Measurement Limitations
This build container does not include a hardware GPU or browser automation runner (Playwright/Lighthouse). Therefore, live FPS, frame-time percentiles, LCP/INP/CLS, and GPU memory numbers are marked **NOT MEASURED** rather than estimated or fabricated.

## Architectural Optimizations Implemented
1. **Zero GC in Render Loop**: Pre-allocated vectors (`_raycaster`, `_pointer`, `_camGoal`, `_lookGoal`, `_projVec`, `_dummy`) live outside `tick()`.
2. **Instanced Urban Geometry**: Repeated city details use `THREE.InstancedMesh` with `computeBoundingSphere()` — lane dashes (48), streetlights (10 poles/arms/heads/pools), bollards (20 bodies/caps), rooftop HVAC units, comms antennas, and outer skyline monoliths (22).
3. **Adaptive Quality Tiers (`src/scene/performance/QualityManager.ts`)**:
   - **Ultra**: pixel ratio cap `2.0`, 2K soft shadows, bloom (`0.42`), subtle vignette + grain, wet asphalt GLSL overlay on.
   - **High** (desktop default): pixel ratio cap `1.75`, 2K soft shadows, bloom (`0.34`), subtle vignette + grain, wet asphalt GLSL overlay on.
   - **Medium** (small viewport / ≤4 cores): pixel ratio cap `1.25`, 1K shadows, lighter bloom (`0.24`), wet asphalt on.
   - **Low** (software WebGL / weak hardware): pixel ratio `1.0`, shadows off, post-processing composer bypassed directly to `renderer.render()`, wet asphalt overlay hidden.
4. **Software WebGL Guard**: Detects SwiftShader/llvmpipe/softpipe via `WEBGL_debug_renderer_info`, caps pixel ratio to `1`, bypasses multi-pass post-processing, disables shadows, and paces frames with `gl.fenceSync` (`afterDraw`).
5. **Half-Resolution Bloom**: `UnrealBloomPass` runs at `0.5x` viewport width/height to cut fill-rate cost dramatically.
6. **Zero React State in Render Loop**: Player physics, radar snapshots (`radarDataRef`), station nameplate projections, and VFX particle pools update directly on DOM refs and Three.js buffers.
7. **Resource Disposal**: `postPipeline.dispose()`, `cityEnv.dispose()`, `vfx.dispose()`, `world.dispose()`, `envTex.dispose()`, and event listeners are all cleaned up on unmount and when swapping themes.
8. **Zero `backdrop-filter` Over WebGL**: All HUD overlays use solid/rgba surfaces.

## Metrics Status
| Metric | Desktop Target | Mobile Target | Measured Result |
| --- | --- | --- | --- |
| Average FPS | ~60 FPS | ≥30 FPS | NOT MEASURED (no browser/GPU in container) |
| Frame time consistency | ~16.7 ms | ≤33.3 ms | NOT MEASURED |
| `/portfolio` LCP | ≤2.5 s | ≤2.5 s | NOT MEASURED |
| `/portfolio` INP | ≤200 ms | ≤200 ms | NOT MEASURED |
| `/portfolio` CLS | ≤0.1 | ≤0.1 | NOT MEASURED |
| Draw calls / triangles | Monitored via `renderer.info` | Reduced on Low | NOT MEASURED |

## Recommended Real-Device Verification
1. Open Chrome DevTools → Performance + Rendering → Frame Rendering Stats on desktop (1440×900) and mobile (390×844).
2. Test switching `Ultra` → `High` → `Medium` → `Low` in the bottom dock and verify smooth frame pacing.
3. Run Lighthouse against `/portfolio` in production build mode (`npm run build && npm run start`).
