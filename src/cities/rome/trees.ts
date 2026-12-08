// Rome's scenery kinds (CITY.md 8; ATMOSPHERE 3.1): umbrella pines, cypresses, planes, holm oaks,
// shrubs and ruins. Pure TS (no three.js): the placer, scripts/check-world.ts and the tests read
// it; art/trees.ts draws the shapes.

import type { SceneryKit } from '../types';
import { flightDist } from './places';
import { waterDist } from './terrain';

export const SCENERY_KINDS = ['pine', 'cypress', 'plane', 'oak', 'shrub', 'rock'];

const RADIUS: Record<string, number> = { pine: 5.1, cypress: 0.9, plane: 4.9, oak: 3.4, shrub: 1.5, rock: 1.8 };
const BANDS: Record<string, [number, number, number][]> = {
  pine: [[0.5, 0, 12], [5.1, 12, 17]],
  cypress: [[0.9, 0, 15]],
  plane: [[0.6, 0, 6], [4.9, 6, 20]],
  oak: [[0.5, 0, 3], [3.4, 3, 11]],
  shrub: [[1.5, 0, 2]],
  rock: [[1.8, 0, 4]],
};

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: ['shrub'],
  bands: BANDS,
  pick(biome, x, z, h, slope, r) {
    // a first pass (P6 refines it): ATMOSPHERE 3.2's weights per biome
    const w: Record<string, number> | undefined = ({
      fora: { rock: 0.45, cypress: 0.2, pine: 0.2, shrub: 0.15, none: 1.2 },
      hill: { pine: 0.45, oak: 0.25, cypress: 0.15, shrub: 0.15, none: 0.6 },
      lungotevere: { plane: 0.9, shrub: 0.1, none: 1.5 },
      isola: { plane: 0.6, pine: 0.4, none: 1 },
      quarter: { pine: 0.3, plane: 0.3, shrub: 0.4, none: 3 },
      campagna: { pine: 0.6, cypress: 0.2, oak: 0.2, none: 1.2 },
      circus: { shrub: 0.2, rock: 0.05, none: 6 },
    } as Record<string, Record<string, number>>)[biome];
    if (!w || h < 3) return null;
    const fd = flightDist(x, z);
    if (fd < 12.6) return null;
    if (waterDist(x, z) < 31) return null;
    let total = 0;
    for (const k in w) total += w[k];
    let u = r * total;
    for (const k in w) {
      if ((u -= w[k]) < 0) {
        if (k === 'none') return null;
        if (k === 'pine' && fd < 20) return null;
        if (slope > 0.7 && k !== 'shrub' && k !== 'rock') return null;
        return k;
      }
    }
    return null;
  },
  scale: (_k, v) => 0.85 + v * 0.3,
  // on a slope a flat base hangs off the downhill side, so ruins and shrubs settle into the face
  drop: (kind, scale, slope) => (kind === 'rock' ? (0.3 + 1.6 * slope) * scale : kind === 'shrub' ? 0.2 + 0.8 * slope * scale : 0.3),
};
