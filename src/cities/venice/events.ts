// The Coppa della Laguna: five events over one day in Venice (CITY.md §12.1), opening with a
// golden-hour arrival over the causeway, then starting the day again: the flooded Piazza in the
// morning, a storm clearing to a rainbow, the race against the sunset and the fireworks finale.
// Medal targets are provisional until P8 times them with scripts/time-events.ts.

import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { A, B, D, E, F, H, N } from './sky';

const ALL = ['A', 'B', 'C', 'D'];

export const EVENTS: EventDef[] = [
  {
    id: 'venice-arrivo', name: 'Arrivo', type: 'sprint', route: 'venice-ponte', laps: 1,
    sweep: B,
    classes: ALL, rivals: ['mags', 'dario', 'nyx', 'rook', 'pia'],
    targets: [0, 0, 0, 69000], reward: 4000, // provisional
    blurb: 'Golden hour over the lagoon: fly La Passerella, cross the long causeway with the city lit gold ahead, and arrive over the Bacino.',
  },
  {
    id: 'venice-acqua-alta', name: 'Acqua Alta', type: 'drift', route: 'venice-laguna', laps: 2,
    sweep: H,
    classes: ALL, rivals: [],
    targets: [6000, 12000, 18000, 24000], reward: 4500, // provisional scores, set from the pilot's by P8
    blurb: 'A pearl-grey morning with the tide in the Piazza. Two laps alone: slide Campo dei Remi for double points.',
  },
  {
    id: 'venice-temporale', name: 'Temporale', type: 'circuit', route: 'venice-laguna', laps: 3,
    sweep: E,
    classes: ALL, rivals: ['celeste', 'pia', 'mags', 'nyx', 'dario'],
    targets: [0, 0, 0, 212000], reward: 6000,
    blurb: 'A summer storm breaks over San Marco for two laps, then clears, and the last Volo flies under a rainbow.',
  },
  {
    id: 'venice-ultimo-raggio', name: "L'Ultimo Raggio", type: 'sunset', route: 'venice-laguna', laps: 3,
    sweep: A,
    classes: ALL, rivals: [],
    targets: [236000, 212500, 196000, 183000], reward: 8000,
    deadline: A.to,
    blurb: 'Three laps into the setting sun down the Piazza. Finish before the last light leaves the lagoon.',
  },
  {
    id: 'venice-notte-dei-fuochi', name: 'Notte dei Fuochi', type: 'circuit', route: 'venice-laguna', laps: 3,
    sweep: N,
    classes: ALL, rivals: ['mags', 'nyx', 'celeste', 'dario', 'rook'],
    targets: [0, 0, 0, 185500], reward: 15000,
    blurb: 'Night on the Bacino and fireworks over the water. Three laps under the lamps, the moon rising over the Lido.',
  },
];

export const FIRST_EVENT = 'venice-arrivo';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'venice-cup', name: 'Coppa della Laguna', classes: ALL,
    unlock: 3, // a placeholder: the lead sets it with the career order
    events: EVENTS.map((e) => e.id),
    blurb: 'A day on the lagoon, from a golden arrival over the causeway to fireworks over the Bacino.',
    bonus: 15000,
  },
];

/** The time trials' pilot data for the lead (the starter car, the albatross): their skies need R11;
 *  without it the contract's time trials take each route's first non-sunset sweep. */
export const TIME_TRIALS: { route: string; laps: number; sweep: typeof F; targets: [number, number, number, number] }[] = [
  { route: 'venice-laguna', laps: 2, sweep: F, targets: [159000, 143000, 132000, 123500] },
  { route: 'venice-ponte', laps: 1, sweep: D, targets: [88000, 79000, 73000, 68000] }, // provisional
];
