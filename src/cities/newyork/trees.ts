// New York's engine scenery (CITY.md 9): six kinds (London plane, honey locust, red maple,
// ailanthus, shrub, rock), placed by a ground-use grid. The race roads' street rows, the park and
// the plaza's trees are fixed trees drawn by art/trees.ts (FIXED_TREES), not engine scenery.
// Pure TS (no three.js). P1 wrote the first working version (the M1 fallback below); P5 owns it.

import type { SceneryKit } from '../types';
import { Track } from '../../world/track';
import { smoothstep } from '../../core/math';
import { BEDS, PARK } from './places';
import { ROUTES } from './routes';
import { lots } from './districts';

export const SCENERY_KINDS = ['plane', 'locust', 'maple', 'ailanthus', 'shrub', 'rock'];

const RADIUS: Record<string, number> = { plane: 4.2, locust: 3.6, maple: 3.4, ailanthus: 2.8, shrub: 1.0, rock: 1.1 };
const BANDS: Record<string, [number, number, number][]> = {
  plane: [[0.45, 0, 3.5], [4.0, 3.5, 15]],
  locust: [[0.35, 0, 3.2], [3.4, 3.2, 13]],
  maple: [[0.35, 0, 2.8], [3.2, 2.8, 11]],
  ailanthus: [[0.3, 0, 2.6], [2.6, 2.6, 9]],
  shrub: [[1.0, 0, 1.4]],
  rock: [[1.1, 0, 0.9]],
};

/** What a 4 m ground cell is used for. */
export const USE = { open: 0, closed: 1, yard: 2, pit: 3, bed: 4, garden: 5 } as const;
export const GRID = { x0: -2200, x1: 1600, z0: -1300, z1: 1500, cell: 4 };
const GW = (GRID.x1 - GRID.x0) / GRID.cell, GH = (GRID.z1 - GRID.z0) / GRID.cell;

let grid: Uint8Array | null = null;
/** True while lots() is empty (the M1 fallback: zone-wide pits at a quarter of the odds). */
let fallback = true;

function stamp(g: Uint8Array, x0: number, z0: number, x1: number, z1: number, use: number, only?: number) {
  const a = Math.max(0, Math.floor((x0 - GRID.x0) / GRID.cell)), b = Math.min(GW - 1, Math.floor((x1 - GRID.x0) / GRID.cell));
  const c = Math.max(0, Math.floor((z0 - GRID.z0) / GRID.cell)), d = Math.min(GH - 1, Math.floor((z1 - GRID.z0) / GRID.cell));
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (only === undefined || g[j * GW + i] === only) g[j * GW + i] = use;
}

/** The ground-use grid, built once on first use. */
export function groundUse(): Uint8Array {
  if (grid) return grid;
  const g = new Uint8Array(GW * GH);
  const L = lots();
  fallback = L.length === 0;
  // near the race roads (150 m, the engine's near band): where pits may be in the fallback
  const tracks = Object.values(ROUTES).map((r) => new Track(r()));
  if (fallback) {
    for (const t of tracks) {
      for (let i = 0; i < t.n; i += 4) stamp(g, t.x[i] - 150, t.z[i] - 150, t.x[i] + 150, t.z[i] + 150, USE.pit);
    }
  } else {
    for (const lot of L) {
      const ca = Math.cos(lot.heading), sa = Math.sin(lot.heading);
      const hw = lot.frontage / 2, hd = lot.depth / 2;
      const ext = Math.abs(ca) * hw + Math.abs(sa) * hd, ezt = Math.abs(sa) * hw + Math.abs(ca) * hd;
      if (lot.open) stamp(g, lot.x - ext, lot.z - ezt, lot.x + ext, lot.z + ezt, USE.yard);
      else {
        if (!lot.facesRace) stamp(g, lot.x - ext - 4, lot.z - ezt - 4, lot.x + ext + 4, lot.z + ezt + 4, USE.pit, USE.open);
        stamp(g, lot.x - ext - 1.5, lot.z - ezt - 1.5, lot.x + ext + 1.5, lot.z + ezt + 1.5, USE.closed);
      }
    }
  }
  // the beds beside the race roads
  for (const bed of BEDS) {
    const t = tracks.find((tr) => tr.def.id === bed.route)!;
    for (let s = bed.from; s <= bed.to; s += 2) {
      const i = Math.round(s / t.ds) % t.n;
      for (const side of bed.side === 0 ? [-1, 1] : [bed.side]) {
        for (let lat = bed.lat[0]; lat <= bed.lat[1]; lat += 2) {
          const x = t.x[i] + t.rx[i] * lat * side, z = t.z[i] + t.rz[i] * lat * side;
          stamp(g, x - 1.5, z - 1.5, x + 1.5, z + 1.5, USE.bed);
        }
      }
    }
  }
  // Lamplighter Park's lawn
  stamp(g, PARK.x - PARK.w / 2, PARK.z - PARK.d / 2, PARK.x + PARK.w / 2, PARK.z + PARK.d / 2, USE.garden);
  grid = g;
  return g;
}

