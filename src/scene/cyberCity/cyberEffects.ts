import * as THREE from 'three';

/**
 * Post-processing shader pass (used on GPUs after selective UnrealBloomPass):
 * - Subtle outer-edge chromatic aberration (keeps center HUD & displays razor sharp)
 * - Intentional glitch bursts: RGB split, horizontal slice tearing, block displacement & static band
 * - 8-tap selective periphery optical depth of field during focus/intro transitions
 * - Gentle CRT scanlines + cinematic vignette
 * - Cyberpunk color grading: deep indigo-blacks, rich neon reds, electric cyan & controlled purple
 */
export const CyberPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGlitch: { value: 0 },
    uDof: { value: 0.1 },
    uReducedMotion: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGlitch;
    uniform float uDof;
    uniform float uReducedMotion;
    varying vec2 vUv;

    float rand(float n) {
      return fract(sin(n) * 43758.5453123);
    }

    float rand2(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 uv = vUv;
      float g = uReducedMotion > 0.5 ? 0.0 : clamp(uGlitch, 0.0, 1.0);
      float dof = uReducedMotion > 0.5 ? 0.0 : clamp(uDof, 0.0, 1.0);

      // Intentional digital glitch burst: sparse horizontal tearing + brief pixel-block offset
      float interference = 0.0;
      if (g > 0.008) {
        float tStep = floor(uTime * 26.0);
        float row = floor(uv.y * 30.0);
        float rowNoise = rand(row + tStep * 1.7);
        if (rowNoise > 0.74) {
          uv.x += (rand(row * 3.1 + tStep) - 0.5) * 0.048 * g;
        }

        // Brief coarse pixel-block displacement during stronger glitch peaks
        if (g > 0.14) {
          vec2 blockId = floor(uv * vec2(24.0, 15.0));
          float bNoise = rand2(blockId + tStep * 0.37);
          if (bNoise > 0.90) {
            uv.x += (rand2(blockId + 9.2) - 0.5) * 0.035 * g;
            uv.y += (rand2(blockId + 4.7) - 0.5) * 0.012 * g;
          }
        }

        // Sweeping horizontal digital interference band
        float bandY = fract(uTime * 1.35);
        float bandMask = exp(-abs(uv.y - bandY) * 28.0);
        interference = bandMask * g * 0.24;
      }

      // Clamp displaced UVs safely inside screen
      vec2 sampleUv = clamp(uv, 0.001, 0.999);
      vec2 dir = sampleUv - 0.5;
      float edgeDist = dot(dir, dir) * 2.15;

      // Subtle corner-only chromatic aberration; widens intentionally during glitches
      float ca = (0.0015 + g * 0.016) * edgeDist + g * 0.0028;
      vec2 off = dir * ca;

      float r = texture2D(tDiffuse, clamp(sampleUv - off, 0.001, 0.999)).r;
      float gr = texture2D(tDiffuse, sampleUv).g;
      float b = texture2D(tDiffuse, clamp(sampleUv + off, 0.001, 0.999)).b;
      vec3 col = vec3(r, gr, b);

      // Selective 8-tap optical periphery depth of field (keeps focal center crisp)
      if (dof > 0.02) {
        float ringMask = smoothstep(0.32, 0.95, length(dir * vec2(1.06, 1.24)));
        float rad = dof * ringMask * 0.0052;
        if (rad > 0.00025) {
          vec3 blur =
            texture2D(tDiffuse, clamp(sampleUv + vec2( rad, 0.0), 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2(-rad, 0.0), 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2(0.0,  rad), 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2(0.0, -rad), 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2( rad,  rad) * 0.707, 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2(-rad,  rad) * 0.707, 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2( rad, -rad) * 0.707, 0.001, 0.999)).rgb +
            texture2D(tDiffuse, clamp(sampleUv + vec2(-rad, -rad) * 0.707, 0.001, 0.999)).rgb;
          col = mix(col, blur * 0.125, ringMask * dof * 0.76);
        }
      }

      // Add brief digital interference shimmer strictly inside glitch bursts
      if (interference > 0.002) {
        float staticNoise = rand2(vec2(sampleUv.x * 240.0, sampleUv.y * 180.0 + uTime * 31.0));
        col += vec3(0.18, 0.78, 0.92) * staticNoise * interference;
      }

      // Gentle CRT scanline modulation (subtle so hologram typography stays legible)
      float scan = 0.986 + 0.014 * sin(vUv.y * 760.0);
      col *= scan;

      // Cinematic cyberpunk color grading:
      // 1) Deep rich blue-violet blacks with clean contrast toe
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, pow(max(col, vec3(0.0)), vec3(1.06)), 0.42);
      // 2) Subtle cool-indigo shadow tint + controlled purple upper-mid highlight kiss
      float shadowMask = 1.0 - smoothstep(0.0, 0.34, luma);
      float highMask = smoothstep(0.42, 0.92, luma) * (1.0 - smoothstep(0.85, 1.35, luma));
      col += vec3(0.006, 0.003, 0.018) * shadowMask;
      col += vec3(0.022, 0.005, 0.036) * highMask * 0.55;
      // 3) Gentle saturation lift for rich neon reds & electric cyan
      float gradedLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = max(vec3(0.0), mix(vec3(gradedLuma), col, 1.11));
      // 4) Smooth shoulder highlight rolloff so neon peaks stay vivid instead of washing white
      col = col / (vec3(1.0) + col * 0.16);

      // Cinematic elliptical vignette framing the neon plaza
      float vig = 1.0 - smoothstep(0.40, 1.06, length(dir * vec2(1.16, 1.06)));
      col *= mix(0.60, 1.0, vig);

      // Ultra-fine film grain preventing dark gradient banding
      if (uReducedMotion < 0.5) {
        float grain = (rand2(vec2(vUv.x * 413.0, vUv.y * 719.0) + fract(uTime) * 41.0) - 0.5) * 0.018;
        col += grain;
      }

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

