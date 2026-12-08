// Street furniture positions (P2 owns this; P1's stub returns none): lamps, signals, hydrants,
// parked cabs and the canyon's awnings (CITY.md 8.3). Merged into the L0 tiles by art/street.ts.

import type { Track } from '../../world/track';

export interface Furniture {
  kind: string;
  x: number; z: number; y: number;
  /** yaw (rad) */
  rot: number;
  variant?: number;
}

export function furniture(_track: Track): Furniture[] {
  return [];
}
