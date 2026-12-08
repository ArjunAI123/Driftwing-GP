// Small life (CITY.md 9.4): swifts, gulls, falcons, doves and bats by time of day, one
// InstancedMesh. Freeze stub: an empty extra (P6).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { emptyExtra } from './site';

export function birds(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-birds');
}
