// Scenery meshes: the city's trees, shrubs and rocks (its art module draws their shapes), drawn as
// instanced meshes in cells so the camera culls them, with simpler trees far off.
// Canopies use soft "cluster" normals and a little light shining through them from behind,
// so they read as foliage rather than piles of balls. Placement lives in sceneryLayout.ts.

import * as THREE from 'three';
import { worldUniforms } from './terrainMesh';
import type { SceneryItem, SceneryKind } from './sceneryLayout';
import { cityOf } from '../cities';
import { cityArt } from '../cities/art';
import { buildTreeScenery } from './sceneryTrees';

/** One kind's shape at scale 1 in a city, at a level of detail (0 is the nearest). */
export function kindGeometry(city: string, kind: SceneryKind, lod: number) {
  return cityArt(city).sceneryGeometry(kind, lod);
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
  /** show cells within `maxDist` of the camera (fog hides the rest), draw far-off near cells with the
   *  simple trees, and give the sun's shadow map only the trees inside its box. `frameHeight` is the
   *  height in pixels the frame is drawn at. */
  update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight?: number): void;
  dispose(): void;
}

/** The layer of the shadow-casting copies: only the sun's shadow camera draws it (world.ts). */
export const SCENERY_SHADOW_LAYER = 7;
/** A near cell draws the simple trees once its nearest tree is this share of the scenery distance
 *  away (390 m on Medium) in the race camera's view, where the swap moves a tree's outline by 2-3 px. */
const SIMPLE_FROM = 0.6;
/** The race camera's view: 60° tall, on a frame up to 1080 px. */
const RACE_TAN = Math.tan(Math.PI / 6), RACE_FRAME = 1080;
/** Metres past that before a cell turns simple, so one hovering at the line never flickers. */
const SIMPLE_HYSTERESIS = 8;
/** Metres the shadow casters reach past the shadow box, so their set is rebuilt every few frames. */
const SHADOW_REACH = 12;

/** One kind in one near cell: the detailed trees up close, the simple ones far away. Both draw the
 *  same instances from the same matrix and colour buffers. */
interface Pair {
  detailed: THREE.InstancedMesh;
  simple: THREE.InstancedMesh;
  isSimple: boolean;
  /** shadow casters: the shadow set they go in (-1: none) and each tree's bounding sphere (x, y, z, r) */
  caster: number;
  spheres: Float32Array | null;
  /** the kit's own switch for this kind as a share of the scenery distance (lodAt / 650), if any */
  lodShare?: number;
}
/** Far cells hold simple meshes only; near cells hold pairs. */
interface Cell { meshes: THREE.InstancedMesh[]; pairs: Pair[]; cx: number; cz: number; r: number; far: boolean; vis: boolean }

