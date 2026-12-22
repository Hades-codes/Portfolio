import * as THREE from 'three';
import { createVolumetricWashMaterial } from '../cyberCityShaders';

export interface VolumetricAtmosphereHandle {
  group: THREE.Group;
  update: (elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * Subtle layered volumetric light washes anchored around:
 * - Soft red atmospheric illumination framing the central project displays
 * - Soft cyan illumination surrounding flanking technical panels
 *
 * Kept intentionally restrained (low additive alpha) so the city remains dark and cinematic.
 */
export function createVolumetricAtmosphere(): VolumetricAtmosphereHandle {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.ShaderMaterial[] = [];
  const baseOpacities: number[] = [];

  const coneGeo = new THREE.ConeGeometry(4.8, 16.5, 22, 1, true);
  coneGeo.translate(0, -8.25, 0);
  geos.push(coneGeo);

  const haloPlaneGeo = new THREE.PlaneGeometry(11.5, 11.5);
  geos.push(haloPlaneGeo);

  const washes: Array<{
    pos: [number, number, number];
    rotX?: number;
    rotZ?: number;
    scale: [number, number, number];
    color: string;
    opacity: number;
    kind: 'cone' | 'halo';
  }> = [
    // Soft red volumetric illumination framing project display arc
    { pos: [0, 14.5, -13.5], rotX: 0.14, scale: [1.35, 1.0, 1.05], color: '#FF0033', opacity: 0.085, kind: 'cone' },
    { pos: [-7.5, 12.2, -10.8], rotZ: 0.1, scale: [0.95, 0.85, 0.9], color: '#FF0033', opacity: 0.055, kind: 'cone' },
    { pos: [7.5, 12.2, -10.8], rotZ: -0.1, scale: [0.95, 0.85, 0.9], color: '#FF0033', opacity: 0.055, kind: 'cone' },

    // Soft cyan atmospheric illumination behind technical holographic panels
    { pos: [-16.6, 13.8, -16.8], rotZ: 0.18, scale: [1.2, 0.95, 1.0], color: '#22D3EE', opacity: 0.075, kind: 'cone' },
    { pos: [15.4, 14.2, -16.5], rotZ: -0.16, scale: [1.2, 0.95, 1.0], color: '#22D3EE', opacity: 0.07, kind: 'cone' },

    // Subtle soft atmospheric back-halos (no harsh edges)
    { pos: [0, 8.2, -22.2], scale: [1.9, 1.15, 1.0], color: '#FF0033', opacity: 0.085, kind: 'halo' },
    { pos: [-16.8, 7.2, -18.2], scale: [1.1, 1.3, 1.0], color: '#22D3EE', opacity: 0.075, kind: 'halo' },
    { pos: [15.2, 8.2, -18.0], scale: [1.35, 0.95, 1.0], color: '#38BDF8', opacity: 0.07, kind: 'halo' },
  ];

  washes.forEach((w) => {
    const mat = createVolumetricWashMaterial(w.color, w.opacity, w.kind);
    const mesh = new THREE.Mesh(w.kind === 'cone' ? coneGeo : haloPlaneGeo, mat);
    mesh.position.set(w.pos[0], w.pos[1], w.pos[2]);
    if (w.rotX) mesh.rotation.x = w.rotX;
    if (w.rotZ) mesh.rotation.z = w.rotZ;
    mesh.scale.set(w.scale[0], w.scale[1], w.scale[2]);
    group.add(mesh);
    mats.push(mat);
    baseOpacities.push(w.opacity);
  });

  const update = (elapsed: number, reducedMotion: boolean) => {
    const t = reducedMotion ? 0 : elapsed;
    for (let i = 0; i < mats.length; i++) {
      mats[i].uniforms.uTime.value = t;
      const breath = 0.84 + 0.16 * Math.sin(t * (0.45 + (i % 3) * 0.12) + i * 1.4);
      mats[i].uniforms.uOpacity.value = baseOpacities[i] * breath;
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

/**
 * Curated bracket/stanchion coordinates where occasional subtle micro electrical sparks emit.
 */
export const AMBIENT_SPARK_POINTS: ReadonlyArray<{ x: number; y: number; z: number; color: string }> = [
  { x: -16.8, y: 2.3, z: -16.2, color: '#22D3EE' },
  { x: 15.2, y: 5.5, z: -16.8, color: '#38BDF8' },
  { x: -9.8, y: 7.2, z: -20.8, color: '#22D3EE' },
  { x: 9.8, y: 7.2, z: -20.8, color: '#FF2952' },
  { x: 0.0, y: 6.4, z: -12.4, color: '#FF0033' },
  { x: -16.5, y: 4.8, z: -5.8, color: '#22D3EE' },
  { x: 16.5, y: 4.8, z: -5.8, color: '#F59E0B' },
];
