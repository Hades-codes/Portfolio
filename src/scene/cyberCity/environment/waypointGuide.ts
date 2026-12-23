import * as THREE from 'three';

export interface WaypointGuideHandle {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    playerPos: THREE.Vector3,
    targetPos: THREE.Vector3 | null,
    accentHex: string | null,
    reducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

const GUIDE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GUIDE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uLength;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // World-space spacing along the guide strip so chevrons look crisp at any distance
    float along = vUv.y * max(uLength, 1.0);
    float across = abs(vUv.x - 0.5) * 2.0;

    // Chevron wave scrolling from player (vUv.y = 0) toward target (vUv.y = 1), tip leading forward
    float chevronPhase = fract((along - uTime * 3.8) * 0.55 + across * 0.35);
    float chevron = smoothstep(0.68, 0.86, chevronPhase) * smoothstep(1.0, 0.88, chevronPhase);

    // Subtle central hairline spine
    float spine = smoothstep(0.28, 0.0, across) * 0.28;

    // Fade neatly near player and target endpoints
    float edgeFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    float sideFade = smoothstep(1.0, 0.15, across);

    float alpha = (chevron * 0.85 + spine) * edgeFade * sideFade * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor * (1.0 + chevron * 0.35), alpha);
  }
`;

/**
 * Lightweight 3D floor guidance strip and destination beacon ring shown when a
 * visitor selects a station marker on the radar HUD. Zero extra lights.
 */
export function createWaypointGuide(): WaypointGuideHandle {
  const group = new THREE.Group();
  group.visible = false;

  // Strip lies flat on XZ after rotating -PI/2 around X (local +Y -> world -Z)
  const stripGeo = new THREE.PlaneGeometry(0.95, 1.0, 1, 1);
  stripGeo.rotateX(-Math.PI / 2);
  // Shift pivot so local z = 0 sits at player and local z = -1 sits at target
  stripGeo.translate(0, 0, -0.5);

  const stripMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uLength: { value: 1 },
      uColor: { value: new THREE.Color('#22D3EE') },
    },
    vertexShader: GUIDE_VERTEX,
    fragmentShader: GUIDE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const stripMesh = new THREE.Mesh(stripGeo, stripMat);
  stripMesh.position.y = 0.05;
  stripMesh.renderOrder = 3;
  group.add(stripMesh);

  // Pulsing outer ring anchored around the tracked station plinth
  const ringGeo = new THREE.RingGeometry(2.15, 2.42, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#22D3EE'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.06;
  ringMesh.renderOrder = 3;
  group.add(ringMesh);

  const targetColor = new THREE.Color('#22D3EE');
  let fade = 0;

  const update = (
    elapsed: number,
    dt: number,
    playerPos: THREE.Vector3,
    targetPos: THREE.Vector3 | null,
    accentHex: string | null,
    reducedMotion: boolean,
  ) => {
    const desired = targetPos ? 1.0 : 0.0;
    fade = THREE.MathUtils.damp(fade, desired, 6.5, dt);

    if (fade < 0.015) {
      group.visible = false;
      return;
    }

    group.visible = true;
    stripMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
    stripMat.uniforms.uOpacity.value = fade * 0.85;

    if (accentHex) {
      targetColor.set(accentHex);
      stripMat.uniforms.uColor.value.lerp(targetColor, Math.min(1, dt * 8));
      ringMat.color.lerp(targetColor, Math.min(1, dt * 8));
    }

    if (targetPos) {
      const dx = targetPos.x - playerPos.x;
      const dz = targetPos.z - playerPos.z;
      const dist = Math.hypot(dx, dz);

      const startPad = Math.min(1.1, dist * 0.2);
      const endPad = Math.min(2.3, dist * 0.35);
      const usableLen = Math.max(0.01, dist - startPad - endPad);

      if (dist > 3.2) {
        stripMesh.visible = true;
        const nx = dx / dist;
        const nz = dz / dist;
        stripMesh.position.set(playerPos.x + nx * startPad, 0.05, playerPos.z + nz * startPad);
        // Local -Z points forward, so atan2(-dx, -dz) aligns strip toward targetPos
        stripMesh.rotation.y = Math.atan2(-nx, -nz);
        stripMesh.scale.set(1, 1, usableLen);
        stripMat.uniforms.uLength.value = usableLen;
      } else {
        stripMesh.visible = false;
      }

      ringMesh.position.set(targetPos.x, 0.06, targetPos.z);
      const pulse = reducedMotion ? 1.0 : 0.94 + Math.sin(elapsed * 4.2) * 0.09;
      ringMesh.scale.setScalar(pulse);
      ringMat.opacity = fade * (reducedMotion ? 0.55 : 0.45 + Math.sin(elapsed * 4.2) * 0.2);
    } else {
      ringMat.opacity = fade * 0.35;
    }
  };

  const dispose = () => {
    stripGeo.dispose();
    stripMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  };

  return { group, update, dispose };
}
