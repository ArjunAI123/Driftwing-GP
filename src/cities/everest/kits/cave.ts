// The cave's check-only props: the Sky Gate arch (CITY.md 6.8).
// Skeleton by P1: P2 fills the props and sizes; the exported names are final. Pure TS.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const CAVE_KINDS: string[] = [];

/** Footprint radius and height (m) of each kind. */
export const SIZES: Record<string, { radius: number; height: number }> = {};

/** The group's props at exact spots. */
export function caveFixed(track: Track): FixedProp[] {
  void track;
  return [];
}

/** Props the placer searches for. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}
