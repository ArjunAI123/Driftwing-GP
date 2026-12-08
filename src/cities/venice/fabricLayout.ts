// Venice's city fabric (CITY.md §8.2) and its campanili (§8.3): lots laid out along the canals and
// streets near either route, deterministic, never overlapping. Pure TS (no three.js). P4's file;
// the skeleton's stub lays out nothing.

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import type { ClearItem } from './checks';

/** One lot: an oriented box (centre, frontage w along its local x, depth d, yaw rot), its height
 *  and what stands on it. */
export interface FabricLot {
  x: number; z: number; w: number; d: number; rot: number; h: number;
  type: 'palazzo' | 'casa' | 'warehouse';
  style: 'gothic' | 'renaissance' | 'house';
  /** 0..1 plaster tint pick */
  tint: number;
}

/** One campanile: its foot's centre, its shaft's width, its height and its top. */
export interface CampanileSpot {
  x: number; z: number; w: number; h: number;
  top: 'pyramid' | 'cone' | 'octcone' | 'cupola';
}

export function fabricLots(_track: Track): FabricLot[] {
  return [];
}

export function campanili(_track: Track): CampanileSpot[] {
  return [];
}

/** The lots and campanili within 40 m of a corridor, as check-only props (kinds `fabric` and
 *  `campanile`). */
export function fabricChecks(_track: Track): FixedProp[] {
  return [];
}

/** Everything fabricLayout.ts places, for the clearance rules. */
export function clearItems(_track: Track): ClearItem[] {
  return [];
}
