import * as THREE from 'three';

function createDataColumnTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  const glyphs = '01アイウエオカキクケコサシスセソ<>[]{}/\\*+#';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';

  for (let col = 0; col < 4; col++) {
    const x = 18 + col * 30;
    const stepCount = 18 + (col % 3) * 4;
    for (let row = 0; row < stepCount; row++) {
      const y = (row / stepCount) * 512;
      const alpha = (row / stepCount) * 0.85;
      ctx.fillStyle = row === stepCount - 1 ? '#FFFFFF' : row % 2 === 0 ? primaryHex : secondaryHex;
      ctx.globalAlpha = alpha;
      const ch = glyphs[(col * 17 + row * 7) % glyphs.length];
      ctx.fillText(ch, x, y);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface DataStreamsHandle {
  group: THREE.Group;
  update: (dt: number, paused: boolean) => void;
  dispose: () => void;
}

/**
 * Vertical scrolling translucent cyber-glyph columns framing the plaza skyway.
 */
export function createDataStreams(): DataStreamsHandle {
  const group = new THREE.Group();
  const textures: THREE.CanvasTexture[] = [];
  const mats: THREE.MeshBasicMaterial[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const speeds: number[] = [];

  const specs: Array<[number, number, number, number, string, string, number]> = [
    [-19.5, 9.5, -14.5, 0.55, '#22D3EE', '#A855F7', 0.28],
    [-12.8, 11.2, -19.8, 0.25, '#A855F7', '#EC4899', 0.22],
    [12.8, 11.0, -19.8, -0.25, '#FF0033', '#22D3EE', 0.25],
    [19.5, 9.5, -14.5, -0.55, '#34D399', '#38BDF8', 0.30],
    [-22.0, 8.2, -1.5, 1.25, '#22D3EE', '#60A5FA', 0.24],
    [22.0, 8.5, -1.5, -1.25, '#EC4899', '#FF0033', 0.26],
  ];

  const planeGeo = new THREE.PlaneGeometry(3.2, 17.5);
  geos.push(planeGeo);

  specs.forEach(([x, y, z, rotY, c1, c2, spd]) => {
    const tex = createDataColumnTexture(c1, c2);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(planeGeo, mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    group.add(m);
    textures.push(tex);
    mats.push(mat);
    speeds.push(spd);
  });

  const update = (dt: number, paused: boolean) => {
    if (paused) return;
    for (let i = 0; i < textures.length; i++) {
      textures[i].offset.y = (textures[i].offset.y + speeds[i] * dt) % 1;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export interface CyberDronesHandle {
  group: THREE.Group;
  update: (elapsed: number, paused: boolean) => void;
  dispose: () => void;
}

/**
 * 3 hovering multi-part recon drones circling the plaza with glowing scanner cones.
 */
export function createCyberDrones(): CyberDronesHandle {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const bodyGeo = new THREE.OctahedronGeometry(0.42, 1);
  bodyGeo.scale(1.25, 0.58, 1.0);
  const ringGeo = new THREE.TorusGeometry(0.68, 0.035, 8, 28);
  ringGeo.rotateX(Math.PI / 2);
  const eyeGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const coneGeo = new THREE.ConeGeometry(1.55, 6.2, 16, 1, true);
  coneGeo.translate(0, -3.1, 0);
  geos.push(bodyGeo, ringGeo, eyeGeo, coneGeo);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b2e,
    roughness: 0.28,
    metalness: 0.88,
  });
  mats.push(hullMat);

  const drones: Array<{
    pivot: THREE.Group;
    radiusX: number;
    radiusZ: number;
    height: number;
    speed: number;
    phase: number;
    ring: THREE.Mesh;
  }> = [];

  const colors = [0x22d3ee, 0xff0033, 0xa855f7];
  colors.forEach((hex, idx) => {
    const pivot = new THREE.Group();
    const hull = new THREE.Mesh(bodyGeo, hullMat);
    pivot.add(hull);

    const accentMat = new THREE.MeshBasicMaterial({ color: hex });
    const ring = new THREE.Mesh(ringGeo, accentMat);
    pivot.add(ring);

    const eye = new THREE.Mesh(eyeGeo, accentMat);
    eye.position.set(0, 0, 0.42);
    pivot.add(eye);

    const coneMat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = -0.18;
    pivot.add(cone);

    mats.push(accentMat, coneMat);
    group.add(pivot);

    drones.push({
      pivot,
      radiusX: 11.5 + idx * 4.2,
      radiusZ: 9.5 + idx * 2.8,
      height: 6.2 + idx * 1.6,
      speed: (idx % 2 === 0 ? 1 : -1) * (0.28 + idx * 0.06),
      phase: idx * 2.1,
      ring,
    });
  });

  const update = (elapsed: number, paused: boolean) => {
    if (paused) return;
    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      const ang = elapsed * d.speed + d.phase;
      const x = Math.cos(ang) * d.radiusX;
      const z = Math.sin(ang) * d.radiusZ - 3.5;
      const y = d.height + Math.sin(elapsed * 2.0 + d.phase) * 0.55;
      d.pivot.position.set(x, y, z);

      // Face tangent direction along orbit
      const nx = Math.cos(ang + 0.05 * Math.sign(d.speed)) * d.radiusX;
      const nz = Math.sin(ang + 0.05 * Math.sign(d.speed)) * d.radiusZ - 3.5;
      d.pivot.lookAt(nx, y, nz);
      d.ring.rotation.z = elapsed * 2.5;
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

export interface SkyPortalHandle {
  group: THREE.Group;
  update: (elapsed: number, paused: boolean) => void;
  dispose: () => void;
}

/**
 * Monumental floating holographic cyber-portal crowning the skyline behind the central billboard.
 */
export function createSkyPortal(): SkyPortalHandle {
  const group = new THREE.Group();
  group.position.set(0, 21.8, -28.0);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const outerGeo = new THREE.TorusGeometry(6.8, 0.14, 12, 64);
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);

  const midGeo = new THREE.TorusGeometry(5.1, 0.09, 10, 48);
  const midMat = new THREE.MeshBasicMaterial({
    color: 0xff0033,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mid = new THREE.Mesh(midGeo, midMat);

  const coreGeo = new THREE.OctahedronGeometry(2.1, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    wireframe: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);

  group.add(outer, mid, core);
  geos.push(outerGeo, midGeo, coreGeo);
  mats.push(outerMat, midMat, coreMat);

  const update = (elapsed: number, paused: boolean) => {
    if (paused) return;
    outer.rotation.z = elapsed * 0.18;
    outer.rotation.y = Math.sin(elapsed * 0.25) * 0.25;
    mid.rotation.z = -elapsed * 0.32;
    mid.rotation.x = Math.cos(elapsed * 0.35) * 0.42;
    core.rotation.y = elapsed * 0.55;
    core.rotation.x = elapsed * 0.35;
    group.position.y = 21.8 + Math.sin(elapsed * 0.65) * 0.65;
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

export interface PlazaSonarHandle {
  mesh: THREE.Mesh;
  update: (dt: number, paused: boolean) => void;
  dispose: () => void;
}

/**
 * Periodic expanding cyan/magenta sonar wave sweeping outward across the wet obsidian plaza.
 */
export function createPlazaSonar(): PlazaSonarHandle {
  const geo = new THREE.RingGeometry(0.92, 1.0, 72);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.035, -3.0);

  let timer = 0;
  const cycle = 5.2;
  let pulseCount = 0;

  const update = (dt: number, paused: boolean) => {
    if (paused) return;
    timer += dt;
    if (timer >= cycle) {
      timer = 0;
      pulseCount += 1;
      mat.color.setHex(pulseCount % 2 === 0 ? 0x22d3ee : 0xec4899);
    }
    const progress = timer / 2.9;
    if (progress <= 1) {
      const eased = 1 - Math.pow(1 - progress, 2.5);
      const r = 1.2 + eased * 28.0;
      mesh.scale.set(r, 1, r);
      mat.opacity = (1 - progress) * 0.42;
      mesh.visible = true;
    } else {
      mesh.visible = false;
    }
  };

  return {
    mesh,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
