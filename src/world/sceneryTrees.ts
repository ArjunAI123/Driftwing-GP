// Scenery drawn tree by tree (a city's kit opts in with `SceneryKit.perTree`): instead of one
// instanced mesh per kind per cell, each kind has one detailed and one simple instanced mesh (and
// one simple mesh for the far band), refilled every frame with just the trees in the camera's view,
// each at its own level of detail. A dense forest then costs a dozen draw calls, and a tree's swap
// distance is its own, not its cell's nearest tree's. Used by buildScenery (scenery.ts); cities
// without the flag never reach this file.

import * as THREE from 'three';
import type { SceneryItem } from './sceneryLayout';
import type { SceneryBuild } from './scenery';
import type { SceneryKit } from '../cities/types';
import type { CityArt } from '../cities/artTypes';

/** copy n floats without making a subarray view (no per-frame allocation) */
function copyN(dst: Float32Array, at: number, src: Float32Array, from: number, n: number) {
  for (let j = 0; j < n; j++) dst[at + j] = src[from + j];
}

/** The base's switch to the simple trees, as a share of the scenery distance (scenery.ts). */
const SIMPLE_FROM = 0.6;
const RACE_TAN = Math.tan(Math.PI / 6), RACE_FRAME = 1080;
/** Metres past a tree's switch before it turns simple, so one hovering at the line never flickers. */
const HYSTERESIS = 6;
/** Metres the shadow casters reach past the shadow box, so their set is rebuilt every few frames. */
const SHADOW_REACH = 12;
/** Near trees further than this are not drawn, whatever the scenery distance (scenery.ts's 900). */
const NEAR_LIMIT = 900;

/** One kind's trees: their matrices, colours and bounding spheres, and the meshes drawing them. */
interface KindSet {
  kind: string;
  far: boolean;
  n: number;
  mats: Float32Array;
  cols: Float32Array;
  /** x, y, z, r of each tree's bounding sphere (the detailed shape's) */
  spheres: Float32Array;
  simpleNow: Uint8Array;
  /** near: [detailed, simple]; far: [simple] */
  meshes: THREE.InstancedMesh[];
  /** this kind's switch as a share of the scenery distance */
  share: number;
  caster: number;
}

