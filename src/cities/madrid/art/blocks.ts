// The city's building fabric (P4; CITY.md 8.1, LANDMARKS 10.1-10.3): about 3,000 warm-stone
// buildings (ochre, terracotta, cream and brick façades, zinc mansards, tiled and flat roofs) as
// instances of one geometry, one draw per 800 m tile: the detailed building (about 34 triangles
// drawn) near the camera, a plain shell (10) beyond 0.6 x the scenery distance, with 10 %
// hysteresis. Shadows come from the shells on the scenery shadow layer. The 14 churches and the
// Ensanche's corner turrets are one merged mesh. The layout (blocks/layout.ts) is the same for
// both routes and keeps clear of both.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { SCENERY_SHADOW_LAYER } from '../../../world/scenery';
import { createKit } from './core';
import { M_CITY, ensureAtlasA } from './materials';
import { fabricLayout, type Building } from './blocks/layout';
import { buildingGeometry, farGeometry, M_FABRIC, M_FABRIC_DEPTH } from './blocks/mesh';
import { church, turret } from './blocks/churches';

export { fabricLayout, fabricOccupied } from './blocks/layout';

/** Tile size (m) and origin of the fabric's draw tiles. */
export const TILE = 800;
const TX0 = -1200, TZ0 = -2000;

export function tileOf(x: number, z: number) {
  return `${Math.floor((x - TX0) / TILE)},${Math.floor((z - TZ0) / TILE)}`;
}

/** The instanced attributes for a set of buildings. */
function instances(list: Building[]) {
  const n = list.length;
  const mat = new Float32Array(n * 16), size = new Float32Array(n * 4), style = new Float32Array(n * 4);
  const m = new THREE.Matrix4();
  const box = new THREE.Box3(), p = new THREE.Vector3();
  list.forEach((b, i) => {
    m.makeRotationY(b.yaw).setPosition(b.x, b.y, b.z);
    m.toArray(mat, i * 16);
    size.set([b.hw * 2, b.h, b.hd * 2, b.seed], i * 4);
    // the cells (storey x 64 + ground floor), tint (the shader's +-8 % in value and warmth), wall class, roof
    style.set([b.storey * 64 + b.ground, b.tint, b.cls, b.roof], i * 4);
    const R = Math.hypot(b.hw, b.hd);
    box.expandByPoint(p.set(b.x - R, b.y - 4, b.z - R)).expandByPoint(p.set(b.x + R, b.y + b.top, b.z + R));
  });
  return {
    n, box,
    matrix: new THREE.InstancedBufferAttribute(mat, 16),
    size: new THREE.InstancedBufferAttribute(size, 4),
    style: new THREE.InstancedBufferAttribute(style, 4),
  };
}

/** A tile's mesh over a template: the template's vertex attributes, the tile's instance attributes. */
function tileMesh(template: THREE.BufferGeometry, inst: ReturnType<typeof instances>, material: THREE.Material, name: string) {
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(template.attributes)) g.setAttribute(k, a);
  g.setAttribute('iSize', inst.size);
  g.setAttribute('iStyle', inst.style);
  const mesh = new THREE.InstancedMesh(g, material, inst.n);
  mesh.instanceMatrix = inst.matrix;
  mesh.name = name;
  // the shader moves the vertices: bound the tile by its buildings
  const sphere = inst.box.getBoundingSphere(new THREE.Sphere());
  g.boundingBox = inst.box.clone();
  g.boundingSphere = sphere.clone();
  mesh.boundingBox = inst.box.clone();
  mesh.boundingSphere = sphere;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

interface Tile { box: THREE.Box3; near: THREE.InstancedMesh; far: THREE.InstancedMesh; shadow: THREE.InstancedMesh; isNear: boolean }

export function fabric(track: Track, ctx: ExtrasContext): CityExtra[] {
  const low = ctx.preset.name === 'low';
  ensureAtlasA(low);
  const layout = fabricLayout(track);
  const root = new THREE.Group();
  root.name = 'madrid-fabric';
  const nearT = buildingGeometry(), farT = farGeometry();
  const owned: THREE.BufferGeometry[] = [nearT, farT];

  // the buildings, by tile
  const byTile = new Map<string, Building[]>();
  for (const b of layout.buildings) {
    const k = tileOf(b.x, b.z);
    let a = byTile.get(k);
    if (!a) byTile.set(k, (a = []));
    a.push(b);
  }
  const tiles: Tile[] = [];
  for (const [k, list] of byTile) {
    const inst = instances(list);
    const near = tileMesh(nearT, inst, M_FABRIC, `madrid-fabric-${k}-near`);
    const far = tileMesh(farT, inst, M_FABRIC, `madrid-fabric-${k}-far`);
    const shadow = tileMesh(farT, inst, M_FABRIC, `madrid-fabric-${k}-shadow`);
    for (const m of [near, far]) { m.receiveShadow = true; m.castShadow = false; }
    shadow.castShadow = true;
    shadow.receiveShadow = false;
    shadow.customDepthMaterial = M_FABRIC_DEPTH;
    shadow.layers.set(SCENERY_SHADOW_LAYER);
    shadow.visible = ctx.shadows;
    near.visible = false;
    owned.push(near.geometry, far.geometry, shadow.geometry);
    root.add(near, far, shadow);
    tiles.push({ box: inst.box, near, far, shadow, isNear: false });
  }

  // the churches and turrets: one merged mesh
  const kit = createKit();
  for (const c of layout.churches) church(kit, c);
  for (const b of layout.buildings) if (b.turret) turret(kit, b);
  const g = kit.geometry('city');
  let details: THREE.Mesh | null = null;
  if (g) {
    owned.push(g);
    details = new THREE.Mesh(g, M_CITY);
    details.name = 'madrid-fabric-churches';
    details.receiveShadow = true;
    details.castShadow = ctx.shadows;
    details.matrixAutoUpdate = false;
    root.add(details);
  }

  const cam = new THREE.Vector3();
  const edge = 0.6 * ctx.preset.sceneryDistance;
  const update = (_time: number, _atm: Atmosphere, camera: THREE.Camera) => {
    cam.setFromMatrixPosition(camera.matrixWorld);
    for (const t of tiles) {
      const d = t.box.distanceToPoint(cam);
      const near = t.isNear ? d <= edge * 1.1 : d <= edge;
      if (near === t.isNear) continue;
      t.isNear = near;
      t.near.visible = near;
      t.far.visible = !near;
    }
  };
  return [{
    object: root,
    update,
    setShadows(on: boolean) {
      for (const t of tiles) t.shadow.visible = on;
      if (details) details.castShadow = on;
    },
    dispose() { for (const geo of owned) geo.dispose(); root.clear(); },
  }];
}
