// Village shapes (CITY.md 7.5 and 8.1): the four house kinds, the churches, the bell tower, the
// chapels, the windmill towers and the kamara; and the windmills' turning sails (millWheels).
// Freeze stub: a placeholder box per TOWN_SIZES kind, an empty extra (P4).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { TOWN_SIZES } from '../town';
import { boxShape, type Shape } from './props';
import { emptyExtra } from './site';

export const VILLAGE_SHAPES: Record<string, Shape> = Object.fromEntries(
  Object.keys(TOWN_SIZES).map((k) => [k, boxShape('#f2efe8')]),
);

export function millWheels(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-mill-wheels');
}
