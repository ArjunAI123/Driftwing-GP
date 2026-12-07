// The Solmara Coast's art: its trees, its landmarks and billboards, the harbour quays and the
// water in its gorges and tarns.

import type { CityArt, CityExtra } from '../artTypes';
import { coastTree } from './trees';
import { buildProps } from './props';
import { buildQuays } from './quays';
import { buildRivers } from './river';

export const art: CityArt = {
  sceneryGeometry: coastTree,
  buildProps,
  extras(track, { shadows }) {
    const out: CityExtra[] = [];
    const quays = buildQuays(track, shadows);
    if (quays) out.push({ object: quays.group, update: (_t, atm) => quays.update(atm.lights), dispose: () => quays.dispose() });
    const river = buildRivers(track);
    if (river) out.push({ object: river.mesh, dispose: () => river.dispose() });
    return out;
  },
};
