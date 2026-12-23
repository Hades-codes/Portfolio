import * as THREE from 'three';

export type AvatarReactionKind = 'click' | 'discover' | 'celebrate' | 'curious' | 'revisit';

export interface AvatarUpdateParams {
  elapsed: number;
  dt: number;
  speed: number;
  moveForward: number; // -1 (backward) to +1 (forward) relative to avatar facing
  moveLateral: number; // -1 (left) to +1 (right)
  turnRate?: number; // angular yaw velocity (rad/s) for turn banking & head lead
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
  headPivot: THREE.Group;
  facePlane: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  haloRing: THREE.Mesh;
  setExpression: (mode: 'intro' | 'explore' | 'interact') => void;
  setIntroWake: (wake: number) => void;
  triggerLanding: (impact: number) => void;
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

function createEyeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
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

  // Dedicated head pivot inside bodyGroup (preserves exact rest world coordinates!)
  const HEAD_PIVOT_Y = 1.18;
  const headPivot = new THREE.Group();
  headPivot.position.set(0, HEAD_PIVOT_Y, 0);
  bodyGroup.add(headPivot);

  // Peaked hood ears (pivoted on headPivot for expressive tilt & ear twitching)
  const earGeo = new THREE.ConeGeometry(0.24, 0.48, 12);
  earGeo.scale(0.95, 1.0, 0.72);
  const earL = new THREE.Mesh(earGeo, cloakMat);
  earL.position.set(-0.30, 1.68 - HEAD_PIVOT_Y, 0.0);
  earL.rotation.z = 0.24;
  earL.rotation.x = 0.08;
  headPivot.add(earL);

  const earR = new THREE.Mesh(earGeo, cloakMat);
  earR.position.set(0.30, 1.68 - HEAD_PIVOT_Y, 0.0);
  earR.rotation.z = -0.24;
  earR.rotation.x = 0.08;
  headPivot.add(earR);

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

  // Floating subtle neon ring halo behind avatar crown (follows headPivot with subtle lag)
  const haloGeo = new THREE.TorusGeometry(0.44, 0.02, 8, 36);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff0033,
    transparent: true,
    opacity: 0.72,
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.position.set(0, 2.02 - HEAD_PIVOT_Y, -0.14);
  haloRing.rotation.x = Math.PI / 2 - 0.28;
  headPivot.add(haloRing);

