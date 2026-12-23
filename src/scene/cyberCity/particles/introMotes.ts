import * as THREE from 'three';

export interface IntroMotesHandle {
  object: THREE.Points;
  update: (
    elapsed: number,
    introProgress: number,
    revealAlpha: number,
    playerPos: THREE.Vector3,
    reducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Lightweight single-draw-call foreground particle halo around the character
 * during the cinematic cyberpunk opening close-up.
 * Drifts lazily in 3D space catching shallow-depth parallax, then expands
 * outward and dissolves cleanly as the camera pulls back to unveil the city.
 */
export function createIntroMotes(lowTier: boolean): IntroMotesHandle {
  const count = lowTier ? 48 : 96;

  const angles = new Float32Array(count);
  const radii = new Float32Array(count);
  const heights = new Float32Array(count);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const positions = new Float32Array(count * 3);

  const cCrimson = new THREE.Color('#FF143C');
  const cCyan = new THREE.Color('#22D3EE');
  const cViolet = new THREE.Color('#A855F7');
  const cMist = new THREE.Color('#CBD5E1');

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 0.72 + Math.pow(rand(), 0.72) * 2.15;
    const height = 0.18 + rand() * 2.25;

    angles[i] = angle;
    radii[i] = radius;
    heights[i] = height;
    sizes[i] = 1.6 + rand() * 2.8;
    speeds[i] = 0.14 + rand() * 0.36;
    phases[i] = rand() * Math.PI * 2;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    const b = rand();
    let col = cCyan;
    if (b < 0.34) col = cCrimson;
    else if (b < 0.68) col = cCyan;
    else if (b < 0.84) col = cViolet;
    else col = cMist;

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uExpand: { value: 0 },
      uAlpha: { value: 1 },
      uOrigin: { value: new THREE.Vector3(0, 0, 10.6) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, lowTier ? 1 : 1.75) },
    },
    vertexShader: /* glsl */ `
      attribute float aAngle;
      attribute float aRadius;
      attribute float aHeight;
      attribute float aSize;
      attribute float aSpeed;
      attribute float aPhase;
      attribute vec3 aColor;

      uniform float uTime;
      uniform float uExpand;
      uniform vec3 uOrigin;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float orbitAngle = aAngle + uTime * aSpeed * 0.42;
        float r = aRadius + uExpand * (2.6 + aSpeed * 4.5);
        float rise = mod(aHeight + uTime * aSpeed * 0.55, 2.35) + 0.15;

        vec3 p;
        p.x = uOrigin.x + cos(orbitAngle) * r + sin(uTime * 0.7 + aPhase) * 0.16;
        p.y = uOrigin.y + rise + sin(uTime * 0.9 + aPhase * 1.4) * 0.12 + uExpand * 0.9;
        p.z = uOrigin.z + sin(orbitAngle) * r + cos(uTime * 0.6 + aPhase * 1.1) * 0.16;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        float dist = max(0.55, -mvPos.z);

        float vFade = smoothstep(0.12, 0.55, rise) * smoothstep(2.55, 1.85, rise);
        float twinkle = 0.68 + 0.32 * sin(uTime * (2.2 + aSpeed * 2.5) + aPhase * 3.0);

        vColor = aColor;
        vAlpha = vFade * twinkle * smoothstep(14.0, 2.8, dist);

        gl_PointSize = clamp((aSize * 20.0 * uPixelRatio) / dist, 1.6, 22.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        float core = pow(glow, 2.35);
        float alpha = vAlpha * uAlpha * core;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(vColor * (0.95 + core * 0.75), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const object = new THREE.Points(geo, mat);
  object.frustumCulled = false;

  const update = (
    elapsed: number,
    introProgress: number,
    revealAlpha: number,
    playerPos: THREE.Vector3,
    reducedMotion: boolean,
  ) => {
    const visible = revealAlpha > 0.01;
    object.visible = visible;
    if (!visible) return;
    mat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
    mat.uniforms.uExpand.value = Math.max(0, Math.min(1, introProgress));
    mat.uniforms.uAlpha.value = revealAlpha;
    mat.uniforms.uOrigin.value.copy(playerPos);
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
