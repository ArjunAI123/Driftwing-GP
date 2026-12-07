// The Solmara Coast's trees: stone pines, cypresses, olives, forest pines, scrub and limestone
// boulders (moved from world/scenery.ts when cities came in).

import * as THREE from 'three';
import { mulberry32 } from '../../core/rng';
import { C, posHash, blob, trunk, assemble, type Part } from '../../world/treeShapes';

const BARK = C('#5b4a3a'), BARK_PINE = C('#6a5240'), BARK_OLIVE = C('#6b6252');

function stonePine(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 9.5;
  parts.push({ geo: trunk(H, 0.34, 0.2, lod ? 5 : 7, [0.06, 0.02], 0.5), colour: BARK_PINE, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    for (const a of [0.6, 2.7, 4.6]) {
      const b = new THREE.CylinderGeometry(0.08, 0.13, 3.2, 5, 1, true);
      b.translate(0, 1.6, 0);
      b.rotateZ(0.9);
      b.rotateY(a);
      b.translate(0.55, H - 1.6, 0.1);
      parts.push({ geo: b, colour: BARK_PINE, sway: 0, shade: [0.8, 1] });
    }
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0.4, H + 0.9, 0, 4.5]]
    : [[0.3, H + 1.0, 0.1, 3.3], [2.4, H + 0.5, 0.9, 2.3], [-1.9, H + 0.6, -0.8, 2.4], [0.5, H + 0.4, -2.3, 2.1], [-0.4, H + 0.5, 2.3, 2.1]];
  for (const [x, y, z, r] of clusters) {
    const geo = blob(lod ? 0 : 1, [r * 1.05, r * 0.42, r], [x + 0.4, y, z], lod ? 0.15 : 0.32);
    parts.push({ geo, colour: C('#3d5a2c').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.04), sway: 1, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0.6, H + 0.2, 0));
}

function cypress(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(1.2, 0.18, 0.15, 5, [0, 0]), colour: BARK, sway: 0 });
  const prof: THREE.Vector2[] = [];
  const steps = lod ? 5 : 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = 0.95 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92 + 0.12), 0.8) * (1 - t * 0.35) + 0.02;
    prof.push(new THREE.Vector2(Math.max(0.02, r), 0.6 + t * 10.5));
  }
  const g = new THREE.LatheGeometry(prof, lod ? 6 : 9);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (posHash(Math.round(p.getX(i) * 50), p.getY(i), Math.round(p.getZ(i) * 50)) - 0.5) * 0.25;
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  parts.push({ geo: g, colour: C('#2c4325'), sway: 0.6, shade: [0.55, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 5.5, 0));
}

function olive(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.2, 0.32, 0.2, lod ? 5 : 7, [0.12, -0.05], -0.3), colour: BARK_OLIVE, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    const b = trunk(1.6, 0.16, 0.1, 5, [-0.45, 0.2]);
    b.translate(0.15, 1.9, -0.05);
    parts.push({ geo: b, colour: BARK_OLIVE, sway: 0 });
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0, 3.6, 0, 2.6]]
    : [[0.2, 3.9, 0.2, 1.9], [-1.3, 3.4, -0.4, 1.5], [1.3, 3.3, -0.8, 1.4], [-0.2, 3.1, 1.4, 1.45]];
  for (const [x, y, z, r] of clusters) {
    parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.7, r], [x, y, z], lod ? 0.2 : 0.4), colour: C('#6f7d55').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.05), sway: 1, shade: [0.5, 1.08] });
  }
  return assemble(parts, new THREE.Vector3(0, 3.3, 0));
}

function conifer(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.5, 0.25, 0.18, 5, [0, 0]), colour: BARK, sway: 0 });
  const tiers = lod ? 2 : 4;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const r = 2.3 * (1 - t * 0.7);
    const h = (lod ? 5.5 : 3.6) * (1 - t * 0.3);
    const cone = new THREE.ConeGeometry(r, h, lod ? 6 : 8, 1, true);
    cone.translate(0, 2 + t * 8.5 + h / 2, 0);
    parts.push({ geo: cone, colour: C('#2a4026'), sway: 0.7, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 6, 0));
}

function bush(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng();
    const r = 0.75 + rng() * 0.35;
    const d = k === 0 ? 0 : 0.55;
    parts.push({ geo: blob(0, [r, r * 0.75, r], [Math.cos(a) * d, r * 0.55, Math.sin(a) * d], 0.3), colour: C(k % 2 ? '#56663a' : '#44592f'), sway: 0.35, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.3, 0));
}

function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.42;
    p.setXYZ(i, x * k * 1.25, Math.max(-0.4, y * k * 0.72) + 0.3, z * k);
  }
  return assemble([{ geo: g, colour: C('#b2a894'), sway: 0, shade: [0.62, 1.05] }], null);
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function coastTree(kind: string, lod: number): THREE.BufferGeometry {
  const rng = mulberry32(kind.length * 97 + lod * 13);
  switch (kind) {
    case 'pine': return stonePine(lod, rng);
    case 'cypress': return cypress(lod);
    case 'olive': return olive(lod, rng);
    case 'conifer': return conifer(lod);
    case 'bush': return bush(lod, rng);
    default: return rock(lod);
  }
}

