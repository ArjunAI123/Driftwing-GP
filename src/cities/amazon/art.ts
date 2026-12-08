// STUB (P1): Sumaúma Falls' art, replaced by P2 (Look core and the giants) with the atlases, the
// district meshes and every other art module. A cone tree, a shrub and a rock for the stub kinds, no props drawn
// and no extras.

import * as THREE from 'three';
import type { CityArt } from '../artTypes';
import type { PropsBuild } from '../../world/meshKit';
import { C, assemble, blob, trunk, type Part } from '../../world/treeShapes';

/** A plain cone tree on a trunk (the shared tree-shape helpers give it colours and sway). */
function coneTree(lod: number): THREE.BufferGeometry {
  const parts: Part[] = [
    { geo: trunk(6, 0.5, 0.35, lod ? 4 : 6, [0, 0]), colour: C('#5a4430'), sway: 0 },
    { geo: new THREE.ConeGeometry(3, 9, lod ? 5 : 8).translate(0, 10.5, 0), colour: C('#2f5a26'), sway: 0.5 },
  ];
  return assemble(parts, new THREE.Vector3(0, 10, 0));
}

/** A low round shrub. */
const shrub = (lod: number) =>
  assemble([{ geo: blob(lod ? 0 : 1, [1.1, 0.8, 1.1], [0, 0.6, 0], 0.15), colour: C('#3f5a2a'), sway: 0.3 }], new THREE.Vector3(0, 0.6, 0));

/** A squat grey-brown rock. */
function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.15, Math.max(-0.4, p.getY(i) * 0.75) + 0.3, p.getZ(i));
  return assemble([{ geo: g, colour: C('#6f6558'), sway: 0 }], null);
}

const shape = (kind: string, lod: number) => (kind === 'rock' ? rock(lod) : kind === 'shrub' ? shrub(lod) : coneTree(lod));

function buildProps(): PropsBuild {
  const group = new THREE.Group();
  group.name = 'amazon-props';
  return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
}

export const art: CityArt = {
  sceneryGeometry: shape,
  buildProps,
  extras: () => [],
};
