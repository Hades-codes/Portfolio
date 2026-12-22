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
  isIntroSequenceDone: boolean;
  focusStationActive: boolean;
  focusPos: THREE.Vector3;
  focusLookAt: THREE.Vector3;
  focusFov: number;
  targetDof: number;
  curDof: number;
}

export interface CinematicCameraController {
  readonly state: CinematicCameraState;
  readonly savedSnapshot: SavedCameraSnapshot | null;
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

/**
 * Reusable Phase 04 Cinematic Camera Controller:
 * - Multi-stage intro sequence: close-up eye reveal -> keycap pull-back -> wide city unveil
 * - Smooth follow anchor with subtle velocity-based look-ahead inertia
 * - Project focus shot with gentle zoom & restored return snapshot on close
 * - Subtle optical DoF level driving post-processing periphery softening
 *
 * Never locks or fights manual orbit/zoom/movement controls.
 */
export function createCinematicCameraController(): CinematicCameraController {
  const state: CinematicCameraState = {
    introElapsed: 0,
    isIntroSequenceDone: false,
    focusStationActive: false,
    focusPos: new THREE.Vector3(),
    focusLookAt: new THREE.Vector3(),
    focusFov: 48.5,
    targetDof: 0.1,
    curDof: 0.1,
  };

  let savedSnapshot: SavedCameraSnapshot | null = null;
  const followAnchor = new THREE.Vector3(0, 0, 10.6);
  const leadOffset = new THREE.Vector3();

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
      state.introElapsed = 5.0;
      state.isIntroSequenceDone = true;
      outPos.set(playerPos.x + parallaxX * 0.65, 2.35 - parallaxY * 0.25, playerPos.z + 7.0);
      outLookAt.set(playerPos.x, 1.55, playerPos.z);
      state.targetDof = 0.0;
      return 54.0;
    }

    state.introElapsed += dt;
    const t = state.introElapsed;

    if (t < 1.35) {
      // Stage 1: Intimate cinematic close-up revealing glowing eyes
      const p = easeOutCubic(Math.min(1, t / 1.35));
      const zDist = THREE.MathUtils.lerp(2.35, 3.15, p);
      const yPos = THREE.MathUtils.lerp(1.42, 1.58, p);
      outPos.set(playerPos.x + parallaxX * 0.28, yPos - parallaxY * 0.1, playerPos.z + zDist);
      outLookAt.set(playerPos.x, 1.24 + p * 0.08, playerPos.z);
      state.targetDof = 0.42;
      return THREE.MathUtils.lerp(42.0, 46.5, p);
    }

    if (t < 4.4) {
      // Stage 2: Smooth pull-back revealing floating keycaps, reflections & surrounding holograms
      const p = easeInOutCubic(Math.min(1, (t - 1.35) / 3.05));
      const zDist = THREE.MathUtils.lerp(3.15, 7.0, p);
      const yPos = THREE.MathUtils.lerp(1.58, 2.35, p);
      outPos.set(playerPos.x + parallaxX * (0.28 + 0.37 * p), yPos - parallaxY * 0.22, playerPos.z + zDist);
      outLookAt.set(playerPos.x, THREE.MathUtils.lerp(1.32, 1.55, p), playerPos.z);
      state.targetDof = THREE.MathUtils.lerp(0.42, 0.16, p);
      return THREE.MathUtils.lerp(46.5, 54.0, p);
    }

    // Stage 3: Settled hero intro shot ready for seamless handoff to exploration
    state.isIntroSequenceDone = true;
    outPos.set(playerPos.x + parallaxX * 0.65, 2.35 - parallaxY * 0.25, playerPos.z + 7.0);
    outLookAt.set(playerPos.x, 1.55, playerPos.z);
    state.targetDof = 0.14;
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
    state.focusFov = 48.0;
    state.focusStationActive = true;
    state.targetDof = 0.44;
  };

  const exitProjectFocus = (): SavedCameraSnapshot | null => {
    if (!state.focusStationActive) return null;
    state.focusStationActive = false;
    state.targetDof = 0.1;
    const snap = savedSnapshot;
    savedSnapshot = null;
    return snap;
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
    state.curDof = THREE.MathUtils.damp(state.curDof, t, 4.5, dt);
    return state.curDof;
  };

  const resetIntro = () => {
    state.introElapsed = 0;
    state.isIntroSequenceDone = false;
  };

  return {
    state,
    get savedSnapshot() {
      return savedSnapshot;
    },
    computeIntroShot,
    enterProjectFocus,
    exitProjectFocus,
    updateFollowAnchor,
    dampDof,
    resetIntro,
  };
}
