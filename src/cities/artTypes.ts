// What a city's art module gives the browser world: its scenery shapes, its props, and extra
// pieces for a route (landmarks, arches, water, quays...). Loads three.js, so only the world and
// mesh tests import it (src/cities/art.ts picks a city's module).

import type * as THREE from 'three';
import type { Track } from '../world/track';
import type { PropItem } from '../world/propsLayout';
import type { PropsBuild } from '../world/meshKit';
import type { Atmosphere } from '../render/tod';
import type { QualityPreset } from '../render/quality';
import type { BandLike } from '../game/tvCams';

/** One extra piece of a city's world for a route. */
export interface CityExtra {
  object: THREE.Object3D;
  /** per frame, after the atmosphere is set */
  update?(time: number, atm: Atmosphere, camera: THREE.Camera): void;
  setShadows?(on: boolean): void;
  dispose(): void;
  /** shapes replay cameras can't see through */
  bands?: BandLike[];
}

export interface ExtrasContext {
  shadows: boolean;
  preset: QualityPreset;
  renderer: THREE.WebGLRenderer | null;
}

export interface CityArt {
  /** a scenery kind's shape at scale 1, at a level of detail (0 is the nearest) */
  sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry;
  /** per-instance colour from a 0..1 tint (default: a little lighter, darker, greener or drier) */
  sceneryColour?(kind: string, t: number, out: THREE.Color): void;
  buildProps(items: PropItem[], shadows: boolean): PropsBuild;
  /** extra pieces for a route */
  extras(track: Track, ctx: ExtrasContext): CityExtra[];
}
