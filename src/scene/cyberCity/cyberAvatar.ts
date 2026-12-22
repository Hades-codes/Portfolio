import * as THREE from 'three';

export type AvatarReactionKind = 'click' | 'discover' | 'celebrate' | 'curious';

export interface AvatarUpdateParams {
  elapsed: number;
  dt: number;
  speed: number;
  moveForward: number; // -1 (backward) to +1 (forward) relative to avatar facing
  moveLateral: number; // -1 (left) to +1 (right)
  isSprinting: boolean;
  airborne: boolean;
  velY: number;
  landingSquash: number;
  lookX: number; // -1 (left) to +1 (right) target eye offset
  lookY: number; // -1 (down) to +1 (up) target eye offset
  reducedMotion: boolean;
}

export interface CyberAvatarHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  facePlane: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  haloRing: THREE.Mesh;
  setExpression: (mode: 'intro' | 'explore' | 'interact') => void;
  triggerReaction: (kind: AvatarReactionKind) => void;
  update: (params: AvatarUpdateParams) => void;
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
 * Stylized multi-part cyber-companion avatar — preserves original LatheGeometry silhouette,
 * proportions, charcoal cloak, cat-hood ears, glowing eyes, neon 'w' mouth, and halo ring.
 *
 * Phase 03 upgrades:
 * - Natural idle breathing, gentle body bounce, subtle head/body sway, and ear twitches
 * - Smooth damped blinking (occasional double-blinks) without abrupt snaps
 * - Clamped smooth eye tracking following cursor, nearby holograms, and occasional camera glance
 * - Directional walk blending (forward/backward/strafe tilt), jump stretch, and landing squash
 * - Expressive blended reactions for clicks, hologram curiosity, discovery, and celebration
 */
