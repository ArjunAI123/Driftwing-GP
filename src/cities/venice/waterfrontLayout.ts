// Venice's waterfront layout (CITY.md §9): quay lines, mooring groups, boat berths and the bridge
// list; the props the placer searches for on the water and the pontoons at exact spots.
// Pure TS (no three.js). P5's file; the skeleton's stub places nothing.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import type { ClearItem } from './checks';

export const WATERFRONT_SIZES: Record<string, { radius: number; height: number }> = {};

export function waterfrontWants(_track: Track): PropWant[] {
  return [];
}

/** The pontoons (kind `pontoon`, `water: true`), check-only. */
export function waterfrontFixed(_track: Track): FixedProp[] {
  return [];
}

/** Everything waterfrontLayout.ts places, for the clearance rules. */
export function clearItems(_track: Track): ClearItem[] {
  return [];
}
