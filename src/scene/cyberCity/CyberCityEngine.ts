import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { createCyberAvatar, type CyberAvatarHandle } from './cyberAvatar';
import {
  CyberPostShader,
  createCyberRain,
  createFxPulseManager,
  createSkySearchlights,
  createSkyTraffic,
  type CyberRainHandle,
  type FxPulseManager,
  type SearchlightsHandle,
  type SkyTrafficHandle,
} from './cyberEffects';
import {
  createCyberDrones,
  createDataStreams,
  createPlazaSonar,
  createSkyPortal,
  type CyberDronesHandle,
  type DataStreamsHandle,
  type PlazaSonarHandle,
  type SkyPortalHandle,
} from './cyberExtraEffects';
import {
  CyberReflectorShader,
  createHoloBillboardMaterial,
} from './cyberCityShaders';
import {
  createAmbientAtmosphere,
  type AmbientAtmosphereHandle,
} from './particles/ambientAtmosphere';
import {
  createIntroMotes,
  type IntroMotesHandle,
} from './particles/introMotes';
import {
  AMBIENT_SPARK_POINTS,
  createVolumetricAtmosphere,
  type VolumetricAtmosphereHandle,
} from './environment/environmentalAnimations';
import {
  createCinematicCameraController,
  type CinematicCameraController,
} from './camera/cinematicCamera';
import {
  createWaypointGuide,
  type WaypointGuideHandle,
} from './environment/waypointGuide';
import {
  createHeroCenterBillboardTexture,
  createKeycapTexture,
  createMatrixBillboardTexture,
  createSkyscraperFacadeTexture,
  createSpectrumBillboardTexture,
  createVerticalSignTexture,
} from './cyberCityTextures';
import {
  buildStationMetas,
  createCyberStation,
  createSharedGuardianBadges,
  type StationHandle,
  type StationMeta,
} from './cyberStations';

export type NavMode = 'explore' | 'works' | 'about';
export type PhaseMode = 'intro' | 'active';

export interface VirtualInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
}

export interface CyberCityCallbacks {
  onLoadProgress: (pct: number) => void;
  onReady: () => void;
  onNearbyStation: (station: StationMeta | null) => void;
  onSelectStation: (station: StationMeta) => void;
  onTutorialComplete: () => void;
  onTrackedStationChange?: (stationId: string | null) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export type QualityTier = 'low' | 'medium' | 'high';

export interface CyberCityStats {
  isSoftwareGl: boolean;
  qualityTier: QualityTier;
  stations: number;
  drawCalls: number;
  triangles: number;
}

const _tmpVecA = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function detectQualityTier(isSoftwareGl: boolean): QualityTier {
  if (isSoftwareGl) return 'low';
  if (typeof window === 'undefined') return 'high';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth < 820;

  if (mem <= 2 || cores <= 2) return 'low';
  if (isCoarse || narrow || cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}

export class CyberCityEngine {
  private container: HTMLElement;
  private callbacks: CyberCityCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private postPass: ShaderPass | null = null;
  private cyberRain: CyberRainHandle;
  private skyTraffic: SkyTrafficHandle;
  private searchlights: SearchlightsHandle;
  private fxPool: FxPulseManager;
  private dataStreams: DataStreamsHandle;
  private cyberDrones: CyberDronesHandle;
  private skyPortal: SkyPortalHandle;
  private plazaSonar: PlazaSonarHandle;
  private skyFlashLight: THREE.PointLight | null = null;
  private portalLight: THREE.PointLight | null = null;
  private portalLightColor = new THREE.Color('#22D3EE');
  private waypointGuide: WaypointGuideHandle;
  private trackedStationId: string | null = null;
  private flashTimer = 6.5;
  private flashStrength = 0;
  private camShake = 0;
  private isSprinting = false;
  private glitchIntensity = 0;
  private ambientGlitchTimer = 16.0;
  private trailCooldown = 0;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private qualityTier: QualityTier;
  private bloomDiv = 2;
  private reducedMotion: boolean;
  private reflector: Reflector;
  private reflectorMat: THREE.ShaderMaterial;
  private avatar: CyberAvatarHandle;
  private stations: StationHandle[] = [];
  private sharedBadges: { red: THREE.CanvasTexture; blue: THREE.CanvasTexture; dispose: () => void };
  private holoMaterials: THREE.ShaderMaterial[] = [];
  private billboardGroup: THREE.Group;
  private floatingBillboards: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];
  private tutorialGroup: THREE.Group;
  private ambientAtmosphere: AmbientAtmosphereHandle;
  private introMotes: IntroMotesHandle;
  private volumetricAtmosphere: VolumetricAtmosphereHandle;
  private hemiLight!: THREE.HemisphereLight;
  private introRimCyan!: THREE.PointLight;
  private introRimCrimson!: THREE.PointLight;
  private introRevealPulseFired = false;
  private ambientNeonLights: THREE.PointLight[] = [];
  private baseLightIntensities: number[] = [];
  private stationActiveLevels: number[] = [0, 0, 0, 0, 0, 0];
  private playerMoveFactor = 0;
  private ambientSparkTimer = 2.6;

  private playerPos = new THREE.Vector3(0, 0, 10.6);
  private playerVelY = 0;
  private playerYaw = Math.PI; // Faces -Z (into the neon city) when exploring; turned to 0 in intro
  private avatarDisplayYaw = 0; // In intro faces camera (+Z)
  private airborne = false;
  private landingSquash = 0;

  private camYaw = 0; // 0 = camera sits at +Z looking toward -Z
  private camPitch = 0.22;
  private camDist = 8.4;
  private targetCamYaw = 0;
  private targetCamPitch = 0.22;
  private targetCamDist = 8.4;
  private orbitVelYaw = 0;
  private orbitVelPitch = 0;
  private lastDragTimeMs = 0;
  private targetCamPos = new THREE.Vector3(0, 3.1, 18.8);
  private targetLookAt = new THREE.Vector3(0, 2.0, 2.0);
  private curLookAt = new THREE.Vector3(0, 1.8, 4.0);
  private parallaxX = 0;
  private parallaxY = 0;

  private cinematicCam: CinematicCameraController = createCinematicCameraController();
  private hoveredStationId: string | null = null;
  private lastHoverRaycast = 0;
  private hoverParticleCooldown = 0;
  private lastMoveDirX = 0;
  private lastMoveDirZ = 0;
  private lastMoveFwd = 0;
  private lastMoveLat = 0;
  private cameraGlanceTimer = 6.5;
  private cameraGlanceActive = 0;
  private targetFov = 54.0;
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private keys = new Set<string>();
  private virtualInput: VirtualInputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
  };
  private navMode: NavMode = 'explore';
  private phase: PhaseMode = 'intro';
  private introDim = 1.0; // Starts moody like SAMSY intro screenshot, fades to 0 in explore
  private modalOpen = false;
  private visitedIds = new Set<string>();
  private activeNearbyId: string | null = null;
  private focusedWorkIndex = 2; // Center hero project (JobTrack)

  private frameId = 0;
  private timeoutId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private paused = false;
  private disposed = false;
  private extraDisposables: Array<{ dispose: () => void }> = [];

  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleWheelBound: (e: WheelEvent) => void;
  private handleVisibilityBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: CyberCityCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.qualityTier = detectQualityTier(this.isSoftwareGl);
    this.bloomDiv = this.qualityTier === 'medium' ? 3 : 2;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    callbacks.onLoadProgress(12);

