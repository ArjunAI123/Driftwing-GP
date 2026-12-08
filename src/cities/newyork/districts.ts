// New York's city lots (P2 owns this; P1's stub returns none). Seeded: every run and both routes
// build the same city (CITY.md 8.1).

import type { NyZone } from './land';

export interface Lot {
  /** centre (m) */
  x: number; z: number;
  /** street face width and depth (m) */
  frontage: number; depth: number;
  /** yaw of the street face's outward normal (rad, atan2(dx, dz)) */
  heading: number;
  zone: NyZone;
  /** roof height above the ground (m) */
  height: number;
  /** a wharf yard left unbuilt */
  open?: boolean;
  /** faces a race road (gets the frontage detail; no tree pit in front) */
  facesRace?: boolean;
  /** archetype name (P2's recipes) */
  type?: string;
  seed?: number;
}

export const LOT_RULES = { street: 18, raceClear: 4, glideClear: 12.6, tallGlideClear: 31, structureClear: 6, bedClear: 2 };

/** Every lot in the city (P2). */
export function lots(): Lot[] {
  return [];
}
