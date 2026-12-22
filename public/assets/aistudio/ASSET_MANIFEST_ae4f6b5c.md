# Asset Manifest — VINEET // NEXUS (The Signal City)

Every runtime asset in this project is **procedurally generated in TypeScript / WebGL / HTML5 Canvas / Web Audio API**. Zero unhosted external `.glb`, `.gltf`, `.mp4`, `.png`, `.jpg`, or `.mp3` files are referenced, eliminating asset 404 failures and third-party licensing uncertainty.

| Asset Group | Source File | Type | Source / License | Optimization State |
| --- | --- | --- | --- | --- |
| Rectilinear district grid & AABBs | `src/scene/city/cityLayout.ts` | Procedural data | Original (Project) | Mulberry32 PRNG (`20261224`); zero circular arena rings |
| Towering skyscraper canyon, 3 skybridges, 8 aerial shuttles | `src/scene/city/buildings.ts` | Procedural 3D (`THREE.Group` + `InstancedMesh`) | Original (Project) | Shared unit geometries; vertical neon edges; instanced HVAC/spires/beacons |
| Continuous `360×360` wet dark ground, express avenues, cross-boulevard, crosswalks, streetlights, bollards, 16 cruisers | `src/scene/city/roads.ts` | Procedural 3D (`InstancedMesh`) | Original (Project) | Seamless rectilinear basalt grid; zero circular island/ring road |
| Articulated NPCs (`Aria` guide, `Kael` curator, `Vex` DJ + booth/8-bar EQ/turntables) & `Hidden Signal Terminal` | `src/scene/city/npcs.ts` | Procedural 3D (`THREE.Group`) | Original (Project) | Shared geometries; music-reactive equalizer; generous hit cylinders |
| Street props (kiosks, benches, utility boxes, steam plumes, 4 courier bots, 32-tower distant skyline) | `src/scene/city/streetDetails.ts` | Procedural 3D + `CanvasTexture` | Original (Project) | Shared geometries aligned to sidewalks |
| Wet asphalt PBR maps & 4 lit window facade textures | `src/scene/city/cityMaterials.ts` | Procedural `CanvasTexture` | Original (Project) | `SRGBColorSpace` on albedo/emissive, `NoColorSpace` on data maps; anisotropy <= 8 |
| `18m × 7.2m` Project Monolith (dual-canvas GLSL shader-wipe) + 4 vertical displays + 2 suspended banners | `src/scene/city/billboards.ts` | Procedural 3D + dual `1280×512` `CanvasTexture` + GLSL | Live from `src/data/profile.ts` | Smooth scan-edge crossfade between slides; flanking `‹`/`›` 3D buttons |
| 14 projecting vertical neon blade signs | `src/scene/city/neonSigns.ts` | Procedural 3D + `CanvasTexture` | Original (Project) | Mounted inward from canyon walls; legacy torus rings removed |
| Expanded `180×180` wet puddle overlay, light shafts, 8 corridor mist banks | `src/scene/city/buildCity.ts` & `cityShaders.ts` | Custom GLSL `ShaderMaterial` | Original (Project) | Quality-gated (`wetReflections`); refined `#FF174D`/`#32CFFF`/`#AC73FF` palette |
| Mood-matched PMREM environment reflection map | `src/scene/city/cityEnvironmentMap.ts` | Procedural `PMREMGenerator` | Original (Project) | Regenerated & disposed cleanly on theme switch |
| Playable characters (`nexus`, `orb`, `drone`, `car`, `astronaut`) + 4 PBR skins (`Stealth`, `Signal`, `Crimson`, `Titanium`) | `src/scene/buildModels.ts` & `src/data/characters.ts` | Procedural articulated `THREE.Group` | Original (Project) | Shared hull/trim/flare materials updated live by `applySkinToWorld()` |
| Post-processing pipeline (`EffectComposer`, `UnrealBloomPass`, vignette/grain) | `src/scene/effects/PostProcessing.ts` | Three.js addons | Three.js (MIT) | Disabled/degraded on `isSoftwareGl` & low quality |
| Procedural ambience, SFX & 3-track DJ synth (`Nocturne Drive`, `Neon Horizon`, `Deep Pulse`) | `src/audio/soundEngine.ts` | Web Audio API synth | Original (Project) | 0 KB network; muted by default; clean interval/node `dispose()` |

## External Assets Not Implemented
- External `.glb`/`.gltf`/`.vrm` hero models (`GLTFLoader` + `AnimationMixer`) and external `.mp4` `VideoTexture` project videos are **not bundled** in this repository. All character models, animations, and project display transitions run procedurally at zero network cost.
