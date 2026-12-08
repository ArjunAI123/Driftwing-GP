// Venice's race day (CITY.md §13): the gate's pylons and the Punta's boards as check-only props,
// the replay set pieces, the photo spots, the Volo's tuning and the title shot (data until the
// engine has fields for them). Pure TS (no three.js). P8's file; the skeleton's stub registers nothing.

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import type { ClearItem } from './checks';

/** A replay set piece: road metre, kind and an optional camera spot (world). */
export interface SetPiece { s: number; kind: 'low' | 'tunnel' | 'crane' | 'glide'; at?: [number, number, number] }

/** A photo-mode spot (CITY.md §13.4). */
export interface PhotoSpot {
  route: string;
  /** road metre the car pauses at, or a world spot */
  s?: number;
  at?: [number, number, number];
  look: string;
  event: string;
  frame: string;
}

export interface VoloTuning { landLat: number; share: boolean; flare: number }

export interface TitleShot { route: string; side: 1 | -1; lookUp: number; hour: number; sunYaw: number; baseCloud: number }

export const SET_PIECES: Record<string, SetPiece[]> = {};

export const PHOTO_SPOTS: PhotoSpot[] = [];

/** The values Venice's Volo numbers were measured with (the contract's C1 and C2). */
export const VOLO_TUNING: VoloTuning = { landLat: -3, share: true, flare: 1 };

export const TITLE_SHOT: TitleShot = { route: 'venice-laguna', side: -1, lookUp: 0.2, hour: 18.6, sunYaw: 0.16, baseCloud: 0.22 };

/** The gate's pylons and the Punta's boards (GATE_DRESS), check-only. */
export function racedayFixed(_track: Track): FixedProp[] {
  return [];
}

/** Everything raceday.ts places, for the clearance rules. */
export function clearItems(_track: Track): ClearItem[] {
  return [];
}
