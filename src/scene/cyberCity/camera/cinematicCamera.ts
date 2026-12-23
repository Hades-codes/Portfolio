import * as THREE from 'three';

export interface SavedCameraSnapshot {
  camYaw: number;
  camPitch: number;
  camDist: number;
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export interface CinematicCameraState {
  introElapsed: number;
  introStarted: boolean;
  introWake: number; // 0..1 character glowing-eye ignition during Beat 1
  introReveal: number; // 0..1 city fog/lighting/reflection reveal during Beats 2-3
  isIntroSequenceDone: boolean;
  focusStationActive: boolean;
  focusPos: THREE.Vector3;
  focusLookAt: THREE.Vector3;
  focusFov: number;
  targetDof: number;
  curDof: number;
  returnActive: boolean;
  returnProgress: number;
}

export interface CinematicCameraController {
  readonly state: CinematicCameraState;
  readonly savedSnapshot: SavedCameraSnapshot | null;
  startIntro: () => void;
  computeIntroShot: (
    playerPos: THREE.Vector3,
    parallaxX: number,
    parallaxY: number,
    reducedMotion: boolean,
    dt: number,
    outPos: THREE.Vector3,
    outLookAt: THREE.Vector3,
  ) => number; // returns target FOV
  enterProjectFocus: (
    stationPos: THREE.Vector3,
    facingAngle: number,
    currentOrbit: { camYaw: number; camPitch: number; camDist: number },
    currentCamPos: THREE.Vector3,
    currentLookAt: THREE.Vector3,
  ) => void;
  exitProjectFocus: () => SavedCameraSnapshot | null;
  releaseFocusWithoutRestore: () => void;
  startReturnTransition: () => void;
  cancelReturn: () => void;
  advanceReturnDamp: (baseDamp: number, dt: number) => number;
  updateFollowAnchor: (
    playerPos: THREE.Vector3,
    moveDirX: number,
    moveDirZ: number,
    isMoving: boolean,
    isSprinting: boolean,
    dt: number,
  ) => THREE.Vector3;
  dampDof: (target: number, dt: number, reducedMotion: boolean) => number;
  resetIntro: () => void;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

/**
 * Reusable Phase 04 Cinematic Camera Controller (upgraded game opening):
 * - Beat 1 (0.0-1.5s): Tight close-up on dark character as glowing eyes awaken
 * - Beat 2 (1.5-3.1s): Slow orbiting pullback unveiling silhouette, ears, halo & floating motes
 * - Beat 3 (3.1-5.8s): Sweeping crane pullback revealing wet obsidian floor, neon skyline & portals
 * - Beat 4 (5.8s+):    Settled hero vista ready for seamless handoff into exploration
 *
 * Never locks or fights manual orbit/zoom/movement controls.
 */
export function createCinematicCameraController(): CinematicCameraController {
  const state: CinematicCameraState = {
    introElapsed: 0,
    introStarted: false,
    introWake: 0.08,
    introReveal: 0,
    isIntroSequenceDone: false,
    focusStationActive: false,
    focusPos: new THREE.Vector3(),
    focusLookAt: new THREE.Vector3(),
    focusFov: 48.5,
    targetDof: 0.56,
    curDof: 0.56,
    returnActive: false,
    returnProgress: 1,
  };

  const RETURN_DURATION = 0.78;

  let savedSnapshot: SavedCameraSnapshot | null = null;
  const followAnchor = new THREE.Vector3(0, 0, 10.6);
  const leadOffset = new THREE.Vector3();

  const startIntro = () => {
    if (state.introStarted) return;
    state.introStarted = true;
    state.introElapsed = 0;
  };

  const computeIntroShot = (
    playerPos: THREE.Vector3,
    parallaxX: number,
    parallaxY: number,
    reducedMotion: boolean,
    dt: number,
    outPos: THREE.Vector3,
    outLookAt: THREE.Vector3,
  ): number => {
    if (reducedMotion) {
      state.introStarted = true;
      state.introElapsed = 6.2;
      state.introWake = 1.0;
      state.introReveal = 1.0;
      state.isIntroSequenceDone = true;
      outPos.set(playerPos.x + parallaxX * 0.65, 2.65 - parallaxY * 0.25, playerPos.z + 7.8);
      outLookAt.set(playerPos.x, 1.55, playerPos.z - 0.5);
      state.targetDof = 0.0;
      return 54.0;
    }

    // Hold cleanly on intimate close-up silhouette while loader fades out
    if (!state.introStarted) {
      state.introWake = 0.14;
      state.introReveal = 0.0;
      outPos.set(playerPos.x + parallaxX * 0.12, 1.28 - parallaxY * 0.05, playerPos.z + 1.72);
      outLookAt.set(playerPos.x, 1.24, playerPos.z + 0.18);
      state.targetDof = 0.58;
      return 36.0;
    }

    state.introElapsed += dt;
    const t = state.introElapsed;

    // Beat 1 (0.0 -> 1.55s): Close-up awakening — eyes ignite softly from darkness
    if (t < 1.55) {
      const p = Math.min(1, t / 1.55);
      const e = easeOutCubic(p);
      state.introWake = easeOutQuint(Math.min(1, Math.max(0, (t - 0.18) / 1.15)));
      state.introReveal = 0.0;
      const zDist = THREE.MathUtils.lerp(1.72, 2.18, e);
      const yPos = THREE.MathUtils.lerp(1.28, 1.38, e);
      const xDrift = Math.sin(p * Math.PI * 0.5) * 0.18;
      outPos.set(
        playerPos.x + xDrift + parallaxX * 0.18,
        yPos - parallaxY * 0.08,
        playerPos.z + zDist,
      );
      outLookAt.set(playerPos.x, THREE.MathUtils.lerp(1.24, 1.26, e), playerPos.z + 0.12);
      state.targetDof = THREE.MathUtils.lerp(0.58, 0.48, e);
      return THREE.MathUtils.lerp(36.0, 39.5, e);
    }

    // Beat 2 (1.55 -> 3.15s): Slow dramatic arc pullback revealing ears, halo & floating motes
    if (t < 3.15) {
      const p = Math.min(1, (t - 1.55) / 1.6);
      const e = easeInOutCubic(p);
      state.introWake = 1.0;
      state.introReveal = easeInOutCubic(p) * 0.28;
      const zDist = THREE.MathUtils.lerp(2.18, 4.35, e);
      const yPos = THREE.MathUtils.lerp(1.38, 1.98, e);
      const arcX = Math.sin(p * Math.PI) * 0.88 + (1 - p) * 0.18;
      outPos.set(
        playerPos.x + arcX + parallaxX * (0.2 + 0.2 * e),
        yPos - parallaxY * 0.14,
        playerPos.z + zDist,
      );
      outLookAt.set(playerPos.x, THREE.MathUtils.lerp(1.26, 1.46, e), playerPos.z - e * 0.35);
      state.targetDof = THREE.MathUtils.lerp(0.48, 0.32, e);
      return THREE.MathUtils.lerp(39.5, 46.5, e);
    }

    // Beat 3 (3.15 -> 5.85s): Sweeping crane pullback unveiling the entire cyberpunk city
    if (t < 5.85) {
      const p = Math.min(1, (t - 3.15) / 2.7);
      const e = easeInOutCubic(p);
      state.introWake = 1.0;
      state.introReveal = THREE.MathUtils.lerp(0.28, 1.0, easeOutCubic(Math.min(1, p * 1.12)));
      const zDist = THREE.MathUtils.lerp(4.35, 8.2, e);
      const yPos = THREE.MathUtils.lerp(1.98, 2.82, e);
      const settleX = Math.sin(p * Math.PI) * -0.45;
      outPos.set(
        playerPos.x + settleX + parallaxX * (0.4 + 0.25 * e),
        yPos - parallaxY * 0.22,
        playerPos.z + zDist,
      );
      outLookAt.set(playerPos.x, THREE.MathUtils.lerp(1.46, 1.65, e), playerPos.z - 0.35 - e * 0.85);
      state.targetDof = THREE.MathUtils.lerp(0.32, 0.14, e);
      return THREE.MathUtils.lerp(46.5, 54.0, e);
    }

    // Beat 4: Settled hero title vista ready for seamless handoff into exploration
    state.introWake = 1.0;
    state.introReveal = 1.0;
    state.isIntroSequenceDone = true;
    outPos.set(playerPos.x + parallaxX * 0.65, 2.82 - parallaxY * 0.25, playerPos.z + 8.2);
    outLookAt.set(playerPos.x, 1.65, playerPos.z - 1.2);
    state.targetDof = 0.12;
    return 54.0;
  };

  const enterProjectFocus = (
    stationPos: THREE.Vector3,
    facingAngle: number,
    currentOrbit: { camYaw: number; camPitch: number; camDist: number },
    currentCamPos: THREE.Vector3,
    currentLookAt: THREE.Vector3,
  ) => {
    if (!state.focusStationActive) {
      savedSnapshot = {
        camYaw: currentOrbit.camYaw,
        camPitch: currentOrbit.camPitch,
        camDist: currentOrbit.camDist,
        pos: currentCamPos.clone(),
        lookAt: currentLookAt.clone(),
      };
    }

    const nx = Math.sin(facingAngle);
    const nz = Math.cos(facingAngle);
    // Subtle slight horizontal offset keeps holographic display balanced beside focus
    const tx = Math.cos(facingAngle) * 0.55;
    const tz = -Math.sin(facingAngle) * 0.55;

    state.focusPos.set(stationPos.x + nx * 6.4 + tx, 3.65, stationPos.z + nz * 6.4 + tz);
    state.focusLookAt.set(stationPos.x, 3.15, stationPos.z - nz * 0.35);
    state.focusFov = 48.5;
    state.focusStationActive = true;
    state.returnActive = false;
    state.returnProgress = 1;
    state.targetDof = 0.38;
  };

  const exitProjectFocus = (): SavedCameraSnapshot | null => {
    if (!state.focusStationActive) return null;
    state.focusStationActive = false;
    state.targetDof = 0.06;
    state.returnActive = true;
    state.returnProgress = 0;
    const snap = savedSnapshot;
    savedSnapshot = null;
    return snap;
  };

  const releaseFocusWithoutRestore = () => {
    if (!state.focusStationActive) return;
    state.focusStationActive = false;
    state.targetDof = 0.06;
    state.returnActive = false;
    state.returnProgress = 1;
    savedSnapshot = null;
  };

  const startReturnTransition = () => {
    state.returnActive = true;
    state.returnProgress = 0;
  };

  const cancelReturn = () => {
    if (!state.returnActive) return;
    state.returnActive = false;
    state.returnProgress = 1;
  };

  const advanceReturnDamp = (baseDamp: number, dt: number): number => {
    if (!state.returnActive) return baseDamp;
    state.returnProgress = Math.min(1, state.returnProgress + dt / RETURN_DURATION);
    const eased = easeOutCubic(state.returnProgress);
    if (state.returnProgress >= 1) {
      state.returnActive = false;
    }
    return THREE.MathUtils.lerp(2.9, baseDamp, eased);
  };

  const updateFollowAnchor = (
    playerPos: THREE.Vector3,
    moveDirX: number,
    moveDirZ: number,
    isMoving: boolean,
    isSprinting: boolean,
    dt: number,
  ): THREE.Vector3 => {
    const leadMag = isMoving ? (isSprinting ? 1.15 : 0.65) : 0.0;
    leadOffset.x = THREE.MathUtils.damp(leadOffset.x, moveDirX * leadMag, 3.4, dt);
    leadOffset.z = THREE.MathUtils.damp(leadOffset.z, moveDirZ * leadMag, 3.4, dt);

    followAnchor.x = THREE.MathUtils.damp(followAnchor.x, playerPos.x + leadOffset.x, 6.2, dt);
    followAnchor.y = THREE.MathUtils.damp(followAnchor.y, playerPos.y, 7.5, dt);
    followAnchor.z = THREE.MathUtils.damp(followAnchor.z, playerPos.z + leadOffset.z, 6.2, dt);
    return followAnchor;
  };

  const dampDof = (target: number, dt: number, reducedMotion: boolean): number => {
    const t = reducedMotion ? 0 : target;
    state.curDof = THREE.MathUtils.damp(state.curDof, t, 4.2, dt);
    return state.curDof;
  };

  const resetIntro = () => {
    state.introElapsed = 0;
    state.introStarted = false;
    state.introWake = 0.08;
    state.introReveal = 0;
    state.isIntroSequenceDone = false;
  };

  return {
    state,
    get savedSnapshot() {
      return savedSnapshot;
    },
    startIntro,
    computeIntroShot,
    enterProjectFocus,
    exitProjectFocus,
    releaseFocusWithoutRestore,
    startReturnTransition,
    cancelReturn,
    advanceReturnDamp,
    updateFollowAnchor,
    dampDof,
    resetIntro,
  };
}
