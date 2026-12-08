// Madrid's tree shapes and colours (CITY.md 9; ATMOSPHERE 3.1): pollarded London planes with mottled
// bark, tall white poplars, groves of holm oak and stone pine (five crowns as one instance), stone
// pines and cypresses (the retired coast's shapes, kept here as Madrid's own copies).
// Shapes from atmo/trees2.ts, built with the shared blob/trunk/assemble helpers.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../../../core/rng';
import { C, posHash, blob, trunk, assemble, type Part } from '../../../world/treeShapes';

const WHITE = C('#ffffff');

/** A limb from its foot up and out: length, foot and tip radius, tilt from vertical, yaw. */
function limb(len: number, r0: number, r1: number, tilt: number, yaw: number, at: [number, number, number], sides = 5) {
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true);
  g.translate(0, len / 2, 0);
  g.rotateZ(tilt);
  g.rotateY(yaw);
  g.translate(at[0], at[1], at[2]);
  return g;
}

/** Bark painted per vertex: `assemble` with white, then each vertex times `paint(x, y, z)`. */
function painted(parts: Part[], paint: (x: number, y: number, z: number) => THREE.Color) {
  const g = assemble(parts.map((p) => ({ ...p, colour: WHITE })), null);
  const pos = g.getAttribute('position') as THREE.BufferAttribute, col = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const c = paint(pos.getX(i), pos.getY(i), pos.getZ(i));
    col.setXYZ(i, col.getX(i) * c.r, col.getY(i) * c.g, col.getZ(i) * c.b);
  }
  return g;
}

function merge(geos: THREE.BufferGeometry[]) {
  const m = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  m.computeBoundingSphere();
  m.computeBoundingBox();
  return m;
}

// ---------- plane: the pollarded London plane of the avenues and the Alameda (9.4 m) ----------

const PLANE_BARK = [C('#a59c84'), C('#d4cbb0'), C('#7f7a62')];
const planeBark = (x: number, y: number, z: number) => {
  const h = posHash(Math.round(x * 6), Math.round(y * 3), Math.round(z * 6));
  return PLANE_BARK[h < 0.45 ? 0 : h < 0.8 ? 1 : 2];
};
function plane(lod: number) {
  const T = 3.8;
  const wood: Part[] = [{ geo: trunk(T, 0.32, 0.24, lod ? 4 : 6, [0.02, 0.01]), colour: WHITE, sway: 0, shade: [0.75, 1] }];
  if (!lod) {
    for (const [tilt, yaw] of [[0.55, 0.3], [0.6, 2.4], [0.5, 4.3]]) {
      wood.push({ geo: limb(2.6, 0.17, 0.1, tilt, yaw, [0, T - 0.2, 0], 4), colour: WHITE, sway: 0, shade: [0.85, 1] });
    }
  }
  const crowns: [number, number, number, number, number][] = lod
    ? [[0, T + 3.3, 0, 3.3, 0], [0.8, T + 2.4, -0.6, 2.4, 0]]
    : [[0, T + 3.8, 0, 2.4, 1], [1.6, T + 2.7, 0.5, 2.0, 1], [-1.5, T + 2.8, -0.6, 2.0, 1], [0.4, T + 2.6, -1.7, 1.8, 0], [-0.4, T + 2.4, 1.6, 1.8, 0]];
  const leaves: Part[] = crowns.map(([x, y, z, r, d]) => ({
    geo: blob(d, [r * 1.05, r * 0.8, r], [x, y, z], 0.32), colour: C('#577a31'), sway: 0.9, shade: [0.5, 1.06],
  }));
  return merge([painted(wood, planeBark), assemble(leaves, new THREE.Vector3(0, T + 2.9, 0))]);
}

// ---------- poplar: the white poplars along the canal (18 m) ----------

const POPLAR_BARK = C('#d2d2c6'), LENTICEL = C('#4a4a44');
const poplarBark = (x: number, y: number, z: number) =>
  posHash(Math.round(x * 9), Math.round(y * 5), Math.round(z * 9)) < 0.18 ? LENTICEL : POPLAR_BARK;
