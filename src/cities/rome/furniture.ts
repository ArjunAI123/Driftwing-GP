// Rome's street furniture as pure lists (CITY.md 7.2-7.3, 7.6): the lamp posts and their heads
// (from checkProps.ts, so check-world holds them), the furniture the placer searches ground for,
// the pictogram signs and the cats' perches. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { PropWant } from '../types';

export { lampPosts, lampHeads, LAMP } from './checkProps';

/** Nasoni, bollards (and in Tier 1b umbrellas and scooters) for the placer to find ground for. */
export function furnitureWants(_t: Track): PropWant[] {
  return [];
}

/** Shop and café signs: pictograms, no lettering (Tier 1b). */
export function signs(_t: Track): { x: number; y: number; z: number; rot: number; picture: number }[] {
  return [];
}

/** Where cats sit on the ruins (Tier 1b). */
export const CAT_SPOTS: [number, number, number][] = [];
