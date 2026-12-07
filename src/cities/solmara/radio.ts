// The coast's own radio lines: Halvard Pass and the tarn (scoped by event or route id).

import type { RadioLine } from '../types';

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

export const RADIO: Record<string, RadioLine[]> = {
  'start_halvard-hillclimb': [
    L('tess_halvard_climb_1', 'tess', 'Just you, the clock and a hundred and seventy metres of mountain. Fill the wing on the Flats and the Gap is yours.'),
    L('tess_halvard_climb_2', 'tess', 'The cloud is lifting off the col. Brake late, the hill helps you stop.'),
  ],
  'start_tarnside-drift': [
    L('tess_tarnside_start_1', 'tess', 'No clock today. Every slide on the Flats and the Rim counts double, so link all four bends and hold the long left above the tarn.'),
  ],
  'start_halvard-first-light': [
    L('tess_halvard_dawn_1', 'tess', 'Lights on, it is still dark under the pines. Climb out of the mist and meet the sun at the col.'),
    L('tess_halvard_dawn_2', 'tess', 'Halvard Pass, all uphill. Drift the Flats to charge the wing, then fly the Gap.'),
  ],
  wingFull_halvard: [L('tess_halvard_wing_1', 'tess', 'Wing is full. Save it for the Gap: straight up the cleft, foot flat.')],
  // fires for "Too slow" and "Bad angle" alike, so it names neither
  gateRefused_halvard: [L('tess_halvard_gate_1', 'tess', 'The gate is shut. Square up and carry more speed out of Knoll Bend.')],
  glideClean_halvard: [L('tess_halvard_glide_1', 'tess', 'Over the loop! Three corners gone.')],
  glideRough_halvard: [L('tess_halvard_rough_1', 'tess', 'Heavy landing, and the Kink is right there. Brake first, then turn.')],
  driftZone: [L('tess_zone_1', 'tess', 'Drift zone. Every slide counts double in here.')],
  driftZone_halvard: [
    L('tess_halvard_zone_1', 'tess', 'Drift zone! Every slide from here to the end of the Rim counts double.'),
    L('tess_halvard_zone_2', 'tess', 'Into the Flats. Hang the tail out, it all counts twice to the end of the Rim.'),
  ],
  lead_halvard: [L('tess_halvard_lead_1', 'tess', 'You are leading up the pass. The col hairpins are tight, brake early.')],
  lostLead_halvard: [L('tess_halvard_lost_1', 'tess', 'They got you on the climb. Brake later and take it back.')],
  respawn_halvard: [L('tess_halvard_reset_1', 'tess', 'Reset. The mountain is not going anywhere.')],
  // a solo event always finishes first, so "First to the col!" belongs to the race alone
  'win_halvard-first-light': [L('tess_halvard_win_1', 'tess', 'First to the col! That is how you climb a mountain.')],
  'win_halvard-hillclimb': [L('tess_halvard_climb_done_1', 'tess', 'Top of the pass! Check the clock.')],
  'win_tarnside-drift': [L('tess_tarnside_done_1', 'tess', 'Over the col. Let us see that score.')],
  podium_halvard: [L('tess_halvard_podium_1', 'tess', 'Podium at the top of the pass. Now you know the way up.')],
  finish_halvard: [L('tess_halvard_finish_1', 'tess', 'Over the col and home. The mountain will still be here tomorrow.')],
  passed_mags_halvard: [L('mags_halvard_pass_1', 'mags', 'Hills do not forgive. Neither do I.')],
  'passed_nyx_halvard-first-light': [L('nyx_halvard_pass_1', 'nyx', 'First light is my cue to leave you behind.')],
  passed_dario_halvard: [L('dario_halvard_pass_1', 'dario', 'Did you see that slide? Magnifico!')],
  passed_celeste_halvard: [L('celeste_halvard_pass_1', 'celeste', 'Thin air, same rules. Smooth is fast.')],
  bump_mags_halvard: [L('mags_halvard_bump_1', 'mags', 'Not on my mountain.')],
  bump_nyx_halvard: [L('nyx_halvard_bump_1', 'nyx', 'Careful. It is a long way down.')],
  bump_dario_halvard: [L('dario_halvard_bump_1', 'dario', 'Hey! Mountain roads, mountain manners!')],
  bump_celeste_halvard: [L('celeste_halvard_bump_1', 'celeste', 'Easy. There is a drop on that side.')],
};
