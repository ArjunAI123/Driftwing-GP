// The Coppa del Travertino: five events in Rome over one long day (CITY.md 10.2), from a wet dawn
// on the cobbles to a night drift with the monuments lit gold. Every event sweeps the sky from its
// start hour to its end hour as the race goes on. Medal targets are provisional until timed from
// autopilot runs (P8).

import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { AFTER_RAIN, clear } from './sky';
import { N } from './names';

const ALL = ['A', 'B', 'C', 'D'];

/** Tramonto sulla Cupola: the hour the sun sets behind the great dome, and the sun yaw that puts
 *  it there (re-solved with tod.ts sunToward from the middle of the Chariot Straight, s 1825). */
export const CUPOLA = { hour: 19.1, yaw: 0.587 };

export const EVENTS: EventDef[] = [
  {
    id: 'rome-oro', name: N.events.oro, type: 'circuit', route: 'rome-anello', laps: 1,
    sweep: { from: 18.2, to: 19.3, weather: clear(0.05), sunYaw: 0.907, baseCloud: 0.2 },
    classes: ALL, rivals: ['dario', 'mags', 'celeste', 'nyx', 'pia'], pace: 0.92,
    targets: [0, 0, 0, 92000], reward: 3000,
    blurb: N.blurbs.oro,
  },
  {
    id: 'rome-sampietrini', name: N.events.sampietrini, type: 'timeattack', route: 'rome-trionfi', laps: 1,
    sweep: { from: 7.2, to: 8.0, weather: AFTER_RAIN, sunYaw: 0.3, baseCloud: 0.5 },
    classes: ALL, rivals: [],
    targets: [120000, 108500, 100500, 93500], reward: 4500,
    blurb: N.blurbs.sampietrini,
  },
  {
    id: 'rome-trionfo', name: N.events.trionfo, type: 'sprint', route: 'rome-trionfi', laps: 1,
    sweep: { from: 9.5, to: 10.3, weather: clear(0.05), baseCloud: 0.15 },
    classes: ALL, rivals: ['dario', 'nyx', 'rook', 'mags', 'celeste'], pace: 0.94,
    targets: [0, 0, 0, 85000], reward: 3500,
    blurb: N.blurbs.trionfo,
  },
  {
    id: 'rome-carosello', name: N.events.carosello, type: 'drift', route: 'rome-anello', laps: 2,
    sweep: { from: 21.0, to: 22.0, weather: clear(0.05), sunYaw: -2.896, baseCloud: 0.12 },
    classes: ALL, rivals: [],
    targets: [8000, 16000, 26000, 42000], reward: 5000,
    blurb: N.blurbs.carosello,
  },
  {
    id: 'rome-cupolone', name: N.events.cupolone, type: 'sunset', route: 'rome-anello', laps: 2,
    sweep: { from: 17.77, to: CUPOLA.hour, weather: clear(0.05), sunYaw: CUPOLA.yaw, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [232500, 209500, 193500, 180500], reward: 12000,
    deadline: CUPOLA.hour,
    blurb: N.blurbs.cupolone,
  },
];

export const FIRST_EVENT = 'rome-oro';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'rome-cup', name: N.cup, classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: N.cupBlurb,
    bonus: 15000,
  },
];
