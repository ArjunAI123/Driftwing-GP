// The atlas (CITY.md 3.1): a 1024 x 1024 luminance texture of 16 x 16 cells, 64 px each with 4 px
// gutters (56 px drawn), mean 0.5, painted at load. Freeze stub: a 1 x 1 DataTexture at 0.5
// everywhere (also what Node and the tests always get), so a cell leaves the vertex colour unchanged.
// P2 paints the real cells (patterns only, never lettering).

import * as THREE from 'three';

export const ATLAS = { size: 1024, cells: 16, cell: 64, gutter: 4 } as const;

let shared: THREE.Texture | null = null;

/** The one atlas texture, made on first use and shared. */
export function atlasTexture(): THREE.Texture {
  if (!shared) {
    const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    shared = t;
  }
  return shared;
}
