// Stub (P6 replaces this file): the six tree kinds' geometry and colours.

import * as THREE from 'three';

/** A kind's shape at scale 1 (a plain cone tree until P6 lands). */
export function amazonTree(kind: string, lod: number): THREE.BufferGeometry {
  void kind;
  const crown = new THREE.ConeGeometry(3, 8, lod === 0 ? 8 : 5).translate(0, 7, 0);
  const trunk = new THREE.CylinderGeometry(0.3, 0.4, 3, 5).translate(0, 1.5, 0);
  const parts = [crown, trunk].map((g) => g.toNonIndexed());
  const pos: number[] = [], col: number[] = [], sway: number[] = [];
  parts.forEach((g, k) => {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      if (k === 0) col.push(0.25, 0.42, 0.18); else col.push(0.42, 0.33, 0.24);
      sway.push(k === 0 ? 0.5 : 0);
    }
    g.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  out.computeVertexNormals();
  out.computeBoundingSphere();
  return out;
}

/** Per-instance colour from a 0..1 tint. */
export function amazonColour(kind: string, t: number, out: THREE.Color): void {
  void kind;
  out.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
}
