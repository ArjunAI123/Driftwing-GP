// The scenery's shapes and colours (CITY.md 9.1-9.2), and the cypress rows' prop shape. Freeze
// stub: one simple real shape per kind (P6 replaces them with Greece's own olive, the game's
// cypress, the Aleppo pine, the bush, the rock and the agave).

import * as THREE from 'three';
import { C, blob, trunk, assemble, type Part } from '../../../world/treeShapes';
import { boxShape, type Shape } from './props';

const OLIVE = C('#7f8c68'), OLIVE_TRUNK = C('#7a7266'), CYPRESS = C('#26391f'), PINE = C('#56703a');
const BARK = C('#6e5a48'), AGAVE = C('#7f9a8f'), PALE = C('#ffffff');

export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  const parts: Part[] = [];
  const s = lod ? 0 : 1;
  switch (kind) {
    case 'olive':
      parts.push({ geo: trunk(2.2, 0.32, 0.22, lod ? 5 : 7, [0.1, 0.05], 0.4), colour: OLIVE_TRUNK, sway: 0 });
      parts.push({ geo: blob(s, [2.6, 1.6, 2.4], [0, 3.6, 0], 0.3), colour: OLIVE, sway: 1, shade: [0.55, 1.05] });
      return assemble(parts, new THREE.Vector3(0, 3.6, 0));
    case 'cypress': {
      parts.push({ geo: trunk(1.2, 0.2, 0.16, 5, [0, 0]), colour: BARK, sway: 0 });
      const cone = new THREE.ConeGeometry(0.9, 10.5, lod ? 6 : 9, 1, true).translate(0, 0.8 + 5.25, 0);
      parts.push({ geo: cone, colour: CYPRESS, sway: 0.6, shade: [0.5, 1.05] });
      return assemble(parts, new THREE.Vector3(0, 6, 0));
    }
    case 'pine':
      parts.push({ geo: trunk(6.4, 0.34, 0.2, lod ? 5 : 7, [0.15, 0.05], 0.6), colour: BARK, sway: 0 });
      parts.push({ geo: blob(s, [4.2, 1.6, 3.8], [0.6, 7.8, 0], 0.3), colour: PINE, sway: 1, shade: [0.5, 1.05] });
      return assemble(parts, new THREE.Vector3(0.6, 7.8, 0));
    case 'shrub':
      parts.push({ geo: blob(s, [1.2, 0.75, 1.1], [0, 0.55, 0], 0.25), colour: PALE, sway: 0.4, shade: [0.6, 1.05] });
      return assemble(parts, new THREE.Vector3(0, 0.6, 0));
    case 'rock': {
      // a flat-bottomed lump: it stands on its base (tests/scenery-float.test.ts)
      const g = new THREE.CylinderGeometry(1.15, 0.8, 1.1, lod ? 5 : 7, 1).translate(0, 0.55, 0);
      parts.push({ geo: g, colour: PALE, sway: 0, shade: [0.75, 1.05] });
      return assemble(parts, null);
    }
    case 'agave':
    default: {
      const n = lod ? 7 : 14;
      for (let k = 0; k < n; k++) {
        const leaf = new THREE.ConeGeometry(0.13, 0.8 + 0.6 * ((k * 0.618) % 1), lod ? 3 : 4, 1, true);
        leaf.translate(0, 0.5, 0).scale(1, 1, 0.38).rotateX(0.35 + (0.9 * k) / n).rotateY(k * 2.39996);
        parts.push({ geo: leaf, colour: AGAVE, sway: 0.15, shade: [0.7, 1.05] });
      }
      return assemble(parts, null);
    }
  }
}

const SHRUB: [number, string][] = [[0.5, '#4b5d35'], [0.9, '#7c8360'], [0.95, '#d97a9a'], [1.01, '#efe7dc']];
const ROCK: [number, string][] = [[0.33, '#c2b49b'], [0.66, '#5d4438'], [1.01, '#7d746b']];
const _tmp = new THREE.Color();

/** Per-instance colour by t (CITY.md 9.2): whole colours for shrubs and rocks, the shared jitter
 *  for the trees and agaves (their colour is in the vertices). */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  const table = kind === 'shrub' ? SHRUB : kind === 'rock' ? ROCK : null;
  if (!table) {
    const k = 0.86 + 0.26 * t;
    out.setRGB(k, k, k);
    return;
  }
  let lo = 0;
  for (const [hi, hex] of table) {
    if (t < hi) {
      const f = (t - lo) / Math.max(1e-6, Math.min(1, hi) - lo);
      out.copy(_tmp.set(hex)).multiplyScalar(0.94 + 0.12 * f);
      return;
    }
    lo = hi;
  }
  out.set(table[table.length - 1][1]);
}

export const TREE_SHAPES: Record<string, Shape> = {
  cypress_row: boxShape('#26391f'),
};
