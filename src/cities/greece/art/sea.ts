// The sea ring (CITY.md 10.3): the horizon, the far islands and the sun's glitter path on one open
// ring round the camera. Freeze stub: an empty extra (P7).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { emptyExtra } from './site';

export function seaRing(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-sea-ring');
}