export function createCyberAvatar(): CyberAvatarHandle {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Soft matte charcoal cloak silhouette using LatheGeometry (preserved exact proportions)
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

  // Peaked hood ears (pivoted slightly deeper into the crown for natural twitching)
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

  // Back neon tech core plate (clearly visible in third-person chase view)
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

  // Face assembly on front (+Z)
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.42),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }),
  );
  facePlane.position.set(0, 1.18, 0.51);
  bodyGroup.add(facePlane);

  const eyeBaseY = 1.24;
  const eyeBaseX = 0.18;

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffeef4 });
  const eyeGeo = new THREE.CircleGeometry(0.088, 16);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-eyeBaseX, eyeBaseY, 0.525);
  bodyGroup.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(eyeBaseX, eyeBaseY, 0.525);
  bodyGroup.add(rightEye);

  // Soft neon eye glow halos
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff1e56,
    transparent: true,
    opacity: 0.35,
  });
  const eyeGlowGeo = new THREE.CircleGeometry(0.15, 16);
  const leftGlow = new THREE.Mesh(eyeGlowGeo, glowMat);
  leftGlow.position.set(-eyeBaseX, eyeBaseY, 0.518);
  bodyGroup.add(leftGlow);

  const rightGlow = new THREE.Mesh(eyeGlowGeo, glowMat);
  rightGlow.position.set(eyeBaseX, eyeBaseY, 0.518);
  bodyGroup.add(rightGlow);

  const mouthTex = createMouthTexture();
  const mouthMat = new THREE.MeshBasicMaterial({
    map: mouthTex,
    transparent: true,
  });
  const mouthMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), mouthMat);
  mouthMesh.position.set(0, 1.07, 0.525);
  bodyGroup.add(mouthMesh);

  // Animation state
  let currentMode: 'intro' | 'explore' | 'interact' = 'intro';
  let blinkTimer = 2.4;
  let blinkAmount = 0; // 0 = open, 1 = shut
  let doubleBlinkPending = false;
  let earTwitchTimer = 3.2;
  let earTwitchSide = 1;
  let earTwitchPhase = 0;

  let curMoveBlend = 0;
  let curEyeOffsetX = 0;
  let curEyeOffsetY = 0;
  let curEyeScaleY = 1;
  let curHeadYawOffset = 0;
  let curHaloSpeed = 0.8;
  let curHaloScale = 1.0;

  // One-shot reaction impulses (smoothly decayed)
  let reactionKind: AvatarReactionKind | null = null;
  let reactionTimer = 0;
  let reactionDuration = 0;
  let hopOffset = 0;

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

  const triggerReaction = (kind: AvatarReactionKind) => {
    reactionKind = kind;
    if (kind === 'click') {
      reactionDuration = 0.42;
      reactionTimer = 0.42;
      earTwitchPhase = 1.0;
    } else if (kind === 'curious') {
      reactionDuration = 0.7;
      reactionTimer = 0.7;
      earTwitchPhase = 0.7;
    } else if (kind === 'discover') {
      reactionDuration = 1.05;
      reactionTimer = 1.05;
      earTwitchPhase = 1.0;
    } else {
      // celebrate
      reactionDuration = 1.35;
      reactionTimer = 1.35;
      earTwitchPhase = 1.0;
    }
  };

  const update = (params: AvatarUpdateParams) => {
    const {
      elapsed,
      dt,
      speed,
      moveForward,
      moveLateral,
      isSprinting,
      airborne,
      velY,
      landingSquash,
      lookX,
      lookY,
      reducedMotion,
    } = params;

    const animTime = reducedMotion ? 0 : elapsed;

    // Smooth locomotion blend weight (0 = idle, 1 = full stride)
    const rawMove = Math.min(1, speed / 5.5) * (isSprinting ? 1.15 : 1.0);
    curMoveBlend = THREE.MathUtils.damp(curMoveBlend, Math.min(1, rawMove), 8.5, dt);
    const idleWeight = 1 - curMoveBlend;

    // Reaction envelope (0..1 bell curve)
    let reactEnv = 0;
    let reactProgress = 0;
    if (reactionTimer > 0 && reactionDuration > 0 && !reducedMotion) {
      reactionTimer = Math.max(0, reactionTimer - dt);
      reactProgress = 1 - reactionTimer / reactionDuration;
      reactEnv = Math.sin(reactProgress * Math.PI);
    } else {
      reactionKind = null;
    }

    // --- 1. Idle breathing, subtle bounce, movement waddle & directional leans ---
    const breathWave = Math.sin(animTime * 2.15);
    const idleBounce = Math.max(0, Math.sin(animTime * 2.5)) * 0.028 * idleWeight;
    const strideFreq = isSprinting ? 15.0 : 11.8;
    const walkBounce = Math.abs(Math.sin(animTime * strideFreq * 0.5)) * 0.095 * curMoveBlend;

    // Reaction hop impulse
    if (reactionKind === 'discover' || reactionKind === 'celebrate') {
      hopOffset = Math.abs(Math.sin(reactProgress * Math.PI * 2.0)) * 0.28 * reactEnv;
    } else if (reactionKind === 'click') {
      hopOffset = Math.sin(reactProgress * Math.PI) * 0.14;
    } else {
      hopOffset = THREE.MathUtils.damp(hopOffset, 0, 12, dt);
    }

    const totalBounce = airborne ? 0 : idleBounce + walkBounce + hopOffset;

    // Directional lean: forward lean when advancing, subtle back-tilt when reversing, bank on strafe
    const idleSwayZ = Math.sin(animTime * 1.1) * 0.028 * idleWeight;
    const walkWaddleZ = Math.sin(animTime * strideFreq * 0.5) * 0.075 * curMoveBlend;
    const strafeBankZ = -moveLateral * 0.12 * curMoveBlend;
    const curiousTiltZ = reactionKind === 'curious' ? 0.11 * reactEnv : 0;
    const targetTiltZ = airborne ? -moveLateral * 0.08 : idleSwayZ + walkWaddleZ + strafeBankZ + curiousTiltZ;

    const idleNodX = Math.sin(animTime * 1.4 + 0.6) * 0.025 * idleWeight;
    const forwardSign = Math.abs(moveForward) > 0.05 ? Math.sign(moveForward) : 1;
    const moveLeanX = curMoveBlend * (isSprinting ? 0.21 : 0.14) * forwardSign;
    const airbornePitchX = airborne ? THREE.MathUtils.clamp(-velY * 0.018, -0.14, 0.18) : 0;
    const targetLeanX = airborne ? airbornePitchX : idleNodX + moveLeanX;

    // Subtle idle curiosity yaw rotation + celebratory happy wiggle
    const idleYaw =
      currentMode === 'interact'
        ? 0
        : Math.sin(animTime * 0.65) * 0.08 * idleWeight;
    const celebSpin =
      reactionKind === 'discover' || reactionKind === 'celebrate'
        ? Math.sin(reactProgress * Math.PI * 2) * 0.26 * reactEnv
        : 0;
    curHeadYawOffset = THREE.MathUtils.damp(curHeadYawOffset, idleYaw + celebSpin, 7, dt);

    bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, totalBounce, 16, dt);
    bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, targetLeanX, 10, dt);
    bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, targetTiltZ, 10, dt);
    bodyGroup.rotation.y = curHeadYawOffset;

    // --- 2. Squash & stretch (breathing + jump velocity + landing + discovery perk) ---
    let targetScaleY = 1.0 + breathWave * 0.018 * idleWeight;
    let targetScaleXZ = 1.0 - breathWave * 0.01 * idleWeight;
    if (airborne) {
      const stretch = velY > 0 ? 0.13 : 0.06;
      targetScaleY = 1.0 + stretch;
      targetScaleXZ = 1.0 - stretch * 0.68;
    } else if (landingSquash > 0.01) {
      targetScaleY = 1.0 - landingSquash * 0.22;
      targetScaleXZ = 1.0 + landingSquash * 0.14;
    } else if (reactEnv > 0.01) {
      targetScaleY += reactEnv * (reactionKind === 'click' ? 0.09 : 0.11);
      targetScaleXZ -= reactEnv * 0.045;
    }
    bodyGroup.scale.x = THREE.MathUtils.damp(bodyGroup.scale.x, targetScaleXZ, 14, dt);
    bodyGroup.scale.y = THREE.MathUtils.damp(bodyGroup.scale.y, targetScaleY, 14, dt);
    bodyGroup.scale.z = THREE.MathUtils.damp(bodyGroup.scale.z, targetScaleXZ, 14, dt);

    // --- 3. Stub arms swing & joyful raise on discovery/celebration ---
    const armSwing = Math.sin(animTime * strideFreq * 0.5) * 0.46 * curMoveBlend;
    const armIdle = Math.sin(animTime * 2.15 + 0.4) * 0.05 * idleWeight;
    const armRaise =
      reactionKind === 'discover' || reactionKind === 'celebrate'
        ? 0.55 * reactEnv
        : airborne
          ? 0.32
          : 0;
    armL.rotation.x = THREE.MathUtils.damp(armL.rotation.x, armSwing + armIdle, 12, dt);
    armR.rotation.x = THREE.MathUtils.damp(armR.rotation.x, -armSwing + armIdle, 12, dt);
    armL.rotation.z = THREE.MathUtils.damp(armL.rotation.z, 0.42 + armRaise, 10, dt);
    armR.rotation.z = THREE.MathUtils.damp(armR.rotation.z, -0.42 - armRaise, 10, dt);

    // --- 4. Natural peaked-ear movements & occasional twitch ---
    if (!reducedMotion) {
      earTwitchTimer -= dt;
      if (earTwitchTimer <= 0) {
        earTwitchTimer = 2.8 + Math.random() * 3.8;
        earTwitchSide = Math.random() > 0.5 ? 1 : -1;
        earTwitchPhase = 1.0;
      }
      earTwitchPhase = THREE.MathUtils.damp(earTwitchPhase, 0, 7.5, dt);
    }
    const earBreath = Math.sin(animTime * 2.15 - 0.5) * 0.03 * idleWeight;
    const earBounce = -Math.sin(animTime * strideFreq * 0.5 - 0.3) * 0.06 * curMoveBlend;
    const earPerk = reactEnv * 0.14;
    const twitchL = earTwitchSide < 0 ? Math.sin(earTwitchPhase * Math.PI * 3) * 0.18 * earTwitchPhase : 0;
    const twitchR = earTwitchSide > 0 ? Math.sin(earTwitchPhase * Math.PI * 3) * 0.18 * earTwitchPhase : 0;
    earL.rotation.z = 0.24 + earBreath + earBounce - earPerk * 0.5 + twitchL;
    earR.rotation.z = -0.24 - earBreath - earBounce + earPerk * 0.5 - twitchR;
    earL.rotation.x = 0.08 + moveLeanX * 0.45 + earPerk * 0.4;
    earR.rotation.x = 0.08 + moveLeanX * 0.45 + earPerk * 0.4;

    // --- 5. Smooth clamped eye tracking (follows cursor / hologram / occasional camera glance) ---
    const maxOffsetX = 0.056;
    const maxOffsetY = 0.034;
    const targetEyeX = reducedMotion ? 0 : THREE.MathUtils.clamp(lookX, -1, 1) * maxOffsetX;
    const targetEyeY = reducedMotion ? 0 : THREE.MathUtils.clamp(lookY, -1, 1) * maxOffsetY;
    curEyeOffsetX = THREE.MathUtils.damp(curEyeOffsetX, targetEyeX, 8.0, dt);
    curEyeOffsetY = THREE.MathUtils.damp(curEyeOffsetY, targetEyeY, 8.0, dt);

    leftEye.position.x = -eyeBaseX + curEyeOffsetX;
    leftEye.position.y = eyeBaseY + curEyeOffsetY;
    rightEye.position.x = eyeBaseX + curEyeOffsetX;
    rightEye.position.y = eyeBaseY + curEyeOffsetY;

    leftGlow.position.x = -eyeBaseX + curEyeOffsetX * 0.92;
    leftGlow.position.y = eyeBaseY + curEyeOffsetY * 0.92;
    rightGlow.position.x = eyeBaseX + curEyeOffsetX * 0.92;
    rightGlow.position.y = eyeBaseY + curEyeOffsetY * 0.92;

    // Subtle mouth follow & happy bounce
    mouthMesh.position.x = curEyeOffsetX * 0.42;
    mouthMesh.position.y = 1.07 + curEyeOffsetY * 0.25 + (reactEnv > 0.05 ? reactEnv * 0.025 : 0);
    const mouthScale = 1.0 + (reactionKind === 'discover' || reactionKind === 'celebrate' ? reactEnv * 0.2 : 0);
    mouthMesh.scale.set(mouthScale, mouthScale, 1);

    // --- 6. Smooth damped blinking (with occasional natural double-blink) ---
    if (!reducedMotion) {
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkAmount = 1;
        if (blinkTimer <= -0.11) {
          if (doubleBlinkPending) {
            doubleBlinkPending = false;
            blinkTimer = 0.14;
          } else {
            doubleBlinkPending = Math.random() < 0.22;
            blinkTimer = 2.6 + Math.random() * 2.8;
          }
        }
      } else {
        blinkAmount = 0;
      }
    }

    const baseEyeOpen =
      reactionKind === 'click' || reactionKind === 'discover' || reactionKind === 'celebrate'
        ? 1.16
        : currentMode === 'explore'
          ? 0.78
          : 1.0;
    const targetEyeScaleY = blinkAmount > 0.5 ? 0.1 : baseEyeOpen;
    curEyeScaleY = THREE.MathUtils.damp(curEyeScaleY, targetEyeScaleY, blinkAmount > 0.5 ? 36 : 18, dt);

    leftEye.scale.y = curEyeScaleY;
    rightEye.scale.y = curEyeScaleY;
    leftGlow.scale.y = curEyeScaleY;
    rightGlow.scale.y = curEyeScaleY;

    // --- 7. Halo float, spin surge & scale response ---
    const targetHaloSpeed =
      reactionKind === 'discover' || reactionKind === 'celebrate'
        ? 3.8
        : currentMode === 'interact'
          ? 1.9
          : 0.8 + curMoveBlend * 0.5;
    curHaloSpeed = THREE.MathUtils.damp(curHaloSpeed, targetHaloSpeed, 5, dt);
    const targetHaloScale = 1.0 + reactEnv * 0.22 + (currentMode === 'interact' ? 0.08 : 0);
    curHaloScale = THREE.MathUtils.damp(curHaloScale, targetHaloScale, 7, dt);

    haloRing.rotation.z += curHaloSpeed * (reducedMotion ? 0 : dt);
    haloRing.position.y = 2.02 + Math.sin(animTime * 3.0) * 0.05 + reactEnv * 0.08;
    haloRing.scale.setScalar(curHaloScale);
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
    triggerReaction,
    update,
    dispose,
  };
}
