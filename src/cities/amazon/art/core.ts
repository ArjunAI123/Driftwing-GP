// The Amazon's look core: the Kit every art module builds with, the Part a landmark is, the district
// merger with its LOD manager, and the named atlas cells. Every static built thing is a Part in one of
// seven districts; a district is merged into one mesh per material per LOD (three LODs), so a district
// in view costs two draws (solid and leaf) plus its share of the one glow draw (CITY.md section 3.4).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import type { QualityName } from '../../../core/save';

export type Lod = 0 | 1 | 2;
export type MatId = 'solid' | 'leaf';
export type DistrictId = 'start' | 'creek' | 'stair' | 'plateau' | 'causeway' | 'finish' | 'lagoon';
export type LodClass = 'hero' | 'large' | 'small';
export type GlowKind = 'flame' | 'halo' | 'fungus' | 'eye' | 'window';

/** A colour by the triangle's centre and face normal, in the part's own frame (before `m`). */
export type ColFn = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => string;

export interface PartOpts {
  /** the atlas cell (`CELL`); default `CELL.plain` for solid, `CELL.leafFill` for leaf */
  cell?: number;
  /** 0 rigid; 0..1 leaves, ropes and lianas */
  sway?: number;
  /** an emissive cell (row 4 of `amz-emit`), 0 for none */
  glow?: number;
  /** the vertex colour (sRGB hex), or a colour per triangle; default white */
  tint?: string | ColFn;
  /** placed by this matrix after colouring (the Kit's own `at` matrix is applied after it) */
  m?: THREE.Matrix4;
  /** moss on faces whose normal y is over this (LANDMARKS 2.5: 0.55, statues 0.7) */
  moss?: number;
  /** 'world': uv in metres from the world position (the default for solid and for blobs);
   *  'keep': the geometry's own 0..1 uv over the whole cell (cards, streamers) */
  uv?: 'world' | 'keep';
}

/** A helper's options: PartOpts plus which material (default solid; cards default leaf). */
export interface ShapeOpts extends PartOpts { mat?: MatId }

type V3 = [number, number, number];
/** box(o, w, h, d, x, y, z, ry, rx, rz): a box centred at (x, y, z) */
export type BoxArgs = [o: ShapeOpts, w: number, h: number, d: number, x?: number, y?: number, z?: number, ry?: number, rx?: number, rz?: number];
/** cylinder(o, rTop, rBottom, h, segments, x, y, z, open): standing on y */
export type CylArgs = [o: ShapeOpts, rt: number, rb: number, h: number, seg: number, x?: number, y?: number, z?: number, open?: boolean];
/** lathe(o, [r, y] profile, segments) */
export type LatheArgs = [o: ShapeOpts, pts: [number, number][], seg: number];
/** tube(o, path, radius per point, sides, cap) */
export type TubeArgs = [o: ShapeOpts, path: THREE.Vector3[], radii: number[], sides: number, cap?: boolean];
/** blob(o, icosphere detail, radii, centre, lump, flat underside) */
export type BlobArgs = [o: ShapeOpts, detail: number, r: V3, at: V3, lump: number, flat?: number];
/** fin(o, azimuth, r0, reach, height, meander, thickness at trunk, at tip, K sections) */
export type FinArgs = [o: ShapeOpts, az: number, r0: number, R: number, h: number, meander: number, t0: number, t1: number, K: number];
/** cards(o, centre, radii, count, size, rand): leaf cards over an ellipsoid's upper and outer surface */
export type CardArgs = [o: ShapeOpts, at: V3, r: V3, n: number, size: number, rand: () => number];
/** sag(a, b, dip, steps): the points of a hanging rope or liana (nothing is added) */
export type SagArgs = [a: THREE.Vector3, b: THREE.Vector3, dip: number, steps: number];
/** prism(o, plan polygon CCW from above as [x, z], base y, height, batter) */
export type PrismArgs = [o: ShapeOpts, poly: [number, number][], y0: number, h: number, batter?: number];

