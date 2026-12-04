// Scenery meshes: low-poly stone pines, cypresses, olive trees, forest pines, scrub and
// boulders, drawn as instanced meshes in cells so the camera and shadow frusta cull them.
// Canopies use soft "cluster" normals and a little light shining through them from behind,
// so they read as foliage rather than piles of balls. Placement lives in sceneryLayout.ts.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/rng';
import { worldUniforms } from './terrainMesh';
import { SCENERY_KINDS, type SceneryItem, type SceneryKind } from './sceneryLayout';

const C = (hex: string) => new THREE.Color(hex);

/** Deterministic displacement keyed on position, so shared corners never crack apart. */
function posHash(x: number, y: number, z: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

interface Part { geo: THREE.BufferGeometry; colour: THREE.Color; sway: number; shade?: [number, number] }

/** A lumpy foliage blob: an icosphere pushed in and out, coloured darker underneath. */
function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (posHash(x, y, z) - 0.5) * lump;
    p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  return g;
}

function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0): THREE.BufferGeometry {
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
function assemble(parts: Part[], canopyCentre: THREE.Vector3 | null): THREE.BufferGeometry {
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

const BARK = C('#5b4a3a'), BARK_PINE = C('#6a5240'), BARK_OLIVE = C('#6b6252');

function stonePine(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 9.5;
  parts.push({ geo: trunk(H, 0.34, 0.2, lod ? 5 : 7, [0.06, 0.02], 0.5), colour: BARK_PINE, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    for (const a of [0.6, 2.7, 4.6]) {
      const b = new THREE.CylinderGeometry(0.08, 0.13, 3.2, 5, 1, true);
      b.translate(0, 1.6, 0);
      b.rotateZ(0.9);
      b.rotateY(a);
      b.translate(0.55, H - 1.6, 0.1);
      parts.push({ geo: b, colour: BARK_PINE, sway: 0, shade: [0.8, 1] });
    }
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0.4, H + 0.9, 0, 4.5]]
    : [[0.3, H + 1.0, 0.1, 3.3], [2.4, H + 0.5, 0.9, 2.3], [-1.9, H + 0.6, -0.8, 2.4], [0.5, H + 0.4, -2.3, 2.1], [-0.4, H + 0.5, 2.3, 2.1]];
  for (const [x, y, z, r] of clusters) {
    const geo = blob(lod ? 0 : 1, [r * 1.05, r * 0.42, r], [x + 0.4, y, z], lod ? 0.15 : 0.32);
    parts.push({ geo, colour: C('#3d5a2c').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.04), sway: 1, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0.6, H + 0.2, 0));
}

function cypress(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(1.2, 0.18, 0.15, 5, [0, 0]), colour: BARK, sway: 0 });
  const prof: THREE.Vector2[] = [];
  const steps = lod ? 5 : 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = 0.95 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92 + 0.12), 0.8) * (1 - t * 0.35) + 0.02;
    prof.push(new THREE.Vector2(Math.max(0.02, r), 0.6 + t * 10.5));
  }
  const g = new THREE.LatheGeometry(prof, lod ? 6 : 9);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (posHash(Math.round(p.getX(i) * 50), p.getY(i), Math.round(p.getZ(i) * 50)) - 0.5) * 0.25;
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  parts.push({ geo: g, colour: C('#2c4325'), sway: 0.6, shade: [0.55, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 5.5, 0));
}

function olive(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.2, 0.32, 0.2, lod ? 5 : 7, [0.12, -0.05], -0.3), colour: BARK_OLIVE, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    const b = trunk(1.6, 0.16, 0.1, 5, [-0.45, 0.2]);
    b.translate(0.15, 1.9, -0.05);
    parts.push({ geo: b, colour: BARK_OLIVE, sway: 0 });
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0, 3.6, 0, 2.6]]
    : [[0.2, 3.9, 0.2, 1.9], [-1.3, 3.4, -0.4, 1.5], [1.3, 3.3, -0.8, 1.4], [-0.2, 3.1, 1.4, 1.45]];
  for (const [x, y, z, r] of clusters) {
    parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.7, r], [x, y, z], lod ? 0.2 : 0.4), colour: C('#6f7d55').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.05), sway: 1, shade: [0.5, 1.08] });
  }
  return assemble(parts, new THREE.Vector3(0, 3.3, 0));
}

function conifer(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.5, 0.25, 0.18, 5, [0, 0]), colour: BARK, sway: 0 });
  const tiers = lod ? 2 : 4;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const r = 2.3 * (1 - t * 0.7);
    const h = (lod ? 5.5 : 3.6) * (1 - t * 0.3);
    const cone = new THREE.ConeGeometry(r, h, lod ? 6 : 8, 1, true);
    cone.translate(0, 2 + t * 8.5 + h / 2, 0);
    parts.push({ geo: cone, colour: C('#2a4026'), sway: 0.7, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 6, 0));
}

