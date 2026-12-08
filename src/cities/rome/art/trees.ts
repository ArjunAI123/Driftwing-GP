// Rome's six scenery shapes (P6). Stub from P2's API commit: simple placeholder shapes for
// pine, cypress, plane, oak, shrub and ruin, so the world builds before P6 lands.

import * as THREE from 'three';
import { C, trunk, assemble, type Part } from '../../../world/treeShapes';

const BARK = C('#6a5240');
const cache = new Map<string, THREE.BufferGeometry>();

function shape(kind: string, lod: number): THREE.BufferGeometry {
  const s = lod ? 5 : 8;
  const parts: Part[] = [];
  const top = (g: THREE.BufferGeometry, hex: string) => parts.push({ geo: g, colour: C(hex), sway: 0.5, shade: [0.55, 1.05] });
  switch (kind) {
    case 'pine':
      parts.push({ geo: trunk(9, 0.35, 0.22, s, [0.04, 0]), colour: BARK, sway: 0 });
      top(new THREE.CylinderGeometry(4.5, 3.2, 2.4, s).translate(0.36, 10, 0), '#3e5a2f');
      break;
    case 'cypress':
      parts.push({ geo: trunk(1.5, 0.2, 0.16, s, [0, 0]), colour: BARK, sway: 0 });
      top(new THREE.ConeGeometry(1.1, 12, s).translate(0, 7.5, 0), '#2c4222');
      break;
    case 'plane':
      parts.push({ geo: trunk(6, 0.4, 0.26, s, [0, 0]), colour: C('#8a8270'), sway: 0 });
      top(new THREE.IcosahedronGeometry(4.2, lod ? 0 : 1).scale(1, 1.2, 1).translate(0, 10, 0), '#5a7038');
      break;
    case 'oak':
      parts.push({ geo: trunk(3.5, 0.4, 0.28, s, [0, 0]), colour: BARK, sway: 0 });
      top(new THREE.IcosahedronGeometry(3.6, lod ? 0 : 1).scale(1.1, 0.85, 1.1).translate(0, 6, 0), '#4a5a30');
      break;
    case 'shrub':
      top(new THREE.IcosahedronGeometry(1.1, lod ? 0 : 1).scale(1, 0.75, 1).translate(0, 0.7, 0), '#56683a');
      break;
    default: // 'rock' and anything unknown: a broken stub of wall
      parts.push({ geo: new THREE.BoxGeometry(3, 2.4, 0.9).translate(0, 1.2, 0), colour: C('#b5653a'), sway: 0 });
  }
  return assemble(parts, kind === 'rock' ? null : new THREE.Vector3(0, 6, 0));
}

/** A kind's shape at scale 1 (lod 0 nearest), cached per kind and level. */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  const key = `${kind}:${lod}`;
  let g = cache.get(key);
  if (!g) cache.set(key, (g = shape(kind, lod)));
  return g;
}

/** per-instance colour from a 0..1 tint */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  if (kind === 'rock') out.setRGB(0.9 + t * 0.15, 0.9 + t * 0.12, 0.9 + t * 0.1);
  else out.setRGB(0.88 + t * 0.2, 0.9 + ((t * 7.3) % 1) * 0.16, 0.86 + ((t * 3.1) % 1) * 0.14);
}
