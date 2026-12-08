// Venice's trees: the one broadleaf `tree` kind and where it grows (CITY.md §10.1), and the fixed
// cypress groups (§10.2). Pure TS (no three.js). P6's file; the skeleton's stub grows nothing.

import type { Track } from '../../world/track';
import type { SceneryKit } from '../types';
import type { ClearItem } from './checks';

export const SCENERY: SceneryKit = {
  kinds: ['tree'],
  radius: { tree: 3 },
  shadowless: [],
  bands: { tree: [[0.4, 0, 3], [3, 2.5, 10]] },
  pick: () => null,
  scale: () => 1,
  drop: () => 0.2,
};

/** A fixed cypress group: centre, spread, count and the tallest tree's height (m). */
export interface CypressGroup { name: string; x: number; z: number; r: number; count: number; h: number }

export const CYPRESSES: CypressGroup[] = [];

/** Everything trees.ts places, for the clearance rules. */
export function clearItems(_track: Track): ClearItem[] {
  return [];
}
