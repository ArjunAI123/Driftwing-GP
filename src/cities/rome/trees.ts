// Rome's scenery kinds (CITY.md 8; ATMOSPHERE 3.1): umbrella pines, cypresses, planes, holm oaks,
// shrubs and ruins. Pure TS (no three.js): the placer, scripts/check-world.ts and the tests read
// it; art/trees.ts draws the shapes.

import type { SceneryKit } from '../types';

export const SCENERY_KINDS = ['pine', 'cypress', 'plane', 'oak', 'shrub', 'ruin'];

const RADIUS: Record<string, number> = { pine: 5.1, cypress: 0.9, plane: 4.9, oak: 3.4, shrub: 1.5, ruin: 1.8 };
const BANDS: Record<string, [number, number, number][]> = {
  pine: [[0.5, 0, 12], [5.1, 12, 17]],
  cypress: [[0.9, 0, 15]],
  plane: [[0.6, 0, 6], [4.9, 6, 20]],
  oak: [[0.5, 0, 3], [3.4, 3, 11]],
  shrub: [[1.5, 0, 2]],
  ruin: [[1.8, 0, 4]],
};

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: ['shrub'],
  bands: BANDS,
  pick: () => null,
  scale: (_k, v) => 0.85 + v * 0.3,
  drop: () => 0.3,
};
