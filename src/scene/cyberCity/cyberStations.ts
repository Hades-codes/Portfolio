import * as THREE from 'three';
import { PROJECTS, type ProjectRecord } from '../../data/projects';
import { renderProjectPlateCanvas } from '../projectPlateCanvas';
import { createHoloBillboardMaterial, createLightBeamMaterial } from './cyberCityShaders';
import {
  createAboutHologramTexture,
  createGuardianBadgeTexture,
  createStationHoloScreenTexture,
} from './cyberCityTextures';
import { createProjectPortal } from './portals/projectPortal';

export interface StationMeta {
  id: string;
  kind: 'project' | 'about';
  sequence: string;
  title: string;
  shortTitle: string;
  category: string;
  accentHex: string;
  position: THREE.Vector3;
  facingAngle: number; // rotation.y so the station faces the central plaza
  collisionRadius: number;
  interactRadius: number;
  project?: ProjectRecord;
}

export interface StationHandle {
  meta: StationMeta;
  group: THREE.Group;
  guardianGroup: THREE.Group;
  guardianBodyMat: THREE.MeshStandardMaterial;
  badgeMat: THREE.MeshBasicMaterial;
  screenMesh: THREE.Mesh;
  screenMat: THREE.ShaderMaterial;
  beamMat: THREE.ShaderMaterial;
  ringMesh: THREE.Mesh;
  orbitRing: THREE.Mesh;
  hitProxy: THREE.Mesh;
  setVisited: (visited: boolean) => void;
  setHighlighted: (highlighted: boolean) => void;
  triggerActivation: () => void;
  updateVisuals: (elapsed: number, dt: number, active: boolean, index: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export const ABOUT_PORTRAIT_URL = '/assets/aistudio/Brooding_Man_and_Horse_in_Monochrome_000d7975.png';

/**
 * 5 Project Exhibition Stations + 1 Dedicated About Shrine arranged in a wide
 * sweeping amphitheater arc across the reflective cyber plaza so visitors see
 * the glowing row of guardians immediately upon entering Explore mode.
 */
export function buildStationMetas(): StationMeta[] {
  const accentPalette = ['#22D3EE', '#A855F7', '#FF0033', '#34D399', '#F59E0B'];

  // Dramatic semicircular plaza arc in front of the player spawn (z = 11)
  const arcLayout: Array<[number, number, number]> = [
    [-16.5, -5.5, 0.56],  // 01 InterruptAI
    [-9.2, -9.5, 0.30],   // 02 InsureQ
    [0.0, -11.8, 0.0],    // 03 JobTrack (center hero station)
    [9.2, -9.5, -0.30],   // 04 Leaf Disease Detection
    [16.5, -5.5, -0.56],  // 05 Seed Size Predictor
  ];

  const projectStations: StationMeta[] = PROJECTS.map((project, idx) => {
    const [x, z, rotY] = arcLayout[idx];
    return {
      id: project.slug,
      kind: 'project',
      sequence: project.sequence,
      title: project.content.title,
      shortTitle: project.content.shortTitle,
      category: project.content.category,
      accentHex: accentPalette[idx % accentPalette.length],
      position: new THREE.Vector3(x, 0, z),
      facingAngle: rotY,
      collisionRadius: 1.55,
      interactRadius: 4.9,
      project,
    };
  });

  // 06 — Dedicated About / Profile Hologram Shrine on the right-mid flank
  const aboutStation: StationMeta = {
    id: 'about',
    kind: 'about',
    sequence: '06',
    title: 'About Vineet',
    shortTitle: 'About',
    category: 'VIT Pune · MAA Intern · Skills & Resume',
    accentHex: '#F43F5E',
    position: new THREE.Vector3(14.5, 0, 5.2),
    facingAngle: -1.18,
    collisionRadius: 1.55,
    interactRadius: 5.2,
  };

  return [...projectStations, aboutStation];
}

export function createCyberStation(
  meta: StationMeta,
  sharedBadgeRed: THREE.CanvasTexture,
  sharedBadgeBlue: THREE.CanvasTexture,
): StationHandle {
  const group = new THREE.Group();
  group.position.copy(meta.position);
  group.rotation.y = meta.facingAngle;

  const geosToDispose: THREE.BufferGeometry[] = [];
  const matsToDispose: THREE.Material[] = [];
  const texsToDispose: THREE.Texture[] = [];

  // 1. Beveled hexagonal plinth grounded flush at y = 0
  const plinthGeo = new THREE.CylinderGeometry(1.38, 1.62, 0.34, 6);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x161425,
    roughness: 0.34,
    metalness: 0.78,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);
  geosToDispose.push(plinthGeo);
  matsToDispose.push(plinthMat);

  // 2. Glowing emissive base ring
  const ringGeo = new THREE.TorusGeometry(1.48, 0.045, 8, 40);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(meta.accentHex),
    transparent: true,
    opacity: 0.85,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.06;
  group.add(ringMesh);
  geosToDispose.push(ringGeo);
  matsToDispose.push(ringMat);

  // 3. Sculpted glowing chibi beacon guardian (red '!' -> cyan '✓' after inspection)
  const guardianGroup = new THREE.Group();
  guardianGroup.position.set(0, 0.34, 0.55);
  group.add(guardianGroup);

  const gPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.66, 0.18),
    new THREE.Vector2(0.56, 0.65),
    new THREE.Vector2(0.46, 1.10),
    new THREE.Vector2(0.32, 1.32),
    new THREE.Vector2(0.0, 1.36),
  ];
  const gBodyGeo = new THREE.LatheGeometry(gPts, 20);
  gBodyGeo.scale(1.0, 1.0, 0.85);
  const guardianBodyMat = new THREE.MeshStandardMaterial({
    color: 0xff0a3c,
    emissive: 0xff0033,
    emissiveIntensity: 0.72,
    roughness: 0.42,
    metalness: 0.15,
  });
  const gBody = new THREE.Mesh(gBodyGeo, guardianBodyMat);
  guardianGroup.add(gBody);
  geosToDispose.push(gBodyGeo);
  matsToDispose.push(guardianBodyMat);

  const gEarGeo = new THREE.ConeGeometry(0.19, 0.38, 10);
  const gEarL = new THREE.Mesh(gEarGeo, guardianBodyMat);
  gEarL.position.set(-0.26, 1.34, 0);
  gEarL.rotation.z = 0.24;
  const gEarR = new THREE.Mesh(gEarGeo, guardianBodyMat);
  gEarR.position.set(0.26, 1.34, 0);
  gEarR.rotation.z = -0.24;
  guardianGroup.add(gEarL, gEarR);
  geosToDispose.push(gEarGeo);

  const badgeGeo = new THREE.PlaneGeometry(0.56, 0.56);
  const badgeMat = new THREE.MeshBasicMaterial({
    map: sharedBadgeRed,
    transparent: true,
    depthWrite: false,
  });
  const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
  badgeMesh.position.set(0, 0.78, 0.54);
  guardianGroup.add(badgeMesh);
  geosToDispose.push(badgeGeo);
  matsToDispose.push(badgeMat);

  // 4. Floating holographic exhibition screen behind the guardian
  let screenTex: THREE.CanvasTexture;
  const screenW = meta.kind === 'about' ? 3.5 : 4.7;
  const screenH = meta.kind === 'about' ? 4.4 : 3.1;

  if (meta.kind === 'project' && meta.project) {
    const p = meta.project;
    const statusLabel = p.links.liveUrl
      ? 'LIVE + GITHUB'
      : p.links.repoUrl
        ? 'GITHUB VERIFIED'
        : 'PRIVATE REPO';
    const plateCanvas = renderProjectPlateCanvas(p, { width: 1280, height: 720 });
    screenTex = createStationHoloScreenTexture(
      plateCanvas,
      p.sequence,
      p.content.title,
      p.content.category,
      meta.accentHex,
      statusLabel,
    );
  } else {
    screenTex = createAboutHologramTexture(ABOUT_PORTRAIT_URL);
  }
  texsToDispose.push(screenTex);

  const screenGeo = new THREE.PlaneGeometry(screenW, screenH);
  const screenMat = createHoloBillboardMaterial(screenTex, 0xffffff, 0.94, meta.accentHex);
  const baseScreenY = 3.65;
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(0, baseScreenY, -0.78);
  group.add(screenMesh);
  geosToDispose.push(screenGeo);
  matsToDispose.push(screenMat);

  // Thin illuminated holographic outer bezel attached to the floating screen
  const borderEdges = new THREE.EdgesGeometry(screenGeo);
  const borderMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(meta.accentHex),
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const borderFrame = new THREE.LineSegments(borderEdges, borderMat);
  borderFrame.scale.set(1.018, 1.022, 1.0);
  borderFrame.position.z = 0.02;
  screenMesh.add(borderFrame);
  geosToDispose.push(borderEdges);
  matsToDispose.push(borderMat);

  // 4a. GPU-driven rising data transmission particles streaming from plinth into screen
  const packetCount = 28;
  const pPos = new Float32Array(packetCount * 3);
  const pSeed = new Float32Array(packetCount);
  const pSize = new Float32Array(packetCount);
  const pCol = new Float32Array(packetCount * 3);
  const cRed = new THREE.Color('#FF0033');
  const cCyan = new THREE.Color('#22D3EE');
  const cPurple = new THREE.Color('#A855F7');
  const cStation = new THREE.Color(meta.accentHex);

  for (let i = 0; i < packetCount; i++) {
    const spreadX = (((i * 73) % 100) / 100 - 0.5) * (screenW * 0.88);
    const spreadZ = -0.35 + (((i * 31) % 100) / 100 - 0.5) * 0.72;
    pPos[i * 3] = spreadX;
    pPos[i * 3 + 1] = 0.35 + ((i * 47) % 100) / 100 * 4.1;
    pPos[i * 3 + 2] = spreadZ;
    pSeed[i] = ((i * 19) % 100) / 100;
    pSize[i] = 1.6 + (i % 4) * 0.7;

    const palettePick = i % 4 === 0 ? cRed : i % 4 === 1 ? cCyan : i % 4 === 2 ? cPurple : cStation;
    pCol[i * 3] = palettePick.r;
    pCol[i * 3 + 1] = palettePick.g;
    pCol[i * 3 + 2] = palettePick.b;
  }

  const dataGeo = new THREE.BufferGeometry();
  dataGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  dataGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
  dataGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
  dataGeo.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3));

  const dataMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uActive;
      uniform float uBurst;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        float speed = (0.48 + aSeed * 0.65) * (1.0 + uActive * 0.95 + uBurst * 1.8);
        float hSpan = 4.35;
        p.y = mod(p.y + uTime * speed, hSpan) + 0.3;
        p.x += sin(uTime * (1.1 + aSeed) + aSeed * 6.2831) * 0.14;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(1.0, -mv.z);
        float vFade = smoothstep(0.28, 0.9, p.y) * smoothstep(4.75, 3.8, p.y);
        vColor = aColor;
        vAlpha = vFade * (0.35 + uActive * 0.5 + uBurst * 0.55);
        gl_PointSize = clamp((aSize * 20.0 * uPixelRatio) / dist, 1.6, 12.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(vec2(c.x * 1.35, c.y * 0.72));
        if (d > 0.5) discard;
        float glow = pow(smoothstep(0.5, 0.0, d), 2.1);
        gl_FragColor = vec4(vColor * 1.45, vAlpha * glow);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dataPackets = new THREE.Points(dataGeo, dataMat);
  dataPackets.frustumCulled = false;
  group.add(dataPackets);
  geosToDispose.push(dataGeo);
  matsToDispose.push(dataMat);

  // 4b. Futuristic circular portal framing the digital artifact behind the display
  const portal = createProjectPortal(meta.accentHex, meta.kind === 'about' ? 2.65 : 2.95);
  portal.group.position.set(0, baseScreenY, -1.02);
  group.add(portal.group);

  // Structural rear stanchions holding the holo frame
  const postGeo = new THREE.BoxGeometry(0.14, 4.9, 0.14);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x202133,
    roughness: 0.3,
    metalness: 0.88,
  });
  const postL = new THREE.Mesh(postGeo, postMat);
  postL.position.set(-screenW / 2 - 0.14, 2.45, -0.82);
  const postR = new THREE.Mesh(postGeo, postMat);
  postR.position.set(screenW / 2 + 0.14, 2.45, -0.82);
  group.add(postL, postR);
  geosToDispose.push(postGeo);
  matsToDispose.push(postMat);

  // 5. Rising translucent additive energy beam above the shrine
  const beamGeo = new THREE.CylinderGeometry(1.18, 1.52, 8.2, 18, 1, true);
  const beamMat = createLightBeamMaterial(meta.accentHex);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 4.1, 0.12);
  group.add(beamMesh);
  geosToDispose.push(beamGeo);
  matsToDispose.push(beamMat);

  // 5b. Tilted orbiting holographic telemetry ring around the shrine
  const orbitGeo = new THREE.TorusGeometry(1.92, 0.025, 8, 56);
  const orbitMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(meta.accentHex),
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
  orbitRing.position.set(0, 1.55, 0.15);
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = 0.24;
  group.add(orbitRing);
  geosToDispose.push(orbitGeo);
  matsToDispose.push(orbitMat);

  // 6. Invisible proxy cylinder for clean, cheap raycasting on click/hover
  const hitGeo = new THREE.CylinderGeometry(2.1, 2.1, 5.4, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.set(0, 2.7, -0.15);
  hitProxy.userData.stationId = meta.id;
  group.add(hitProxy);
  geosToDispose.push(hitGeo);
  matsToDispose.push(hitMat);

  let isVisitedState = false;

  const setVisited = (visited: boolean) => {
    isVisitedState = visited;
    if (visited) {
      guardianBodyMat.color.setHex(0x0ea5e9);
      guardianBodyMat.emissive.setHex(0x06b6d4);
      badgeMat.map = sharedBadgeBlue;
      portal.triggerBurst();
    } else {
      guardianBodyMat.color.setHex(0xff0a3c);
      guardianBodyMat.emissive.setHex(0xff0033);
      badgeMat.map = sharedBadgeRed;
    }
    badgeMat.needsUpdate = true;
  };

  let hoverBlend = 0;
  let materializeBurst = 0;
  let scanY = -0.25;
  let scanPause = 0;

  const setHighlighted = (highlighted: boolean) => {
    screenMat.uniforms.uHover.value = highlighted ? Math.max(screenMat.uniforms.uHover.value, 0.65) : screenMat.uniforms.uHover.value;
    if (highlighted && scanY < -0.15) scanY = 0;
  };

  const triggerActivation = () => {
    portal.triggerBurst();
    materializeBurst = 1.0;
    scanY = 0;
    scanPause = 0;
  };

  const updateVisuals = (
    elapsed: number,
    dt: number,
    active: boolean,
    index: number,
    reducedMotion: boolean,
  ) => {
    const t = reducedMotion ? 0 : elapsed;
    hoverBlend = THREE.MathUtils.damp(hoverBlend, active ? 1.0 : 0.0, 6.5, dt);
    materializeBurst = THREE.MathUtils.damp(materializeBurst, 0.0, 3.8, dt);

    // Subtle holographic vertical float + tiny pitch breath
    screenMesh.position.y = baseScreenY + Math.sin(t * 1.15 + index * 1.3) * 0.085 + hoverBlend * 0.14;
    screenMesh.scale.setScalar(1.0 + hoverBlend * 0.04 + materializeBurst * 0.035);

    // Update futuristic circular portal framing this artifact
    portal.group.position.y = baseScreenY + Math.sin(t * 1.15 + index * 1.3) * 0.04;
    portal.update(elapsed, dt, hoverBlend, isVisitedState, reducedMotion);

    // Update rising data transmission particle stream
    dataMat.uniforms.uTime.value = t;
    dataMat.uniforms.uActive.value = hoverBlend;
    dataMat.uniforms.uBurst.value = materializeBurst;

    // Illuminated glowing border, flicker, materialization flare & energy beam response
    screenMat.uniforms.uTime.value = t;
    screenMat.uniforms.uHover.value = hoverBlend;
    screenMat.uniforms.uVisited.value = isVisitedState ? 1.0 : 0.0;
    screenMat.uniforms.uMaterialize.value = reducedMotion ? 0.0 : materializeBurst;
    screenMat.uniforms.uBoost.value = 1.0 + hoverBlend * 0.28 + materializeBurst * 0.35;
    borderMat.opacity =
      0.44 +
      hoverBlend * 0.56 +
      materializeBurst * 0.35 +
      (reducedMotion ? 0 : Math.sin(t * 2.4 + index) * 0.08);
    beamMat.uniforms.uTime.value = t;
    beamMat.uniforms.uIntensity.value = 0.24 + hoverBlend * 0.26 + materializeBurst * 0.28;

    // Smooth floor interaction ring highlight & pulse
    const ringPulse = reducedMotion ? 1.0 : 1.0 + Math.sin(t * 3.0 + index) * 0.03 * (0.4 + hoverBlend);
    ringMesh.scale.setScalar((1.0 + hoverBlend * 0.1) * ringPulse);
    ringMat.opacity = 0.68 + hoverBlend * 0.32;

    // Animated telemetry orbit ring speeds up delicately when hovered/nearby
    orbitRing.rotation.z = t * (index % 2 === 0 ? 0.55 : -0.48) * (1 + hoverBlend * 0.85) + index;
    guardianGroup.position.y = 0.34 + Math.sin(t * 2.4 + index * 1.1) * 0.06 + hoverBlend * 0.04;

    // Scanning laser sweep across the hologram when hovered/nearby
    if (hoverBlend > 0.12 && !reducedMotion) {
      if (scanPause > 0) {
        scanPause -= dt;
      } else {
        scanY += dt * 0.78;
        if (scanY > 1.12) {
          scanY = -0.2;
          scanPause = 0.45;
        }
      }
      screenMat.uniforms.uScan.value = scanY;
    } else {
      scanY = -0.25;
      screenMat.uniforms.uScan.value = -0.25;
    }
  };

  const dispose = () => {
    portal.dispose();
    geosToDispose.forEach((g) => g.dispose());
    matsToDispose.forEach((m) => m.dispose());
    texsToDispose.forEach((t) => t.dispose());
  };

  return {
    meta,
    group,
    guardianGroup,
    guardianBodyMat,
    badgeMat,
    screenMesh,
    screenMat,
    beamMat,
    ringMesh,
    orbitRing,
    hitProxy,
    setVisited,
    setHighlighted,
    triggerActivation,
    updateVisuals,
    dispose,
  };
}

export function createSharedGuardianBadges(): {
  red: THREE.CanvasTexture;
  blue: THREE.CanvasTexture;
  dispose: () => void;
} {
  const red = createGuardianBadgeTexture(false);
  const blue = createGuardianBadgeTexture(true);
  return {
    red,
    blue,
    dispose: () => {
      red.dispose();
      blue.dispose();
    },
  };
}