  // Face assembly on front (+Z) mounted to headPivot for realistic gaze rotation
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.42),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }),
  );
  facePlane.position.set(0, 0, 0.51);
  headPivot.add(facePlane);

  const eyeBaseY = 1.24 - HEAD_PIVOT_Y;
  const eyeBaseX = 0.18;

  const eyeMat = new THREE.MeshBasicMaterial({
    color: 0xffeef4,
    transparent: true,
    opacity: 1,
  });
  const eyeGeo = new THREE.CircleGeometry(0.088, 20);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-eyeBaseX, eyeBaseY, 0.525);
  headPivot.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(eyeBaseX, eyeBaseY, 0.525);
  headPivot.add(rightEye);

  // Soft radial neon eye glow halos (clean in tight close-ups & selective bloom)
  const eyeGlowTex = createEyeGlowTexture();
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff1e56,
    map: eyeGlowTex,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const eyeGlowGeo = new THREE.PlaneGeometry(0.42, 0.42);
  const leftGlow = new THREE.Mesh(eyeGlowGeo, glowMat);
  leftGlow.position.set(-eyeBaseX, eyeBaseY, 0.518);
  headPivot.add(leftGlow);

  const rightGlow = new THREE.Mesh(eyeGlowGeo, glowMat);
  rightGlow.position.set(eyeBaseX, eyeBaseY, 0.518);
  headPivot.add(rightGlow);

  const mouthBaseY = 1.07 - HEAD_PIVOT_Y;
  const mouthTex = createMouthTexture();
  const mouthMat = new THREE.MeshBasicMaterial({
    map: mouthTex,
    transparent: true,
    opacity: 1,
  });
  const mouthMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), mouthMat);
  mouthMesh.position.set(0, mouthBaseY, 0.525);
  headPivot.add(mouthMesh);

  // Animation state
  let currentMode: 'intro' | 'explore' | 'interact' = 'intro';
  let blinkTimer = 2.4;
  let blinkAmount = 0; // 0 = open, 1 = shut
  let doubleBlinkPending = false;
  let earTwitchTimer = 3.2;
  let earTwitchSide = 1;
  let earTwitchPhase = 0;

  let curMoveBlend = 0;
  let curSprintBlend = 0;
  let curEyeOffsetX = 0;
  let curEyeOffsetY = 0;
  let curEyeScaleY = 1;
  let curHeadYaw = 0;
  let curHeadPitch = 0;
  let curHeadRoll = 0;
  let curBodyYawOffset = 0;
  let curTurnBank = 0;
  let curHaloSpeed = 0.8;
  let curHaloScale = 1.0;
  let curHaloLagY = 0;
  let gaitPhase = 0;
  let introWake = 1.0;
  const eyeDimColor = new THREE.Color(0x1f0a16);
  const eyeIntroLitColor = new THREE.Color(0xffeef4);
  const eyeInteractColor = new THREE.Color(0x67e8f9);
  const glowCrimsonColor = new THREE.Color(0xff1e56);
  const glowCyanColor = new THREE.Color(0x22d3ee);

  // Second-order damped spring for juicy landing squash-and-stretch with overshoot recovery
  let squashOffset = 0;
  let squashVel = 0;

  // One-shot reaction impulses (smoothly decayed)
  let reactionKind: AvatarReactionKind | null = null;
  let reactionTimer = 0;
  let reactionDuration = 0;
  let curReactEnv = 0;
  let hopOffset = 0;

  const applyWakeVisuals = () => {
    const w = THREE.MathUtils.clamp(introWake, 0, 1);
    const eased = w * w * (3 - 2 * w);
    if (currentMode === 'interact') {
      eyeMat.color.copy(eyeInteractColor);
      glowMat.color.copy(glowCyanColor);
      glowMat.opacity = 0.62;
      haloMat.opacity = 0.82;
      mouthMat.opacity = 1;
      return;
    }
    eyeMat.color.lerpColors(eyeDimColor, eyeIntroLitColor, eased);
    eyeMat.opacity = THREE.MathUtils.lerp(0.18, 1.0, eased);
    glowMat.color.lerpColors(glowCrimsonColor, glowCyanColor, Math.max(0, (eased - 0.85) * 0.0));
    glowMat.opacity = THREE.MathUtils.lerp(0.05, 0.62, eased);
    haloMat.opacity = THREE.MathUtils.lerp(0.04, 0.76, eased);
    mouthMat.opacity = THREE.MathUtils.lerp(0.08, 1.0, Math.max(0, (w - 0.25) / 0.75));
  };

  const setIntroWake = (wake: number) => {
    introWake = THREE.MathUtils.clamp(wake, 0, 1);
    applyWakeVisuals();
  };

  const setExpression = (mode: 'intro' | 'explore' | 'interact') => {
    currentMode = mode;
    if (mode === 'interact') {
      eyeMat.color.setHex(0x67e8f9);
      glowMat.color.setHex(0x22d3ee);
      haloMat.color.setHex(0x22d3ee);
      coreStripMat.color.setHex(0x22d3ee);
      eyeMat.opacity = 1;
      glowMat.opacity = 0.62;
      haloMat.opacity = 0.82;
      mouthMat.opacity = 1;
    } else {
      haloMat.color.setHex(0xff0033);
      coreStripMat.color.setHex(0xff0033);
      if (mode === 'explore') introWake = 1.0;
      applyWakeVisuals();
    }
  };

  const triggerLanding = (impact: number) => {
    const strength = THREE.MathUtils.clamp(impact, 0.35, 1.0);
    squashOffset = Math.min(squashOffset, -0.14 * strength);
    squashVel = Math.min(squashVel, -4.4 * strength);
    earTwitchPhase = Math.max(earTwitchPhase, 0.55 * strength);
  };

  const triggerReaction = (kind: AvatarReactionKind) => {
    reactionKind = kind;
    if (kind === 'click') {
      reactionDuration = 0.44;
      reactionTimer = 0.44;
      earTwitchPhase = 1.0;
    } else if (kind === 'curious') {
      reactionDuration = 0.85;
      reactionTimer = 0.85;
      earTwitchPhase = 0.85;
    } else if (kind === 'revisit') {
      reactionDuration = 0.65;
      reactionTimer = 0.65;
      earTwitchPhase = 0.5;
    } else if (kind === 'discover') {
      reactionDuration = 1.15;
      reactionTimer = 1.15;
      earTwitchPhase = 1.0;
      squashVel += 1.6;
    } else {
      // celebrate (all stations discovered)
      reactionDuration = 1.55;
      reactionTimer = 1.55;
      earTwitchPhase = 1.0;
      squashVel += 2.2;
    }
  };

  const update = (params: AvatarUpdateParams) => {
    const {
      elapsed,
      dt,
      speed,
      moveForward,
      moveLateral,
      turnRate = 0,
      isSprinting,
      airborne,
      velY,
      landingSquash,
      lookX,
      lookY,
      reducedMotion,
    } = params;

    const animTime = reducedMotion ? 0 : elapsed;

    // Smooth locomotion blend weights (idle <-> walk <-> sprint)
    const rawMove = Math.min(1, speed / 5.2);
    curMoveBlend = THREE.MathUtils.damp(curMoveBlend, rawMove, 8.2, dt);
    const rawSprint = isSprinting && speed > 1.0 ? Math.min(1, (speed - 5.2) / 5.5) : 0;
    curSprintBlend = THREE.MathUtils.damp(curSprintBlend, rawSprint, 6.5, dt);
    const idleWeight = 1 - curMoveBlend;

    // Phase-continuous gait accumulator (prevents stride snaps when accelerating or sprinting!)
    if (!reducedMotion && curMoveBlend > 0.01) {
      const freq = THREE.MathUtils.lerp(11.4, 15.8, curSprintBlend);
      gaitPhase += dt * freq * 0.5 * (0.4 + 0.6 * curMoveBlend);
    }

    // Smooth reaction envelope (blends cleanly without abrupt cuts)
    let targetReactEnv = 0;
    let reactProgress = 0;
    if (reactionTimer > 0 && reactionDuration > 0 && !reducedMotion) {
      reactionTimer = Math.max(0, reactionTimer - dt);
      reactProgress = 1 - reactionTimer / reactionDuration;
      targetReactEnv = Math.sin(reactProgress * Math.PI);
    } else if (curReactEnv < 0.015) {
      reactionKind = null;
    }
    curReactEnv = THREE.MathUtils.damp(curReactEnv, targetReactEnv, 14, dt);
    const reactEnv = curReactEnv;

    // --- 1. Realistic asymmetric idle breathing (quicker inhale, lingering crest, soft exhale) ---
    const bCycle = (animTime * 0.36) % 1;
    const breathWave = reducedMotion
      ? 0
      : bCycle < 0.42
        ? Math.sin((bCycle / 0.42) * Math.PI * 0.5) * 2 - 1 // inhale rise (-1 -> +1)
        : Math.cos(((bCycle - 0.42) / 0.58) * Math.PI * 0.5) * 2 - 1; // relaxed exhale (+1 -> -1)
    const chestLift = (breathWave * 0.5 + 0.5) * idleWeight;

    const idleBounce = chestLift * 0.026;
    const walkBounce = Math.abs(Math.sin(gaitPhase)) * THREE.MathUtils.lerp(0.085, 0.135, curSprintBlend) * curMoveBlend;

    // Contextual reaction hop impulse
    if (reactionKind === 'celebrate') {
      hopOffset = Math.abs(Math.sin(reactProgress * Math.PI * 2.5)) * 0.36 * reactEnv;
    } else if (reactionKind === 'discover') {
      hopOffset = Math.abs(Math.sin(reactProgress * Math.PI * 2.0)) * 0.28 * reactEnv;
    } else if (reactionKind === 'click') {
      hopOffset = Math.sin(reactProgress * Math.PI) * 0.14 * reactEnv;
    } else if (reactionKind === 'revisit') {
      hopOffset = Math.sin(reactProgress * Math.PI) * 0.06 * reactEnv;
    } else {
      hopOffset = THREE.MathUtils.damp(hopOffset, 0, 12, dt);
    }

    const totalBounce = airborne ? 0 : idleBounce + walkBounce + hopOffset;

    // Directional lean + smoothed turn banking
    const idleSwayZ = Math.sin(animTime * 1.05) * 0.024 * idleWeight;
    const walkWaddleZ = Math.sin(gaitPhase) * THREE.MathUtils.lerp(0.068, 0.095, curSprintBlend) * curMoveBlend;
    const strafeBankZ = -moveLateral * 0.11 * curMoveBlend;
    const targetTurnBank = THREE.MathUtils.clamp(-turnRate * 0.045, -0.16, 0.16) * (0.25 + 0.75 * curMoveBlend);
    curTurnBank = THREE.MathUtils.damp(curTurnBank, targetTurnBank, 7.5, dt);
    const targetTiltZ = airborne
      ? -moveLateral * 0.09 + curTurnBank * 0.5
      : idleSwayZ + walkWaddleZ + strafeBankZ + curTurnBank;

    const idleNodX = (breathWave * 0.014 + Math.sin(animTime * 1.25 + 0.6) * 0.012) * idleWeight;
    const forwardSign = Math.abs(moveForward) > 0.05 ? Math.sign(moveForward) : 1;
    const moveLeanX = curMoveBlend * THREE.MathUtils.lerp(0.13, 0.24, curSprintBlend) * forwardSign;
    const airbornePitchX = airborne ? THREE.MathUtils.clamp(-velY * 0.02, -0.18, 0.2) : 0;
    const targetLeanX = airborne ? airbornePitchX : idleNodX + moveLeanX;

    // Torso curiosity sway + celebration happy spin (360° flourish on full completion!)
    const idleBodyYaw =
      currentMode === 'interact' ? 0 : Math.sin(animTime * 0.52) * 0.06 * idleWeight;
    let reactBodyYaw = 0;
    if (reactionKind === 'celebrate') {
      reactBodyYaw = reactProgress * Math.PI * 2;
    } else if (reactionKind === 'discover') {
      reactBodyYaw = Math.sin(reactProgress * Math.PI * 2) * 0.28 * reactEnv;
    }
    curBodyYawOffset = THREE.MathUtils.damp(
      curBodyYawOffset,
      idleBodyYaw + reactBodyYaw,
      reactionKind === 'celebrate' ? 10 : 7,
      dt,
    );

    bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, totalBounce, 16, dt);
    bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, targetLeanX, 10, dt);
    bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, targetTiltZ, 10, dt);
    bodyGroup.rotation.y = curBodyYawOffset;

    // --- 2. Second-order spring squash & stretch (breathing + takeoff + landing overshoot + perk) ---
    let springTargetY = 0;
    if (airborne) {
      springTargetY = velY > 1.2 ? 0.14 : velY < -1.2 ? 0.09 : -0.02;
    } else if (landingSquash > 0.02 && Math.abs(squashOffset) < 0.02) {
      // Fallback compatibility if external code sets landingSquash without calling triggerLanding
      springTargetY = -landingSquash * 0.2;
    } else if (reactEnv > 0.01) {
      springTargetY =
        reactEnv *
        (reactionKind === 'celebrate'
          ? 0.13
          : reactionKind === 'discover'
            ? 0.11
            : reactionKind === 'click'
              ? 0.09
              : 0.03);
    }

    const stiffness = 190;
    const damping = 14.5;
    const accel = (springTargetY - squashOffset) * stiffness - squashVel * damping;
    squashVel += accel * dt;
    squashOffset = THREE.MathUtils.clamp(squashOffset + squashVel * dt, -0.32, 0.22);

    const scaleY = 1.0 + breathWave * 0.02 * idleWeight + squashOffset;
    const scaleXZ = 1.0 - breathWave * 0.011 * idleWeight - squashOffset * 0.62;
    bodyGroup.scale.set(
      THREE.MathUtils.clamp(scaleXZ, 0.78, 1.24),
      THREE.MathUtils.clamp(scaleY, 0.68, 1.24),
      THREE.MathUtils.clamp(scaleXZ, 0.78, 1.24),
    );

    // --- 3. Stub arms: breathing lift, counter-swing stride & joyful reaction raise ---
    const armSwing = Math.sin(gaitPhase) * THREE.MathUtils.lerp(0.42, 0.62, curSprintBlend) * curMoveBlend;
    const armIdleX = breathWave * 0.035 * idleWeight;
    const armBreathOut = chestLift * 0.045;
    const armRaise =
      reactionKind === 'celebrate'
        ? 0.78 * reactEnv
        : reactionKind === 'discover'
          ? 0.58 * reactEnv
          : reactionKind === 'curious'
            ? 0.14 * reactEnv
            : airborne
              ? velY > 0
                ? 0.44
                : 0.24
              : 0;
    armL.rotation.x = THREE.MathUtils.damp(armL.rotation.x, armSwing + armIdleX, 12, dt);
    armR.rotation.x = THREE.MathUtils.damp(armR.rotation.x, -armSwing + armIdleX, 12, dt);
    armL.rotation.z = THREE.MathUtils.damp(armL.rotation.z, 0.42 + armBreathOut + armRaise, 10, dt);
    armR.rotation.z = THREE.MathUtils.damp(armR.rotation.z, -0.42 - armBreathOut - armRaise, 10, dt);

    // --- 4. Independent non-clipping headPivot rotation (follows eyes softly + contextual gestures) ---
    const clampedLookX = reducedMotion ? 0 : THREE.MathUtils.clamp(lookX, -1, 1);
    const clampedLookY = reducedMotion ? 0 : THREE.MathUtils.clamp(lookY, -1, 1);

    const idleHeadYaw =
      currentMode === 'interact' ? 0 : Math.sin(animTime * 0.48 + 0.9) * 0.04 * idleWeight;
    const targetHeadYaw = THREE.MathUtils.clamp(
      clampedLookX * 0.13 + idleHeadYaw,
      -0.14,
      0.14,
    );

    const airHeadPitch = airborne ? THREE.MathUtils.clamp(-velY * 0.012, -0.1, 0.08) : 0;
    const revisitNod =
      reactionKind === 'revisit' ? Math.sin(reactProgress * Math.PI * 2) * 0.085 * reactEnv : 0;
    const discoverNod =
      reactionKind === 'discover' ? -Math.sin(reactProgress * Math.PI) * 0.06 * reactEnv : 0;
    const breathPitch = -breathWave * 0.022 * idleWeight;
    const targetHeadPitch = THREE.MathUtils.clamp(
      -clampedLookY * 0.08 + breathPitch + airHeadPitch + revisitNod + discoverNod,
      -0.12,
      0.12,
    );

    const curiousRoll =
      reactionKind === 'curious'
        ? 0.12 * reactEnv
        : currentMode === 'interact'
          ? 0.055 * (clampedLookX >= 0 ? 1 : -1)
          : 0;
    const targetHeadRoll = THREE.MathUtils.clamp(
      curiousRoll - curTurnBank * 0.35 - walkWaddleZ * 0.38,
      -0.15,
      0.15,
    );

    // Head lags behind fast eye darts (classic eye-lead / head-follow principle)
    curHeadYaw = THREE.MathUtils.damp(curHeadYaw, targetHeadYaw, 5.2, dt);
    curHeadPitch = THREE.MathUtils.damp(curHeadPitch, targetHeadPitch, 5.8, dt);
    curHeadRoll = THREE.MathUtils.damp(curHeadRoll, targetHeadRoll, 5.4, dt);

    headPivot.rotation.set(curHeadPitch, curHeadYaw, curHeadRoll);

    // --- 5. Peaked ears: breathing, stride drag, sprint sweep-back & natural twitch ---
    if (!reducedMotion) {
      earTwitchTimer -= dt;
      if (earTwitchTimer <= 0) {
        earTwitchTimer = 2.6 + Math.random() * 3.8;
        earTwitchSide = Math.random() > 0.5 ? 1 : -1;
        earTwitchPhase = 1.0;
      }
      earTwitchPhase = THREE.MathUtils.damp(earTwitchPhase, 0, 7.5, dt);
    }
    const earBreath = breathWave * 0.032 * idleWeight;
    const earBounce = -Math.sin(gaitPhase - 0.35) * THREE.MathUtils.lerp(0.055, 0.09, curSprintBlend) * curMoveBlend;
    const earAirDrag = airborne ? THREE.MathUtils.clamp(velY * 0.025, -0.18, 0.18) : 0;
    const earSprintSweep = curSprintBlend * 0.16;
    const earPerk =
      reactEnv *
      (reactionKind === 'curious' || reactionKind === 'discover' || reactionKind === 'celebrate'
        ? 0.16
        : 0.08);
    const twitchL = earTwitchSide < 0 ? Math.sin(earTwitchPhase * Math.PI * 3) * 0.18 * earTwitchPhase : 0;
    const twitchR = earTwitchSide > 0 ? Math.sin(earTwitchPhase * Math.PI * 3) * 0.18 * earTwitchPhase : 0;
    earL.rotation.z = 0.24 + earBreath + earBounce - earPerk * 0.45 + twitchL;
    earR.rotation.z = -0.24 - earBreath - earBounce + earPerk * 0.45 - twitchR;
    earL.rotation.x = 0.08 + moveLeanX * 0.45 + earSprintSweep + earAirDrag + earPerk * 0.35;
    earR.rotation.x = 0.08 + moveLeanX * 0.45 + earSprintSweep + earAirDrag + earPerk * 0.35;

    // --- 6. Smooth clamped eye-lead tracking (faster than headPivot for lively focus) ---
    const maxOffsetX = 0.056;
    const maxOffsetY = 0.034;
    const targetEyeX = clampedLookX * maxOffsetX;
    const targetEyeY = clampedLookY * maxOffsetY;
    curEyeOffsetX = THREE.MathUtils.damp(curEyeOffsetX, targetEyeX, 11.5, dt);
    curEyeOffsetY = THREE.MathUtils.damp(curEyeOffsetY, targetEyeY, 11.5, dt);

    leftEye.position.x = -eyeBaseX + curEyeOffsetX;
    leftEye.position.y = eyeBaseY + curEyeOffsetY;
    rightEye.position.x = eyeBaseX + curEyeOffsetX;
    rightEye.position.y = eyeBaseY + curEyeOffsetY;

    leftGlow.position.x = -eyeBaseX + curEyeOffsetX * 0.92;
    leftGlow.position.y = eyeBaseY + curEyeOffsetY * 0.92;
    rightGlow.position.x = eyeBaseX + curEyeOffsetX * 0.92;
    rightGlow.position.y = eyeBaseY + curEyeOffsetY * 0.92;

    // Subtle mouth follow & joyful reaction pulse
    mouthMesh.position.x = curEyeOffsetX * 0.42;
    mouthMesh.position.y = mouthBaseY + curEyeOffsetY * 0.25 + (reactEnv > 0.05 ? reactEnv * 0.024 : 0);
    const mouthScale =
      1.0 +
      (reactionKind === 'discover' || reactionKind === 'celebrate'
        ? reactEnv * 0.24
        : reactionKind === 'revisit'
          ? reactEnv * 0.1
          : 0);
    mouthMesh.scale.set(mouthScale, mouthScale, 1);

    // --- 7. Smooth damped blinking (occasional natural double-blink) ---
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
        ? 1.18
        : reactionKind === 'curious'
          ? 1.08
          : currentMode === 'intro'
            ? THREE.MathUtils.lerp(0.14, 1.0, introWake)
            : currentMode === 'explore'
              ? 0.78
              : 1.0;
    const targetEyeScaleY = blinkAmount > 0.5 ? 0.1 : baseEyeOpen;
    curEyeScaleY = THREE.MathUtils.damp(curEyeScaleY, targetEyeScaleY, blinkAmount > 0.5 ? 36 : 18, dt);

    leftEye.scale.y = curEyeScaleY;
    rightEye.scale.y = curEyeScaleY;
    leftGlow.scale.y = curEyeScaleY * 0.92 + 0.08;
    rightGlow.scale.y = curEyeScaleY * 0.92 + 0.08;

    // Subtle breathing luminescence on the glowing eyes
    if (currentMode !== 'interact') {
      const eyePulse = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(animTime * 2.1);
      const wakeGlow = THREE.MathUtils.lerp(0.05, 0.62, introWake * introWake);
      glowMat.opacity = wakeGlow * eyePulse;
    }

    // --- 8. Halo float, phase-lagged breathing bob, spin surge & scale response ---
    const targetHaloSpeed =
      reactionKind === 'celebrate'
        ? 5.2
        : reactionKind === 'discover'
          ? 3.8
          : reactionKind === 'revisit'
            ? 2.4
            : currentMode === 'interact'
              ? 1.9
              : 0.8 + curMoveBlend * THREE.MathUtils.lerp(0.5, 1.15, curSprintBlend);
    curHaloSpeed = THREE.MathUtils.damp(curHaloSpeed, targetHaloSpeed, 5, dt);
    const targetHaloScale =
      1.0 +
      reactEnv * (reactionKind === 'celebrate' ? 0.3 : 0.2) +
      (currentMode === 'interact' ? 0.08 : 0);
    curHaloScale = THREE.MathUtils.damp(curHaloScale, targetHaloScale, 7, dt);

    const targetHaloLag = -chestLift * 0.025 + (airborne ? -velY * 0.008 : 0);
    curHaloLagY = THREE.MathUtils.damp(curHaloLagY, targetHaloLag, 4.5, dt);

    haloRing.rotation.z += curHaloSpeed * (reducedMotion ? 0 : dt);
    haloRing.position.y =
      2.02 - HEAD_PIVOT_Y + Math.sin(animTime * 2.8) * 0.048 + reactEnv * 0.08 + curHaloLagY;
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
    eyeGlowTex.dispose();
  };

  return {
    group,
    bodyGroup,
    headPivot,
    facePlane,
    leftEye,
    rightEye,
    mouthMesh,
    haloRing,
    setExpression,
    setIntroWake,
    triggerLanding,
    triggerReaction,
    update,
    dispose,
  };
}
