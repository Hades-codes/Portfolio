# VINEET // NEXUS

An interactive 3D cyberpunk portfolio by **Vineet Vivekanand Wathurkar**, built with React, TypeScript, Three.js, and custom GLSL shaders. The portfolio presents full-stack, AI/RAG, and machine-learning projects inside a playable neon digital city.

**Live repository:** [github.com/Hades-codes/Portfolio](https://github.com/Hades-codes/Portfolio)

## Highlights

- Procedural Three.js city with reflective surfaces, custom shaders, recon drones, and animated station markers
- Five project stations with deep-link routes, holographic case-study panels, and architecture diagrams
- Keyboard, mouse, and touch navigation with an on-screen control pad for mobile devices
- Optional procedural Web Audio soundtrack and interface effects
- Responsive desktop/mobile layouts with adaptive 3D quality tiers
- Reduced-motion support, semantic landmarks, keyboard controls, and a WebGL fallback
- Verified project links, private-project disclosures, and resumé/profile content
- Async loading for large 3D and case-study modules to reduce the initial bundle

## Featured Projects

| Project | Area | Repository / Demo |
| --- | --- | --- |
| **InterruptAI** | Real-time voice AI with barge-in cancellation | [Repository](https://github.com/Hades-codes/Interruption-Recovery-from-scratch) · [Live demo](https://frontend-green-nine-28y0g3p1v6.vercel.app) |
| **InsureQ** | RAG-based insurance document QA | Private repository |
| **JobTrack** | MERN job application tracking platform | [Repository](https://github.com/Hades-codes/Job-Application-Tracker.) · [Live demo](https://job-application-tracker-rosy-alpha.vercel.app) |
| **Leaf Disease Detection** | Plant disease classification with a MobileNetV2 pipeline | [Repository](https://github.com/Hades-codes/Leaf-Disease-detection-precise-prediction) |
| **Seed Size Predictor** | Agricultural ML screening for seed size and sowing parameters | [Repository](https://github.com/Hades-codes/seed-size-prediction-seedSize-sowingDepth-sowingSpacing) |

Project routes use the pattern `/works/:slug`, for example `/works/interrupt-ai`.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Framer Motion
- **3D:** Three.js 0.188, WebGL, custom GLSL shaders
- **Build:** Vite 8
- **UI:** Lucide React
- **Audio:** Procedural Web Audio API synthesis
- **Language support:** JavaScript/TypeScript, Python, and GLSL

## Getting Started

### Requirements

- Node.js 20 or newer
- npm (or a compatible package manager)

### Installation

```bash
git clone https://github.com/Hades-codes/Portfolio.git
cd Portfolio
npm install
npm run dev
```

The development server runs on `http://localhost:3000`.

### Production Build

```bash
npm run build
npm run preview
```

The static production bundle is written to `dist/`.

### Other Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking |
| `npm run clean` | Remove generated `dist/` and `server.js` files |

## Navigation

### Desktop

| Input | Action |
| --- | --- |
| `W` / `S` or `↑` / `↓` | Move forward or backward |
| `A` / `D` or `←` / `→` | Move left or right |
| `Mouse drag` | Look around |
| `E` | Interact with a nearby station |
| `Space` | Jump |

### Mobile

Use the on-screen directional pad, interact button, and jump control. The interface also supports touch-based navigation and station selection.

## Project Structure

```text
src/
├── App.tsx                 # Application state and route handling
├── audio/                  # Procedural UI and ambient audio
├── components/cyber/       # HUD, terminal, profile, and fallback UI
├── data/                   # Typed project and profile content
├── motion/                 # Shared animation configuration
├── scene/cyberCity/        # City engine, stations, shaders, and effects
├── scene/projectPlateCanvas.ts
└── index.css               # Global styles and responsive rules
```

## Environment Variables

The portfolio itself currently runs without application environment variables. `.env.example` is included for AI Studio compatibility and documents optional `GEMINI_API_KEY` and `APP_URL` values used by hosted-generation environments.

Do not expose secret API keys in a browser-side `VITE_*` variable.

## Deployment

Deploy `dist/` to any static hosting provider that supports a Vite/React app. Configure an SPA fallback so `/works/:slug` routes are rewritten to `index.html`.

Example providers:

- Vercel
- Netlify
- GitHub Pages with an SPA routing fallback
- Cloudflare Pages

## Assets and Documentation

- [`docs/ASSET_MANIFEST.md`](docs/ASSET_MANIFEST.md) — runtime assets, 3D geometry, typography, and media provenance
- [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md) — bundle and optimization report
- [`docs/QA_REPORT.md`](docs/QA_REPORT.md) — build, route, accessibility, and QA status

The 3D geometry is generated procedurally at runtime. Project plates are authored as procedural architectural visualizations unless real media is documented separately.

## About

Vineet Vivekanand Wathurkar is a B.Tech Information Technology student at Vishwakarma Institute of Technology, Pune, focused on full-stack software, real-time AI systems, RAG pipelines, and applied machine learning.

- **Location:** Pune, India
- **GitHub:** [Hades-codes](https://github.com/Hades-codes)
- **LinkedIn:** [Vineet Wathurkar](https://www.linkedin.com/in/vineet-wathurkar-8b0534281/)
- **LeetCode:** [k_o_w](https://leetcode.com/u/k_o_w/)
- **Email:** [vineetwathurkar8483@gmail.com](mailto:vineetwathurkar8483@gmail.com)