export function buildScenery(items: SceneryItem[], material: THREE.MeshStandardMaterial, shadows: boolean, city: string): SceneryBuild {
  const group = new THREE.Group();
  group.name = 'scenery';
  const geos = new Map<string, THREE.BufferGeometry>();
  const kit = cityOf(city).kit.scenery, art = cityArt(city);
  const SCENERY_KINDS = kit.kinds;
  for (const k of SCENERY_KINDS) for (const lod of [0, 1]) geos.set(`${k}${lod}`, kindGeometry(city, k, lod));
  const casters: SceneryKind[] = shadows ? (kit.casters ?? SCENERY_KINDS).filter((k) => SCENERY_KINDS.includes(k) && !kit.shadowless.includes(k)) : [];
  const casterCount = casters.map(() => 0);
  // a kit may draw its scenery tree by tree instead (sceneryTrees.ts)
  if (kit.perTree) return buildTreeScenery(items, material, shadows, kit, art, geos, SCENERY_SHADOW_LAYER);
  // bucket into cells: small near the road (good culling), large further out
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
  const up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), c3 = new THREE.Vector3();
  for (const [key, list] of buckets) {
    const far = key[0] === 'f';
    const cell: Cell = { meshes: [], pairs: [], cx: 0, cz: 0, r: 0, far, vis: false };
    for (const it of list) { cell.cx += it.x; cell.cz += it.z; }
    cell.cx /= list.length; cell.cz /= list.length;
    for (const it of list) cell.r = Math.max(cell.r, Math.hypot(it.x - cell.cx, it.z - cell.cz) + it.radius);
    for (const kind of SCENERY_KINDS) {
      const mine = list.filter((it) => it.kind === kind);
      if (!mine.length) continue;
      const mesh = new THREE.InstancedMesh(geos.get(`${kind}${far ? 1 : 0}`)!, material, mine.length);
      const caster = far ? -1 : casters.indexOf(kind);
      const spheres = caster >= 0 ? new Float32Array(mine.length * 4) : null;
      const ts = geos.get(`${kind}0`)!.boundingSphere!;
      mine.forEach((it, i) => {
        q.setFromAxisAngle(up, it.rot);
        pos.set(it.x, it.y, it.z);
        scl.set(it.scale, it.scale * it.stretch, it.scale);
        m.compose(pos, q, scl);
        mesh.setMatrixAt(i, m);
        if (spheres) {
          c3.copy(ts.center).applyMatrix4(m);
          spheres.set([c3.x, c3.y, c3.z, ts.radius * m.getMaxScaleOnAxis()], i * 4);
        }
        // per-tree colour: a little lighter, darker, greener or drier
        const t = it.tint;
        if (art.sceneryColour) art.sceneryColour(kind, t, col);
        else col.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.receiveShadow = !far;
      mesh.name = `${kind}-${key}`;
      group.add(mesh);
      if (far) { cell.meshes.push(mesh); continue; }
      const simple = new THREE.InstancedMesh(geos.get(`${kind}1`)!, material, 0);
      simple.instanceMatrix = mesh.instanceMatrix;
      simple.instanceColor = mesh.instanceColor;
      simple.count = mesh.count;
      simple.computeBoundingSphere();
      simple.receiveShadow = true;
      simple.visible = false;
      simple.name = `${kind}-${key}~1`;
      group.add(simple);
      if (caster >= 0) casterCount[caster] += mine.length;
      const pair: Pair = { detailed: mesh, simple, isSimple: false, caster, spheres };
      const lodAt = kit.lodAt?.[kind];
      if (lodAt !== undefined) pair.lodShare = lodAt / 650;
      cell.pairs.push(pair);
    }
    cells.push(cell);
  }

  // The cells themselves cast no shadow: a near cell is 160 m across and the shadow box is a 120 m
  // beam a few hundred metres long, so most of the trees it touches would land outside the map.
  // Instead the shadow map draws copies of just the trees in reach of the box, one set per kind,
  // always the detailed trees as before, rebuilt when the box moves out of reach or a cell in reach
  // comes into or goes out of sight.
  const sets = casters.map((kind, k) => {
    const set = new THREE.InstancedMesh(geos.get(`${kind}0`)!, material, casterCount[k]);
    set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    set.count = 0;
    set.visible = false;
    set.frustumCulled = false; // it only ever holds trees in reach of the box
    set.castShadow = true;
    set.layers.set(SCENERY_SHADOW_LAYER);
    set.name = `shadow-${kind}`;
    group.add(set);
    return set;
  });
  // the kit's shadow LOD: far casters go into a second set per kind, of simple trees
  const lodBeyond = kit.shadowLodBeyond;
  const farSets = lodBeyond === undefined ? [] : casters.map((kind, k) => {
    const set = new THREE.InstancedMesh(geos.get(`${kind}1`)!, material, casterCount[k]);
    set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    set.count = 0;
    set.visible = false;
    set.frustumCulled = false;
    set.castShadow = true;
    set.layers.set(SCENERY_SHADOW_LAYER);
    set.name = `shadow-${kind}~1`;
    group.add(set);
    return set;
  });
  // where the set was gathered: the light's position and axes, and the box it reaches (light space)
  let built = false;
  const eye0 = new THREE.Vector3(), ax0 = new THREE.Vector3(), ay0 = new THREE.Vector3(), az0 = new THREE.Vector3();
  const lo = new THREE.Vector3(), hi = new THREE.Vector3();
  const basis = new THREE.Matrix4(), eye = new THREE.Vector3(), look = new THREE.Vector3();
  const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), w = new THREE.Vector3();
  const inReach = (x: number, y: number, z: number, r: number) => {
    const wx = x - eye0.x, wy = y - eye0.y, wz = z - eye0.z;
    const X = wx * ax0.x + wy * ax0.y + wz * ax0.z;
    if (X + r < lo.x || X - r > hi.x) return false;
    const Y = wx * ay0.x + wy * ay0.y + wz * ay0.z;
    if (Y + r < lo.y || Y - r > hi.y) return false;
    const D = -(wx * az0.x + wy * az0.y + wz * az0.z);
    return D + r >= lo.z && D - r <= hi.z;
  };
  const touches = (s: THREE.Sphere) => built && inReach(s.center.x, s.center.y, s.center.z, s.radius);

  const fill = (set: THREE.InstancedMesh, n: number) => {
    set.count = n;
    set.visible = n > 0;
    if (!n) return;
    set.instanceMatrix.clearUpdateRanges();
    set.instanceMatrix.addUpdateRange(0, n * 16);
    set.instanceMatrix.needsUpdate = true;
  };

  function updateShadows(sun: THREE.DirectionalLight | undefined, dirty: boolean) {
    if (!sun?.castShadow) {
      built = false;
      for (const set of sets) set.visible = false;
      for (const set of farSets) set.visible = false;
      return;
    }
    // the box the shadow camera covers this frame: it sits at the light, looking at the target
    const cam = sun.shadow.camera;
    sun.updateWorldMatrix(true, false);
    sun.target.updateWorldMatrix(true, false);
    eye.setFromMatrixPosition(sun.matrixWorld);
    look.setFromMatrixPosition(sun.target.matrixWorld);
    basis.lookAt(eye, look, cam.up).extractBasis(ax, ay, az);
    const dx = (cam.right - cam.left) / (2 * cam.zoom), dy = (cam.top - cam.bottom) / (2 * cam.zoom);
    const mx = (cam.right + cam.left) / 2, my = (cam.top + cam.bottom) / 2;
    let keep = built && !dirty;
    for (let k = 0; keep && k < 8; k++) {
      // every corner of this frame's box must lie in the reach of the set
      w.copy(eye).addScaledVector(ax, k & 1 ? mx + dx : mx - dx).addScaledVector(ay, k & 2 ? my + dy : my - dy).addScaledVector(az, k & 4 ? -cam.far : -cam.near);
      keep = inReach(w.x, w.y, w.z, 0);
    }
    if (keep) return;
    built = true;
    eye0.copy(eye); ax0.copy(ax); ay0.copy(ay); az0.copy(az);
    lo.set(mx - dx - SHADOW_REACH, my - dy - SHADOW_REACH, cam.near - SHADOW_REACH);
    hi.set(mx + dx + SHADOW_REACH, my + dy + SHADOW_REACH, cam.far + SHADOW_REACH);
    const counts = sets.map(() => 0), farCounts = farSets.map(() => 0);
    const lod2 = lodBeyond === undefined ? Infinity : lodBeyond * lodBeyond;
    for (const c of cells) {
      if (!c.vis) continue; // a cell out of sight cast no shadow before either
      for (const p of c.pairs) {
        if (!p.spheres || !touches(p.detailed.boundingSphere!)) continue;
        const src = p.detailed.instanceMatrix.array as Float32Array;
        const dst = sets[p.caster].instanceMatrix.array as Float32Array;
        const s = p.spheres;
        let n = counts[p.caster];
        if (lod2 === Infinity) {
          for (let i = 0; i < p.detailed.count; i++) {
            if (!inReach(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3])) continue;
            dst.set(src.subarray(i * 16, i * 16 + 16), n * 16);
            n++;
          }
        } else {
          // past the kit's shadow LOD distance from the focus, the simple tree casts
          const far = farSets[p.caster].instanceMatrix.array as Float32Array;
          let nf = farCounts[p.caster];
          for (let i = 0; i < p.detailed.count; i++) {
            if (!inReach(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3])) continue;
            const fx = src[i * 16 + 12] - look.x, fz = src[i * 16 + 14] - look.z;
            if (fx * fx + fz * fz > lod2) { far.set(src.subarray(i * 16, i * 16 + 16), nf * 16); nf++; }
            else { dst.set(src.subarray(i * 16, i * 16 + 16), n * 16); n++; }
          }
          farCounts[p.caster] = nf;
        }
        counts[p.caster] = n;
      }
    }
    sets.forEach((set, k) => fill(set, counts[k]));
    farSets.forEach((set, k) => fill(set, farCounts[k]));
  }

  return {
    group,
    update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight = RACE_FRAME) {
      const cp = camera.position;
      // A longer lens or a taller frame than the race camera's (photo mode, replay cameras, big
      // photos) shows far trees bigger: the switch moves out to match, so no tree swaps while it
      // stands taller on screen than at the switch in the race.
      const lens = camera as THREE.PerspectiveCamera;
      const zoom = lens.isPerspectiveCamera ? (RACE_TAN * lens.zoom) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) : 1;
      const mag = Math.max(1, (zoom * frameHeight) / RACE_FRAME);
      const simpleAt = maxDist * SIMPLE_FROM * mag, lag = SIMPLE_HYSTERESIS * mag;
      let dirty = false;
      for (const c of cells) {
        const lim = (c.far ? maxDist : Math.min(maxDist, 900)) + c.r;
        const vis = (c.cx - cp.x) ** 2 + (c.cz - cp.z) ** 2 < lim * lim;
        for (const mesh of c.meshes) mesh.visible = vis;
        for (const p of c.pairs) {
          const s = p.detailed.boundingSphere!;
          // no tree of the pair is nearer the camera than this
          const gap = cp.distanceTo(s.center) - s.radius;
          const at = p.lodShare === undefined ? simpleAt : Math.min(simpleAt, maxDist * p.lodShare * mag);
          const isSimple = gap > at + (p.isSimple ? 0 : lag);
          if (p.spheres && vis !== c.vis && touches(s)) dirty = true;
          p.isSimple = isSimple;
          p.detailed.visible = vis && !isSimple;
          p.simple.visible = vis && isSimple;
        }
        c.vis = vis;
      }
      if (sets.length) updateShadows(sun, dirty);
    },
    dispose() {
      for (const c of cells) {
        for (const mesh of c.meshes) mesh.dispose();
        for (const p of c.pairs) { p.detailed.dispose(); p.simple.dispose(); }
      }
      for (const set of sets) set.dispose();
      for (const set of farSets) set.dispose();
      geos.forEach((g) => g.dispose());
      group.clear();
    },
  };
}
