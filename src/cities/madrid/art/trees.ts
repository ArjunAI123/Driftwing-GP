// Madrid's tree shapes and colours (P4). Stub: one plain tree for every kind until P4 draws the
// five kinds of trees.ts (kinds are plain strings here).

import * as THREE from 'three';
import { C, blob, trunk, assemble } from '../../../world/treeShapes';

const BARK = C('#5a4636'), LEAF = C('#5f7a3a');

export function madridTree(kind: string, lod: number): THREE.BufferGeometry {
  void kind;
  return assemble([
    { geo: trunk(3, 0.25, 0.16, lod ? 5 : 7, [0, 0]), colour: BARK, sway: 0, shade: [0.7, 1] },
    { geo: blob(lod ? 0 : 1, [2.4, 2.2, 2.4], [0, 4.6, 0], 0.25), colour: LEAF, sway: 0.6, shade: [0.5, 1.05] },
  ], new THREE.Vector3(0, 4.6, 0));
}

export function madridColour(kind: string, t: number, out: THREE.Color) {
  void kind;
  const j = (t * 7.3) % 1;
  return out.setRGB(0.88 + t * 0.22, 0.9 + j * 0.16, 0.86 + ((t * 3.1) % 1) * 0.18);
}