function poplar(lod: number) {
  const wood: Part[] = [{ geo: trunk(lod ? 6 : 7.5, 0.3, 0.16, lod ? 4 : 6, [0.01, 0.02], 0.15), colour: WHITE, sway: 0, shade: [0.8, 1] }];
  const crowns: [number, number, number, number, number, number][] = lod
    ? [[0, 11, 0, 2.6, 2.7, 0]]
    : [[0, 7.6, 0, 2.4, 1.25, 1], [0.3, 10.8, 0.2, 2.5, 1.25, 1], [-0.2, 14.0, -0.1, 2.0, 1.3, 1], [0.1, 16.4, 0, 1.4, 1.2, 0]];
  const leaves: Part[] = crowns.map(([x, y, z, r, s, d]) => ({
    geo: blob(d, [r, r * s, r], [x, y, z], 0.3), colour: C('#7c9066'), sway: 1.25, shade: [0.55, 1.1],
  }));
  return merge([painted(wood, poplarBark), assemble(leaves, new THREE.Vector3(0, 11, 0))]);
}

// ---------- grove: five crowns of holm oak and stone pine as one instance (7.1 m, r 10.8) ----------

function grove(lod: number) {
  const parts: Part[] = [];
  if (lod) {
    parts.push({ geo: blob(0, [8.5, 3.2, 7.5], [0, 4.2, -0.8], 0.45), colour: C('#3c4a2e'), sway: 0.3, shade: [0.42, 1.0] });
    parts.push({ geo: blob(0, [4.5, 2.6, 4.0], [2.5, 4.6, -6.0], 0.35), colour: C('#3a4a2c'), sway: 0.3, shade: [0.42, 1.0] });
  } else {
    const crowns: [number, number, number, string][] = [
      [0, 0, 3.4, '#3f4c2f'], [7.5, 2.5, 3.0, '#3f4c2f'], [-6.5, 3.5, 3.2, '#33452a'], [2.5, -7.0, 3.6, '#3a4a2c'], [-4.0, -5.5, 2.8, '#3f4c2f'],
    ];
    for (const [x, z, r, col] of crowns) {
      parts.push({ geo: trunk(1.9, 0.3, 0.22, 4, [0.06, -0.03], 0.2).translate(x, 0, z), colour: C('#4e463c'), sway: 0, shade: [0.7, 1] });
      parts.push({ geo: blob(0, [r, r * 0.72, r], [x, 1.9 + r * 0.6, z], 0.4), colour: C(col), sway: 0.5, shade: [0.42, 1.0] });
      parts.push({ geo: blob(0, [r * 0.7, r * 0.55, r * 0.7], [x + r * 0.5, 1.9 + r * 0.9, z - r * 0.3], 0.4), colour: C(col), sway: 0.5, shade: [0.45, 1.05] });
    }
  }
  return assemble(parts, new THREE.Vector3(0, 4, 0));
}

// ---------- pine and cypress: the coast's stone pine and cypress ----------

const BARK = C('#5b4a3a'), BARK_PINE = C('#6a5240');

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
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  parts.push({ geo: g, colour: C('#2c4325'), sway: 0.6, shade: [0.55, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 5.5, 0));
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest, 1 the simple far one). */
export function madridTree(kind: string, lod: number): THREE.BufferGeometry {
  const rng = mulberry32(kind.length * 113 + lod * 19);
  switch (kind) {
    case 'plane': return plane(lod);
    case 'poplar': return poplar(lod);
    case 'grove': return grove(lod);
    case 'pine': return stonePine(lod, rng);
    default: return cypress(lod);
  }
}

/** Per-tree colour from a 0..1 tint: planes a little yellower or greener, poplars silvery, the
 *  groves' holm oaks darker or drier, the conifers barely varied. */
export function madridColour(kind: string, t: number, out: THREE.Color) {
  const j = (t * 7.3) % 1, k = (t * 3.1) % 1;
  switch (kind) {
    case 'plane': return out.setRGB(0.9 + t * 0.2, 0.9 + j * 0.16, 0.82 + k * 0.14);
    case 'poplar': return out.setRGB(0.92 + t * 0.12, 0.94 + j * 0.1, 0.92 + k * 0.14);
    case 'grove': return out.setRGB(0.84 + t * 0.26, 0.86 + j * 0.2, 0.84 + k * 0.16);
    default: return out.setRGB(0.9 + t * 0.14, 0.92 + j * 0.12, 0.9 + k * 0.12);
  }
}
