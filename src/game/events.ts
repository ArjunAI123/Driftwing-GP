// The Solmara season: one day of racing, dawn to midnight. Every event sweeps the sky
// from its start hour to its end hour as the race goes on ("Chasing the Sun").

import type { EventDef } from './race';

export const EVENTS: EventDef[] = [
  {
    id: 'golden-corniche', name: 'Golden Hour Corniche', type: 'sprint', route: 'corniche', laps: 1,
    sweep: { from: 17.6, to: 20.3, sunYaw: -2.39, baseCloud: 0.3 }, // sets ahead, over the sea
    classes: ['A', 'B', 'C', 'D'], rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'],
    targets: [0, 0, 0, 92000], reward: 3000,
    blurb: 'Race the sunset along the cliff road. Drift to charge your wing, then glide across the coves.',
  },
];

export const EVENT_BY_ID: Record<string, EventDef> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

/** The event the Drive button starts on a first visit. */
export const FIRST_EVENT = 'golden-corniche';
