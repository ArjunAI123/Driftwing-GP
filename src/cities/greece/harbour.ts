// The harbour: kaikia at the fishing quay and the old port, bollards, nets, taverna tables,
// awnings, the fish market's stalls and the lighthouse (CITY.md 8.2). P5 fills harbourFixed.
// Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';

/** Footprint radius and height (m) of each kind at scale 1. */
export const HARBOUR_SIZES: Record<string, { radius: number; height: number }> = {
  /** drawn by the kaikia extra, not buildProps (water: true) */
  kaiki: { radius: 4.5, height: 4 },
  bollard: { radius: 0.4, height: 0.8 },
  nets: { radius: 1.0, height: 0.6 },
  taverna: { radius: 1.6, height: 1.0 },
  awning: { radius: 2.5, height: 2.6 },
  stall: { radius: 2.0, height: 2.0 },
  lighthouse: { radius: 3, height: 14 },
};

export function harbourFixed(_track: Track): FixedProp[] {
  return [];
}
