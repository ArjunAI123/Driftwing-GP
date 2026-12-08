// Rome's street furniture (P5; CITY.md 7.2, LANDMARKS 5.3): buildProps. Every kind Rome's extras
// draw (checkProps.ts EXTRA_KINDS: the landmarks' check circles, the arches, the palazzi) is
// skipped; the lamp posts, nasoni and bollards are merged into 400 m tiles, one mesh per tile,
// each shown within a preset's distance of the camera (a THREE.LOD per tile, so about 2 tiles are
// in view). Shadowless on Low and Medium, with shadows on High and Ultra. The lamps' panes glow at
// night through update(time, lights). Umbrellas and scooters are Tier 1b: not drawn yet.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { QualityPreset } from '../../../render/quality';
import { EXTRA_KINDS } from '../checkProps';
import { ROME_LAMP } from '../sky';
import { Kit, boxFaces, cone, cyl, kitGeometry, sphere } from './geo';

export const TILE = 400;
/** the tile grid's origin (m): set so the camera spots of CITY.md 12.2 sit inside a tile, not on a corner */
export const TILE_ORIGIN: [number, number] = [50, 250];
/** how far from a tile's centre the camera may be for the tile to show, by preset (on Medium the
 *  furniture then shows 140 m out at least, and 1.6 tiles are in view on average, 3 at most) */
export const TILE_SHOW: Record<string, number> = { low: 380, medium: 420, high: 560, ultra: 640 };

// ---------- the shapes (base at y 0, front +z) ----------

/** cast-iron lamp post, 5 m: plinth, base, fluted post, four-paned lantern (lit), roof, finial */
function lamppost(): Kit {
  const k = new Kit('lamppost');
  k.add(boxFaces(0.5, 0.3, 0.5, '+x-x+y+z-z'), 'iron');
  k.add(cyl(0.16, 0.26, 0.7, 6, 0, 0.3, 0, true), 'iron');
  k.add(cyl(0.07, 0.1, 3.4, 6, 0, 1.0, 0, true), 'iron');
  k.add(boxFaces(0.62, 0.08, 0.62, '+x-x+y-y+z-z', 0, 4.4, 0), 'iron');
  k.add(boxFaces(0.5, 0.6, 0.5, '+x-x+z-z', 0, 4.48, 0), 'lamp', '#ffffff', 1);
  k.add(cone(0.44, 0.34, 4, 0, 5.08, 0).rotateY(Math.PI / 4), 'iron');
  k.add(cyl(0.02, 0.05, 0.18, 4, 0, 5.4, 0, true), 'iron');
  return k;
}
/** the nasone: an iron-green drum with a domed top, its curved spout, the thin stream and the grate */
function nasone(): Kit {
  const k = new Kit('nasone');
  k.add(cyl(0.22, 0.24, 1.0, 8, 0, 0, 0, true), 'ironGreen');
  k.add(sphere(0.22, 8, 2, 0, 1.0, 0, 0, Math.PI * 2, 0, Math.PI / 2), 'ironGreen');
  // the "nose": three short bent segments out of the front
  k.add(boxFaces(0.07, 0.07, 0.16, '+x-x+y-y', 0, 0.86, 0.28), 'ironGreen');
  k.add(boxFaces(0.07, 0.07, 0.12, '+x-x+y-y', 0, 0.82, 0.38).rotateX(0.5), 'ironGreen');
  k.add(boxFaces(0.07, 0.1, 0.07, '+x-x+z-z', 0, 0.7, 0.42), 'ironGreen');
  k.add(boxFaces(0.03, 0.66, 0.03, '+x-x+z-z', 0, 0.04, 0.43), 'water');
  k.add(boxFaces(0.5, 0.02, 0.4, '+y', 0, 0, 0.36), 'iron');
  return k;
}
/** the travertine paracarro: a truncated cone with a rounded top */
function bollard(): Kit {
  const k = new Kit('bollard');
  k.add(cyl(0.15, 0.21, 0.66, 6, 0, 0, 0, true), 'white', '#E8DCC4');
  k.add(sphere(0.15, 6, 2, 0, 0.66, 0, 0, Math.PI * 2, 0, Math.PI / 2), 'white', '#E8DCC4');
  return k;
}

const SHAPES: Record<string, () => Kit> = { 'rome-lamppost': lamppost, 'rome-nasone': nasone, 'rome-bollard': bollard };
export const DRAWN_KINDS = Object.keys(SHAPES);

