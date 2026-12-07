// The Solmara Coast: sea cliffs, a lighthouse headland, a harbour town, a forest gorge and a
// mountain pass, all on one coast.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER, LAND } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';

const inland = (theme: string) => theme === 'forest' || theme === 'mountain';

export const solmara: CityDef = {
  id: 'solmara',
  name: 'Solmara',
  place: 'the Solmara Coast',
  tagline: 'Chase the sun along the Solmara Coast',
  land: LAND,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: { keys: [] },
  water: { colour: '#0e4b5c', wind: 0.35, calm: 0.35 },
  kit,
  audio: {
    // mountain routes climb out of the forest: they keep its wind in the trees, not the surf
    place: (r) => (r.theme === 'harbour' ? 'harbour' : inland(r.theme) ? 'forest' : 'coast'),
    beds: (r) => ({ coast: inland(r.theme) ? 0 : 0.6, forest: inland(r.theme) ? 1 : 0 }),
  },
  credits: [['The Solmara Coast', 'Terrain, roads, barriers, wing gates, trees and landmarks generated from the route data']],
};
