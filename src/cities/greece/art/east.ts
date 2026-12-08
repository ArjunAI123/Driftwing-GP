// The east site (CITY.md 7.3): the Lion Arches viaduct, the Agora dig and the palaestra; and the
// four marble lions' shape (EAST_SHAPES.lion, placed by sites.ts). Freeze stub (P3).

import type { SiteDef } from './site';
import { boxShape, type Shape } from './props';

export const EAST_SITE: SiteDef = { id: 'east', build() {} };

export const EAST_SHAPES: Record<string, Shape> = {
  lion: boxShape('#dcd6c8'),
};
