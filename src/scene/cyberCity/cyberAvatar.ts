import * as THREE from 'three';

export interface CyberAvatarHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  facePlane: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  haloRing: THREE.Mesh;
  setExpression: (mode: 'intro' | 'explore' | 'interact') => void;
  update: (elapsed: number, dt: number, speed: number, airborne: boolean, landingSquash: number) => void;
  dispose: () => void;
}

function createMouthTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#FF77AA';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(28, 22);
  ctx.lineTo(48, 42);
  ctx.lineTo(64, 24);
  ctx.lineTo(80, 42);
  ctx.lineTo(100, 22);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized multi-part cyber-companion avatar inspired by the reference silhouette:
 * - Sculpted LatheGeometry draped cloak body (matte dark charcoal with cool rim)
 * - Dual peaked cat-hood ears seamlessly angled into the crown
 * - Glowing neon visor eyes (blink + mode color shifts) & tiny neon 'w' mouth
 * - Floating rear micro-halo ring & inner neck collar ring
 * - Grounded bottom-center pivot (y = 0 sits flush on the reflective plaza)
 */
export function createCyberAvatar(): CyberAvatarHandle {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Soft matte charcoal cloak silhouette using LatheGeometry
  const lathePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.68, 0.02),
    new THREE.Vector2(0.76, 0.14),
    new THREE.Vector2(0.70, 0.42),
    new THREE.Vector2(0.60, 0.85),
    new THREE.Vector2(0.56, 1.18),
    new THREE.Vector2(0.49, 1.48),
    new THREE.Vector2(0.36, 1.66),
    new THREE.Vector2(0.14, 1.72),
    new THREE.Vector2(0.0, 1.70),
  ];
  const bodyGeo = new THREE.LatheGeometry(lathePts, 28);
  bodyGeo.scale(1.0, 1.0, 0.86);

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x26242d,
    roughness: 0.78,
    metalness: 0.12,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, cloakMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Sculpted side stub arms for lively bounce silhouette
  const armGeo = new THREE.CapsuleGeometry(0.15, 0.24, 6, 12);
  const armL = new THREE.Mesh(armGeo, cloakMat);
  armL.position.set(-0.62, 0.76, 0.02);
  armL.rotation.z = 0.42;
  bodyGroup.add(armL);

  const armR = new THREE.Mesh(armGeo, cloakMat);
  armR.position.set(0.62, 0.76, 0.02);
  armR.rotation.z = -0.42;
  bodyGroup.add(armR);

  // Peaked hood ears
  const earGeo = new THREE.ConeGeometry(0.24, 0.48, 12);
  earGeo.scale(0.95, 1.0, 0.72);
  const earL = new THREE.Mesh(earGeo, cloakMat);
  earL.position.set(-0.30, 1.68, 0.0);
  earL.rotation.z = 0.24;
  earL.rotation.x = 0.08;
  bodyGroup.add(earL);

  const earR = new THREE.Mesh(earGeo, cloakMat);
  earR.position.set(0.30, 1.68, 0.0);
  earR.rotation.z = -0.24;
  earR.rotation.x = 0.08;
  bodyGroup.add(earR);

  // Subtle metallic lower trim rim
  const trimGeo = new THREE.TorusGeometry(0.68, 0.028, 8, 32);
  trimGeo.rotateX(Math.PI / 2);
  trimGeo.scale(1.0, 1.0, 0.86);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x3f435a,
    roughness: 0.28,
    metalness: 0.85,
  });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.y = 0.08;
  bodyGroup.add(trimMesh);

  // Back neon tech core plate (clearly visible in third-person chase view!)
  const packGeo = new THREE.BoxGeometry(0.46, 0.56, 0.14);
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x161722,
    roughness: 0.35,
    metalness: 0.82,
  });
  const backPack = new THREE.Mesh(packGeo, packMat);
  backPack.position.set(0, 0.94, -0.52);
  bodyGroup.add(backPack);

  const coreStripGeo = new THREE.BoxGeometry(0.28, 0.06, 0.03);
  const coreStripMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
  const coreStripTop = new THREE.Mesh(coreStripGeo, coreStripMat);
  coreStripTop.position.set(0, 1.06, -0.60);
  bodyGroup.add(coreStripTop);

  const coreStripBot = new THREE.Mesh(coreStripGeo, new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  coreStripBot.position.set(0, 0.82, -0.60);
  bodyGroup.add(coreStripBot);

  // Floating subtle neon ring halo behind avatar crown
  const haloGeo = new THREE.TorusGeometry(0.44, 0.02, 8, 36);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff0033,
    transparent: true,
    opacity: 0.72,
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.position.set(0, 2.02, -0.14);
  haloRing.rotation.x = Math.PI / 2 - 0.28;
  bodyGroup.add(haloRing);

  // Face assembly on front (+Z so avatar looks toward camera during intro, turns forward when running)
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.42),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }),
  );
  facePlane.position.set(0, 1.18, 0.51);
  bodyGroup.add(facePlane);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffeef4 });
  const eyeGeo = new THREE.CircleGeometry(0.088, 16);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.18, 1.24, 0.525);
  bodyGroup.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.18, 1.24, 0.525);
  bodyGroup.add(rightEye);

  // Soft red eye glow rim spheres
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff1e56,
    transparent: true,
    opacity: 0.35,
  });
  const eyeGlowGeo = new THREE.CircleGeometry(0.15, 16);
  const leftGlow = new THREE.Mesh(eyeGlowGeo, glowMat);
  leftGlow.position.set(-0.18, 1.24, 0.518);
  bodyGroup.add(leftGlow);

  const rightGlow = new THREE.Mesh(eyeGlowGeo, glowMat);
  rightGlow.position.set(0.18, 1.24, 0.518);
  bodyGroup.add(rightGlow);

  const mouthTex = createMouthTexture();
  const mouthMat = new THREE.MeshBasicMaterial({
    map: mouthTex,
    transparent: true,
  });
  const mouthMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), mouthMat);
  mouthMesh.position.set(0, 1.07, 0.525);
  bodyGroup.add(mouthMesh);

  let blinkTimer = 2.4;
  let currentMode: 'intro' | 'explore' | 'interact' = 'intro';

  const setExpression = (mode: 'intro' | 'explore' | 'interact') => {
    currentMode = mode;
    if (mode === 'interact') {
      eyeMat.color.setHex(0x67e8f9);
      glowMat.color.setHex(0x22d3ee);
      haloMat.color.setHex(0x22d3ee);
      coreStripMat.color.setHex(0x22d3ee);
    } else {
      eyeMat.color.setHex(0xffeef4);
      glowMat.color.setHex(0xff1e56);
      haloMat.color.setHex(0xff0033);
      coreStripMat.color.setHex(0xff0033);
    }
  };

  const update = (elapsed: number, dt: number, speed: number, airborne: boolean, landingSquash: number) => {
    // Natural breathing + energetic walk waddle
    const moveFactor = Math.min(1, speed / 5.5);
    const bounce = airborne
      ? 0
      : Math.sin(elapsed * 12) * 0.08 * moveFactor + Math.sin(elapsed * 2.5) * 0.025 * (1 - moveFactor);
    const tiltZ = airborne ? 0 : Math.sin(elapsed * 6) * 0.08 * moveFactor;
    const leanX = airborne ? 0.14 : moveFactor * 0.16;

    bodyGroup.position.y = Math.max(0, bounce);
    bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, tiltZ, 10, dt);
    bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, leanX, 10, dt);

    // Subtle squash & stretch on jump/land
    let targetScaleY = 1.0;
    let targetScaleXZ = 1.0;
    if (airborne) {
      targetScaleY = 1.12;
      targetScaleXZ = 0.92;
    } else if (landingSquash > 0.01) {
      targetScaleY = 1.0 - landingSquash * 0.22;
      targetScaleXZ = 1.0 + landingSquash * 0.14;
    }
    bodyGroup.scale.x = THREE.MathUtils.damp(bodyGroup.scale.x, targetScaleXZ, 14, dt);
    bodyGroup.scale.y = THREE.MathUtils.damp(bodyGroup.scale.y, targetScaleY, 14, dt);
    bodyGroup.scale.z = THREE.MathUtils.damp(bodyGroup.scale.z, targetScaleXZ, 14, dt);

    // Arm swing
    armL.rotation.x = Math.sin(elapsed * 12) * 0.45 * moveFactor;
    armR.rotation.x = -Math.sin(elapsed * 12) * 0.45 * moveFactor;

    // Halo float & slow spin
    haloRing.rotation.z = elapsed * 0.8;
    haloRing.position.y = 2.02 + Math.sin(elapsed * 3.0) * 0.05;

    // Periodic blink animation
    blinkTimer -= dt;
    let eyeScaleY = currentMode === 'explore' ? 0.65 : 1.0;
    if (blinkTimer <= 0) {
      eyeScaleY = 0.12;
      if (blinkTimer <= -0.13) {
        blinkTimer = 2.8 + Math.random() * 2.4;
      }
    }
    leftEye.scale.y = eyeScaleY;
    rightEye.scale.y = eyeScaleY;
    leftGlow.scale.y = eyeScaleY;
    rightGlow.scale.y = eyeScaleY;
  };

  const dispose = () => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        geos.add(m.geometry);
        if (Array.isArray(m.material)) m.material.forEach((mt) => mats.add(mt));
        else mats.add(m.material);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    mouthTex.dispose();
  };

  return {
    group,
    bodyGroup,
    facePlane,
    leftEye,
    rightEye,
    mouthMesh,
    haloRing,
    setExpression,
    update,
    dispose,
  };
}
