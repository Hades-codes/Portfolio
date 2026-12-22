# Asset Manifest — VINEET // NEXUS

## 3D Scenes & Procedural Geometry
All 3D geometry is generated procedurally at runtime via Three.js (`^0.188.0`, MIT License) — zero external `.glb`/`.gltf` downloads required.

| Asset | Source File | Description | License | Optimization Status |
| --- | --- | --- | --- | --- |
| Monumental Exhibition Rig | `src/scene/ExhibitionStage.ts` | Plinth, twin stanchions, anodized bezel frame, accent bar, recessed 16:9 screen plane, floating parallax back-frames, gallery floor, hairline grid | Original project code | Shared geometries/materials, static matrices frozen, adaptive DPR/shadow tiers |
| Exhibition Screen Shader | `src/scene/exhibitionShaders.ts` | Custom GLSL `ShaderMaterial` (directional wipe, sheen, Fresnel edge, subtle grain, optical vignette, ACES tone mapping, sRGB output) | Original project code | Single-pass integrated shader (no multi-pass bloom), `uReducedMotion` support |
| Procedural Studio IBL | `three/examples/jsm/environments/RoomEnvironment.js` | Runtime PMREM environment map for metallic reflections | Three.js (MIT) | Split into async chunk via dynamic import |
| Architectural Sculpture | `src/components/AboutArtifact.tsx` | Faceted octahedron core, brushed-metal rings, crimson calibration arc, corner datum pins | Original project code | Lazy-loaded below the fold, reduced mobile segments, demand-driven reduced motion |

## Photography, Documents & Runtime Media
| Asset | Source / URL | Format / Size | Provenance | Status |
| --- | --- | --- | --- | --- |
| Personal Monochrome Portrait | `/assets/aistudio/Brooding_Man_and_Horse_in_Monochrome_000d7975.png` (`public/assets/aistudio/...`) | PNG (`1024×1535`, `2,278,188 B`) | Uploaded by Vineet Wathurkar | Active in About section (`object-cover object-[50%_40%]`) |
| Resume PDF | `/assets/aistudio/Vineet_Wathurkar_Resume__1___2__fd260115.pdf` (`public/assets/aistudio/...`) | PDF | Uploaded by Vineet Wathurkar | Active download link (`download="Vineet_Wathurkar_Resume.pdf"`) |

## Textures & Visual Plates
| Asset | Source File | Resolution | Format | License / Provenance |
| --- | --- | --- | --- | --- |
| Project System Plates (5 variants) | `src/scene/projectPlateCanvas.ts` | `1600×900` (desktop 3D / lightbox), `1280×720` (mobile 3D / hero), `1024×576` (software GL), `800×450` (index thumbs) | Runtime `CanvasTexture` / cached WebP data URL (`0.86`, PNG fallback) | Original conceptual plates (labeled as pending real captures) |
| Plinth Contact Shadow | `src/scene/ExhibitionStage.ts` | `256×128` | Runtime `CanvasTexture` | Original procedural radial gradient; disposed on unmount |

## Typography
| Family | Source | Weights | License | Loading |
| --- | --- | --- | --- | --- |
| Bricolage Grotesque | Google Fonts (`index.html`) | 400, 500, 600, 700 | SIL OFL 1.1 | `preconnect` + `display=swap` |
| DM Sans | Google Fonts (`index.html`) | 400, 500, 600 | SIL OFL 1.1 | `preconnect` + `display=swap` |
| JetBrains Mono | Google Fonts (`index.html`) | 400, 500 | SIL OFL 1.1 | `preconnect` + `display=swap` |

## Audio
| Asset | Source File | Size | License | Notes |
| --- | --- | ---: | --- | --- |
| Procedural Web Audio Synth | `src/audio/uiAudio.ts` | 0 B external media | Original project code | Zero MP3s; muted by default; lazy `AudioContext` on user toggle; ambient pad (A1/E2), UI ticks, transition sweeps |

## Verified External Destinations
- **GitHub Profile:** `https://github.com/Hades-codes`
- **LinkedIn:** `https://www.linkedin.com/in/vineet-wathurkar-8b0534281/`
- **LeetCode:** `https://leetcode.com/u/k_o_w/`
- **Interrupt AI Repo / Live Demo:** `https://github.com/Hades-codes/Interruption-Recovery-from-scratch` · `https://frontend-green-nine-28y0g3p1v6.vercel.app`
- **JobTrack Repo / Live Demo:** `https://github.com/Hades-codes/Job-Application-Tracker.` (trailing period confirmed) · `https://job-application-tracker-rosy-alpha.vercel.app`
- **Leaf Disease Detection Repo:** `https://github.com/Hades-codes/Leaf-Disease-detection-precise-prediction`
- **Seed Size Predictor Repo:** `https://github.com/Hades-codes/seed-size-prediction-seedSize-sowingDepth-sowingSpacing`
- **InsureQ:** Private (no public repository or live demo URL)

## Optional Future Media Uploads
- **Project Screenshots & Demo Videos (5 projects):** Optional upgrade (`ProjectPlatePreview` and `ExhibitionStage` automatically support real `videoUrl` / `posterUrl` / screenshots once supplied).

## Non-Runtime Uploaded Reference Files
- Aside from `Vineet_Wathurkar_Resume__1___2__fd260115.pdf` and `Brooding_Man_and_Horse_in_Monochrome_000d7975.png` (both actively used at runtime), any other files in `public/assets/aistudio/*` are not loaded by the app and can be relocated outside `public/` prior to final external deployment.
