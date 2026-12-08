// The Blue Cathedral's light (CITY.md 6.7): blends the atmosphere toward the cave's as the camera
// passes the portal and back out at the mouth, and records the outside's fog and sun in CAVE_VIEW.
// Skeleton by P1: P2 builds it (and the one `light` line in art.ts once the engine calls it).

import type * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';

export function caveLight(atm: Atmosphere, camera: THREE.Camera, track: Track): void {
  void atm; void camera; void track;
}