interface Shape { pos: Float32Array; nor: Float32Array; col: Float32Array; glow: Float32Array; n: number }
let cache: Record<string, Shape> | null = null;
function shapes(): Record<string, Shape> {
  if (cache) return cache;
  cache = {};
  for (const [kind, make] of Object.entries(SHAPES)) {
    const g = kitGeometry(make())!;
    cache[kind] = {
      pos: g.getAttribute('position').array as Float32Array, nor: g.getAttribute('normal').array as Float32Array,
      col: g.getAttribute('color').array as Float32Array, glow: g.getAttribute('aGlow').array as Float32Array,
      n: g.getAttribute('position').count,
    };
  }
  return cache;
}
/** Triangles per kind (the budget: nasone 80, lamp post 70, bollard 30). */
export function propTris(): Record<string, number> {
  return Object.fromEntries(Object.entries(shapes()).map(([k, s]) => [k, s.n / 3]));
}

/** The furniture build, with what the checks read. */
export interface RomePropsBuild extends PropsBuild {
  /** one LOD per tile: level 0 the tile's mesh, level 1 nothing */
  tiles: THREE.LOD[];
  meshes: THREE.Mesh[];
}

export function buildRomeProps(items: PropItem[], shadows: boolean, preset: QualityPreset | null): RomePropsBuild {
  const group = new THREE.Group();
  group.name = 'rome-props';
  const name = preset?.name ?? 'medium';
  const castable = name === 'high' || name === 'ultra';
  const show = TILE_SHOW[name] ?? TILE_SHOW.medium;
  const lit = { value: 0 };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 });
  material.name = 'romeProps';
  const lamp = new THREE.Color(ROME_LAMP);
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = lit;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLit;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  // the lantern panes: a faint warmth by day, the lamp's light at night
  totalEmissiveRadiance += vec3(${lamp.r.toFixed(4)}, ${lamp.g.toFixed(4)}, ${lamp.b.toFixed(4)}) * vGlow * (0.08 + 2.4 * uLit);`);
  };
  material.customProgramCacheKey = () => 'romeProps';

  const skip = new Set(EXTRA_KINDS);
  const S = shapes();
  const tilesOf = new Map<string, PropItem[]>();
  for (const it of items) {
    if (skip.has(it.kind) || !S[it.kind]) continue;
    const key = `${Math.floor((it.x - TILE_ORIGIN[0]) / TILE)},${Math.floor((it.z - TILE_ORIGIN[1]) / TILE)}`;
    let l = tilesOf.get(key);
    if (!l) tilesOf.set(key, (l = []));
    l.push(it);
  }
  const tiles: THREE.LOD[] = [];
  const meshes: THREE.Mesh[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  for (const [key, list] of tilesOf) {
    const [tx, tz] = key.split(',').map(Number);
    const cx = TILE_ORIGIN[0] + (tx + 0.5) * TILE, cz = TILE_ORIGIN[1] + (tz + 0.5) * TILE;
    const cy = list.reduce((a, it) => a + it.y, 0) / list.length;
    let count = 0;
    for (const it of list) count += S[it.kind].n;
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), glow = new Float32Array(count);
    let o = 0;
    for (const it of list) {
      const s = S[it.kind];
      q.setFromAxisAngle(up, it.rot);
      m.compose(at.set(it.x - cx, it.y - cy, it.z - cz), q, one);
      for (let i = 0; i < s.n; i++) {
        v.fromArray(s.pos, i * 3).applyMatrix4(m).toArray(pos, (o + i) * 3);
        v.fromArray(s.nor, i * 3).applyQuaternion(q).toArray(nor, (o + i) * 3);
      }
      col.set(s.col, o * 3);
      glow.set(s.glow, o);
      o += s.n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.name = `rome-props-${key}`;
    mesh.castShadow = shadows && castable;
    mesh.receiveShadow = true;
    const lod = new THREE.LOD();
    lod.name = `rome-props-tile-${key}`;
    lod.position.set(cx, cy, cz);
    lod.addLevel(mesh, 0);
    lod.addLevel(new THREE.Object3D(), show);
    group.add(lod);
    tiles.push(lod);
    meshes.push(mesh);
  }
  group.updateMatrixWorld(true);
  return {
    group, tiles, meshes,
    update(_time, lights) { lit.value = lights; },
    setShadows(on) { for (const mesh of meshes) mesh.castShadow = on && castable; },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
      material.dispose();
      group.clear();
    },
  };
}
