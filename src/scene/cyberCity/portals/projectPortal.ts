import * as THREE from 'three';

export interface ProjectPortalHandle {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    activeBlend: number,
    visited: boolean,
    reducedMotion: boolean,
  ) => void;
  triggerBurst: () => void;
  dispose: () => void;
}

/**
 * Reusable futuristic circular portal framing each holographic exhibition station.
 * Layers:
 * - Custom GLSL portal energy disc with concentric light pulses & controlled swirl distortion
 * - Dual counter-rotating glowing energy rings (inner fine rim + outer partial arc segments)
 * - GPU-driven spiraling particle stream (single draw call, zero CPU updates per frame)
 *
 * Designed to stay dark, restrained, and legible behind the front holographic screen.
 */
export function createProjectPortal(
  accentHex: string,
  radius = 2.85,
): ProjectPortalHandle {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const accentColor = new THREE.Color(accentHex);

  // 1. Subtle radial portal field disc with animated concentric pulses & controlled distortion
  const discGeo = new THREE.CircleGeometry(radius * 1.06, 48);
  const discMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: accentColor.clone() },
      uTime: { value: 0 },
      uActive: { value: 0 },
      uBurst: { value: 0 },
      uVisited: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uActive;
      uniform float uBurst;
      uniform float uVisited;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);

        // Controlled azimuthal ripple distortion along the outer energy rim
        float wobble = sin(angle * 6.0 + uTime * 1.8) * 0.014 * (0.35 + uActive * 0.65 + uBurst * 0.9);
        float rr = r + wobble;

        // Crisp glowing circular outline + soft inner atmosphere
        float rim = exp(-pow(abs(rr - 0.88) / (0.045 + uBurst * 0.03), 2.0));
        float innerRim = exp(-pow(abs(rr - 0.72) / 0.025, 2.0)) * (0.28 + uActive * 0.45);

        // Animated outward light pulses
        float wave = smoothstep(0.08, 0.0, abs(fract(rr * 2.2 - uTime * (0.36 + uActive * 0.35)) - 0.5));
        float pulseMask = smoothstep(0.95, 0.2, r) * wave * (0.14 + uActive * 0.28 + uBurst * 0.55);

        // Gentle radial center depth fade so front display stays ultra-readable
        float coreFade = smoothstep(0.0, 0.88, r) * 0.14;

        // Subtle cyan blend once unlocked
        vec3 unlockedCol = mix(uColor, vec3(0.13, 0.83, 0.93), uVisited * 0.55);
        float energy = (rim * (0.38 + uActive * 0.52 + uBurst * 0.95) + innerRim + pulseMask + coreFade);
        float alpha = clamp(energy * (0.48 + uActive * 0.36 + uBurst * 0.45), 0.0, 0.92);

        gl_FragColor = vec4(unlockedCol * (1.05 + uBurst * 0.85), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const discMesh = new THREE.Mesh(discGeo, discMat);
  group.add(discMesh);
  geos.push(discGeo);
  mats.push(discMat);

  // 2. Inner crisp rotating ring
  const innerRingGeo = new THREE.TorusGeometry(radius * 0.84, 0.022, 8, 64);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: accentColor.clone(),
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.position.z = 0.03;
  group.add(innerRing);
  geos.push(innerRingGeo);
  mats.push(innerRingMat);

  // 3. Outer segmented energy arcs (counter-rotating)
  const outerArcGroup = new THREE.Group();
  outerArcGroup.position.z = 0.06;
  const arcGeo = new THREE.TorusGeometry(radius * 0.97, 0.03, 6, 28, Math.PI * 0.42);
  const outerArcMat = new THREE.MeshBasicMaterial({
    color: accentColor.clone(),
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  geos.push(arcGeo);
  mats.push(outerArcMat);

  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(arcGeo, outerArcMat);
    arc.rotation.z = (i * Math.PI * 2) / 3;
    outerArcGroup.add(arc);
  }
  group.add(outerArcGroup);

  // 4. GPU-driven spiraling particle stream orbiting the portal edge
  const count = 36;
  const angles = new Float32Array(count);
  const radii = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const dummyPos = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    angles[i] = (i / count) * Math.PI * 2;
    radii[i] = radius * (0.82 + ((i * 19) % 10) * 0.025);
    speeds[i] = 0.45 + ((i * 7) % 11) * 0.06;
    sizes[i] = 2.0 + (i % 4) * 0.85;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
  particleGeo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  particleGeo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const particleMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: accentColor.clone() },
      uTime: { value: 0 },
      uActive: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aAngle;
      attribute float aRadius;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uActive;
      uniform float uBurst;
      uniform float uPixelRatio;

      varying float vAlpha;

      void main() {
        float ang = aAngle + uTime * aSpeed * (1.0 + uActive * 1.1 + uBurst * 2.2);
        float rad = aRadius + sin(uTime * 1.5 + aAngle * 2.0) * 0.1 + uBurst * 0.35;
        vec3 pos = vec3(cos(ang) * rad, sin(ang) * rad, sin(ang * 2.0 + uTime) * 0.18);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(1.0, -mv.z);
        vAlpha = (0.3 + uActive * 0.5 + uBurst * 0.6) * (0.65 + 0.35 * sin(uTime * 2.6 + aAngle * 3.0));
        gl_PointSize = clamp((aSize * 20.0 * uPixelRatio) / dist, 1.5, 11.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = pow(smoothstep(0.5, 0.0, d), 2.0);
        gl_FragColor = vec4(uColor * 1.35, vAlpha * glow);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.frustumCulled = false;
  group.add(particles);
  geos.push(particleGeo);
  mats.push(particleMat);

  let burst = 0;
  let curScale = 0.94;
  const _cyan = new THREE.Color('#22D3EE');
  const _workColor = new THREE.Color();

  const triggerBurst = () => {
    burst = 1.0;
  };

  const update = (
    elapsed: number,
    dt: number,
    activeBlend: number,
    visited: boolean,
    reducedMotion: boolean,
  ) => {
    const t = reducedMotion ? 0 : elapsed;
    burst = THREE.MathUtils.damp(burst, 0, 2.8, dt);

    const targetScale = 0.93 + activeBlend * 0.14 + burst * 0.12 + (visited ? 0.04 : 0);
    curScale = THREE.MathUtils.damp(curScale, targetScale, 5.5, dt);
    group.scale.setScalar(curScale);

    discMat.uniforms.uTime.value = t;
    discMat.uniforms.uActive.value = activeBlend;
    discMat.uniforms.uBurst.value = burst;
    discMat.uniforms.uVisited.value = visited ? 1.0 : 0.0;

    particleMat.uniforms.uTime.value = t;
    particleMat.uniforms.uActive.value = activeBlend;
    particleMat.uniforms.uBurst.value = burst;

    // Gentle tint shift toward cyan when unlocked
    _workColor.copy(accentColor).lerp(_cyan, visited ? 0.45 : 0.0);
    innerRingMat.color.copy(_workColor);
    outerArcMat.color.copy(_workColor);
    particleMat.uniforms.uColor.value.copy(_workColor);

    innerRingMat.opacity = 0.24 + activeBlend * 0.48 + burst * 0.52;
    outerArcMat.opacity = 0.26 + activeBlend * 0.5 + burst * 0.55;

    if (!reducedMotion) {
      const speedMult = 1.0 + activeBlend * 1.4 + burst * 2.8;
      innerRing.rotation.z += dt * 0.28 * speedMult;
      outerArcGroup.rotation.z -= dt * 0.42 * speedMult;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return {
    group,
    update,
    triggerBurst,
    dispose,
  };
}
