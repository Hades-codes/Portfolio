import * as THREE from 'three';

export interface AmbientAtmosphereHandle {
  object: THREE.Points;
  update: (elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * GPU-driven multi-tier floating atmospheric particle system (single draw call, zero CPU updates):
 * - Tiny glowing red particles (#FF0033 / #FF2952)
 * - Cyan & electric blue particles (#22D3EE / #38BDF8)
 * - Occasional violet/purple particles (#A855F7)
 * - Subtle slow-drifting cool dust specks
 *
 * Uses per-particle size, drift speed, phase, and depth weighting inside the vertex shader
 * with soft circular glow falloff in the fragment shader so particles stay dark and cinematic.
 */
export function createAmbientAtmosphere(isSoftwareGl: boolean): AmbientAtmosphereHandle {
  const count = isSoftwareGl ? 180 : 380;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const alphas = new Float32Array(count);

  const cRed = new THREE.Color('#FF143C');
  const cCyan = new THREE.Color('#22D3EE');
  const cBlue = new THREE.Color('#3B82F6');
  const cPurple = new THREE.Color('#A855F7');
  const cDust = new THREE.Color('#94A3B8');

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    // Spread softly through foreground, plaza midground, and distant skyline
    positions[i * 3] = (rand() - 0.5) * 58;
    positions[i * 3 + 1] = 0.4 + rand() * 22;
    positions[i * 3 + 2] = -28 + rand() * 50;

    const bucket = rand();
    let col: THREE.Color;
    let size: number;
    let speed: number;
    let alpha: number;

    if (bucket < 0.24) {
      // Tiny red glowing embers around displays/plaza
      col = cRed;
      size = 1.6 + rand() * 2.4;
      speed = 0.35 + rand() * 0.55;
      alpha = 0.42 + rand() * 0.32;
    } else if (bucket < 0.52) {
      // Cyan & electric blue technical motes
      col = rand() < 0.62 ? cCyan : cBlue;
      size = 1.4 + rand() * 2.2;
      speed = 0.28 + rand() * 0.5;
      alpha = 0.38 + rand() * 0.3;
    } else if (bucket < 0.64) {
      // Occasional purple atmospheric specks
      col = cPurple;
      size = 1.8 + rand() * 2.6;
      speed = 0.2 + rand() * 0.38;
      alpha = 0.35 + rand() * 0.28;
    } else {
      // Quiet slow-floating ambient dust
      col = cDust;
      size = 0.9 + rand() * 1.4;
      speed = 0.08 + rand() * 0.2;
      alpha = 0.14 + rand() * 0.16;
    }

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
    sizes[i] = size;
    speeds[i] = speed;
    phases[i] = rand() * Math.PI * 2;
    alphas[i] = alpha;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aSpeed;
      attribute float aPhase;
      attribute float aAlpha;

      uniform float uTime;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 p = position;

        // Smooth depth-aware upward drift with gentle sinusoidal wander
        float heightSpan = 22.0;
        p.y = mod(p.y + uTime * aSpeed, heightSpan) + 0.35;
        p.x += sin(uTime * (0.28 + aSpeed * 0.4) + aPhase) * 0.85;
        p.z += cos(uTime * (0.22 + aSpeed * 0.3) + aPhase * 1.3) * 0.72;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        float dist = max(1.0, -mvPosition.z);

        // Soft fade at very bottom/top so wrap is invisible
        float verticalFade = smoothstep(0.35, 2.2, p.y) * smoothstep(22.35, 18.8, p.y);
        // Subtle calm twinkle without strobing
        float twinkle = 0.76 + 0.24 * sin(uTime * (1.2 + aSpeed) + aPhase * 2.1);

        vColor = aColor;
        vAlpha = aAlpha * verticalFade * twinkle * smoothstep(54.0, 12.0, dist);

        gl_PointSize = clamp((aSize * 26.0 * uPixelRatio) / dist, 1.2, 16.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        // Soft core + gentle halo falloff
        float glow = smoothstep(0.5, 0.0, d);
        float core = pow(glow, 2.1);
        gl_FragColor = vec4(vColor * (0.9 + core * 0.55), vAlpha * core);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const object = new THREE.Points(geo, mat);
  object.frustumCulled = false;

  const update = (elapsed: number, reducedMotion: boolean) => {
    mat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
  };

  return {
    object,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
