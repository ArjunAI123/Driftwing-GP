// Night (CITY.md 8.4 and 10.4): the lamp shapes (NIGHT_SHAPES), and the billboard batch of lamp
// heads, floodlight glows and the lighthouse flash. Freeze stub: a placeholder box per LAMP_SIZES
// kind, an empty extra (P7).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { LAMP_SIZES } from '../lamps';
import { boxShape, type Shape } from './props';
import { emptyExtra } from './site';

export const NIGHT_SHAPES: Record<string, Shape> = Object.fromEntries(
  Object.keys(LAMP_SIZES).map((k) => [k, boxShape('#2b2d31')]),
);

export function night(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-night');
}
