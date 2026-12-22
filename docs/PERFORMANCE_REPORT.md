# Performance Report — VINEET // NEXUS

## Test Environment
- **Date:** 2026-12-22
- **Environment:** Linux container (`vite build` production bundle + `gzip` byte measurement)
- **Browser / GPU:** Not available in container (`NO_BROWSER`)

## Measured Production Bundle Sizes (Final Data & Media Integration Pass)

| Asset | Raw Size | Gzip Size | Loading Strategy |
| --- | ---: | ---: | --- |
| `dist/index.html` | 2,212 B | 982 B | Critical entry document (includes `<noscript>` fallback) |
| `dist/assets/index-*.css` | 48,611 B | 8,104 B | Critical Tailwind v4 stylesheet |
| `dist/assets/index-*.js` | 1,247,581 B | 293,055 B | Initial entry (React 19, Framer Motion, Lucide, Hero/DOM/verified data) |
| `dist/assets/RoomEnvironment-*.js` | 1,333,898 B | 268,861 B | Async chunk (Three.js core + `RoomEnvironment`, loaded after Hero) |
| `dist/assets/ExhibitionStage-*.js` | 27,537 B | 7,806 B | Async chunk (dynamic `import()` inside `WorksExhibition`) |
| `dist/assets/AboutArtifact-*.js` | 11,009 B | 3,735 B | Async chunk (`React.lazy` below the fold) |
| `dist/assets/CaseStudyView-*.js` | 47,383 B | 7,720 B | Async chunk (`React.lazy` route-level split) |
| `public/assets/aistudio/Brooding_Man_and_Horse_in_Monochrome_000d7975.png` | 2,278,188 B | — (served as static PNG) | Lazy-loaded `<img>` (`1024×1535`) in About section |

*Note: Exact chunk hashes change on each build (run `npm run build` and inspect `dist/assets/` to verify current hashes).*

### Before vs. After Initial Entry JS
- **Before code-splitting (single entry):** `2,608,274 B` raw / **`569,085 B` gzip**
- **After code-splitting (initial entry):** `1,247,581 B` raw / **`293,055 B` gzip** (**−48.5% initial gzipped JS**)

## Key Optimization Changes Implemented
- **Adaptive 3D quality tiers (`ExhibitionStage.ts`):**
  - `desktop`: DPR capped `2`, `PCFSoftShadowMap` (`1024×1024`), antialias enabled, `1600×900` plate canvas textures, max anisotropy `8`.
  - `mobile` (width `< 768` or coarse pointer + `<= 4` cores): DPR capped `1.5`, shadows disabled (keeps contact shadow texture + `RoomEnvironment` IBL), antialias enabled, `1280×720` plates, max anisotropy `4`.
  - `software` (SwiftShader/llvmpipe/softpipe): DPR `1`, shadows & antialias disabled, `1024×576` plates, `gl.fenceSync` `afterDraw(cb)` loop pacing.
- **Static object & geometry reuse:** `matrixAutoUpdate = false` on gallery floor, grid, and contact shadow; shared stanchion/rail/pin geometries and materials; reduced torus segment counts on mobile in `AboutArtifact.tsx`.
- **Adaptive plate encoding (`ProjectPlatePreview.tsx`, `projectPlateCanvas.ts`):** Supports `thumb` (`800×450`), `standard` (`1280×720`), and `full` (`1600×900`) scales from one `1600×900` coordinate space, cached as WebP data URLs (`0.86` quality, PNG fallback).
- **Lifecycle & power savings:** `IntersectionObserver` + `document.visibilitychange` pausing on both 3D canvases; demand-driven single-frame updates under `prefers-reduced-motion`; `webglcontextlost` fallback; deduplicated geometry/material/texture disposal (including `contactShadowTex`).
- **Selective in-shader post-processing:** ACES tone mapping, optical vignette, Fresnel rim, subtle film grain, and scan-edge transition live inside `exhibitionShaders.ts`, avoiding heavy multi-pass full-screen bloom that blurs plate typography.

## Web Vitals & Runtime Metrics (Status)
- **LCP (target ≤ 2.5s):** NOT TESTED (no browser)
- **INP (target ≤ 200ms):** NOT TESTED (no browser)
- **CLS (target ≤ 0.1):** NOT TESTED (no browser; explicit `width`/`height` attributes and `aspect-*` containers are set to prevent shifts)
- **FPS / frame-time consistency (target ~60 FPS desktop, ≥ 30 FPS mobile):** NOT TESTED (no GPU/browser)
- **Draw calls / triangle counts / memory usage:** NOT TESTED (runtime `ExhibitionStage.getStats()` helper is exposed for inspection in a real browser)
- **Failed network requests:** NOT TESTED in browser

## Outstanding Bottlenecks / Future Opportunities
- **Portrait image optimization:** The uploaded monochrome portrait PNG (`2.28 MB`, `1024×1535`) is lazy-loaded below the fold; re-encoding it to WebP/AVIF (typically ~80–160 KB) would substantially reduce transfer size on mobile connections.
- `index-*.js` remains ~293 KB gzip (React 19 + Framer Motion + Lucide + app data). Replacing Framer Motion with lighter CSS/WAAPI primitives on non-gesture sections could further trim initial load if needed.
- External Google Fonts (`Bricolage Grotesque`, `DM Sans`, `JetBrains Mono`) depend on CDN availability; self-hosting subsetted `.woff2` files would eliminate third-party font DNS/TLS latency.
- `public/assets/aistudio/` actively serves the downloadable resume PDF (`Vineet_Wathurkar_Resume__1___2__fd260115.pdf`) and personal monochrome portrait (`Brooding_Man_and_Horse_in_Monochrome_000d7975.png`) at runtime. Any other non-runtime uploaded reference files in that folder can be moved outside `public/` before public deployment.
