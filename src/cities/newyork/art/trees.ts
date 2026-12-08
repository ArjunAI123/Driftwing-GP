// New York's tree shapes (P5; P1's first working version): London plane, honey locust, red maple,
// ailanthus, privet/sumac shrubs and schist rubble whose lowest vertices sit flat at y 0. Also the
// fixed-tree extra (street rows, the park, the plaza: FIXED_TREES), empty until P5 fills it.

import * as THREE from 'three';
import { C, posHash, blob, trunk, assemble, type Part } from '../../../world/treeShapes';
import type { ArtModule } from './core';

const BARK = C('#5a5048'), BARK_PLANE = C('#8a8070');

function roundTree(lod: number, h: number, r: number, leaf: string, bark: THREE.Color) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(h * 0.4, 0.28, 0.18, lod ? 5 : 7, [0.03, 0.02], 0.2), colour: bark, sway: 0, shade: [0.7, 1] });
  const cl: [number, number, number, number][] = lod
    ? [[0, h * 0.62, 0, r]]
    : [[0, h * 0.68, 0, r * 0.8], [-r * 0.45, h * 0.55, r * 0.2, r * 0.62], [r * 0.45, h * 0.57, -r * 0.2, r * 0.62], [0.1, h * 0.5, r * 0.45, r * 0.55]];
  cl.forEach(([x, y, z, rr], k) => parts.push({ geo: blob(lod || k > 1 ? 0 : 1, [rr * 1.05, rr * 0.78, rr], [x, y, z], 0.3), colour: C(leaf), sway: 1, shade: [0.5, 1.05] }));
  return assemble(parts, new THREE.Vector3(0, h * 0.6, 0));
}

function shrub(lod: number) {
  const parts: Part[] = [];
  const n = lod ? 1 : 4;
  for (let k = 0; k < n; k++) {
    const a = k * 2.1, d = k === 0 ? 0 : 0.55, r = 0.7 - k * 0.05;
    parts.push({ geo: blob(0, [r, r * 0.8, r], [Math.cos(a) * d, r * 0.7, Math.sin(a) * d], 0.2), colour: C('#e8ece0'), sway: 0.25, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.5, 0));
}

function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.76 + posHash(x, y, z) * 0.44;
    // flat-bottomed: nothing below y 0
    p.setXYZ(i, x * k * 1.1, Math.max(0, (y * k * 0.7) + 0.25), z * k);
  }
  return assemble([{ geo: g, colour: C('#8a8780'), sway: 0, shade: [0.6, 1.05] }], null);
}

/** One kind's shape at scale 1, at a level of detail. */
export function newyorkTree(kind: string, lod: number): THREE.BufferGeometry {
  switch (kind) {
    case 'plane': return roundTree(lod, 14, 4.0, '#4f6b34', BARK_PLANE);
    case 'locust': return roundTree(lod, 12, 3.4, '#7a9a3e', BARK);
    case 'maple': return roundTree(lod, 10.5, 3.2, '#6a3a26', BARK);
    case 'ailanthus': return roundTree(lod, 8.5, 2.6, '#5c7a32', BARK);
    case 'shrub': return shrub(lod);
    default: return rock(lod);
  }
}

const PRIVET = new THREE.Color('#3e4a2c'), SUMAC = new THREE.Color('#8a3a22');

export function newyorkTreeColour(kind: string, t: number, out: THREE.Color) {
  const j = (t * 7.3) % 1;
  if (kind === 'shrub') out.copy(t < 0.7 ? PRIVET : SUMAC).multiplyScalar(1.6 + j * 0.3);
  else if (kind === 'rock') out.setRGB(0.9 + j * 0.15, 0.9 + j * 0.15, 0.88 + j * 0.15);
  else out.setRGB(0.88 + t * 0.22, 0.9 + j * 0.16, 0.86 + ((t * 3.1) % 1) * 0.18);
  return out;
}

/** The fixed trees' extra (P5). */
export const trees: ArtModule = () => [];
