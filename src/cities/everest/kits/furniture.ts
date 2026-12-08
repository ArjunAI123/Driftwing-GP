// Shared furniture: the balcony, the Rift Bridge, lamp posts, cairns, banner poles and kicker dress (CITY.md 8).
// Skeleton by P1: P5b fills the props and sizes; the exported names are final. Pure TS.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const FURNITURE_KINDS: string[] = [];

/** Footprint radius and height (m) of each kind. */
export const SIZES: Record<string, { radius: number; height: number }> = {};

/** The group's props at exact spots. */
export function furnitureFixed(track: Track): FixedProp[] {
  void track;
  return [];
}

/** Props the placer searches for. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}

/** Kinds the engine places that buildProps draws, one InstancedMesh each: lamp posts, cairns and
 *  banner poles. Disjoint from every group's check-only kinds. */
export const INSTANCED_PROP_KINDS: string[] = [];

/** Lamp posts along the city's lamp zones, at the corridor's edge + 4.6 m (CITY.md 8.5). */
export function lampPosts(track: Track): FixedProp[] {
  void track;
  return [];
}
