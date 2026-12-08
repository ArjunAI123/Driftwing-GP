// Team radio: short lines from Tess, your crew chief, and the odd jab from a rival.
// Every line has a stable id; scripts/gen-voice.ts bakes public/voice/<id>.mp3 from
// this list ahead of time, and the game plays the file when it exists. Subtitles
// always show, so the game reads the same with or without the voice files.

import type { RadioLine } from '../cities/types';
import { CITY_RADIO } from '../cities';

export type { RadioLine };

const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });

/** The shared lines. A city adds its own, scoped by event, route or city id (src/cities/<id>/radio.ts):
 *  Radio tries `${group}_${event id}`, then `${group}_${route id}`, then `${group}_${city id}`. */
const SHARED: Record<string, RadioLine[]> = {
  start: [
    L('tess_start_1', 'tess', 'Sun is dropping fast. Drift to charge the wing, then take the shortcut.'),
    L('tess_start_2', 'tess', 'Clean start, no heroics in the first corner. The wing does the heavy lifting.'),
    L('tess_start_3', 'tess', 'Lights are out soon. Keep it tidy and chase that sun.'),
  ],
  wingFull: [
    L('tess_wing_1', 'tess', 'Wing is charged. Next gate, line it up and keep your foot in.'),
    L('tess_wing_2', 'tess', 'Full wing. Follow the cyan markers to the ramp.'),
  ],
  gateRefused: [
    L('tess_gate_slow', 'tess', 'Too slow for the gate. Carry more speed onto the ramp.'),
    L('tess_gate_angle', 'tess', 'Square up to the ramp, or the gate stays shut.'),
  ],
  glideClean: [
    L('tess_glide_1', 'tess', 'Beautiful landing! That is time in the bank.'),
    L('tess_glide_2', 'tess', 'Textbook. Nobody even saw you go.'),
    L('tess_glide_3', 'tess', 'Clean! Use that burst.'),
  ],
  glideRough: [
    L('tess_rough_1', 'tess', 'Bit heavy on the landing. Nose straight next time.'),
  ],
  driftZone: [L('tess_zone_1', 'tess', 'Drift zone. Every slide counts double in here.')],
  lead: [
    L('tess_lead_1', 'tess', 'You are leading! Eyes forward.'),
    L('tess_lead_2', 'tess', 'P1. Now make it stick.'),
  ],
  lostLead: [
    L('tess_lost_1', 'tess', 'Lost the lead. Plenty of road left.'),
  ],
  finalLap: [
    L('tess_final_1', 'tess', 'Final lap. Everything you have got.'),
  ],
  respawn: [
    L('tess_reset_1', 'tess', 'Reset. Shake it off.'),
  ],
  win: [
    L('tess_win_1', 'tess', 'Yes! Winner! What a drive!'),
  ],
  // main.ts adds the 'sunset' scope when the sun is going down as the player wins
  win_sunset: [
    L('tess_win_2', 'tess', 'P1 at sunset. The whole world saw that.'),
  ],
  podium: [
    L('tess_podium_1', 'tess', 'Podium. Good points, and the wing work is getting sharper.'),
  ],
  finish: [
    L('tess_finish_1', 'tess', 'Over the line. We will find the time, run it again.'),
  ],
  // rivals, keyed by id
  passed_mags: [L('mags_pass_1', 'mags', 'Stay in my mirrors, rookie.')],
  passed_nyx: [L('nyx_pass_1', 'nyx', 'Too slow. Sun is going down on you.')],
  passed_dario: [L('dario_pass_1', 'dario', 'Ciao! See you at the finish.')],
  passed_celeste: [L('celeste_pass_1', 'celeste', 'Smooth is fast. Try it sometime.')],
  bump_mags: [L('mags_bump_1', 'mags', 'Hands off the paint.')],
  bump_nyx: [L('nyx_bump_1', 'nyx', 'Oh, you want to play?')],
  bump_dario: [L('dario_bump_1', 'dario', 'Hey! Watch the bodywork!')],
  bump_celeste: [L('celeste_bump_1', 'celeste', 'Really? Was that necessary?')],
};

export const RADIO: Record<string, RadioLine[]> = { ...SHARED, ...CITY_RADIO };

export const SPEAKERS: Record<string, string> = {
  tess: 'Tess', mags: 'Mags', nyx: 'Nyx', dario: 'Dario', celeste: 'Celeste',
};

/** Picks lines, avoids repeats and keeps the radio from talking over itself. */
export class Radio {
  private busyUntil = 0;
  private lastUse: Record<string, number> = {};
  private recent = new Set<string>();
  enabled = true;
  /** Groups tried before the plain one, in order: main.ts sets [event id, route id], so an event
   *  or a route can have its own lines. */
  scope: string[] = [];

  constructor(
    private show: (who: string, text: string, seconds: number, speaker: string) => void,
    /** plays the baked voice line if it exists; returns its length in seconds or 0 */
    private play: (id: string) => number = () => 0,
  ) {}

  reset() {
    this.busyUntil = 0;
    this.lastUse = {};
  }

  private pick(key: string): RadioLine[] | undefined {
    for (const s of this.scope) {
      const l = RADIO[`${key}_${s}`];
      if (l?.length) return l;
    }
    return RADIO[key];
  }

  /** key: a RADIO group (the scope may swap in its own lines). cooldown: seconds before this
   *  group can speak again, scoped lines or not. */
  say(key: string, now: number, opts: { cooldown?: number; force?: boolean } = {}) {
    if (!this.enabled) return false;
    const lines = this.pick(key);
    if (!lines?.length) return false;
    if (!opts.force && now < this.busyUntil) return false;
    if (now < (this.lastUse[key] ?? -Infinity) + (opts.cooldown ?? 12)) return false;
    const fresh = lines.filter((l) => !this.recent.has(l.id));
    const pool = fresh.length ? fresh : lines;
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.recent.add(line.id);
    if (this.recent.size > 12) this.recent.delete(this.recent.values().next().value!);
    const voiced = this.play(line.id);
    const seconds = Math.max(2.6, voiced || 1.2 + line.text.length * 0.055);
    this.show(SPEAKERS[line.who] ?? line.who, line.text, seconds + 0.4, line.who);
    this.busyUntil = now + seconds;
    this.lastUse[key] = now;
    return true;
  }
}
