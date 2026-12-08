// Harbour shapes (CITY.md 8.2): bollards, nets, taverna tables, awnings, stalls and the lighthouse;
// and the kaikia extra (two InstancedMeshes, bobbing at sea level). Freeze stub: a placeholder box
// per HARBOUR_SIZES kind (kaiki is drawn by the extra, never by buildProps), an empty extra (P5).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { HARBOUR_SIZES } from '../harbour';
import { boxShape, type Shape } from './props';
import { emptyExtra } from './site';

export const HARBOUR_SHAPES: Record<string, Shape> = Object.fromEntries(
  Object.keys(HARBOUR_SIZES).filter((k) => k !== 'kaiki').map((k) => [k, boxShape('#c9b48a')]),
);

export function kaikia(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-kaikia');
}
