// STUB (P1): the river's props, stands and crowd groups, replaced by P5 (River, people and
// creatures). No river props yet.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';

/** Footprint radius and height (m) of each river prop kind at scale 1. */
export const RIVER_SIZES: Record<string, { radius: number; height: number }> = {};

/** The river's props at exact spots (boats, the platform, the stands). */
export function riverFixed(_track: Track): FixedProp[] {
  return [];
}

/** The river's searched props (canoes, driftwood, net racks...). */
export function riverWants(_track: Track): PropWant[] {
  return [];
}
