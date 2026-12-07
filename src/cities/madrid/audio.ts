// Madrid's ambience (CITY.md 10.7). The built API: no stream is named 'city', so only the two
// synthesized beds play: the river lapping low and the wind between the towers. Per-stretch places
// and Madrid's own beds wait for E7.

import type { CityAudio } from '../types';

export const audio: CityAudio = {
  place: () => 'city',
  beds: () => ({ coast: 0.05, forest: 0.3 }),
};
