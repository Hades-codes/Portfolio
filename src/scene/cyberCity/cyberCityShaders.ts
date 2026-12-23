import * as THREE from 'three';

/**
 * Custom wet obsidian mirror shader for Three.js Reflector.
 * Includes:
 * - Subtle animated wave distortion & drifting light reflections
 * - Concentric interactive ripples around the player character
 * - Soft pulsing floor light rings around activated/visited project displays
 * - Driver-safe hairline plaza grid & radial horizon fog fade into #07060d
 */
export const CyberReflectorShader = {
  name: 'CyberReflectorShader',
  uniforms: {
    color: { value: new THREE.Color(0x28243a) },
    tDiffuse: { value: null },
    textureMatrix: { value: new THREE.Matrix4() },
    uTime: { value: 0 },
    uFogColor: { value: new THREE.Color(0x07060d) },
    uReducedMotion: { value: 0 },
    uIntroDim: { value: 0 },
    uPlayerPos: { value: new THREE.Vector3(0, 0, 10.6) },
    uPlayerSpeed: { value: 0 },
    uStationPos: {
      value: [
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ],
    },
    uStationActive: { value: [0, 0, 0, 0, 0, 0] },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUvProj;
    varying vec3 vWorldPos;

    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPosition.xyz;
      vUvProj = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uFogColor;
    uniform float uReducedMotion;
    uniform float uIntroDim;
    uniform vec3 uPlayerPos;
    uniform float uPlayerSpeed;
    uniform vec3 uStationPos[6];
    uniform float uStationActive[6];

    varying vec4 vUvProj;
    varying vec3 vWorldPos;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      float t = uReducedMotion > 0.5 ? 0.0 : uTime;
      vec2 xz = vWorldPos.xz;
      float dist = length(xz);

      // Slow procedural puddle variation & subtle wet ripple distortion
      float puddle = noise(xz * 0.14 + vec2(t * 0.015, -t * 0.01));
      float rippleMask = smoothstep(0.30, 0.78, puddle);
      float waveX = sin(xz.y * 2.6 + t * 1.25 + sin(xz.x * 0.55)) * 0.0038;
      float waveBand = sin(xz.y * 13.0 - t * 2.0) * 0.0014 * rippleMask;
      float rareInterference = step(0.991, sin(xz.y * 1.15 + t * 0.7)) * sin(t * 19.0 + xz.y * 6.5) * 0.0045;

      // Concentric ripple distortion & delicate rim shimmer around the character
      float pDist = length(xz - uPlayerPos.xz);
      float pMask = exp(-pDist * 0.58) * (1.0 - smoothstep(4.2, 6.2, pDist));
      float pAmp = mix(0.0022, 0.0065, clamp(uPlayerSpeed, 0.0, 1.0));
      float pWave = sin(pDist * 7.5 - t * 4.2) * pMask;

      vec4 projUv = vUvProj;
      projUv.x += (waveX + waveBand + rareInterference + pWave * pAmp) * projUv.w;

      // Slight chromatic shimmer for neon billboards reflected in rain
      float ca = 0.0016 * projUv.w * (0.35 + 0.65 * rippleMask);
      float r = texture2DProj(tDiffuse, projUv + vec4(ca, 0.0, 0.0, 0.0)).r;
      float g = texture2DProj(tDiffuse, projUv).g;
      float b = texture2DProj(tDiffuse, projUv - vec4(ca, 0.0, 0.0, 0.0)).b;
      vec3 refl = vec3(r, g, b);

      // Dark obsidian wet floor tint with subtle specular puddle contrast
      float reflStrength = mix(0.60, 0.90, rippleMask);
      reflStrength *= mix(1.0, 0.72, uIntroDim);

      vec3 wetBase = vec3(0.016, 0.014, 0.030) + color * 0.025 * puddle;
      vec3 col = mix(wetBase, refl * 0.92, reflStrength);

      // Subtle animated light reflection drift across wet patches
      float shimmer = smoothstep(0.68, 0.98, noise(xz * 0.45 + vec2(-t * 0.14, t * 0.09)));
      vec3 shimmerTint = mix(vec3(0.02, 0.18, 0.28), vec3(0.22, 0.03, 0.18), 0.5 + 0.5 * sin(xz.x * 0.12 + t * 0.3));
      col += shimmerTint * shimmer * 0.26 * (1.0 - uIntroDim) * exp(-dist * 0.045);

      // Subtle player footstep ripple ring glow (cyan/red)
      float pRing = smoothstep(0.06, 0.0, abs(fract(pDist * 0.48 - t * 0.85) - 0.5)) * exp(-pDist * 0.48);
      vec3 pRingTint = mix(vec3(0.95, 0.05, 0.24), vec3(0.12, 0.82, 0.95), 0.4 + 0.4 * sin(t * 0.6));
      col += pRingTint * pRing * (0.14 + 0.16 * clamp(uPlayerSpeed, 0.0, 1.0)) * (1.0 - uIntroDim);

      // Soft pulsing light reflections around activated/visited project displays
      for (int i = 0; i < 6; i++) {
        float act = uStationActive[i];
        if (act > 0.01) {
          float sd = length(xz - uStationPos[i].xz);
          float sPool = exp(-sd * 0.42);
          float sPulse = 0.55 + 0.45 * sin(t * 1.9 + float(i) * 1.1);
          float sWave = smoothstep(0.055, 0.0, abs(fract(sd * 0.34 - t * 0.42 + float(i) * 0.17) - 0.5));
          vec3 sCol = i == 2 ? vec3(1.0, 0.06, 0.24) : vec3(0.08, 0.78, 0.94);
          col += sCol * (sPool * 0.12 * sPulse + sWave * sPool * 0.20) * act * (1.0 - uIntroDim);
        }
      }

      // Subtle architectural plaza hairline grid embedded in the floor (driver-safe, no fwidth required)
      vec2 gf = abs(fract(xz * 0.25 - 0.5) - 0.5);
      float gWidth = mix(0.014, 0.036, clamp(dist / 36.0, 0.0, 1.0));
      float line = 1.0 - smoothstep(0.0, gWidth, min(gf.x, gf.y));
      float gridFade = exp(-dist * 0.042) * mix(1.0, 0.22, uIntroDim);
      vec3 gridTint = mix(vec3(0.18, 0.06, 0.26), vec3(0.05, 0.34, 0.45), smoothstep(-18.0, 18.0, xz.x));
      col += gridTint * line * 0.36 * gridFade;

      // Fine horizontal scanline sheen across floor
      float scan = 0.96 + 0.04 * sin(xz.y * 18.0 + t * 1.2);
      col *= scan;

      // Soft radial horizon fade matching FogExp2
      float fogFactor = 1.0 - exp(-pow(dist * 0.021, 2.0));
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/**
 * Animated holographic billboard shader with subtle scanline sweep,
 * occasional calm display flickering, and rare delicate digital interference band.
 */
export function createHoloBillboardMaterial(
  texture: THREE.Texture,
  tint: THREE.ColorRepresentation = 0xffffff,
  opacity = 0.96,
  accentColor: THREE.ColorRepresentation = 0x22d3ee,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(tint) },
      uAccent: { value: new THREE.Color(accentColor) },
      uOpacity: { value: opacity },
      uFlickerOffset: { value: Math.random() * 20 },
      uBoost: { value: 1.0 },
      uHover: { value: 0.0 },
      uScan: { value: -0.2 },
      uVisited: { value: 0.0 },
      uMaterialize: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform vec3 uTint;
      uniform vec3 uAccent;
      uniform float uOpacity;
      uniform float uFlickerOffset;
      uniform float uBoost;
      uniform float uHover;
      uniform float uScan;
      uniform float uVisited;
      uniform float uMaterialize;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv;
        float t = uTime + uFlickerOffset;

        // Subtle animated horizontal scan sweep + fine holographic lines
        float sweep = smoothstep(0.085, 0.0, abs(fract(uv.y - t * 0.085) - 0.5));
        float lines = 0.91 + 0.09 * sin(uv.y * 230.0 + t * 2.6);

        // Occasional delicate digital interference band (intensifies on materialization pulse)
        float bandY = fract(t * 0.13);
        float rareGate = smoothstep(0.88, 0.99, sin(t * 0.68) * sin(t * 1.49));
        float bandMask = smoothstep(0.065, 0.0, abs(uv.y - bandY)) * max(rareGate, uMaterialize * 0.85);
        float sliceTear = step(0.86, sin(uv.y * 38.0 + t * 24.0)) * uMaterialize * 0.032;
        uv.x += bandMask * sin(uv.y * 92.0 + t * 42.0) * 0.016 + sliceTear;

        vec4 tex = texture2D(uMap, uv);

        // Brief chromatic fringe (red/cyan split) inside interference band or materialization burst
        float shift = bandMask * 0.0085 + uMaterialize * 0.014;
        float rShift = texture2D(uMap, uv + vec2(shift, 0.0)).r;
        float bShift = texture2D(uMap, uv - vec2(shift, 0.0)).b;
        vec3 baseRgb = mix(tex.rgb, vec3(rShift, tex.g, bShift), clamp(bandMask * 0.85 + uMaterialize * 0.65, 0.0, 1.0));

        // Organic holographic surface flicker (gentle calm power dips, never strobing)
        float microDip = 1.0 - 0.16 * step(0.992, sin(t * 4.9) * sin(t * 1.85));
        float pulse = 0.94 + 0.06 * sin(t * 2.7);
        float flicker = (0.94 + 0.06 * sin(t * 15.0) * sin(t * 2.9)) * microDip * pulse;

        // Glowing border + traveling edge shimmer in red/cyan/purple harmony
        float minX = min(uv.x, 1.0 - uv.x);
        float minY = min(uv.y, 1.0 - uv.y);
        float edge = max(
          smoothstep(0.026, 0.0, minX),
          smoothstep(0.036, 0.0, minY)
        );
        float edgeFlow = 0.65 + 0.35 * sin((uv.x + uv.y) * 9.0 - t * 2.4);
        float cornerMask = step(minX, 0.12) * step(minY, 0.15) * max(
          smoothstep(0.02, 0.0, minX),
          smoothstep(0.026, 0.0, minY)
        );

        vec3 cyberCyan = vec3(0.133, 0.827, 0.933);
        vec3 cyberPurple = vec3(0.659, 0.333, 0.969);
        vec3 borderTint = mix(uAccent, mix(cyberCyan, cyberPurple, 0.5 + 0.5 * sin(t * 1.2 + uv.x * 2.0)), 0.25 + uVisited * 0.25);

        // Dual scanning lasers: active proximity laser + softer ambient idle pass
        float idleScanY = fract(t * 0.16);
        float idleLaser = smoothstep(0.012, 0.0, abs(uv.y - idleScanY)) * 0.36;
        float laserCore = smoothstep(0.02, 0.0, abs(uv.y - uScan)) * smoothstep(-0.02, 0.06, uScan) * smoothstep(1.06, 0.98, uScan);
        float laserTrail = smoothstep(0.16, 0.0, uScan - uv.y) * step(uv.y, uScan) * smoothstep(-0.02, 0.06, uScan) * smoothstep(1.06, 0.98, uScan);

        vec3 col = baseRgb * uTint * lines * flicker * (1.0 + sweep * 0.24 + bandMask * 0.32 + uMaterialize * 0.45) * uBoost;
        col += borderTint * edge * edgeFlow * (0.34 + uHover * 0.82 + uMaterialize * 0.7);
        col += uAccent * cornerMask * (0.32 + uHover * 1.15);
        col += mix(uAccent, cyberCyan, 0.35) * (laserCore * 1.45 + laserTrail * 0.34) * (0.4 + uHover * 0.6);
        col += cyberCyan * idleLaser * (0.28 + uHover * 0.22);

        float alpha = tex.a * (uOpacity - 0.04 * (1.0 - uHover)) + edge * 0.06 * uHover;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Translucent rising energy beam for interactive exhibition stations.
 */
export function createLightBeamMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uIntensity: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      void main() {
        float verticalFade = pow(1.0 - vUv.y, 1.8) * smoothstep(0.0, 0.08, vUv.y);
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 1.4);
        float pulse = 0.8 + 0.2 * sin(vUv.y * 12.0 - uTime * 2.4);
        float alpha = verticalFade * (0.35 + 0.65 * rim) * pulse * uIntensity;
        gl_FragColor = vec4(uColor * 1.4, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Soft volumetric atmospheric cone or radial back-halo shader (zero harsh edges).
 */
export function createVolumetricWashMaterial(
  colorHex: string,
  opacity: number,
  kind: 'cone' | 'halo',
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
      uIsHalo: { value: kind === 'halo' ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uIsHalo;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      void main() {
        float alpha;
        if (uIsHalo > 0.5) {
          float d = length(vUv - vec2(0.5)) * 2.0;
          alpha = pow(max(0.0, 1.0 - d), 2.4);
        } else {
          float vFade = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.5);
          float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.35);
          float mist = 0.85 + 0.15 * sin(vUv.y * 9.0 - uTime * 0.65);
          alpha = vFade * edgeSoft * mist;
        }
        gl_FragColor = vec4(uColor, alpha * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
