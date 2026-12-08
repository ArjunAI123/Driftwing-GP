// The classical orders (CITY.md 3.2): P2 ports docs/cities/greece/lm/kit.ts lines 1-619 here onto
// the Baker (hash, transforms, columns, pediments, peristyles, the Parthenon, the Temple of Helios,
// the Propylaia, the maiden temple, the theatre, the stage ruin and the stoa), each builder taking
// `lod: 0 | 1`. Freeze stub: only the shared helpers the stubs need.

import * as THREE from 'three';
import type { Baker, BakeOpts } from './geo';

/** A deterministic 0..1 hash of two integers. */
export function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const _m = new THREE.Matrix4();
let unitBox: THREE.BoxGeometry | null = null;

/** A box `w` x `h` x `d` standing on (x, y, z) (its base centre), turned `rot` about y. */
export function box(b: Baker, w: number, h: number, d: number, x: number, y: number, z: number, colour: string, o?: BakeOpts, rot = 0) {
  if (!unitBox) unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  _m.makeRotationY(rot).scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z);
  b.add(unitBox, colour, _m, o);
}