    // 1. Renderer setup with modern ACES filmic pipeline & adaptive pixel ratio
    const maxDpr = this.qualityTier === 'low' ? 1 : this.qualityTier === 'medium' ? 1.25 : 1.75;
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.qualityTier !== 'low',
      powerPreference: this.qualityTier === 'low' ? 'low-power' : 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = this.qualityTier !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // 2. Scene + deep night horizon fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07060d);
    this.scene.fog = new THREE.FogExp2(0x07060d, 0.0175);

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.12, 160);
    this.camera.position.set(this.playerPos.x, 1.28, this.playerPos.z + 1.72);
    this.camera.lookAt(this.playerPos.x, 1.24, this.playerPos.z + 0.18);
    this.curLookAt.set(this.playerPos.x, 1.24, this.playerPos.z + 0.18);
    this.targetCamPos.copy(this.camera.position);
    this.targetLookAt.copy(this.curLookAt);
    this.targetFov = 36.0;
    this.renderer.setSize(w, h);

    // 3. Procedural Studio IBL (RoomEnvironment — disposed immediately after baking PMREM)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = envTarget.texture;
    this.extraDisposables.push(envTarget);
    roomEnv.dispose();
    pmrem.dispose();

    callbacks.onLoadProgress(30);

    // 4. Multi-color cyberpunk lighting rig
    this.setupLighting();

    // 5. Wet obsidian mirror floor (Reflector + custom rippled GLSL shader)
    const reflRes = this.qualityTier === 'low' ? 256 : this.qualityTier === 'medium' ? 512 : 1024;
    const floorGeo = new THREE.PlaneGeometry(140, 140);
    this.reflector = new Reflector(floorGeo, {
      clipBias: 0.003,
      textureWidth: reflRes,
      textureHeight: reflRes,
      multisample: 0,
      shader: CyberReflectorShader,
    });
    this.reflector.rotation.x = -Math.PI / 2;
    this.reflector.position.y = 0;
    this.reflectorMat = this.reflector.material as THREE.ShaderMaterial;
    this.reflectorMat.uniforms.uReducedMotion.value = this.reducedMotion ? 1 : 0;
    this.scene.add(this.reflector);
    this.extraDisposables.push(floorGeo);

    callbacks.onLoadProgress(48);

    // 6. Towering neon cyberpunk city skyline + billboards
    this.billboardGroup = new THREE.Group();
    this.scene.add(this.billboardGroup);
    this.buildCyberCitySkyline();
    this.buildHolographicBillboards();

    // 6b. GPU atmospheric particles, foreground intro motes & soft volumetric washes
    this.ambientAtmosphere = createAmbientAtmosphere(this.qualityTier !== 'high');
    this.scene.add(this.ambientAtmosphere.object);

    this.introMotes = createIntroMotes(this.qualityTier !== 'high');
    this.scene.add(this.introMotes.object);

    this.volumetricAtmosphere = createVolumetricAtmosphere();
    this.scene.add(this.volumetricAtmosphere.group);

    callbacks.onLoadProgress(72);

    // 7. Interactive 6 Exhibition Stations (5 projects + About shrine)
    this.sharedBadges = createSharedGuardianBadges();
    const metas = buildStationMetas();
    metas.forEach((meta, idx) => {
      const station = createCyberStation(meta, this.sharedBadges.red, this.sharedBadges.blue);
      this.stations.push(station);
      this.holoMaterials.push(station.screenMat);
      this.scene.add(station.group);
      if (idx < 6) {
        this.reflectorMat.uniforms.uStationPos.value[idx].copy(meta.position);
      }
    });

    // 8. Playable Avatar (starts facing viewer in center foreground for intro!)
    this.avatar = createCyberAvatar();
    this.avatar.group.position.copy(this.playerPos);
    this.avatar.group.rotation.y = this.avatarDisplayYaw;
    this.avatar.setExpression('intro');
    this.avatar.setIntroWake(0.08);
    this.scene.add(this.avatar.group);

    // 9. Floating red 3D tutorial keycaps (W/A/S/D/SPACE) mirrored in floor during intro
    this.tutorialGroup = this.buildTutorialKeycaps();
    this.scene.add(this.tutorialGroup);

    // 9b. Special Effects: Falling neon rain, skyline hover-traffic, volumetric searchlights & shockwave pool
    this.cyberRain = createCyberRain(this.qualityTier !== 'high');
    this.scene.add(this.cyberRain.object);

    this.skyTraffic = createSkyTraffic();
    this.scene.add(this.skyTraffic.group);

    this.searchlights = createSkySearchlights();
    this.scene.add(this.searchlights.group);

    this.fxPool = createFxPulseManager();
    this.scene.add(this.fxPool.group);

    this.dataStreams = createDataStreams();
    this.scene.add(this.dataStreams.group);

    this.cyberDrones = createCyberDrones();
    this.scene.add(this.cyberDrones.group);

    this.skyPortal = createSkyPortal();
    this.scene.add(this.skyPortal.group);

    this.plazaSonar = createPlazaSonar();
    this.scene.add(this.plazaSonar.mesh);

    // Subtle distant lightning/surge accent light high above skyline
    this.skyFlashLight = new THREE.PointLight(0x93c5fd, 0, 120, 1.0);
    this.skyFlashLight.position.set(0, 38, -32);
    this.scene.add(this.skyFlashLight);

    // Single shared dynamic proximity light that glides & tints to the active portal
    this.portalLight = new THREE.PointLight(0x22d3ee, 0, 18, 1.5);
    this.portalLight.position.set(0, 3.4, 0);
    this.scene.add(this.portalLight);

    this.waypointGuide = createWaypointGuide();
    this.scene.add(this.waypointGuide.group);

    callbacks.onLoadProgress(88);

    // 10. Optional GPU UnrealBloomPass + CyberPostShader (skipped on low-tier / software GL)
    if (this.qualityTier !== 'low') {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(w / this.bloomDiv), Math.floor(h / this.bloomDiv)),
        0.46, // crisp emissive halo
        0.42, // tight radius so text & panels stay sharp
        0.66, // selective threshold targeting neons, eyes, portals & sparks
      );
      this.composer.addPass(this.bloomPass);
      this.postPass = new ShaderPass(CyberPostShader);
      this.postPass.uniforms.uReducedMotion.value = this.reducedMotion ? 1 : 0;
      this.composer.addPass(this.postPass);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleWheelBound = this.onWheel.bind(this);
    this.handleVisibilityBound = this.onVisibilityChange.bind(this);
    this.handleContextLostBound = this.onContextLost.bind(this);
    this.handleContextRestoredBound = this.onContextRestored.bind(this);

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('pointermove', this.handlePointerMoveBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    document.addEventListener('visibilitychange', this.handleVisibilityBound);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDownBound);
    dom.addEventListener('wheel', this.handleWheelBound, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLostBound);
    dom.addEventListener('webglcontextrestored', this.handleContextRestoredBound);

    callbacks.onLoadProgress(100);
    callbacks.onReady();

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private setupLighting() {
    // Cool violet/indigo sky fill + deep crimson ground bounce
    this.hemiLight = new THREE.HemisphereLight(0x8892ff, 0x26081a, 0.85);
    this.scene.add(this.hemiLight);

    // Subtle grazing intro rim duo that sculpts the dark silhouette during the opening close-up
    this.introRimCyan = new THREE.PointLight(0x22d3ee, 4.6, 8.5, 1.8);
    this.introRimCyan.position.set(this.playerPos.x - 1.55, 1.75, this.playerPos.z - 0.55);
    this.scene.add(this.introRimCyan);

    this.introRimCrimson = new THREE.PointLight(0xff0033, 5.2, 8.5, 1.8);
    this.introRimCrimson.position.set(this.playerPos.x + 1.55, 1.55, this.playerPos.z + 0.45);
    this.scene.add(this.introRimCrimson);

    // Key directional rim light behind city skyline
    const keyDir = new THREE.DirectionalLight(0xa5b4fc, 1.35);
    keyDir.position.set(16, 28, -22);
    if (!this.isSoftwareGl) {
      keyDir.castShadow = true;
      keyDir.shadow.mapSize.set(1024, 1024);
      keyDir.shadow.camera.near = 2;
      keyDir.shadow.camera.far = 90;
      keyDir.shadow.camera.left = -28;
      keyDir.shadow.camera.right = 28;
      keyDir.shadow.camera.top = 28;
      keyDir.shadow.camera.bottom = -28;
      keyDir.shadow.bias = -0.0005;
      keyDir.shadow.normalBias = 0.02;
    }
    this.scene.add(keyDir);

    // Colorful cyberpunk accent point lights
    const neonLights: Array<[number, number, number, number, number, number]> = [
      [-18, 8, -10, 0x22d3ee, 28, 36],   // Cyan west avenue
      [18, 9, -8, 0xa855f7, 30, 36],     // Purple east skyline
      [0, 6, -12, 0xff0033, 34, 34],     // Crimson hero center
      [0, 4.5, 11, 0xec4899, 10, 22],    // Subtle magenta rim near spawn avatar
      [-8, 12, -24, 0x3b82f6, 36, 48],   // Electric blue rear haze
      [14, 5, 5, 0xf43f5e, 18, 24],      // About shrine rose accent
    ];
    neonLights.forEach(([x, y, z, color, intensity, dist]) => {
      const pl = new THREE.PointLight(color, intensity, dist, 1.45);
      pl.position.set(x, y, z);
      this.scene.add(pl);
      this.ambientNeonLights.push(pl);
      this.baseLightIntensities.push(intensity);
    });
  }

  private buildCyberCitySkyline() {
    const facades = [0, 1, 2, 3].map((v) => createSkyscraperFacadeTexture(v));
    facades.forEach((f) => this.extraDisposables.push(f));

    const towerMats = facades.map(
      (tex, idx) =>
        new THREE.MeshStandardMaterial({
          color: 0x110e1d,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: idx % 2 === 0 ? 1.05 : 0.92,
          roughness: 0.42,
          metalness: 0.68,
        }),
    );
    towerMats.forEach((m) => this.extraDisposables.push(m));

    const cityGroup = new THREE.Group();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const antennaGeo = new THREE.CylinderGeometry(0.06, 0.14, 1, 6);
    const edgeStripGeo = new THREE.BoxGeometry(0.16, 1, 0.16);
    this.extraDisposables.push(boxGeo, antennaGeo, edgeStripGeo);

    const neonEdgeColors = [0x22d3ee, 0xa855f7, 0xff0033, 0xec4899, 0x3b82f6, 0xfbbf24];
    const edgeMats = neonEdgeColors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    edgeMats.forEach((m) => this.extraDisposables.push(m));

    // Deterministic ring of dense cyberpunk towers surrounding the plaza
    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const count = 46;
    for (let i = 0; i < count; i++) {
      // Cluster heavily across the back (-Z) and flanks (±X), leaving slight rear spawn breathing room
      const t = i / count;
      const angle = Math.PI * 0.08 + t * Math.PI * 1.84;
      // Skip directly behind the camera spawn so camera never sits inside a tower
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);
      const isRearSpawnGap = sinA > 0.72 && Math.abs(cosA) < 0.36;
      if (isRearSpawnGap) continue;

      const ringDist = 28 + rand() * 34;
      const x = cosA * ringDist * 1.15;
      const z = sinA * ringDist - 12;

      const w = 5.0 + rand() * 8.5;
      const d = 5.0 + rand() * 7.5;
      const h = 14 + rand() * 38;
      const mat = towerMats[i % towerMats.length];

      const tower = new THREE.Mesh(boxGeo, mat);
      tower.scale.set(w, h, d);
      tower.position.set(x, h / 2, z);
      tower.matrixAutoUpdate = false;
      tower.updateMatrix();
      cityGroup.add(tower);

      // Stepped crown tier for rich architectural silhouette
      if (rand() > 0.4) {
        const crownW = w * 0.62;
        const crownH = 2.5 + rand() * 7;
        const crown = new THREE.Mesh(boxGeo, mat);
        crown.scale.set(crownW, crownH, d * 0.62);
        crown.position.set(x, h + crownH / 2, z);
        crown.matrixAutoUpdate = false;
        crown.updateMatrix();
        cityGroup.add(crown);

        // Rooftop antenna beacon
        if (rand() > 0.45) {
          const antH = 4 + rand() * 9;
          const ant = new THREE.Mesh(antennaGeo, edgeMats[i % edgeMats.length]);
          ant.scale.set(1, antH, 1);
          ant.position.set(x, h + crownH + antH / 2, z);
          ant.matrixAutoUpdate = false;
          ant.updateMatrix();
          cityGroup.add(ant);
        }
      }

      // Vertical neon architectural accent strips on plaza-facing edges
      if (rand() > 0.32) {
        const edgeMat = edgeMats[Math.floor(rand() * edgeMats.length)];
        const strip = new THREE.Mesh(edgeStripGeo, edgeMat);
        strip.scale.set(1, h * 0.92, 1);
        const dirToCenterX = x > 0 ? -1 : 1;
        const dirToCenterZ = z > 0 ? -1 : 1;
        strip.position.set(x + dirToCenterX * (w / 2 + 0.08), h * 0.46, z + dirToCenterZ * (d / 2 + 0.08));
        strip.matrixAutoUpdate = false;
        strip.updateMatrix();
        cityGroup.add(strip);
      }
    }

    // Elevated futuristic skybridge arcs behind the plaza
    const bridgeGeo = new THREE.BoxGeometry(58, 0.55, 1.4);
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x161428,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.85,
    });
    this.extraDisposables.push(bridgeGeo, bridgeMat);

    const bridgeA = new THREE.Mesh(bridgeGeo, bridgeMat);
    bridgeA.position.set(0, 14.5, -24);
    bridgeA.matrixAutoUpdate = false;
    bridgeA.updateMatrix();
    cityGroup.add(bridgeA);

    const bridgeB = new THREE.Mesh(bridgeGeo, bridgeMat);
    bridgeB.position.set(-4, 21.5, -34);
    bridgeB.rotation.y = 0.14;
    bridgeB.matrixAutoUpdate = false;
    bridgeB.updateMatrix();
    cityGroup.add(bridgeB);

    // Subtle low glowing avenue bollards framing the spawn walkway
    const bollardGeo = new THREE.BoxGeometry(0.18, 0.72, 0.18);
    const bollardCapGeo = new THREE.BoxGeometry(0.22, 0.10, 0.22);
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x181828, roughness: 0.3, metalness: 0.85 });
    const redCapMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
    const cyanCapMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    this.extraDisposables.push(bollardGeo, bollardCapGeo, bollardMat, redCapMat, cyanCapMat);

    for (let z = 14; z >= -2; z -= 4) {
      for (const side of [-1, 1]) {
        const bx = side * 4.4;
        const post = new THREE.Mesh(bollardGeo, bollardMat);
        post.position.set(bx, 0.36, z);
        const cap = new THREE.Mesh(bollardCapGeo, side < 0 ? cyanCapMat : redCapMat);
        cap.position.set(bx, 0.76, z);
        cityGroup.add(post, cap);
      }
    }

    this.scene.add(cityGroup);
  }

  private buildHolographicBillboards() {
    const heroTex = createHeroCenterBillboardTexture();
    const specTex = createSpectrumBillboardTexture();
    const virtualTex = createMatrixBillboardTexture(
      'VIRTUAL',
      ['REAL-TIME WEBGL / GLSL', '3D EXHIBITION PLAZA', 'INTERACTIVE SYSTEMS'],
      '#22D3EE',
      '#FBBF24',
    );
    const ragTex = createMatrixBillboardTexture(
      'NEURAL RAG',
      ['BGE-BASE-EN-V1.5', 'CHROMADB + LLAMA 3', 'INSURANCE POLICY QA'],
      '#A855F7',
      '#EC4899',
    );
    const voiceTex = createMatrixBillboardTexture(
      'BARGE-IN',
      ['LIVEKIT + FASTAPI', 'GENERATION-ID GUARD', 'ASYNCIO CANCEL'],
      '#38BDF8',
      '#FF0033',
    );
    const signA = createVerticalSignTexture('NEXUS26', 'AI', '#22D3EE', '#A855F7');
    const signB = createVerticalSignTexture('SYSTEMS', 'DEV', '#FF0033', '#FBBF24');
    const signC = createVerticalSignTexture('VINEET', 'VIT', '#EC4899', '#22D3EE');
    const signD = createVerticalSignTexture('CYBER', 'LAB', '#34D399', '#38BDF8');

    [heroTex, specTex, virtualTex, ragTex, voiceTex, signA, signB, signC, signD].forEach((t) =>
      this.extraDisposables.push(t),
    );

    const placeSign = (
      tex: THREE.CanvasTexture,
      w: number,
      h: number,
      x: number,
      y: number,
      z: number,
      rotY: number,
      tint: THREE.ColorRepresentation = 0xffffff,
      opacity = 0.94,
    ) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = createHoloBillboardMaterial(tex, tint, opacity);
      this.extraDisposables.push(geo, mat);
      this.holoMaterials.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      this.billboardGroup.add(mesh);
      const idx = this.floatingBillboards.length;
      this.floatingBillboards.push({
        mesh,
        baseY: y,
        phase: idx * 1.17,
        speed: 0.42 + (idx % 4) * 0.11,
      });
    };

    // Monumental central hero billboard behind the project arc
    placeSign(heroTex, 15.5, 7.75, 0, 10.6, -21.5, 0, 0xffffff, 0.97);

    // Towering flanking holographic displays echoing Screenshots 2 & 3
    placeSign(specTex, 6.8, 10.2, -16.8, 6.9, -17.5, 0.52, 0xe0f2fe, 0.95);
    placeSign(virtualTex, 11.4, 5.7, 15.2, 8.2, -17.2, -0.46, 0xffffff, 0.95);
    placeSign(ragTex, 9.6, 4.8, -11.5, 16.5, -24.5, 0.25, 0xffffff, 0.9);
    placeSign(voiceTex, 9.2, 4.6, 12.2, 16.8, -25.2, -0.22, 0xffffff, 0.9);

    // Side avenue billboards visible when turning left/right or in close-ups
    placeSign(virtualTex, 9.0, 4.5, -22.5, 6.0, -3.5, 1.15, 0xc4b5fd, 0.9);
    placeSign(ragTex, 8.4, 4.2, -23.0, 12.4, -7.2, 1.05, 0xffffff, 0.86);
    placeSign(specTex, 5.8, 8.6, 22.8, 6.2, -10.5, -0.95, 0xffffff, 0.92);

    // Tall vertical neon signage strips framing the skyline
    placeSign(signA, 2.7, 8.2, -9.8, 11.0, -21.0, 0.16, 0xffffff, 0.95);
    placeSign(signB, 2.7, 8.2, 9.8, 11.0, -21.0, -0.16, 0xffffff, 0.95);
    placeSign(signC, 2.9, 8.8, -21.0, 10.2, -12.5, 0.72, 0xffffff, 0.92);
    placeSign(signD, 2.9, 8.8, 21.0, 10.2, -12.5, -0.72, 0xffffff, 0.92);
    placeSign(signA, 2.4, 7.2, 20.6, 7.4, 6.8, -1.22, 0xffffff, 0.88);
    placeSign(signB, 2.4, 7.2, -20.4, 7.2, 5.4, 1.24, 0xffffff, 0.88);
  }

  private buildTutorialKeycaps(): THREE.Group {
    const grp = new THREE.Group();
    grp.position.set(0, 0, this.playerPos.z);

    const makeKey = (label: string, x: number, y: number, wide = false) => {
      const tex = createKeycapTexture(label, wide);
      this.extraDisposables.push(tex);
      const w = wide ? 1.85 : 0.88;
      const h = 0.88;
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      });
      this.extraDisposables.push(geo, mat);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, 0.35);
      grp.add(m);
    };

    // Classic W / A S D / SPACE floating cluster right above avatar (mirrors in floor!)
    makeKey('W', -0.95, 3.65);
    makeKey('A', -2.02, 2.55);
    makeKey('S', -0.95, 2.55);
    makeKey('D', 0.12, 2.55);
    makeKey('SPACE', 2.02, 2.55, true);

    return grp;
  }

  // --- Public controls called by React HUD ---

  public triggerGlitch(strength = 0.72) {
    this.glitchIntensity = Math.max(this.glitchIntensity, strength);
  }

  public startIntro() {
    if (this.phase !== 'intro') return;
    this.cinematicCam.startIntro();
  }

  public skipIntro() {
    if (this.phase === 'active') return;
    this.phase = 'active';
    this.avatar.setExpression('explore');
    this.avatar.setIntroWake(1.0);
    this.triggerGlitch(0.75);
    this.camShake = Math.max(this.camShake, 0.14);
    this.fxPool.spawnShockwave(this.playerPos.x, this.playerPos.z, '#FF0033', 7.6, 0.85);
    this.fxPool.spawnSparks(this.playerPos.x, 0.9, this.playerPos.z, '#22D3EE', 16);
    this.callbacks.onTutorialComplete();
  }

  public setNavMode(mode: NavMode) {
    if (this.phase === 'intro') {
      this.skipIntro();
    }
    const prevMode = this.navMode;
    this.navMode = mode;
    this.orbitVelYaw = 0;
    this.orbitVelPitch = 0;
    this.triggerGlitch(0.35);
    if (mode === 'explore') {
      this.targetCamPitch = 0.22;
      this.targetCamDist = 8.4;
      if (prevMode !== 'explore') {
        this.cinematicCam.startReturnTransition();
      }
    } else if (mode === 'about') {
      const aboutSt = this.stations.find((s) => s.meta.kind === 'about');
      if (aboutSt) {
        this.focusOnStation(aboutSt.meta.id, false);
      }
    }
  }

  public focusOnStation(stationId: string, openModal = false) {
    if (this.phase === 'intro') this.skipIntro();
    const st = this.stations.find((s) => s.meta.id === stationId);
    if (!st) return;

    const pIdx = this.stations.findIndex((s) => s.meta.id === stationId && s.meta.kind === 'project');
    if (pIdx >= 0) this.focusedWorkIndex = pIdx;

    // Teleport avatar politely right in front of the selected station with FX shockwave
    const normalX = Math.sin(st.meta.facingAngle);
    const normalZ = Math.cos(st.meta.facingAngle);
    this.playerPos.set(st.meta.position.x + normalX * 4.2, 0, st.meta.position.z + normalZ * 4.2);
    this.playerVelY = 0;
    this.airborne = false;
    this.playerYaw = Math.atan2(
      st.meta.position.x - this.playerPos.x,
      st.meta.position.z - this.playerPos.z,
    );
    this.avatarDisplayYaw = this.playerYaw;
    this.targetCamYaw = this.wrapAngleNear(st.meta.facingAngle, this.camYaw);
    this.orbitVelYaw = 0;
    this.orbitVelPitch = 0;
    this.cinematicCam.startReturnTransition();

    this.triggerGlitch(0.45);
    this.fxPool.spawnShockwave(this.playerPos.x, this.playerPos.z, st.meta.accentHex, 4.6, 0.72);
    this.fxPool.spawnSparks(this.playerPos.x, 0.6, this.playerPos.z, st.meta.accentHex, 10);

    if (openModal) {
      this.enterFocusForStation(stationId);
      this.markVisited(stationId);
      this.callbacks.onSelectStation(st.meta);
    }
  }

  public enterFocusForStation(stationId: string) {
    const st = this.stations.find((s) => s.meta.id === stationId);
    if (!st) return;
    st.triggerActivation();
    this.fxPool.spawnSparks(st.meta.position.x, 3.6, st.meta.position.z, st.meta.accentHex, 14);
    this.fxPool.spawnShockwave(st.meta.position.x, st.meta.position.z, st.meta.accentHex, 5.4, 0.72);
    this.cinematicCam.enterProjectFocus(
      st.meta.position,
      st.meta.facingAngle,
      { camYaw: this.camYaw, camPitch: this.camPitch, camDist: this.camDist },
      this.camera.position,
      this.curLookAt,
    );
    // Gently orient avatar toward the focused hologram
    this.playerYaw = Math.atan2(
      st.meta.position.x - this.playerPos.x,
      st.meta.position.z - this.playerPos.z,
    );
  }

  public exitFocus() {
    const snap = this.cinematicCam.exitProjectFocus();
    if (snap) {
      this.targetCamYaw = this.wrapAngleNear(snap.camYaw, this.camYaw);
      this.targetCamPitch = THREE.MathUtils.clamp(snap.camPitch, 0.08, 0.62);
      this.targetCamDist = THREE.MathUtils.clamp(snap.camDist, 5.2, 16.0);
    }
    this.orbitVelYaw = 0;
    this.orbitVelPitch = 0;
    this.triggerGlitch(0.32);
  }

  public setVirtualInput(partial: Partial<VirtualInputState>) {
    Object.assign(this.virtualInput, partial);
    if (
      this.phase === 'intro' &&
      (partial.forward || partial.backward || partial.left || partial.right || partial.jump)
    ) {
      this.skipIntro();
    }
  }

  public triggerJump() {
    if (this.phase === 'intro') this.skipIntro();
    if (!this.airborne) {
      this.playerVelY = 8.4;
      this.airborne = true;
      this.fxPool.spawnShockwave(this.playerPos.x, this.playerPos.z, '#22D3EE', 2.8, 0.52);
    }
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.orbitVelYaw = 0;
      this.orbitVelPitch = 0;
      this.keys.clear();
      this.virtualInput.forward = false;
      this.virtualInput.backward = false;
      this.virtualInput.left = false;
      this.virtualInput.right = false;
      this.virtualInput.jump = false;
    }
  }

  public markVisited(stationId: string) {
    if (this.visitedIds.has(stationId)) return;
    this.visitedIds.add(stationId);
    const st = this.stations.find((s) => s.meta.id === stationId);
    if (st) {
      st.setVisited(true);
      this.triggerGlitch(0.55);
      this.avatar.triggerReaction(this.visitedIds.size >= this.stations.length ? 'celebrate' : 'discover');
      this.fxPool.spawnShockwave(st.meta.position.x, st.meta.position.z, '#22D3EE', 6.4, 0.9);
      this.fxPool.spawnSparks(st.meta.position.x, 1.8, st.meta.position.z, '#22D3EE', 18);
    }
  }

  public interactWithNearby(): boolean {
    if (!this.activeNearbyId) return false;
    const st = this.stations.find((s) => s.meta.id === this.activeNearbyId);
    if (!st) return false;
    this.markVisited(st.meta.id);
    this.callbacks.onSelectStation(st.meta);
    return true;
  }

  public getRadarState() {
    return {
      x: this.playerPos.x,
      z: this.playerPos.z,
      playerYaw: this.avatarDisplayYaw,
      camYaw: this.camYaw,
      nearbyId: this.activeNearbyId,
    };
  }

  public setTrackedStation(stationId: string | null) {
    this.trackedStationId = stationId;
    if (stationId) {
      if (this.phase === 'intro') this.skipIntro();
      const st = this.stations.find((s) => s.meta.id === stationId);
      if (st) {
        this.fxPool.spawnShockwave(st.meta.position.x, st.meta.position.z, st.meta.accentHex, 4.8, 0.72);
      }
    }
  }

  private wrapAngleNear(target: number, current: number): number {
    let delta = target - current;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return current + delta;
  }

  /** Smoothly orbits the camera toward a station without teleporting the player. */
  public faceStation(stationId: string) {
    const st = this.stations.find((s) => s.meta.id === stationId);
    if (!st) return;
    if (this.phase === 'intro') this.skipIntro();
    if (this.cinematicCam.state.focusStationActive) this.exitFocus();
    const desiredYaw = Math.atan2(
      this.playerPos.x - st.meta.position.x,
      this.playerPos.z - st.meta.position.z,
    );
    this.targetCamYaw = this.wrapAngleNear(desiredYaw, this.camYaw);
    this.targetCamPitch = THREE.MathUtils.clamp(this.targetCamPitch, 0.14, 0.34);
    this.orbitVelYaw = 0;
    this.orbitVelPitch = 0;
    this.cinematicCam.startReturnTransition();
  }

  public getStats(): CyberCityStats {
    return {
      isSoftwareGl: this.isSoftwareGl,
      qualityTier: this.qualityTier,
      stations: this.stations.length,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  // --- Event handlers ---

  private onResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(Math.floor(w / this.bloomDiv), Math.floor(h / this.bloomDiv));
    }
  }

  private onKeyDown(e: KeyboardEvent) {
    if (this.modalOpen) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    this.keys.add(code);

    const isMoveKey =
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space';

    if (this.phase === 'intro' && isMoveKey) {
      this.skipIntro();
    }

    if (code === 'Space' && !e.repeat) {
      this.triggerJump();
    }

    if (code === 'KeyE' && !e.repeat) {
      this.interactWithNearby();
    }
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private onPointerDown(e: PointerEvent) {
    if (this.modalOpen) return;
    this.isDragging = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.lastDragTimeMs = performance.now();
    this.orbitVelYaw = 0;
    this.orbitVelPitch = 0;
  }

  private onPointerMove(e: PointerEvent) {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.parallaxX = (e.clientX / w) * 2 - 1;
    this.parallaxY = (e.clientY / h) * 2 - 1;

    if (!this.isDragging || this.modalOpen) {
      // Throttled cheap raycast against station proxy cylinders for hologram hover laser & particles
      if (!this.modalOpen && !this.isDragging) {
        const nowMs = performance.now();
        if (nowMs - this.lastHoverRaycast > 55) {
          this.lastHoverRaycast = nowMs;
          const rect = this.renderer.domElement.getBoundingClientRect();
          this.pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          this.pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
          this.raycaster.setFromCamera(this.pointerNdc, this.camera);
          const proxies = this.stations.map((s) => s.hitProxy);
          const hits = this.raycaster.intersectObjects(proxies, false);
          const nextHoverId = hits.length > 0 ? String(hits[0].object.userData.stationId || '') : null;
          if (nextHoverId !== this.hoveredStationId) {
            this.hoveredStationId = nextHoverId;
            this.renderer.domElement.style.cursor = nextHoverId ? 'pointer' : '';
            if (nextHoverId && !this.reducedMotion && this.hoverParticleCooldown <= 0) {
              const st = this.stations.find((s) => s.meta.id === nextHoverId);
              if (st) {
                this.hoverParticleCooldown = 0.35;
                this.fxPool.spawnSparks(st.meta.position.x, 2.2, st.meta.position.z, st.meta.accentHex, 6);
                this.avatar.triggerReaction('curious');
              }
            }
          }
        }
      }
      return;
    }

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    const nowMs = performance.now();
    const segDt = Math.max(0.008, Math.min(0.08, (nowMs - this.lastDragTimeMs) / 1000));
    this.lastDragTimeMs = nowMs;

    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      if (!this.dragMoved) {
        this.dragMoved = true;
        this.cinematicCam.cancelReturn();
        // Smoothly release project focus into manual orbit from the current viewpoint
        if (this.cinematicCam.state.focusStationActive) {
          const rx = this.camera.position.x - this.playerPos.x;
          const ry = this.camera.position.y - (this.playerPos.y + 1.55);
          const rz = this.camera.position.z - this.playerPos.z;
          const dist = Math.hypot(rx, ry, rz);
          const horiz = Math.max(0.001, Math.hypot(rx, rz));
          this.camYaw = Math.atan2(rx, rz);
          this.camPitch = THREE.MathUtils.clamp(Math.atan2(ry, horiz), 0.08, 0.62);
          this.camDist = THREE.MathUtils.clamp(dist, 5.2, 16.0);
          this.targetCamYaw = this.camYaw;
          this.targetCamPitch = this.camPitch;
          this.targetCamDist = this.camDist;
          this.cinematicCam.releaseFocusWithoutRestore();
        }
      }
    }

    const dYaw = -dx * 0.0048;
    const dPitch = dy * 0.0034;
    this.targetCamYaw += dYaw;
    this.targetCamPitch = THREE.MathUtils.clamp(this.targetCamPitch + dPitch, 0.08, 0.62);

    if (!this.reducedMotion) {
      const instVelYaw = THREE.MathUtils.clamp(dYaw / segDt, -4.2, 4.2);
      const instVelPitch = THREE.MathUtils.clamp(dPitch / segDt, -2.4, 2.4);
      this.orbitVelYaw = THREE.MathUtils.lerp(this.orbitVelYaw, instVelYaw, 0.55);
      this.orbitVelPitch = THREE.MathUtils.lerp(this.orbitVelPitch, instVelPitch, 0.55);
    } else {
      this.orbitVelYaw = 0;
      this.orbitVelPitch = 0;
    }

    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  }

  private onPointerUp(e: PointerEvent) {
    const wasClick = this.isDragging && !this.dragMoved;
    this.isDragging = false;

    if (!wasClick || this.modalOpen) return;
    if (e.target !== this.renderer.domElement) return;

    // Raycast against station hit proxies so clicking a glowing shrine opens it directly
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const proxies = this.stations.map((s) => s.hitProxy);
    const hits = this.raycaster.intersectObjects(proxies, false);
    if (hits.length > 0) {
      const id = String(hits[0].object.userData.stationId || '');
      const st = this.stations.find((s) => s.meta.id === id);
      if (st) {
        if (this.phase === 'intro') this.skipIntro();
        this.enterFocusForStation(st.meta.id);
        this.markVisited(st.meta.id);
        this.callbacks.onSelectStation(st.meta);
        return;
      }
    }

    // Playful companion reaction when clicking in the open plaza
    this.avatar.triggerReaction('click');
  }

  private onWheel(e: WheelEvent) {
    if (this.modalOpen || this.phase === 'intro') return;
    this.cinematicCam.cancelReturn();
    const delta = THREE.MathUtils.clamp(e.deltaY, -180, 180) * 0.0065;
    this.targetCamDist = THREE.MathUtils.clamp(this.targetCamDist + delta, 5.2, 16.0);
    if (this.reducedMotion) {
      this.camDist = this.targetCamDist;
    }
  }

  private onVisibilityChange() {
    this.paused = document.hidden;
    if (!this.paused && !this.disposed) {
      this.lastTime = performance.now();
      this.scheduleNextTick();
    }
  }

  private onContextLost(e: Event) {
    e.preventDefault();
    this.paused = true;
    this.callbacks.onContextLost();
  }

  private onContextRestored() {
    this.paused = false;
    this.lastTime = performance.now();
    this.callbacks.onContextRestored();
    this.scheduleNextTick();
  }

  // --- Loop & Physics ---

  private scheduleNextTick() {
    if (this.disposed || this.paused) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed || this.paused) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            this.timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.timeoutId = window.setTimeout(() => this.tick(), 80);
          }
        };
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        this.timeoutId = window.setTimeout(() => this.tick(), 80);
      }
    } else if (this.modalOpen) {
      // Ease GPU load behind open full-screen modals while keeping the world softly alive
      this.timeoutId = window.setTimeout(() => {
        if (!this.disposed && !this.paused) {
          this.frameId = requestAnimationFrame(() => this.tick());
        }
      }, 48);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private updatePlayer(dt: number) {
    if (this.modalOpen || this.phase === 'intro') return;

    const fwd =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.forward ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.backward ? 1 : 0);
    const side =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left ? 1 : 0);

    if (fwd !== 0 || side !== 0) {
      // Returning to explore mode automatically if user starts walking during Works/About view
      if (this.navMode !== 'explore') this.navMode = 'explore';
      if (this.cinematicCam.state.focusStationActive) this.exitFocus();

      this.camera.getWorldDirection(_forward);
      _forward.y = 0;
      if (_forward.lengthSq() < 0.0001) _forward.set(0, 0, -1);
      _forward.normalize();
      _right.crossVectors(_forward, _up).normalize();

      _moveDir.set(0, 0, 0).addScaledVector(_forward, fwd).addScaledVector(_right, side);
      if (_moveDir.lengthSq() > 1) _moveDir.normalize();

      const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.48 : 1.0;
      const moveSpeed = 7.4 * sprint;

      this.playerPos.x += _moveDir.x * moveSpeed * dt;
      this.playerPos.z += _moveDir.z * moveSpeed * dt;
      this.lastMoveDirX = _moveDir.x;
      this.lastMoveDirZ = _moveDir.z;
      this.lastMoveFwd = fwd;
      this.lastMoveLat = side;

      // Turn avatar cleanly along movement direction
      this.playerYaw = Math.atan2(_moveDir.x, _moveDir.z);
    } else {
      this.lastMoveDirX = THREE.MathUtils.damp(this.lastMoveDirX, 0, 6, dt);
      this.lastMoveDirZ = THREE.MathUtils.damp(this.lastMoveDirZ, 0, 6, dt);
      this.lastMoveFwd = THREE.MathUtils.damp(this.lastMoveFwd, 0, 8, dt);
      this.lastMoveLat = THREE.MathUtils.damp(this.lastMoveLat, 0, 8, dt);
    }

    // Clamp to circular open plaza perimeter
    const plazaRadius = 24.5;
    const distSq = this.playerPos.x * this.playerPos.x + (this.playerPos.z + 2) * (this.playerPos.z + 2);
    if (distSq > plazaRadius * plazaRadius) {
      const dist = Math.sqrt(distSq);
      const nx = this.playerPos.x / dist;
      const nz = (this.playerPos.z + 2) / dist;
      this.playerPos.x = nx * plazaRadius;
      this.playerPos.z = nz * plazaRadius - 2;
    }

    // Push player cleanly outside station plinth colliders
    const playerRadius = 0.72;
    for (const st of this.stations) {
      const dx = this.playerPos.x - st.meta.position.x;
      const dz = this.playerPos.z - st.meta.position.z;
      const minDist = st.meta.collisionRadius + playerRadius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDist * minDist && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        this.playerPos.x = st.meta.position.x + (dx / d) * minDist;
        this.playerPos.z = st.meta.position.z + (dz / d) * minDist;
      }
    }

    // Vertical jump & gravity (consistent takeoff ripple for keyboard & touch controls)
    if (this.virtualInput.jump && !this.airborne) {
      this.playerVelY = 8.4;
      this.airborne = true;
      this.fxPool.spawnShockwave(this.playerPos.x, this.playerPos.z, '#22D3EE', 2.8, 0.52);
    }
    if (this.airborne) {
      this.playerVelY -= 22.0 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= 0) {
        const impactVel = Math.abs(this.playerVelY);
        const landingImpact = THREE.MathUtils.clamp(impactVel / 10.5, 0.45, 1.0);
        this.playerPos.y = 0;
        this.playerVelY = 0;
        this.airborne = false;
        this.landingSquash = landingImpact;
        this.avatar.triggerLanding(landingImpact);
        this.camShake = Math.max(this.camShake, 0.14 * landingImpact);
        this.fxPool.spawnShockwave(this.playerPos.x, this.playerPos.z, '#FF0033', 3.4, 0.56);
        this.fxPool.spawnSparks(this.playerPos.x, 0.25, this.playerPos.z, '#FF2952', 8);
      }
    } else {
      this.landingSquash = THREE.MathUtils.damp(this.landingSquash, 0, 10, dt);
    }

    // Smooth angle damping + angular velocity for natural turn banking
    let deltaYaw = this.playerYaw - this.avatarDisplayYaw;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
    const yawStep = deltaYaw * (1 - Math.exp(-12 * dt));
    this.avatarDisplayYaw += yawStep;
    const turnRate = dt > 0.0001 ? yawStep / dt : 0;

    const isMoving = fwd !== 0 || side !== 0;
    this.isSprinting =
      isMoving && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const horizSpeed = isMoving ? (this.isSprinting ? 10.95 : 7.4) : 0;
    const targetMoveFactor = horizSpeed > 0 ? (this.isSprinting ? 1.0 : 0.72) : 0.0;
    this.playerMoveFactor = THREE.MathUtils.damp(this.playerMoveFactor, targetMoveFactor, 6.5, dt);
    if (horizSpeed > 0 && !this.reducedMotion) {
      this.trailCooldown -= dt;
      if (this.trailCooldown <= 0) {
        this.trailCooldown = 0.065;
        this.fxPool.spawnTrail(
          this.playerPos.x,
          this.playerPos.y,
          this.playerPos.z,
          this.activeNearbyId ? '#22D3EE' : '#FF0033',
        );
      }
    }

    // Occasional idle glance toward camera; otherwise track cursor or nearby hologram
    let lookX = this.parallaxX;
    let lookY = -this.parallaxY;
    if (horizSpeed < 0.1 && !this.reducedMotion) {
      this.cameraGlanceTimer -= dt;
      if (this.cameraGlanceTimer <= 0) {
        this.cameraGlanceActive = 1.6;
        this.cameraGlanceTimer = 7.5 + Math.random() * 5.0;
      }
      if (this.cameraGlanceActive > 0) {
        this.cameraGlanceActive -= dt;
        lookX = this.parallaxX * 0.3;
        lookY = 0.25;
      }
    }
    if (this.activeNearbyId) {
      const nearSt = this.stations.find((s) => s.meta.id === this.activeNearbyId);
      if (nearSt) {
        const dx = nearSt.meta.position.x - this.playerPos.x;
        const dz = nearSt.meta.position.z - this.playerPos.z;
        const angToSt = Math.atan2(dx, dz);
        let rel = angToSt - this.avatarDisplayYaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        lookX = THREE.MathUtils.clamp(rel * 1.15, -1, 1);
        lookY = 0.38;
      }
    }

    this.avatar.group.position.copy(this.playerPos);
    this.avatar.group.rotation.y = this.avatarDisplayYaw;
    this.avatar.update({
      elapsed: this.elapsed,
      dt,
      speed: horizSpeed,
      moveForward: this.lastMoveFwd,
      moveLateral: this.lastMoveLat,
      turnRate,
      isSprinting: this.isSprinting,
      airborne: this.airborne,
      velY: this.playerVelY,
      landingSquash: this.landingSquash,
      lookX,
      lookY,
      reducedMotion: this.reducedMotion,
    });
  }

  private updateCamera(dt: number) {
    let desiredDof = 0.1;

    if (this.phase === 'intro') {
      // 4-beat cinematic cyberpunk opening: eye wake close-up -> arc pullback -> city unveil
      this.targetFov = this.cinematicCam.computeIntroShot(
        this.playerPos,
        this.parallaxX,
        this.parallaxY,
        this.reducedMotion,
        dt,
        this.targetCamPos,
        this.targetLookAt,
      );
      desiredDof = this.cinematicCam.state.targetDof;
      this.avatar.setIntroWake(this.cinematicCam.state.introWake);
      this.avatar.group.position.copy(this.playerPos);
      this.avatar.group.rotation.y = 0;
      this.avatar.update({
        elapsed: this.elapsed,
        dt,
        speed: 0,
        moveForward: 0,
        moveLateral: 0,
        isSprinting: false,
        airborne: false,
        velY: 0,
        landingSquash: 0,
        lookX: this.parallaxX * 0.72,
        lookY: -this.parallaxY * 0.55,
        reducedMotion: this.reducedMotion,
      });

      // Fire a subtle horizon-awakening floor ripple once as the city pulls into view
      if (
        !this.introRevealPulseFired &&
        !this.reducedMotion &&
        this.cinematicCam.state.introElapsed >= 3.35
      ) {
        this.introRevealPulseFired = true;
        this.fxPool.spawnShockwave(this.playerPos.x, this.playerPos.z, '#22D3EE', 11.0, 0.75);
        this.fxPool.spawnSparks(this.playerPos.x, 0.55, this.playerPos.z, '#FF0033', 14);
        this.triggerGlitch(0.28);
      }
    } else if (this.cinematicCam.state.focusStationActive) {
      // Smooth zoomed cinematic focus shot on the selected holographic project display
      this.targetCamPos.copy(this.cinematicCam.state.focusPos);
      this.targetLookAt.copy(this.cinematicCam.state.focusLookAt);
      this.targetFov = this.cinematicCam.state.focusFov;
      desiredDof = this.cinematicCam.state.targetDof;
    } else if (this.navMode === 'works') {
      // Sweeping exhibition showcase framing the semicircular row of 5 project shrines
      const idx = THREE.MathUtils.clamp(this.focusedWorkIndex, 0, 4);
      const st = this.stations[idx];
      const sway = Math.sin(this.elapsed * 0.22) * 1.4;
      this.targetCamPos.set(st.meta.position.x * 0.55 + sway, 4.9, 6.2);
      this.targetLookAt.set(st.meta.position.x * 0.65, 2.8, -9.8);
      this.targetFov = 54.0;
      desiredDof = 0.12;
    } else if (this.navMode === 'about') {
      const aboutSt = this.stations.find((s) => s.meta.kind === 'about');
      if (aboutSt) {
        const nx = Math.sin(aboutSt.meta.facingAngle);
        const nz = Math.cos(aboutSt.meta.facingAngle);
        const pScale = this.reducedMotion ? 0 : 1;
        this.targetCamPos.set(
          aboutSt.meta.position.x + nx * 7.8 + this.parallaxX * 0.22 * pScale,
          3.55 - this.parallaxY * 0.12 * pScale,
          aboutSt.meta.position.z + nz * 7.8,
        );
        this.targetLookAt.set(aboutSt.meta.position.x, 3.05, aboutSt.meta.position.z);
        this.targetFov = 50.5;
        desiredDof = 0.22;
      }
    } else {
      // Comfort-tuned orbit inertia: gentle post-release momentum with fast decay
      if (!this.isDragging) {
        if (this.reducedMotion || this.modalOpen) {
          this.orbitVelYaw = 0;
          this.orbitVelPitch = 0;
        } else if (Math.abs(this.orbitVelYaw) > 0.002 || Math.abs(this.orbitVelPitch) > 0.002) {
          this.targetCamYaw += this.orbitVelYaw * dt;
          this.targetCamPitch = THREE.MathUtils.clamp(
            this.targetCamPitch + this.orbitVelPitch * dt,
            0.08,
            0.62,
          );
          const decay = Math.exp(-8.5 * dt);
          this.orbitVelYaw *= decay;
          this.orbitVelPitch *= decay;
        } else {
          this.orbitVelYaw = 0;
          this.orbitVelPitch = 0;
        }
      }

      // Smoothly damp orbit angles & zoom distance
      const orbitDamp = this.reducedMotion ? 24 : 10.5;
      const zoomDamp = this.reducedMotion ? 24 : 8.2;
      this.camYaw = THREE.MathUtils.damp(this.camYaw, this.targetCamYaw, orbitDamp, dt);
      this.camPitch = THREE.MathUtils.damp(this.camPitch, this.targetCamPitch, orbitDamp, dt);
      this.camDist = THREE.MathUtils.damp(this.camDist, this.targetCamDist, zoomDamp, dt);

      // Third-person chase/orbit camera with smooth movement inertia
      const anchor = this.cinematicCam.updateFollowAnchor(
        this.playerPos,
        this.lastMoveDirX,
        this.lastMoveDirZ,
        this.playerMoveFactor > 0.15,
        this.isSprinting,
        dt,
      );
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const vert = Math.sin(this.camPitch) * this.camDist + 1.55;
      const pxShift = this.reducedMotion ? 0 : THREE.MathUtils.clamp(this.parallaxX * 0.26, -0.26, 0.26);
      const pyShift = this.reducedMotion ? 0 : THREE.MathUtils.clamp(this.parallaxY * 0.13, -0.13, 0.13);
      const sinYaw = Math.sin(this.camYaw);
      const cosYaw = Math.cos(this.camYaw);
      const px = anchor.x + sinYaw * horiz + pxShift;
      const pz = anchor.z + cosYaw * horiz;
      this.targetCamPos.set(px, anchor.y + vert - pyShift, pz);

      // Camera-relative lookAt keeps character hero-centered at all 360° orbit angles
      const forwardLead = THREE.MathUtils.clamp((this.camDist - 5.2) / 5.5, 0, 1) * 0.9;
      this.targetLookAt.set(
        anchor.x - sinYaw * forwardLead,
        anchor.y + 1.58,
        anchor.z - cosYaw * forwardLead,
      );
      this.targetFov = this.isSprinting && !this.reducedMotion ? 57.2 : 54.0;
      desiredDof = 0.06;
    }

    const baseDampK = this.reducedMotion
      ? 20
      : this.phase === 'intro'
        ? this.cinematicCam.state.introElapsed < 1.5
          ? 7.2
          : 4.8
        : this.cinematicCam.state.focusStationActive
          ? 4.2
          : 5.4;
    const dampK = this.reducedMotion
      ? baseDampK
      : this.cinematicCam.advanceReturnDamp(baseDampK, dt);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, dampK, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, dampK, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, dampK, dt);

    this.curLookAt.x = THREE.MathUtils.damp(this.curLookAt.x, this.targetLookAt.x, dampK + 1.6, dt);
    this.curLookAt.y = THREE.MathUtils.damp(this.curLookAt.y, this.targetLookAt.y, dampK + 1.6, dt);
    this.curLookAt.z = THREE.MathUtils.damp(this.curLookAt.z, this.targetLookAt.z, dampK + 1.6, dt);

    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 4.8, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.postPass) {
      this.postPass.uniforms.uDof.value = this.cinematicCam.dampDof(desiredDof, dt, this.reducedMotion);
    }

    // Subtle capped impact camera shake on landings & intro reveal (zero roll/horizon tilt)
    if (this.camShake > 0.004 && !this.reducedMotion) {
      const clampedShake = Math.min(this.camShake, 0.15);
      this.camera.position.x += (Math.random() - 0.5) * clampedShake;
      this.camera.position.y += (Math.random() - 0.5) * clampedShake * 0.65;
      this.camShake = THREE.MathUtils.damp(this.camShake, 0, 14, dt);
    } else {
      this.camShake = 0;
    }

    this.camera.lookAt(this.curLookAt);
  }

  private updateStationsAndProximity(dt: number) {
    if (this.hoverParticleCooldown > 0) this.hoverParticleCooldown -= dt;

    let closest: StationHandle | null = null;
    let closestDist = Infinity;

    for (let i = 0; i < this.stations.length; i++) {
      const st = this.stations[i];
      const d = _tmpVecA.subVectors(this.playerPos, st.meta.position).length();
      if (this.phase === 'active' && d < st.meta.interactRadius && d < closestDist) {
        closest = st;
        closestDist = d;
      }
    }

    const trackedStation = this.trackedStationId
      ? this.stations.find((s) => s.meta.id === this.trackedStationId) ?? null
      : null;

    for (let i = 0; i < this.stations.length; i++) {
      const st = this.stations[i];
      const isActive =
        (closest !== null && closest.meta.id === st.meta.id) ||
        st.meta.id === this.hoveredStationId ||
        st.meta.id === this.trackedStationId;
      st.updateVisuals(this.elapsed, dt, isActive, i, this.reducedMotion);
    }

    // Auto-clear radar tracking once the player walks right up to the destination
    if (closest && this.trackedStationId === closest.meta.id) {
      this.trackedStationId = null;
      this.callbacks.onTrackedStationChange?.(null);
    }

    this.waypointGuide.update(
      this.elapsed,
      dt,
      this.playerPos,
      this.phase === 'active' && trackedStation ? trackedStation.meta.position : null,
      trackedStation?.meta.accentHex ?? null,
      this.reducedMotion,
    );

    if (this.portalLight) {
      const hoveredStation = this.hoveredStationId
        ? this.stations.find((s) => s.meta.id === this.hoveredStationId) ?? null
        : null;
      const lightTarget = closest ?? hoveredStation ?? trackedStation;
      if (lightTarget) {
        const fx = lightTarget.meta.position.x + Math.sin(lightTarget.meta.facingAngle) * 1.4;
        const fz = lightTarget.meta.position.z + Math.cos(lightTarget.meta.facingAngle) * 1.4;
        const isFresh = this.portalLight.intensity < 0.25;
        if (isFresh) {
          this.portalLight.position.set(fx, 3.4, fz);
          this.portalLight.color.set(lightTarget.meta.accentHex);
        } else {
          this.portalLight.position.x = THREE.MathUtils.damp(this.portalLight.position.x, fx, 6.0, dt);
          this.portalLight.position.y = THREE.MathUtils.damp(this.portalLight.position.y, 3.4, 6.0, dt);
          this.portalLight.position.z = THREE.MathUtils.damp(this.portalLight.position.z, fz, 6.0, dt);
          this.portalLightColor.set(lightTarget.meta.accentHex);
          this.portalLight.color.lerp(this.portalLightColor, Math.min(1, dt * 6.0));
        }
        const targetIntensity = closest ? 26 : hoveredStation ? 16 : 12;
        this.portalLight.intensity = THREE.MathUtils.damp(
          this.portalLight.intensity,
          targetIntensity,
          5.0,
          dt,
        );
      } else {
        this.portalLight.intensity = THREE.MathUtils.damp(this.portalLight.intensity, 0, 4.5, dt);
      }
    }

    if (closest) {
      closest.setHighlighted(true);
      this.avatar.setExpression('interact');
      if (this.activeNearbyId !== closest.meta.id) {
        this.activeNearbyId = closest.meta.id;
        this.avatar.triggerReaction(
          this.visitedIds.has(closest.meta.id) ? 'revisit' : 'curious',
        );
        this.callbacks.onNearbyStation(closest.meta);
      }
    } else {
      if (this.phase === 'active') this.avatar.setExpression('explore');
      if (this.activeNearbyId !== null) {
        this.activeNearbyId = null;
        this.callbacks.onNearbyStation(null);
      }
    }

    // Cinematic atmospheric reveal: fog lifts, reflections ignite, keycaps materialize late in pullback
    const targetDim = this.phase === 'intro' ? 1.0 - this.cinematicCam.state.introReveal : 0.0;
    this.introDim = THREE.MathUtils.damp(this.introDim, targetDim, 3.2, dt);
    this.reflectorMat.uniforms.uIntroDim.value = this.introDim;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = THREE.MathUtils.lerp(0.0165, 0.052, this.introDim);
    }

    // Key sky fill breathes up smoothly as the city pulls out of darkness
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.85, 0.28, this.introDim);

    // Subtle grazing intro rim duo lights the black avatar close-up, fading cleanly into the city
    const introRimEnv = this.phase === 'intro' ? 1.0 - this.cinematicCam.state.introReveal * 0.82 : 0.0;
    const wakeBoost = this.phase === 'intro' ? 0.35 + this.cinematicCam.state.introWake * 0.65 : 0.0;
    const rimWave = this.reducedMotion ? 1.0 : 0.92 + 0.08 * Math.sin(this.elapsed * 1.9);
    const targetCyanRim = 5.4 * introRimEnv * wakeBoost * rimWave;
    const targetCrimsonRim = 6.2 * introRimEnv * wakeBoost * (2.0 - rimWave);
    this.introRimCyan.intensity = THREE.MathUtils.damp(this.introRimCyan.intensity, targetCyanRim, 5.0, dt);
    this.introRimCrimson.intensity = THREE.MathUtils.damp(this.introRimCrimson.intensity, targetCrimsonRim, 5.0, dt);
    this.introRimCyan.position.set(this.playerPos.x - 1.55, 1.75, this.playerPos.z - 0.55);
    this.introRimCrimson.position.set(this.playerPos.x + 1.55, 1.55, this.playerPos.z + 0.45);

    // Delay floating red tutorial keycaps until camera pulls back past the close-up
    const keycapShow =
      this.phase === 'intro'
        ? THREE.MathUtils.clamp((this.cinematicCam.state.introElapsed - 3.6) / 1.1, 0, 1)
        : 0.0;
    const keycapAlpha = keycapShow * (this.phase === 'intro' ? 1.0 : this.introDim);
    this.tutorialGroup.visible = keycapAlpha > 0.04;
    if (this.tutorialGroup.visible) {
      this.tutorialGroup.position.y = Math.sin(this.elapsed * 2.0) * 0.08;
      this.tutorialGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat && 'opacity' in mat) mat.opacity = keycapAlpha * 0.92;
        }
      });
    }
  }

  private tick() {
    if (this.disposed || this.paused) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.reducedMotion) this.elapsed += dt;

    this.reflectorMat.uniforms.uTime.value = this.elapsed;
    this.reflectorMat.uniforms.uPlayerPos.value.copy(this.playerPos);
    this.reflectorMat.uniforms.uPlayerSpeed.value = this.playerMoveFactor;
    const stationCount = Math.min(6, this.stations.length);
    for (let i = 0; i < stationCount; i++) {
      const st = this.stations[i];
      const targetActive =
        this.visitedIds.has(st.meta.id) || st.meta.id === this.activeNearbyId ? 1.0 : 0.0;
      this.stationActiveLevels[i] = THREE.MathUtils.damp(
        this.stationActiveLevels[i],
        targetActive,
        4.2,
        dt,
      );
      this.reflectorMat.uniforms.uStationActive.value[i] = this.stationActiveLevels[i];
    }

    for (let i = 0; i < this.holoMaterials.length; i++) {
      this.holoMaterials[i].uniforms.uTime.value = this.elapsed;
    }

    // Slow holographic vertical floating motion on signage & billboards
    if (!this.reducedMotion) {
      for (let i = 0; i < this.floatingBillboards.length; i++) {
        const fb = this.floatingBillboards[i];
        fb.mesh.position.y = fb.baseY + Math.sin(this.elapsed * fb.speed + fb.phase) * 0.14;
      }
      // Subtle ambient neon lighting intensity breathing (softly dimmed during close-up Beat 1)
      const cityLightGain = this.phase === 'intro' ? THREE.MathUtils.lerp(0.28, 1.0, this.cinematicCam.state.introReveal) : 1.0;
      for (let i = 0; i < this.ambientNeonLights.length; i++) {
        const wave = 0.84 + 0.16 * Math.sin(this.elapsed * (0.55 + (i % 3) * 0.18) + i * 1.4);
        this.ambientNeonLights[i].intensity = this.baseLightIntensities[i] * wave * cityLightGain;
      }
      // Occasional quiet micro electrical sparks around brackets & stanchions
      if (this.phase === 'active') {
        this.ambientSparkTimer -= dt;
        if (this.ambientSparkTimer <= 0) {
          this.ambientSparkTimer = 2.2 + Math.random() * 2.6;
          const pt = AMBIENT_SPARK_POINTS[Math.floor(Math.random() * AMBIENT_SPARK_POINTS.length)];
          this.fxPool.spawnSparks(pt.x, pt.y, pt.z, pt.color, 5);
        }
      }
    }

    this.ambientAtmosphere.update(this.elapsed, this.reducedMotion);
    this.volumetricAtmosphere.update(this.elapsed, this.reducedMotion);

    const moteReveal =
      this.phase === 'intro'
        ? THREE.MathUtils.clamp(1.0 - Math.max(0, this.cinematicCam.state.introReveal - 0.55) / 0.45, 0, 1) *
          (0.35 + 0.65 * this.cinematicCam.state.introWake)
        : 0.0;
    this.introMotes.update(
      this.elapsed,
      this.cinematicCam.state.introReveal,
      this.reducedMotion ? 0 : moteReveal,
      this.playerPos,
      this.reducedMotion,
    );

    const rainVisible = this.phase === 'active' || this.cinematicCam.state.introReveal > 0.35;
    this.cyberRain.update(dt, this.reducedMotion || !rainVisible);
    this.cyberRain.object.visible = rainVisible;
    this.skyTraffic.update(dt, this.reducedMotion);
    this.searchlights.update(this.elapsed, this.reducedMotion);
    this.fxPool.update(dt);
    this.dataStreams.update(dt, this.reducedMotion);
    this.cyberDrones.update(this.elapsed, this.reducedMotion);
    this.skyPortal.update(this.elapsed, this.reducedMotion);
    this.plazaSonar.update(dt, this.reducedMotion || !rainVisible);

    // Rare subtle electric sky surge glow behind the towers (skipped under reduced motion)
    if (this.skyFlashLight && !this.reducedMotion && this.phase === 'active') {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.flashTimer = 8.5 + Math.random() * 9.0;
        this.flashStrength = 65 + Math.random() * 55;
        this.skyFlashLight.color.setHex(Math.random() > 0.45 ? 0x67e8f9 : 0xc084fc);
      }
      this.flashStrength = THREE.MathUtils.damp(this.flashStrength, 0, 7.2, dt);
      this.skyFlashLight.intensity = this.flashStrength;
    }

    // Rare restrained digital interference pulse while exploring (skipped during modals/reduced motion)
    if (!this.reducedMotion && this.phase === 'active' && !this.modalOpen) {
      this.ambientGlitchTimer -= dt;
      if (this.ambientGlitchTimer <= 0) {
        this.ambientGlitchTimer = 15.0 + Math.random() * 10.0;
        this.glitchIntensity = Math.max(this.glitchIntensity, 0.18 + Math.random() * 0.08);
      }
    }

    // Decay triggered screen glitch burst smoothly & breathe selective bloom slightly on surges
    this.glitchIntensity = THREE.MathUtils.damp(this.glitchIntensity, 0, 7.5, dt);
    if (this.bloomPass) {
      const wakeBloom =
        this.phase === 'intro' ? Math.sin(this.cinematicCam.state.introWake * Math.PI) * 0.14 : 0;
      const targetBloom = this.reducedMotion
        ? 0.34
        : 0.46 + wakeBloom + this.glitchIntensity * 0.22 + Math.min(0.12, this.flashStrength * 0.0011);
      this.bloomPass.strength = THREE.MathUtils.damp(this.bloomPass.strength, targetBloom, 8.0, dt);
    }
    if (this.postPass) {
      this.postPass.uniforms.uTime.value = this.elapsed;
      this.postPass.uniforms.uGlitch.value = this.glitchIntensity;
    }

    this.updatePlayer(dt);
    this.updateCamera(dt);
    this.updateStationsAndProximity(dt);

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextTick();
  }

  public dispose() {
    this.disposed = true;
    this.paused = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.timeoutId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('pointermove', this.handlePointerMoveBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDownBound);
    dom.removeEventListener('wheel', this.handleWheelBound);
    dom.removeEventListener('webglcontextlost', this.handleContextLostBound);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.ambientAtmosphere.dispose();
    this.introMotes.dispose();
    this.volumetricAtmosphere.dispose();
    this.cyberRain.dispose();
    this.skyTraffic.dispose();
    this.searchlights.dispose();
    this.fxPool.dispose();
    this.dataStreams.dispose();
    this.cyberDrones.dispose();
    this.skyPortal.dispose();
    this.plazaSonar.dispose();
    this.waypointGuide.dispose();
    this.stations.forEach((s) => s.dispose());
    this.sharedBadges.dispose();
    this.avatar.dispose();
    this.extraDisposables.forEach((d) => d.dispose());
    this.composer?.dispose();
    this.reflector.dispose?.();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
