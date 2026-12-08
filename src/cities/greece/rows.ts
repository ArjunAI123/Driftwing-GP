// The 78 cypress-row trees (CITY.md 9.3): the Theatre Straight avenue, the Lykeion garden, the
// Temple of Helios, the Skala chapels and Asprochori's cemetery. P6 fills rowsFixed from
// docs/cities/greece/city/rows-city.json. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';

export const ROW_SIZES: Record<string, { radius: number; height: number }> = {
  cypress_row: { radius: 1.0, height: 12 },
};

export function rowsFixed(_track: Track): FixedProp[] {
  return [];
}
