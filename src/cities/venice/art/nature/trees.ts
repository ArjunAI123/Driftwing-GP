// Venice's scenery shapes (CITY.md §10.1): a stub until P6 fills it in.

import * as THREE from 'three';

/** A scenery kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  void kind; void lod;
  return new THREE.BufferGeometry();
}
