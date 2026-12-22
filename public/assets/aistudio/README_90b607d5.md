# Vineet Vivekanand Wathurkar — Portfolio

A refined, approachable **Noir Stoic Editorial** portfolio built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **GSAP + ScrollTrigger**, **Lenis**, **Framer Motion**, and a lazy-loaded **Three.js + GLSL** ambient wave surface.

## Adding Your Personal Photograph (Optional)

Drop your original monochrome photograph into:

```text
public/images/vineet-portrait.jpg
```

The Hero portrait frame automatically loads it untouched (`object-cover`) inside its hairline-bordered editorial frame with zero filters or overlays. Until that file is added, the frame gracefully displays the minimalist halftone marble reference artwork (`public/images/marble-glitch.jpg`).

## Animation & Performance Architecture

- **Single Smooth-Scroll Loop**: `Lenis` is synchronized strictly with `GSAP` via `gsap.ticker` (`lagSmoothing(0)`) — zero competing `requestAnimationFrame` loops.
- **React Strict Mode Safety**: All GSAP animations and `ScrollTrigger` instances live inside `gsap.context()` + `gsap.matchMedia()` with full `.revert()` / `.kill()` cleanup on unmount.
- **Zero Redundant Layout Engines**: `Framer Motion` handles component transitions, shared-layout filter tabs (`layoutId`), and the case study drawer. `Auto-Animate` and duplicate scroll-reveal systems (`AOS`, `ScrollReveal`, `Lax.js`) were intentionally omitted to avoid competing engines.
- **Lazy 3D & WebGL**: `AmbientField.tsx` dynamically imports `three` on `requestIdleCallback`, caps DPR (`1.0` on mobile, `1.5` max on desktop), pauses when scrolled out of view via `IntersectionObserver`, and provides a pure CSS fallback when WebGL is unavailable or `prefers-reduced-motion` is enabled.
- **Accessibility**: Full `prefers-reduced-motion` support, fine-pointer-only custom cursor, semantic HTML5 headings, keyboard-accessible case study drawer (`Esc` to close), and screen-reader-friendly plain-text DOM.

## SEO & AI Discoverability

- `src/app/layout.tsx`: Open Graph, Twitter/X card, canonical URL, and JSON-LD structured data (`Person`, `WebSite`, `SoftwareSourceCode`).
- `src/app/robots.ts` & `src/app/sitemap.ts`: Dynamic `/robots.txt` and `/sitemap.xml`.
- `public/llms.txt` & `public/llms-full.txt`: Accurate, grounded summaries for AI/LLM discovery tools.

## Local Development

```bash
npm install
npm run dev
npm run build
```

## Notes on Pending Verification Items

- Add your personal photo to `public/images/vineet-portrait.jpg`.
- Update `SITE_URL` in `src/data/portfolio.ts` once your final domain is deployed.
- Add credential IDs/verification links for the **Udemy Python Programming** and **IBM DevOps & Software Engineering** certifications.
- Add a public repository link for **InsureQ** and verification methodology notes for the **Seed Size Predictor** 97.5% figure if desired.
