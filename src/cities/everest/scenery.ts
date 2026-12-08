// Everest's scenery: the kinds that grow or lie beside the roads, and where each goes (CITY.md 9).
// Skeleton by P1: two stand-in kinds, `rock` and `shrub`, scattered thinly above the cloud deck and
// outside the cave, so the shared scenery tests have something to hold to the ground. P6 replaces it
// with the six kinds of CITY.md 9.1. Pure TS.

import type { SceneryKit } from '../types';
import { inTunnelFootprint } from './routes';
import { CLOUD_Y } from './places';

export const SCENERY: SceneryKit = {
  kinds: ['rock', 'shrub'],
  // the first kind's radius must pass 2 m: the shared scenery test plants one 2 m past the shoulder
  radius: { rock: 2.2, shrub: 1.0 },
  shadowless: ['shrub'],
  bands: { rock: [[1.1, -0.3, 1.1]], shrub: [[0.9, 0, 1.2]] },
  pick(biome, x, z, h, slope, r) {
    if (h < CLOUD_Y + 2 || inTunnelFootprint(x, z)) return null;
    if (slope > 0.8) return null;
    if (r < 0.12) return 'rock';
    if (r < 0.2 && (biome === 'pasture' || biome === 'moraine' || biome === 'tarn')) return 'shrub';
    return null;
  },
  scale: (kind, v) => (kind === 'rock' ? 0.5 + v * 1.1 : 0.7 + v * 0.6),
  drop: (kind, scale, slope) => (kind === 'rock' ? (0.3 + 0.75 * slope) * scale : 0.2 + 0.6 * slope * scale),
};