export interface CyberRainHandle {
  object: THREE.LineSegments;
  update: (dt: number, paused: boolean) => void;
  dispose: () => void;
}

/**
 * Single draw-call falling neon rain streaks tinted cyan/magenta/cool-white.
 */
export function createCyberRain(isSoftwareGl: boolean): CyberRainHandle {
  const count = isSoftwareGl ? 140 : 420;
  const positions = new Float32Array(count * 2 * 3);
  const colors = new Float32Array(count * 2 * 3);
  const speeds = new Float32Array(count);

  const pal = [
    new THREE.Color(0x67e8f9),
    new THREE.Color(0xc084fc),
    new THREE.Color(0xe2e8f0),
    new THREE.Color(0xf472b6),
  ];

  let seed = 7331;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const x = (r() - 0.5) * 56;
    const y = r() * 26;
    const z = -22 + r() * 46;
    const len = 0.65 + r() * 0.9;
    speeds[i] = 18 + r() * 14;

    const i6 = i * 6;
    positions[i6] = x;
    positions[i6 + 1] = y;
    positions[i6 + 2] = z;
    positions[i6 + 3] = x - 0.08;
    positions[i6 + 4] = y + len;
    positions[i6 + 5] = z;

    const col = pal[Math.floor(r() * pal.length)];
    // Brighter leading bottom drop, fading top tail
    colors[i6] = col.r;
    colors[i6 + 1] = col.g;
    colors[i6 + 2] = col.b;
    colors[i6 + 3] = col.r * 0.15;
    colors[i6 + 4] = col.g * 0.15;
    colors[i6 + 5] = col.b * 0.15;
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const object = new THREE.LineSegments(geo, mat);
  object.frustumCulled = false;

  const update = (dt: number, paused: boolean) => {
    if (paused) return;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const i6 = i * 6;
      const dy = speeds[i] * dt;
      arr[i6 + 1] -= dy;
      arr[i6 + 4] -= dy;
      arr[i6] -= dy * 0.06;
      arr[i6 + 3] -= dy * 0.06;
      if (arr[i6 + 4] < 0) {
        const len = 0.65 + (i % 7) * 0.12;
        const resetY = 23 + (i % 5) * 1.2;
        arr[i6] = ((i * 37) % 56) - 28;
        arr[i6 + 1] = resetY;
        arr[i6 + 3] = arr[i6] - 0.08;
        arr[i6 + 4] = resetY + len;
      }
    }
    posAttr.needsUpdate = true;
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

export interface SkyTrafficHandle {
  group: THREE.Group;
  update: (dt: number, paused: boolean) => void;
  dispose: () => void;
}

interface TrafficLaneItem {
  mesh: THREE.Mesh;
  speed: number;
  dir: 1 | -1;
  minX: number;
  maxX: number;
}

/**
 * Elevated cyberpunk hover-traffic light streams streaking across the misty skyline.
 */
export function createSkyTraffic(): SkyTrafficHandle {
  const group = new THREE.Group();
  const items: TrafficLaneItem[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const streakGeo = new THREE.BoxGeometry(2.6, 0.14, 0.22);
  geos.push(streakGeo);

  const cyanMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.9,
  });
  const redMat = new THREE.MeshBasicMaterial({
    color: 0xff0040,
    transparent: true,
    opacity: 0.9,
  });
  const amberMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.85,
  });
  mats.push(cyanMat, redMat, amberMat);

  const lanes: Array<{ y: number; z: number; dir: 1 | -1; speed: number; count: number }> = [
    { y: 12.2, z: -26, dir: 1, speed: 14, count: 6 },
    { y: 15.6, z: -29, dir: -1, speed: 19, count: 6 },
    { y: 20.4, z: -36, dir: 1, speed: 16, count: 5 },
    { y: 24.0, z: -42, dir: -1, speed: 22, count: 5 },
  ];

  lanes.forEach((lane, li) => {
    for (let i = 0; i < lane.count; i++) {
      const mat = lane.dir > 0 ? (i % 3 === 0 ? amberMat : cyanMat) : redMat;
      const m = new THREE.Mesh(streakGeo, mat);
      const span = 88;
      const x = -44 + (span / lane.count) * i + ((li * 7) % 9);
      m.position.set(x, lane.y + (i % 2) * 0.4, lane.z);
      m.scale.x = 0.8 + ((i + li) % 4) * 0.42;
      group.add(m);
      items.push({ mesh: m, speed: lane.speed + (i % 3) * 2.5, dir: lane.dir, minX: -48, maxX: 48 });
    }
  });

  const update = (dt: number, paused: boolean) => {
    if (paused) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      it.mesh.position.x += it.dir * it.speed * dt;
      if (it.dir > 0 && it.mesh.position.x > it.maxX) it.mesh.position.x = it.minX;
      if (it.dir < 0 && it.mesh.position.x < it.minX) it.mesh.position.x = it.maxX;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface SearchlightsHandle {
  group: THREE.Group;
  update: (elapsed: number, paused: boolean) => void;
  dispose: () => void;
}

/**
 * Soft sweeping skyward volumetric searchlights cutting through the night haze.
 */
export function createSkySearchlights(): SearchlightsHandle {
  const group = new THREE.Group();
  const pivots: Array<{ pivot: THREE.Group; phase: number; speed: number; amp: number }> = [];
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const coneGeo = new THREE.ConeGeometry(4.2, 46, 20, 1, true);
  coneGeo.translate(0, 23, 0);
  geos.push(coneGeo);

  const specs: Array<{ x: number; z: number; color: string; speed: number; phase: number; amp: number }> = [
    { x: -24, z: -34, color: '#22D3EE', speed: 0.28, phase: 0.0, amp: 0.36 },
    { x: 24, z: -34, color: '#A855F7', speed: 0.23, phase: 2.1, amp: 0.38 },
    { x: 0, z: -42, color: '#FF0033', speed: 0.19, phase: 4.2, amp: 0.44 },
  ];

  specs.forEach((sp) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(sp.color) },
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
        varying vec2 vUv;
        void main() {
          float fade = smoothstep(0.0, 0.15, vUv.y) * pow(1.0 - vUv.y, 1.7);
          gl_FragColor = vec4(uColor, fade * 0.11);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mats.push(mat);

    const pivot = new THREE.Group();
    pivot.position.set(sp.x, 0, sp.z);
    const cone = new THREE.Mesh(coneGeo, mat);
    // Point wide end upwards
    cone.rotation.x = Math.PI;
    cone.position.y = 46;
    pivot.add(cone);
    group.add(pivot);
    pivots.push({ pivot, phase: sp.phase, speed: sp.speed, amp: sp.amp });
  });

  const update = (elapsed: number, paused: boolean) => {
    if (paused) return;
    for (let i = 0; i < pivots.length; i++) {
      const p = pivots[i];
      p.pivot.rotation.z = Math.sin(elapsed * p.speed + p.phase) * p.amp;
      p.pivot.rotation.x = Math.cos(elapsed * p.speed * 0.7 + p.phase) * 0.12;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

interface RingBurst {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  maxScale: number;
  active: boolean;
}

interface TrailPuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vy: number;
  vx: number;
  vz: number;
  age: number;
  duration: number;
  active: boolean;
}

export interface FxPulseManager {
  group: THREE.Group;
  spawnShockwave: (x: number, z: number, colorHex: string, maxScale?: number, duration?: number) => void;
  spawnSparks: (x: number, y: number, z: number, colorHex: string, count?: number) => void;
  spawnTrail: (x: number, y: number, z: number, colorHex: string) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * Pooled shockwave rings, spark bursts, and avatar energy trails (zero GC allocations per frame).
 */
export function createFxPulseManager(): FxPulseManager {
  const group = new THREE.Group();

  const ringGeo = new THREE.RingGeometry(0.62, 0.86, 40);
  ringGeo.rotateX(-Math.PI / 2);

  const puffGeo = new THREE.OctahedronGeometry(0.11, 0);

  const rings: RingBurst[] = [];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.visible = false;
    mesh.position.y = 0.04;
    group.add(mesh);
    rings.push({ mesh, mat, age: 0, duration: 0.7, maxScale: 4, active: false });
  }

  const puffs: TrailPuff[] = [];
  for (let i = 0; i < 48; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff0033,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(puffGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    puffs.push({ mesh, mat, vx: 0, vy: 0, vz: 0, age: 0, duration: 0.5, active: false });
  }

  const spawnShockwave = (x: number, z: number, colorHex: string, maxScale = 4.2, duration = 0.72) => {
    const slot = rings.find((r) => !r.active) ?? rings[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = duration;
    slot.maxScale = maxScale;
    slot.mat.color.set(colorHex);
    slot.mat.opacity = 0.9;
    slot.mesh.position.set(x, 0.04, z);
    slot.mesh.scale.set(0.35, 1, 0.35);
    slot.mesh.visible = true;
  };

  const spawnSparks = (x: number, y: number, z: number, colorHex: string, count = 12) => {
    let spawned = 0;
    for (let i = 0; i < puffs.length && spawned < count; i++) {
      const p = puffs[i];
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.duration = 0.45 + Math.random() * 0.35;
      p.mat.color.set(colorHex);
      p.mat.opacity = 0.95;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1.0);
      const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 2.4 + Math.random() * 3.6;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.2 + Math.random() * 3.2;
      p.vz = Math.sin(angle) * spd;
      p.mesh.visible = true;
      spawned += 1;
    }
  };

  const spawnTrail = (x: number, y: number, z: number, colorHex: string) => {
    const p = puffs.find((slot) => !slot.active);
    if (!p) return;
    p.active = true;
    p.age = 0;
    p.duration = 0.34;
    p.mat.color.set(colorHex);
    p.mat.opacity = 0.65;
    p.mesh.position.set(x + (Math.random() - 0.5) * 0.35, y + 0.14, z + (Math.random() - 0.5) * 0.35);
    p.mesh.scale.setScalar(0.85);
    p.vx = 0;
    p.vy = 0.65;
    p.vz = 0;
    p.mesh.visible = true;
  };

  const update = (dt: number) => {
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.duration;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - t, 3);
      const sc = 0.35 + easeOut * r.maxScale;
      r.mesh.scale.set(sc, 1, sc);
      r.mat.opacity = (1 - t) * 0.88;
    }

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.duration;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 5.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 5;
      p.mesh.scale.setScalar(Math.max(0.05, 1 - t));
      p.mat.opacity = (1 - t) * 0.85;
    }
  };

  return {
    group,
    spawnShockwave,
    spawnSparks,
    spawnTrail,
    update,
    dispose: () => {
      ringGeo.dispose();
      puffGeo.dispose();
      rings.forEach((r) => r.mat.dispose());
      puffs.forEach((p) => p.mat.dispose());
    },
  };
}
