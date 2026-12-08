// Venice's street and campo props (CITY.md §10.5): their sizes, the ones the placer searches for and
// the ones at exact spots. Pure TS (no three.js). P6's file; the skeleton's stub places nothing.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import type { ClearItem } from './checks';

export const FURNITURE_SIZES: Record<string, { radius: number; height: number }> = {};

export function furnitureWants(_track: Track): PropWant[] {
  return [];
}

export function furnitureFixed(_track: Track): FixedProp[] {
  return [];
}

/** Everything furniture.ts places, for the clearance rules. */
export function clearItems(_track: Track): ClearItem[] {
  return [];
}