export function buildTreeScenery(items: SceneryItem[], material: THREE.MeshStandardMaterial, shadows: boolean, kit: SceneryKit,
  art: CityArt, geos: Map<string, THREE.BufferGeometry>, layer: number): SceneryBuild {
  const group = new THREE.Group();
  group.name = 'scenery';
  const casters = shadows ? (kit.casters ?? kit.kinds).filter((k) => kit.kinds.includes(k) && !kit.shadowless.includes(k)) : [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), c3 = new THREE.Vector3();
  const sets: KindSet[] = [];
  for (const far of [false, true]) for (const kind of kit.kinds) {
    const mine = items.filter((it) => it.kind === kind && it.far === far);
    if (!mine.length) continue;
    const n = mine.length;
    const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3), spheres = new Float32Array(n * 4);
    const ts = geos.get(`${kind}0`)!.boundingSphere!;
    mine.forEach((it, i) => {
      q.setFromAxisAngle(up, it.rot);
      m.compose(pos.set(it.x, it.y, it.z), q, scl.set(it.scale, it.scale * it.stretch, it.scale));
      m.toArray(mats, i * 16);
      c3.copy(ts.center).applyMatrix4(m);
      spheres[i * 4] = c3.x; spheres[i * 4 + 1] = c3.y; spheres[i * 4 + 2] = c3.z; spheres[i * 4 + 3] = ts.radius * m.getMaxScaleOnAxis();
      const t = it.tint;
      if (art.sceneryColour) art.sceneryColour(kind, t, col);
      else col.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
      col.toArray(cols, i * 3);
    });
    const meshes = (far ? [1] : [0, 1]).map((lod) => {
      const mesh = new THREE.InstancedMesh(geos.get(`${kind}${lod}`)!, material, n);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      mesh.frustumCulled = false; // it only ever holds trees in view
      mesh.receiveShadow = !far;
      mesh.name = `${kind}-${far ? 'far' : 'near'}${lod ? '~1' : ''}`;
      group.add(mesh);
      return mesh;
    });
    const lodAt = kit.lodAt?.[kind];
    sets.push({
      kind, far, n, mats, cols, spheres, simpleNow: new Uint8Array(n), meshes,
      share: lodAt === undefined ? SIMPLE_FROM : Math.min(SIMPLE_FROM, lodAt / 650),
      caster: far ? -1 : casters.indexOf(kind),
    });
  }

  // the shadow sets: the casters in reach of the sun's shadow box, detailed near the focus and
  // simple past the kit's shadow LOD distance
  const lodBeyond = kit.shadowLodBeyond ?? Infinity;
  const shadowSets = casters.map((kind) => {
    const n = sets.find((s) => s.kind === kind && !s.far)?.n ?? 0;
    return [0, 1].map((lod) => {
      const set = new THREE.InstancedMesh(geos.get(`${kind}${lod}`)!, material, Math.max(1, n));
      set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      set.count = 0;
      set.visible = false;
      set.frustumCulled = false;
      set.castShadow = true;
      set.layers.set(layer);
      set.name = `shadow-${kind}${lod ? '~1' : ''}`;
      group.add(set);
      return set;
    });
  });

  let built = false;
  const eye0 = new THREE.Vector3(), ax0 = new THREE.Vector3(), ay0 = new THREE.Vector3(), az0 = new THREE.Vector3();
  const lo = new THREE.Vector3(), hi = new THREE.Vector3(), focus = new THREE.Vector3();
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
  const fill = (set: THREE.InstancedMesh, n: number) => {
    set.count = n;
    set.visible = n > 0;
    if (!n) return;
    set.instanceMatrix.clearUpdateRanges();
    set.instanceMatrix.addUpdateRange(0, n * 16);
    set.instanceMatrix.needsUpdate = true;
  };

  function updateShadows(sun: THREE.DirectionalLight | undefined) {
    if (!sun?.castShadow) {
      built = false;
      for (const pair of shadowSets) for (const set of pair) set.visible = false;
      return;
    }
    const cam = sun.shadow.camera;
    sun.updateWorldMatrix(true, false);
    sun.target.updateWorldMatrix(true, false);
    eye.setFromMatrixPosition(sun.matrixWorld);
    look.setFromMatrixPosition(sun.target.matrixWorld);
    basis.lookAt(eye, look, cam.up).extractBasis(ax, ay, az);
    const dx = (cam.right - cam.left) / (2 * cam.zoom), dy = (cam.top - cam.bottom) / (2 * cam.zoom);
    const mx = (cam.right + cam.left) / 2, my = (cam.top + cam.bottom) / 2;
    let keep = built;
    for (let k = 0; keep && k < 8; k++) {
      w.copy(eye).addScaledVector(ax, k & 1 ? mx + dx : mx - dx).addScaledVector(ay, k & 2 ? my + dy : my - dy).addScaledVector(az, k & 4 ? -cam.far : -cam.near);
      keep = inReach(w.x, w.y, w.z, 0);
    }
    if (keep) return;
    built = true;
    eye0.copy(eye); ax0.copy(ax); ay0.copy(ay); az0.copy(az); focus.copy(look);
    lo.set(mx - dx - SHADOW_REACH, my - dy - SHADOW_REACH, cam.near - SHADOW_REACH);
    hi.set(mx + dx + SHADOW_REACH, my + dy + SHADOW_REACH, cam.far + SHADOW_REACH);
    const lod2 = lodBeyond * lodBeyond;
    for (const s of sets) {
      if (s.caster < 0) continue;
      const [near, far] = shadowSets[s.caster];
      const dn = near.instanceMatrix.array as Float32Array, df = far.instanceMatrix.array as Float32Array;
      let a = 0, b = 0;
      for (let i = 0; i < s.n; i++) {
        const sp = s.spheres;
        if (!inReach(sp[i * 4], sp[i * 4 + 1], sp[i * 4 + 2], sp[i * 4 + 3])) continue;
        const fx = s.mats[i * 16 + 12] - focus.x, fz = s.mats[i * 16 + 14] - focus.z;
        if (fx * fx + fz * fz > lod2) { copyN(df, b * 16, s.mats, i * 16, 16); b++; }
        else { copyN(dn, a * 16, s.mats, i * 16, 16); a++; }
      }
      fill(near, a);
      fill(far, b);
    }
  }

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
  const counts = [0, 0];
  return {
    group,
    update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight = RACE_FRAME) {
      const cp = camera.position;
      const lens = camera as THREE.PerspectiveCamera;
      const zoom = lens.isPerspectiveCamera ? (RACE_TAN * lens.zoom) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) : 1;
      const mag = Math.max(1, (zoom * frameHeight) / RACE_FRAME);
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const planes = frustum.planes;
      for (const s of sets) {
        const lim = s.far ? maxDist : Math.min(maxDist, NEAR_LIMIT);
        const at = maxDist * s.share * mag, lag = HYSTERESIS * mag;
        const sp = s.spheres;
        counts[0] = 0; counts[1] = 0;
        for (let i = 0; i < s.n; i++) {
          const x = sp[i * 4], y = sp[i * 4 + 1], z = sp[i * 4 + 2], r = sp[i * 4 + 3];
          const ddx = x - cp.x, ddz = z - cp.z;
          if (ddx * ddx + ddz * ddz > (lim + r) * (lim + r)) continue;
          let inView = true;
          for (let k = 0; k < 6; k++) {
            const p = planes[k];
            if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) { inView = false; break; }
          }
          if (!inView) continue;
          let lod = 1;
          if (!s.far) {
            const gap = Math.sqrt(ddx * ddx + (y - cp.y) ** 2 + ddz * ddz) - r;
            const simple = gap > at + (s.simpleNow[i] ? 0 : lag);
            s.simpleNow[i] = simple ? 1 : 0;
            lod = simple ? 1 : 0;
          }
          const mesh = s.meshes[s.far ? 0 : lod], k = counts[s.far ? 0 : lod]++;
          copyN(mesh.instanceMatrix.array as Float32Array, k * 16, s.mats, i * 16, 16);
          copyN(mesh.instanceColor!.array as Float32Array, k * 3, s.cols, i * 3, 3);
        }
        for (let j = 0; j < s.meshes.length; j++) {
          const mesh = s.meshes[j];
          fill(mesh, counts[j]);
          if (!counts[j]) continue;
          mesh.instanceColor!.clearUpdateRanges();
          mesh.instanceColor!.addUpdateRange(0, counts[j] * 3);
          mesh.instanceColor!.needsUpdate = true;
        }
      }
      if (shadowSets.length) updateShadows(sun);
    },
    dispose() {
      group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); });
      geos.forEach((g) => g.dispose());
      group.clear();
    },
  };
}
