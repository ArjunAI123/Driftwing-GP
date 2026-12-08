// Madrid's scenery kit (CITY.md 9; ATMOSPHERE 3): five kinds, London planes, white poplars, groves of
// holm oak and stone pine, stone pines and cypresses. P4 replaces the simple pick below with
// ATMOSPHERE 3.2's zones, rows and no-tree areas. Pure TS.

import type { SceneryKit } from '../types';
import { treeDensity } from './land';

export const SCENERY_KINDS = ['plane', 'poplar', 'grove', 'pine', 'cypress'];

const RADIUS: Record<string, number> = { plane: 4.0, poplar: 3.1, grove: 10.8, pine: 4.6, cypress: 0.95 };

const BANDS: Record<string, [number, number, number][]> = {
  plane: [[0.4, 0, 4.2], [4.0, 4.2, 9.4]],
  poplar: [[0.35, 0, 6], [3.1, 6, 18]],
  grove: [[10.8, 0.5, 7.1]],
  pine: [[0.45, 0, 9.6], [4.3, 8.7, 11.7]],
  cypress: [[0.95, 0, 11.1]],
};

/** A simple first pick by biome (P4 makes it exact). */
function pick(biome: string, x: number, z: number, _h: number, slope: number, r: number): string | null {
  if (slope > 0.6) return null;
  const d = treeDensity(x, z);
  switch (biome) {
    case 'park': return r < 0.08 * d ? (r < 0.04 * d ? 'plane' : 'grove') : null;
    case 'garden': return r < 0.1 * d ? (r < 0.065 * d ? 'cypress' : 'pine') : null;
    case 'terrace': return r < 0.05 * d ? 'pine' : null;
    case 'dehesa': return r < 0.06 * (0.4 + d) ? 'grove' : null;
    // street trees between the blocks until P4's rows and zones
    case 'avenue': return r < 0.08 ? 'plane' : null;
    case 'plaza': return r < 0.04 * (0.5 + d) ? 'plane' : null;
    default: return null;
  }
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: [],
  bands: BANDS,
  pick,
  scale(kind, v, far) {
    const s = kind === 'grove' ? 0.85 + v * 0.3 : 0.82 + v * 0.4;
    return far && kind === 'cypress' ? s * 1.15 : s;
  },
  drop(kind, scale) {
    return kind === 'grove' ? 0.4 * scale : 0.25;
  },
};
