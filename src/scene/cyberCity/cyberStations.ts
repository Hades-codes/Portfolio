import * as THREE from 'three';
import { PROJECTS, type ProjectRecord } from '../../data/projects';
import { renderProjectPlateCanvas } from '../projectPlateCanvas';
import { createHoloBillboardMaterial, createLightBeamMaterial } from './cyberCityShaders';
import {
  createAboutHologramTexture,
  createGuardianBadgeTexture,
  createStationHoloScreenTexture,
} from './cyberCityTextures';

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

  const setVisited = (visited: boolean) => {
    if (visited) {
      guardianBodyMat.color.setHex(0x0ea5e9);
      guardianBodyMat.emissive.setHex(0x06b6d4);
      badgeMat.map = sharedBadgeBlue;
    } else {
      guardianBodyMat.color.setHex(0xff0a3c);
      guardianBodyMat.emissive.setHex(0xff0033);
      badgeMat.map = sharedBadgeRed;
    }
    badgeMat.needsUpdate = true;
  };

  let hoverBlend = 0;
  let scanY = -0.25;
  let scanPause = 0;

  const setHighlighted = (highlighted: boolean) => {
    screenMat.uniforms.uHover.value = highlighted ? Math.max(screenMat.uniforms.uHover.value, 0.65) : screenMat.uniforms.uHover.value;
    if (highlighted && scanY < -0.15) scanY = 0;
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

    // Subtle holographic vertical float + tiny pitch breath
    screenMesh.position.y = baseScreenY + Math.sin(t * 1.15 + index * 1.3) * 0.085 + hoverBlend * 0.14;
    screenMesh.scale.setScalar(1.0 + hoverBlend * 0.04);

    // Illuminated glowing border & energy beam response
    screenMat.uniforms.uTime.value = t;
    screenMat.uniforms.uHover.value = hoverBlend;
    screenMat.uniforms.uBoost.value = 1.0 + hoverBlend * 0.28;
    borderMat.opacity = 0.42 + hoverBlend * 0.56 + (reducedMotion ? 0 : Math.sin(t * 2.4 + index) * 0.08);
    beamMat.uniforms.uTime.value = t;
    beamMat.uniforms.uIntensity.value = 0.24 + hoverBlend * 0.24;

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
