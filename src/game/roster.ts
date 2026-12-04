// The people of Driftwing GP: your crew chief and the rivals of the Solmara season.
// All original characters.

import type { AIStyle } from './ai';

export interface Rival {
  id: string;
  name: string;
  short: string;
  colour: string;
  car: string;
  style: AIStyle;
  bio: string;
  /** has recorded radio lines */
  voiced: boolean;
}

export const CREW_CHIEF = { id: 'tess', name: 'Tess Marlow', role: 'Crew chief' };

export const RIVALS: Rival[] = [
  {
    id: 'mags', name: 'Marisol "Mags" Ferro', short: 'Mags', colour: '#1d5fd1', car: 'albatross', voiced: true,
    bio: 'Three-time Solmara champion. Clean lines, no mercy, never misses a braking point.',
    style: { id: 'mags', name: 'Mags', skill: 0.9, aggression: 0.45, line: 0.97, consistency: 0.95 },
  },
  {
    id: 'nyx', name: 'Nyx Calder', short: 'Nyx', colour: '#7a3cc2', car: 'gannet', voiced: true,
    bio: 'Only races after sundown if she can help it. Late on the brakes, later on apologies.',
    style: { id: 'nyx', name: 'Nyx', skill: 0.86, aggression: 0.85, line: 0.82, consistency: 0.82 },
  },
  {
    id: 'dario', name: 'Dario Venn', short: 'Dario', colour: '#e8a020', car: 'cormorant', voiced: true,
    bio: 'A showman from Porto Lume who would rather slide past you than overtake you.',
    style: { id: 'dario', name: 'Dario', skill: 0.8, aggression: 0.6, line: 0.76, consistency: 0.78 },
  },
  {
    id: 'celeste', name: 'Celeste Arden', short: 'Celeste', colour: '#33a6d6', car: 'shearwater', voiced: true,
    bio: 'A rookie test pilot who learned to drive on airfields. Calm voice, fast hands.',
    style: { id: 'celeste', name: 'Celeste', skill: 0.88, aggression: 0.5, line: 0.92, consistency: 0.9 },
  },
  {
    id: 'rook', name: 'Hollis Rook', short: 'Rook', colour: '#9aa3ad', car: 'cormorant', voiced: false,
    bio: 'Drives like the road owes him money.',
    style: { id: 'rook', name: 'Rook', skill: 0.78, aggression: 0.9, line: 0.72, consistency: 0.8 },
  },
  {
    id: 'pia', name: 'Pia Okafor', short: 'Pia', colour: '#1f6b52', car: 'puffin', voiced: false,
    bio: 'Rally kid with a hatchback older than she is.',
    style: { id: 'pia', name: 'Pia', skill: 0.76, aggression: 0.55, line: 0.8, consistency: 0.78 },
  },
];

export const RIVAL_BY_ID: Record<string, Rival> = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

/** Championship points by finishing position. */
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
