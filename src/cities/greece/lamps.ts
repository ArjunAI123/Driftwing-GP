// Street lamps along each route's PLANNED.lampZones (CITY.md 8.4): cast-iron posts in Kato Poli,
// whitewashed wall lamps in Asprochori and stone-pier lanterns on the Skala. P7 fills lampsFixed.
// Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';

export const LAMP_SIZES: Record<string, { radius: number; height: number }> = {
  lamp_post: { radius: 0.9, height: 4.2 },
  lamp_wall: { radius: 0.9, height: 2.8 },
  lamp_pier: { radius: 0.9, height: 1.1 },
};

export function lampsFixed(_track: Track): FixedProp[] {
  return [];
}
