// Venice's scenery shape (CITY.md §10.1, ATMOSPHERE §3.1): one broadleaf tree. Plane, lime, fig and
// poplar differ only by the placer's scale and by `sceneryColour`'s tint. The crown is four lumpy
// blobs on a 7-sided trunk with three branches (392 triangles); the simple one is two blobs on a
// 5-sided trunk (60). Also the cypress the nature module instances (ATMOSPHERE §3.3).

import * as THREE from 'three';
import { mulberry32 } from '../../../../core/rng';
import { C, blob, trunk, assemble, type Part } from '../../../../world/treeShapes';

const BARK = C('#a39a80'), BARK_MOTTLE = C('#7d7563');
const CANOPY = '#56703a';

/** The broadleaf at scale 1: about 10 m tall, its crown 3 m in radius. */
function broadleaf(lod: number): THREE.BufferGeometry {
  const rng = mulberry32(431 + lod * 17);
  const parts: Part[] = [];
  if (lod) {
    // 5 sides, 2 segments: 20 triangles
    parts.push({ geo: new THREE.CylinderGeometry(0.2, 0.34, 3.4, 5, 2, true).translate(0, 1.7, 0), colour: BARK, sway: 0, shade: [0.7, 1] });
  } else {
    parts.push({ geo: trunk(3.6, 0.36, 0.22, 7, [0.04, -0.02], 0.2), colour: BARK, sway: 0, shade: [0.7, 1] });
    for (const a of [0.6, 2.7, 4.6]) {
      const b = new THREE.CylinderGeometry(0.08, 0.14, 2.6, 5, 1, true).translate(0, 1.3, 0);
      b.rotateZ(0.7);
      b.rotateY(a);
      b.translate(0, 3.1, 0);
      parts.push({ geo: b, colour: BARK_MOTTLE, sway: 0, shade: [0.8, 1] });
    }
  }
  // [x, y, z, radius]: a broad, slightly flat-topped crown
  const crown: [number, number, number, number][] = lod
    ? [[0, 6.9, 0, 3.0], [0.4, 5.2, -0.3, 2.6]]
    : [[0, 7.4, 0, 2.5], [-1.6, 6.0, 0.8, 2.1], [1.5, 6.1, -0.7, 2.1], [0.2, 5.4, 1.6, 1.9]];
  crown.forEach(([x, y, z, r]) => {
    const tone = C(CANOPY).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.04);
    parts.push({ geo: blob(lod ? 0 : 1, [r * 1.08, r * 0.82, r], [x, y, z], lod ? 0.2 : 0.32), colour: tone, sway: 1, shade: [0.45, 1.08] });
  });
  return assemble(parts, new THREE.Vector3(0, 6.4, 0));
}

/** A scenery kind's shape at scale 1, at a level of detail (0 is the nearest). Venice has one kind. */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  void kind;
  return broadleaf(lod ? 1 : 0);
}

/** Linear multipliers of the shape's own canopy green: [r, g, b]. */
const PLANE: [number, number, number] = [1.06, 1.06, 0.94], LIME: [number, number, number] = [0.84, 0.9, 0.86];
const DRY: [number, number, number] = [1.2, 0.98, 0.7], FIG: [number, number, number] = [0.74, 0.84, 0.76];
const POPLAR: [number, number, number] = [1.04, 1.12, 1.02];

/** Per-tree colour from a 0..1 tint (ATMOSPHERE §3.1): planes pale and fresh (0–0.55), limes and
 *  horse chestnuts darker (0.55–0.8, a few browning at the edges), figs deep green (0.8–0.92),
 *  poplars silvery (0.92–1). It multiplies the shape's own colours, so it sits about white. */
export function sceneryColour(kind: string, t: number, out: THREE.Color): THREE.Color {
  void kind;
  const j = (t * 7.3) % 1;
  const c = t < 0.55 ? PLANE : t < 0.8 ? (j < 0.15 ? DRY : LIME) : t < 0.92 ? FIG : POPLAR;
  const k = 0.92 + j * 0.16;
  return out.setRGB(c[0] * k, c[1] * k, c[2] * k);
}

// ---- the cypress (ATMOSPHERE §3.3) ----

/** A cypress 1 m tall (scale it by its height): a slim flame on a short trunk, as plain positions
 *  and normals. lod 0 is a 9 x 9 lathe (about 160 triangles with the trunk), lod 1 a 5 x 6 one. */
export function cypressShape(lod: 0 | 1): { crown: THREE.BufferGeometry; trunk: THREE.BufferGeometry } {
  const rows = lod ? 6 : 9, sides = lod ? 5 : 9;
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= rows; k++) {
    const t = k / rows;
    // widest a third of the way up, tapering to a point
    const w = 0.12 * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.15 * t) + (k === 0 ? 0.04 : 0);
    pts.push(new THREE.Vector2(k === rows ? 0 : Math.max(0.004, w), 0.06 + t * 0.94));
  }
  const crown = new THREE.LatheGeometry(pts, sides);
  crown.computeVertexNormals();
  const trunkGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.1, 5, 1, true).translate(0, 0.05, 0);
  return { crown, trunk: trunkGeo };
}