function bush(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng();
    const r = 0.75 + rng() * 0.35;
    const d = k === 0 ? 0 : 0.55;
    parts.push({ geo: blob(0, [r, r * 0.75, r], [Math.cos(a) * d, r * 0.55, Math.sin(a) * d], 0.3), colour: C(k % 2 ? '#56663a' : '#44592f'), sway: 0.35, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.3, 0));
}

function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.42;
    p.setXYZ(i, x * k * 1.25, Math.max(-0.4, y * k * 0.72) + 0.3, z * k);
  }
  return assemble([{ geo: g, colour: C('#b2a894'), sway: 0, shade: [0.62, 1.05] }], null);
}

function kindGeometry(kind: SceneryKind, lod: number) {
  const rng = mulberry32(kind.length * 97 + lod * 13);
  switch (kind) {
    case 'pine': return stonePine(lod, rng);
    case 'cypress': return cypress(lod);
    case 'olive': return olive(lod, rng);
    case 'conifer': return conifer(lod);
    case 'bush': return bush(lod, rng);
    case 'rock': return rock(lod);
  }
}

/** One material for all scenery: sway in the wind and light through the leaves. */
export function createSceneryMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;\nvarying float vSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vSway = aSway;
  if (aSway > 0.0) {
  #ifdef USE_INSTANCING
    vec3 dwIP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #else
    vec3 dwIP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #endif
    float ph = dot(dwIP.xz, vec2(0.37, 0.21));
    float w = sin(uTime * 1.1 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7) * 0.25;
    float k = aSway * transformed.y * transformed.y * 0.0016;
    transformed.x += w * k;
    transformed.z += w * k * 0.6;
  }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSway;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  #ifdef USE_FOG
  // sunlight through the leaves when looking towards the sun
  if (vSway > 0.0) {
    vec3 dwV = normalize(vFogDir);
    float back = pow(max(dot(dwV, dwSunView.xyz), 0.0), 3.0);
    vec3 sunV = normalize((viewMatrix * vec4(dwSunView.xyz, 0.0)).xyz);
    float shaded = 1.0 - max(dot(normal, sunV), 0.0);
    totalEmissiveRadiance += diffuseColor.rgb * dwSunGlow * back * (0.4 + 0.6 * shaded) * 4.0 * vSway;
  }
  #endif`);
  };
  return mat;
}

export interface SceneryBuild {
  group: THREE.Group;
  /** show cells within `maxDist` of the camera (fog hides the rest) */
  update(camera: THREE.Camera, maxDist: number): void;
  dispose(): void;
}

interface Cell { meshes: THREE.InstancedMesh[]; cx: number; cz: number; r: number; far: boolean }

export function buildScenery(items: SceneryItem[], material: THREE.MeshStandardMaterial, shadows: boolean): SceneryBuild {
  const group = new THREE.Group();
  group.name = 'scenery';
  const geos = new Map<string, THREE.BufferGeometry>();
  for (const k of SCENERY_KINDS) for (const lod of [0, 1]) geos.set(`${k}${lod}`, kindGeometry(k, lod));
  // bucket into cells: small near the road (good culling, shadows), large further out
  const buckets = new Map<string, SceneryItem[]>();
  for (const it of items) {
    const size = it.far ? 400 : 160;
    const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = []));
    b.push(it);
  }
  const cells: Cell[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (const [key, list] of buckets) {
    const far = key[0] === 'f';
    const cell: Cell = { meshes: [], cx: 0, cz: 0, r: 0, far };
    for (const it of list) { cell.cx += it.x; cell.cz += it.z; }
    cell.cx /= list.length; cell.cz /= list.length;
    for (const it of list) cell.r = Math.max(cell.r, Math.hypot(it.x - cell.cx, it.z - cell.cz) + it.radius);
    for (const kind of SCENERY_KINDS) {
      const mine = list.filter((it) => it.kind === kind);
      if (!mine.length) continue;
      const mesh = new THREE.InstancedMesh(geos.get(`${kind}${far ? 1 : 0}`)!, material, mine.length);
      mine.forEach((it, i) => {
        q.setFromAxisAngle(up, it.rot);
        pos.set(it.x, it.y, it.z);
        scl.set(it.scale, it.scale * it.stretch, it.scale);
        m.compose(pos, q, scl);
        mesh.setMatrixAt(i, m);
        // per-tree colour: a little lighter, darker, greener or drier
        const t = it.tint;
        col.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = shadows && !far && kind !== 'bush';
      mesh.receiveShadow = !far;
      mesh.name = `${kind}-${key}`;
      cell.meshes.push(mesh);
      group.add(mesh);
    }
    cells.push(cell);
  }
  return {
    group,
    update(camera: THREE.Camera, maxDist: number) {
      const cx = camera.position.x, cz = camera.position.z;
      for (const c of cells) {
        const lim = (c.far ? maxDist : Math.min(maxDist, 900)) + c.r;
        const vis = (c.cx - cx) ** 2 + (c.cz - cz) ** 2 < lim * lim;
        for (const mesh of c.meshes) mesh.visible = vis;
      }
    },
    dispose() {
      for (const c of cells) for (const mesh of c.meshes) mesh.dispose();
      geos.forEach((g) => g.dispose());
      group.clear();
    },
  };
}