export function useAt(x: number, z: number): number {
  const i = Math.floor((x - GRID.x0) / GRID.cell), j = Math.floor((z - GRID.z0) / GRID.cell);
  if (i < 0 || j < 0 || i >= GW || j >= GH) return USE.open;
  return groundUse()[j * GW + i];
}

function pick(biome: string, x: number, z: number, _h: number, slope: number, r: number): string | null {
  // the far wild ground: the cliffs and the far shore
  if (biome === 'cliffs' || biome === 'farshore') return r < 0.25 ? 'plane' : r < 0.35 ? 'rock' : null;
  const use = useAt(x, z);
  const small = slope <= 0.35;
  switch (use) {
    case USE.yard:
      return r < 0.3 && small ? 'shrub' : r < 0.45 && small ? 'rock' : r < 0.6 ? 'ailanthus' : null;
    case USE.bed:
      return r < 0.55 && small ? 'shrub' : r < 0.85 && small ? 'rock' : r < 0.95 ? 'ailanthus' : null;
    case USE.garden:
      return r < 0.25 ? 'maple' : r < 0.45 ? 'locust' : r < 0.75 && small ? 'shrub' : null;
    case USE.pit: {
      const q = fallback ? r * 4 : r;
      if (biome === 'brooklyn' || biome === 'heights') return q < 0.38 ? 'locust' : q < 0.66 ? 'plane' : q < 0.85 ? 'maple' : null;
      if (biome === 'manhattan' || biome === 'civic' || biome === 'downtown' || biome === 'midtown') return q < 0.5 ? 'plane' : q < 0.85 ? 'locust' : null;
      if (fallback && biome === 'wharf') return q < 0.3 && small ? 'shrub' : q < 0.6 && small ? 'rock' : q < 0.8 ? 'ailanthus' : null;
      return null;
    }
    default:
      return null;
  }
}

export const SCENERY: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: ['shrub', 'rock'],
  bands: BANDS,
  pick,
  scale(kind, v) {
    switch (kind) {
      case 'plane': return 0.9 + v * 0.25;
      case 'locust': case 'maple': return 0.85 + v * 0.25;
      case 'ailanthus': return 0.7 + v * 0.3;
      case 'shrub': return 0.7 + v * 0.7;
      default: return 0.5 + v * 1.0;
    }
  },
  drop(kind, scale, slope) {
    return kind === 'rock' ? (0.3 + 0.75 * slope) * scale : kind === 'shrub' ? 0.2 + 0.6 * slope * scale : 0.25;
  },
};

/** A fixed tree (drawn by art/trees.ts, not the engine): street rows, the park, the plaza, planters. */
export interface FixedTree { kind: string; x: number; z: number; scale: number; rot: number }

/** The fixed trees (P5 fills these; empty until then). */
export const FIXED_TREES: FixedTree[] = [];

void smoothstep;
