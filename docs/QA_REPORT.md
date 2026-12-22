# QA Report — VINEET // NEXUS

## Test Environment
- **Date:** 2026-12-22
- **Runtime:** Linux container, Node.js, Vite 8.3.0, React 19.0.1, TypeScript 7.0.2
- **Browser / GPU:** None available (`NO_BROWSER` confirmed — no Chromium, Chrome, or Playwright binary installed in this environment).
- **Build scripts tested:** `npm run build` (`vite build`), `npm run lint` (`tsc --noEmit`).
- **Unit / Integration test runner:** None configured in `package.json`.

## Features & Checks Executed

| Check | Status | Notes |
| --- | --- | --- |
| Legacy game / circular arena / HUD removal | PASS | Grep audit across `src/` and `index.html` confirmed zero legacy game, arena, player, score HUD, or placeholder strings. |
| Production build (`vite build`) | PASS | Compiled cleanly with code-split async chunks for `CaseStudyView`, `ExhibitionStage`, `AboutArtifact`, and Three.js `RoomEnvironment`, plus bundled monochrome portrait. |
| TypeScript check (`tsc --noEmit`) | PASS | Zero errors, zero disabled checks. |
| Lint check (`npm run lint`) | PASS | `package.json` runs `tsc --noEmit`; no ESLint config is present in this Vite workspace root. |
| Unit / E2E tests | NOT TESTED | No test runner configured in `package.json`. |
| HTTP smoke checks on dev server | PASS | HTTP `200` on `/`, `/works/interrupt-ai`, `/works/insureq`, `/works/jobtrack`, `/works/leaf-disease-detection`, `/works/seed-size-predictor`, `/works/non-existent`, and `/assets/aistudio/Vineet_Wathurkar_Resume__1___2__fd260115.pdf`. |
| External URL integrity audit | PASS | Live-verified GitHub profile (`Hades-codes`), LinkedIn, LeetCode (`k_o_w`), 4 public GitHub repos (including confirmed trailing period on `Job-Application-Tracker.`), and 2 live Vercel deployments (`HTTP 200`); `InsureQ` stays honestly marked private. Contact links use `mailto:vineetwathurkar8483@gmail.com` and `tel:+917410158301`. |
| Verified resume & profile integration | PASS | Integrated MAA Meditation & Wellness internship (`Oct 2025 – Dec 2025`), Vishwakarma Institute of Technology, Pune (`B.Tech IT, 2023 – 2027, CGPA: 8.41`), technical skills, certifications (Udemy Python, IBM DevOps & Software Engineering), Investment Forum Coordinator role, downloadable Resume PDF, and user-uploaded personal monochrome portrait. |
| Zero `TODO`/`FIXME`/`console.log`/`window.alert`/`window.open` | PASS | Grep audit confirmed zero hits in `src/` and `index.html`. |
| Skip-to-content link & landmarks | PASS (code) | `.skip-link` jumps to `<main id="main-content" tabIndex={-1}>`; semantic `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, `role="tablist"`/`role="tabpanel"`, `aria-live="polite"`. |
| Secondary text contrast (`#848C9F`) | PASS (calculated) | Lifted `--color-ink-dim` and `.text-[#6E7588]` override to `#848C9F` (~5.95:1 on `#07080B`, ~5.73:1 on `#0C0E14`, ~5.45:1 on `#12151E`). |
| Live visual QA across desktop/tablet/mobile viewports (`1920×1080`, `1440×900`, `1366×768`, `1024×768`, `768×1024`, `430×932`, `390×844`, `360×800`, landscape) | NOT TESTED | Requires real browser / headless Chromium. |
| WebGL shader output, reflections, lighting, FPS | NOT TESTED | No GPU or browser available in container. |
| Keyboard / screen-reader live session testing | NOT TESTED | Verified statically in JSX/ARIA; interactive assistive-tech test not run. |
| Pointer parallax, touch swipe, audio playback, clipboard API | NOT TESTED | Requires real browser session. |
| Reduced-motion live visual verification | NOT TESTED | Implemented via `MotionConfig reducedMotion="user"`, `useReducedMotion()`, CSS `@media (prefers-reduced-motion: reduce)`, demand-driven 3D rendering, and paused `<video>` autoplay; not visually recorded in browser. |
| WebGL fallback live failure test | NOT TESTED | Implemented via constructor `try/catch`, `webglcontextlost` listener, and static `ProjectPlatePreview`/SVG fallbacks; not forced in browser. |
| Production deployment verification | NOT TESTED | Verified locally against `vite build` / dev server only; external deployment must be verified after publishing. |

## Bugs Found & Fixed (Phases 8–9)
1. **GPU texture leak (`ExhibitionStage.ts`):** `contactShadowTex` (`CanvasTexture` on contact shadow `MeshBasicMaterial.map`) was not disposed on unmount. Fixed by deduplicating and disposing unique `.map` textures alongside geometries and materials.
2. **Missing tab-visibility pause & WebGL context-loss fallback (`ExhibitionStage.ts`, `AboutArtifact.tsx`):** Added `document.visibilitychange` pausing and `webglcontextlost` fallback handling.
3. **Continuous rendering under reduced motion (`ExhibitionStage.ts`, `AboutArtifact.tsx`):** Switched both renderers to demand-driven single-frame updates when `prefers-reduced-motion` is enabled.
4. **360px horizontal overflow risk (`ContactFooter.tsx`):** Email CTA button used `whitespace-nowrap`, which could overflow 360px screens. Updated to wrap gracefully on narrow viewports (`break-all sm:break-normal`, `max-w-full`).
5. **Narrow viewport 3D framing (`ExhibitionStage.ts`, `AboutArtifact.tsx`):** Replaced hardcoded `targetZ` stops with aspect- and FOV-aware framing distance so portrait phones and narrow tablets do not clip the display bezel/plinth.
6. **Sub-AA muted caption contrast (`src/index.css`):** `#6E7588` measured ~4.18–4.34:1 on obsidian/stage backgrounds; lifted to `#848C9F` (~5.45–5.95:1).
7. **Unbounded global arrow keys (`WorksExhibition.tsx`):** Scoped `ArrowLeft`/`ArrowRight` navigation to when the Works section is visible on screen and ignored `[role="slider"]`.
8. **Dangling stop timer on unmount (`uiAudio.ts`):** Cleared pending ambient fade-out timer and stopped/disconnected oscillator nodes synchronously in `dispose()`.
9. **Heavy initial JS bundle (`App.tsx`, `WorksExhibition.tsx`, `AboutExperienceSection.tsx`):** Split `CaseStudyView`, `ExhibitionStage`, `AboutArtifact`, and Three.js `RoomEnvironment` into async chunks while rendering the static architectural plate immediately.

## Remaining Optional / Parked Items
- Final production **`SITE_URL`** (needed before generating canonical URLs and `sitemap.xml`).
- **InsureQ** public repository URL (currently stays honestly marked private).
- **Seed Size Predictor** training/split notebook for full independent audit of the resume-reported `97.5%*` classification accuracy.
- Optional credential IDs / verification links for **Udemy Python Programming** and **IBM DevOps and Software Engineering**.
- Optional real **project screenshots or short demo videos** to upgrade the conceptual project plates.
- No automated ESLint config or Playwright/Vitest suite exists in the repository root.
