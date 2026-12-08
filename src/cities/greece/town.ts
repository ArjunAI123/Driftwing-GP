// Kato Poli's and Asprochori's houses and the landmark props drawn by VILLAGE_SHAPES: the churches,
// the bell tower, the chapels, the windmill towers and the kamara (CITY.md 7.5 and 8.1). P4 fills
// townFixed. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';

/** Footprint radius and height (m) of each kind at scale 1. */
export const TOWN_SIZES: Record<string, { radius: number; height: number }> = {
  house_cube: { radius: 3.6, height: 4.5 },
  house_stack: { radius: 3.8, height: 7.5 },
  house_vault: { radius: 3.6, height: 5.0 },
  house_neo: { radius: 4.2, height: 9.5 },
  /** the Church of the Balcony; Asprochori's two small churches are this at scale 0.7 */
  church: { radius: 9, height: 12 },
  /** Kato Poli's Byzantine church */
  church_byz: { radius: 7, height: 12 },
  bell_tower: { radius: 2.9, height: 14 },
  chapel: { radius: 5, height: 6 },
  mill_tower: { radius: 3.4, height: 13 },
  /** registered as an arch: { half: 14.4, clear: 8.6, post: 1.7 } */
  kamara: { radius: 18, height: 15 },
};

export function townFixed(_track: Track): FixedProp[] {
  return [];
}