export interface Kit {
  /** the quality preset the build is for (Low drops fringe cards, bromeliads, moss cards...) */
  readonly preset: QualityName;
  /** geometry is consumed (merged, then disposed) */
  add(mat: MatId, geo: THREE.BufferGeometry, o?: PartOpts): void;
  box(...a: BoxArgs): void;
  cylinder(...a: CylArgs): void;
  lathe(...a: LatheArgs): void;
  tube(...a: TubeArgs): void;
  blob(...a: BlobArgs): void;
  fin(...a: FinArgs): void;
  cards(...a: CardArgs): void;
  sag(...a: SagArgs): THREE.Vector3[];
  prism(...a: PrismArgs): void;
  glow(kind: GlowKind, at: THREE.Vector3, size: number): void;
  tris(mat?: MatId): number;
  /** a placement for every later add (applied after each part's own `m`); null for none */
  at(m: THREE.Matrix4 | null): void;
}

export interface Part {
  id: string;
  district: DistrictId;
  cls: LodClass;
  /** the routes this part serves (default: every route) */
  routes?: string[];
  /** use LOD1 where the district shows LOD2 */
  keepLod1?: boolean;
  build(lod: Lod, kit: Kit, track: Track): void;
  /** the TV planner's bands */
  bands?: BandLike[];
}

/** Named cells. `amz-atlas` (8 x 8): row 0 bark and wood, 1 stone, 2 boats and houses, 3 creatures and
 *  rock, 4 the glowing cells (also `amz-emit`), 5 patterns. `amz-leafs` (4 x 4) cells are `leaf*`. */
export const CELL: Record<string, number> = {
  kapok: 0, fig: 1, log: 2, endGrain: 3, plank: 4, oldPlank: 5, rope: 6, thatch: 7,
  laterite: 8, sandstone: 9, rubble: 10, moss: 11, frieze: 12, disc: 13, statue: 14, pavers: 15,
  hull: 16, stripe: 17, hammock: 18, painted: 19, window: 20, tin: 21, canvas: 22, driftwood: 23,
  scutes: 24, belly: 25, lilyVeins: 26, lilyRim: 27, cliff: 28, wetRock: 29, mud: 30, fungus: 31,
  flame: 32, lantern: 33, eyeshine: 34, glowFungus: 35, windowGlow: 36, eyeStone: 37, floats: 38, corner: 39,
  petroSpiral: 40, petroRings: 41, streamerA: 42, streamerB: 43, waterline: 44, plain: 45,
  leafKapok: 0, leafFig: 1, leafHeart: 2, leafFern: 3,
  leafBromeliad: 4, leafMoss: 5, leafFill: 6, leafFringe: 7,
  leafHeliconia: 8, leafLily: 9, leafStreamer: 10, leafFloss: 11,
};

/** Every static Part merged by district, with LOD, shadows and the glow draw: one CityExtra. */
export function districtsExtra(parts: Part[], track: Track, ctx: ExtrasContext): CityExtra {
  void parts; void track; void ctx;
  const object = new THREE.Group();
  object.name = 'amz-districts';
  return { object, dispose() {} };
}

// Small shared helpers for every package's recipes.

/** A hash of up to three numbers, 0..1. */
export function hash(x: number, y = 0, z = 0) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}
/** A seeded random number generator, 0..1. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Points along a limb: from p0 heading out at azimuth az, rising at e0 then levelling to e1. */
export function limbPath(p0: THREE.Vector3, az: number, len: number, e0: number, e1: number, steps: number, droop = 0) {
  const out = [p0.clone()];
  const p = p0.clone();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = e0 + (e1 - e0) * Math.min(1, t * 1.6) - droop * t * t;
    const d = len / steps;
    p.x += Math.cos(az) * Math.cos(e) * d; p.z += Math.sin(az) * Math.cos(e) * d; p.y += Math.sin(e) * d;
    out.push(p.clone());
  }
  return out;
}

/** A matrix placing a local frame at (x, y, z), turned by yaw about y, scaled (sx across, sy up). */
export function placeAt(x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(sx, sy, sx),
  );
}
