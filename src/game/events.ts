// Events: every city's season comes from src/cities, merged in tour order. Every event sweeps
// the sky from its start hour to its end hour as the race goes on ("Chasing the Sun"), and some
// bring the weather in with them. Races (sprints and circuits) score championship points against
// the rivals; drift, time-attack and sunset events are solo runs for medals. Medal targets come
// from timing the AI driver (scripts/time-events.ts).

import type { EventType } from './race';
import type { Championship } from '../cities/types';
import { CHAMPIONSHIPS } from '../cities';

export type { Championship } from '../cities/types';
export { EVENTS, EVENT_BY_ID, CHAMPIONSHIPS, FIRST_EVENT } from '../cities';

export const CHAMPIONSHIP_OF: Record<string, Championship> = Object.fromEntries(
  CHAMPIONSHIPS.flatMap((c) => c.events.map((e) => [e, c])),
);

/** Races score championship points; the others are solo runs for medals. */
export function isRace(type: EventType) {
  return type === 'sprint' || type === 'circuit';
}

export const TYPE_LABEL: Record<EventType, string> = {
  sprint: 'Sprint', circuit: 'Circuit', drift: 'Drift', timeattack: 'Time attack', sunset: 'Race the sunset',
};
