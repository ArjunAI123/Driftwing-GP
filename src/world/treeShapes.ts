// Shared shape helpers for scenery: lumpy foliage blobs, bent trunks, and assemble(), which merges
// parts into one geometry with vertex colours, a sway weight and soft canopy normals. Every city's
// trees are built from these (src/cities/<id>/art.ts).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const C = (hex: string) => new THREE.Color(hex);

/** Deterministic displacement keyed on position, so shared corners never crack apart. */
export function posHash(x: number, y: number, z: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

export interface Part { geo: THREE.BufferGeometry; colour: THREE.Color; sway: number; shade?: [number, number] }

/** A lumpy foliage blob: an icosphere pushed in and out, coloured darker underneath. */
export function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (posHash(x, y, z) - 0.5) * lump;
    p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  return g;
}

export function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, 3, true);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h;
    const b = t * t * bend;
    p.setX(i, p.getX(i) + lean[0] * t * h + b);
    p.setZ(i, p.getZ(i) + lean[1] * t * h);
  }
  return g;
}

/**
 * Merge parts into one geometry with vertex colours, a sway weight and soft normals:
 * every foliage vertex's normal points away from the centre of all the foliage.
 */
export function assemble(parts: Part[], canopyCentre: THREE.Vector3 | null): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = maxY > minY ? (y - minY) / (maxY - minY) : 1;
      const [lo, hi] = part.shade ?? [1, 1];
      const k = lo + (hi - lo) * t;
      const jit = 0.9 + posHash(p.getX(i), y, p.getZ(i)) * 0.2;
      col[i * 3] = part.colour.r * k * jit; col[i * 3 + 1] = part.colour.g * k * jit; col[i * 3 + 2] = part.colour.b * k * jit;
      sway[i] = part.sway;
      if (part.sway > 0 && canopyCentre) {
        v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(canopyCentre);
        v.y *= 1.6; // flatter canopies still light from above
        v.normalize();
        // keep a little of the facet normal so the canopy has some texture
        v.multiplyScalar(0.8).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.2)).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    geos.push(g);
  }
  const merged = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

