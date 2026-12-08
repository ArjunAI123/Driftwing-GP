// Venice's trees: the one broadleaf `tree` kind and where it grows (CITY.md §10.1, ATMOSPHERE §3.1–3.2),
// and the fixed cypress groups (§10.2, ATMOSPHERE §3.3). Pure TS (no three.js). P6's file.
//
// Venice is stone and water, so its green is rare: the gardens, the villa's park, the mainland's
// groves, the Lido and the islets, and the edges of Campo San Polo. Nothing grows in the fabric, on
// the quays or on the water, so a tree never stands inside a palazzo. Campo dei Remi's four planes
// and the Giardini del Molo's rows are exact props (furniture.ts), so the scatter keeps out of both.

import type { Track } from '../../world/track';
import type { SceneryKit } from '../types';
import type { ClearItem } from './checks';
import { LM, OPEN_ZONES, inLm, type Zone } from './places';

/** Footprint radius of the tree at scale 1 (its canopy). */
export const TREE_RADIUS = 3.2;

const SAN_POLO = OPEN_ZONES.find((o) => o.name === 'Campo San Polo') as Zone;
const REMI = OPEN_ZONES.find((o) => o.name === 'Campo dei Remi') as Zone;

const inZone = (o: Zone, x: number, z: number) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1;
const edgeDist = (o: Zone, x: number, z: number) => Math.min(x - o.x0, o.x1 - x, z - o.z0, o.z1 - z);

/** The mainland's plane groves (the same field as the land's tree density). */
export const inGrove = (x: number, z: number) => Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.013 - 0.4) > 0.45;

/** What grows here (ATMOSPHERE §3.2): `r` is the placer's 0..1 pick, so each biome's share is its
 *  density. Only `campo`, `garden`, `park`, `mainland`, `lido` and `islet` grow anything. */
export function pickTree(biome: string, x: number, z: number, _h: number, _slope: number, r: number): string | null {
  switch (biome) {
    case 'garden':
      // the Giardini del Molo's rows are exact props
      if (inLm(LM.GR, x, z, 2)) return null;
      return r < 0.6 ? 'tree' : null;
    case 'park': return r < 0.18 ? 'tree' : null;
    case 'mainland': return r < (inGrove(x, z) ? 0.3 : 0.03) ? 'tree' : null;
    case 'lido': case 'islet': return r < 0.45 ? 'tree' : null;
    case 'campo':
      // Campo San Polo's edges only; Campo dei Remi's planes are exact props
      if (inZone(REMI, x, z)) return null;
      return inZone(SAN_POLO, x, z) && edgeDist(SAN_POLO, x, z) < 5 && r < 0.5 ? 'tree' : null;
    default: return null; // fabric, quay, canal, lagoon: no scatter
  }
}

/** The species, from the placer's 0..1 variation: plane (60 %), lime or horse chestnut (28 %),
 *  fig or mulberry (12 %). */
export function species(v: number): 'plane' | 'lime' | 'fig' {
  return v < 0.6 ? 'plane' : v < 0.88 ? 'lime' : 'fig';
}

/** A tree's scale by species (ATMOSPHERE §3.1): plane 1.0–1.3, lime 0.85–1.1, fig 0.6–0.75. */
export function treeScale(v: number): number {
  const s = species(v);
  if (s === 'plane') return 1.0 + (v / 0.6) * 0.3;
  if (s === 'lime') return 0.85 + ((v - 0.6) / 0.28) * 0.25;
  return 0.6 + ((v - 0.88) / 0.12) * 0.15;
}

export const SCENERY: SceneryKit = {
  kinds: ['tree'],
  radius: { tree: TREE_RADIUS },
  shadowless: [],
  // the trunk, then the crown (art/nature/trees.ts's shape at scale 1)
  bands: { tree: [[0.4, 0, 3], [3.0, 2.6, 10]] },
  pick: pickTree,
  scale: (_kind, v, far) => treeScale(v) * (far ? 1.1 : 1),
  drop: () => 0.2,
};

// ---- the cypresses (ATMOSPHERE §3.3) ----

/** A fixed cypress group: centre, spread, count, the tallest tree's height (m), its detail (0 near,
 *  1 seen from afar) and every tree's spot [x, z, height]. */
export interface CypressGroup {
  name: string; x: number; z: number; r: number; count: number; h: number; lod: 0 | 1;
  spots: [number, number, number][];
}

/** A cypress's crown radius per metre of height (an 11 m tree is about 2.6 m across the waist). */
export const CYPRESS_RADIUS_PER_M = 0.12;

/** Deterministic 0..1 from two numbers. */
function h01(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function avenue(): [number, number, number][] {
  // two rows at x -2606 and -2594, every 9 m from the villa's north front (z -586) to z -685
  const out: [number, number, number][] = [];
  for (const x of [-2606, -2594]) for (let k = 0; k < 12; k++) out.push([x, -586 - 9 * k, 10.5 + h01(x, k) * 1.5]);
  return out;
}

function ring(cx: number, cz: number, r: number, n: number, h: number, seed: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + seed;
    out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, h * (0.82 + h01(seed * 10, k) * 0.18)]);
  }
  return out;
}

/** A loose clump within `r` of a centre: a sunflower spiral, so no two trees overlap. */
function clump(cx: number, cz: number, r: number, n: number, h: number, seed: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const d = r * Math.sqrt((k + 0.5) / n), a = k * 2.39996 + seed;
    out.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, h * (0.78 + h01(seed * 7, k) * 0.22)]);
  }
  return out;
}

function group(name: string, x: number, z: number, r: number, lod: 0 | 1, spots: [number, number, number][]): CypressGroup {
  return { name, x, z, r, count: spots.length, h: Math.max(...spots.map((s) => s[2])), lod, spots };
}

/** The four groups: Villa Brentella's avenue 24, Isola del Faro 14, the Giudecca 10, San Giorgio 6. */
export const CYPRESSES: CypressGroup[] = [
  group('Villa Brentella avenue', -2600, -635.5, 50, 0, avenue()),
  group('Isola del Faro', -2050, -770, 30, 0, [
    ...ring(-2050, -770, 28, 12, 10, 0.3),
    // two by the lighthouse, on the islet's east point
    [-2018, -779, 9.5], [-2018, -761, 9],
  ]),
  group('the Giudecca gardens', -460, 491, 150, 1, [
    ...clump(-600, 495, 7, 5, 8.5, 1), ...clump(-320, 488, 7, 5, 8.5, 2),
  ]),
  group('San Giorgio cloister', 230, 465, 12, 1, clump(230, 465, 10, 6, 8, 3)),
];

/** Every cypress, for the clearance rules. */
export function cypressItems(): ClearItem[] {
  return CYPRESSES.flatMap((g) => g.spots.map(([x, z, h], k) => ({
    name: `cypress (${g.name} ${k})`, x, z, r: h * CYPRESS_RADIUS_PER_M, h,
  })));
}

/** Everything trees.ts places, for the clearance rules: the cypresses (the scatter keeps its own
 *  clearance in the engine's placer). */
export function clearItems(_track: Track): ClearItem[] {
  return cypressItems();
}
