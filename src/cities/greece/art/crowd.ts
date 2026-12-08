// The crowd figures (CITY.md 8.3): one InstancedMesh in the shared material at the route's crowd
// spots and the contract's automatic ones. Freeze stub: an empty extra (P5).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { emptyExtra } from './site';

export function crowd(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-crowd');
}
