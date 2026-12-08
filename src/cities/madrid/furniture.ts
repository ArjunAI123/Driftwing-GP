// Madrid's furniture, lamps, churches, crowds and tribunas (CITY.md 8.2-8.4): what P4 fills. The
// skeleton places nothing yet. Pure TS.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';

/** Footprint radius and height (m) of each furniture kind at scale 1. */
export const FURNITURE_SIZES: Record<string, { radius: number; height: number }> = {};

/** Furniture at exact spots on a route. */
export function furnitureFixed(_track: Track): FixedProp[] {
  return [];
}

/** Furniture the placer searches for. */
export function furnitureWants(_track: Track): PropWant[] {
  return [];
}
