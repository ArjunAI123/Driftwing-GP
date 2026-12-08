// The cave on the sprint, as pure data (CITY.md 6): the shell's section along the road, how deep a
// point is inside it, the replay cameras' bands, and CAVE_VIEW, which the cave extra writes each frame
// for the others to read. Skeleton by P1: the bodies are stubs until P2 fills them; the exported
// names and signatures are final. Pure TS.

import type { Track } from '../../world/track';
import type { BandLike } from '../../game/tvCams';
import { TUNNEL } from './places';

export type SectionName = 'bore' | 'cathedral' | 'exit' | 'outside';

/** Which section of the cave road metre s lies in. */
export function section(s: number): SectionName {
  for (const sec of TUNNEL.sections) if (s >= sec.from && s < sec.to) return sec.name;
  return 'outside';
}

/** The shell's half-width (m) at road metre s (0 outside the cave). Stub: P2. */
export function shellHalfWidth(s: number): number {
  void s;
  return 0;
}

/** The shell's height over the road (m) at road metre s (0 outside the cave). Stub: P2. */
export function shellHeight(s: number): number {
  void s;
  return 0;
}

/** How many metres inside the shell (x, y, z) is; 0 or less outside. Stub: P2. */
export function caveDepth(x: number, y: number, z: number): number {
  void x; void y; void z;
  return 0;
}

/** Shapes the replay cameras can't see through, keeping them inside the shell. Stub: P2. */
export function tunnelBands(track: Track): BandLike[] {
  void track;
  return [];
}

/** What the cave extra decided this frame (CITY.md 6.7): whether the outside is hidden, and the
 *  outside's fog and sun before the cave light blended them (plain numbers, so this stays pure). */
export const CAVE_VIEW = {
  hideOutside: false,
  outside: { valid: false, r: 0, g: 0, b: 0, fogDensity: 0, sunIntensity: 0 },
};
