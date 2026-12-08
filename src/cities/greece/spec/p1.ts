// P1's acceptance checks (CITY.md 15, P1): ground, routes, events and wiring. Each entry throws on
// a miss. More land here as P1's later work does (sun solves, autopilot races, check entries).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, near, within, all, type Spec } from './assert';
import { GREECE_LAND } from '../land';
import { ROUTES } from '../routes';
import { EVENTS, CHAMPIONSHIPS } from '../events';
import { dist, roadTrack, ROAD_IDS } from '../roadGrid';
import { kit } from '../kit';
import { Track } from '../../../world/track';
import { validateRamps, validateRings } from '../../../world/placements';
import { placeProps } from '../../../world/propsLayout';
import { weatherLabel } from '../../../game/career';
import { RIVALS } from '../../../game/roster';

/** CITY.md 4.2: land.height at these points, to 0.15 m. */
const HEIGHTS: [string, number, number, number][] = [
  ['fishing quay', -304, 50, 9.33], ['the Rock\'s summit', 40, 40, 58.24], ['Parthenon terrace', 62, 76, 60.0],
  ['cape platform', -1960, -258, 66.0], ['orchestra', 18, 206, 19.0], ['dig floor', 300, 304, 28.0],
  ['Kameni', -2560, 300, 41.87], ['Icarus slot', -1650, -360, -11.02], ['Balcony church', -1180, -312, 111.3],
  ['Propylaia', -85, -32, 49.64], ['bell tower', -1240, -306, 111.07], ['mill 1', -805, -540, 77.91],
  ['lighthouse', -2110, -295, 50.64], ['Kato Poli church', -170, 322, 14.36], ['Lykeion', 505, 135, 38.91],
  ['palaestra', 550, 120, 39.03], ['chapel h1', -785, -362, 32.9], ['chapel h2', -445, -410, 60.0],
  ['cove chapel', -1650, -438, 80.17], ['old port', -560, -190, 4.9], ['maiden temple', -5, 8, 55.72],
];

/** CITY.md 5.5: road heights at these stations, to 0.3 m. */
const STATIONS: Record<string, [number, number][]> = {
  'greece-helios': [[470, 12.0], [700, 4.6], [900, 12.1], [1154, 34.5], [1438, 59.6], [1690, 81.9], [2222, 109.9], [2311, 111.2], [2664, 94.7], [3052, 73.9], [3250, 67.5]],
  'greece-akropolis': [[0, 22.7], [276, 13.2], [414, 25.6], [672, 49.6], [820, 56.4], [946, 56.8], [1062, 46.9], [1148, 39.0], [1282, 35.8], [1982, 29.9]],
};

const track = (id: string) => roadTrack(id);

function sourceFiles(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) sourceFiles(p, out);
    else if (/\.(ts|js|mjs)$/.test(f)) out.push(p);
  }
  return out;
}

export const SPECS: Spec[] = [
  {
    name: 'land heights match CITY.md 4.2 (0.15 m)',
    run: () => all(HEIGHTS, ([n, x, z, h]) => near(GREECE_LAND.height(x, z), h, 0.15, n), 'heights'),
  },
  {
    name: 'village and plateau biomes stand where CITY.md 4.1 puts them',
    run: () => {
      check(GREECE_LAND.biome(-1180, -312) === 'village', 'the Balcony church is in the village');
      check(GREECE_LAND.biome(-805, -540) === 'plateau', 'mill 1 is on the plateau');
    },
  },
  {
    name: 'route lengths, grades and gates as CITY.md 5.5',
    run: () => {
      const h = track('greece-helios'), a = track('greece-akropolis');
      near(h.raceEnd * h.ds, 3280, 15, 'Helios length');
      near(a.length, 2239, 10, 'Akropolis length');
      near(h.sAt(h.startIndex), 36, 2, 'Helios start s');
      for (const t of [h, a]) {
        let up = 0, down = 0;
        for (let i = 0; i <= t.raceEnd; i++) { up = Math.max(up, t.grade[i]); down = Math.min(down, t.grade[i]); }
        within(up, 0, 0.0995, `${t.def.id} steepest climb`);
        within(-down, 0, 0.0995, `${t.def.id} steepest descent`);
      }
      const gh = h.gates[0], ga = a.gates[0];
      near(gh.apex, 8.4, 0.5, 'Icarus apex');
      near(ga.apex, 9.5, 0.5, 'Lion Leap apex');
      near(Math.hypot(gh.target[0] - gh.start[0], gh.target[2] - gh.start[2]), 224, 3, 'Icarus span');
      near(Math.hypot(ga.target[0] - ga.start[0], ga.target[2] - ga.start[2]), 225, 3, 'Lion Leap span');
    },
  },
  {
    name: 'road heights at the stations (0.3 m)',
    run: () => all(Object.entries(STATIONS).flatMap(([id, l]) => l.map(([s, y]) => [id, s, y] as const)), ([id, s, y]) => {
      const t = track(id);
      near(t.y[Math.round(s / t.ds) % t.n], y, 0.3, `${id} s ${s}`);
    }, 'stations'),
  },
  {
    name: 'ramps and rings follow the contract; the first race\'s kicker at race m 150-600',
    run: () => {
      for (const id of Object.keys(ROUTES)) {
        const t = new Track(ROUTES[id]());
        const bad = [...validateRamps(t), ...validateRings(t)];
        check(bad.length === 0, `${id}: ${bad.join('; ')}`);
      }
      const first = EVENTS[0];
      const t = track(first.route);
      const kick = (t.def.ramps ?? []).find((r) => r.kind === 'kicker');
      check(!!kick, 'the first race has a kicker');
      within(kick!.s - t.sAt(t.startIndex), 150, 600, 'first kicker race m');
    },
  },
  {
    name: 'roadGrid is within 2 m of brute force',
    run: () => {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const pts = Array.from({ length: 500 }, () => [-2100 + rnd() * 2800, -700 + rnd() * 1100] as const);
      all(pts, ([x, z]) => {
        for (const id of ROAD_IDS) {
          const t = track(id);
          let best = Infinity;
          const segs = t.closed ? t.n : t.n - 1;
          for (let i = 0; i < segs; i++) {
            const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
            const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
            best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
          }
          near(dist(id, x, z), best, 2, `${id} at (${x.toFixed(0)}, ${z.toFixed(0)})`);
        }
      }, 'roadGrid');
    },
    timeout: 30000,
  },
  {
    name: 'the cup: five events through the day, all "Clear", every rival racing',
    run: () => {
      check(CHAMPIONSHIPS.length === 1 && CHAMPIONSHIPS[0].name === 'Helionisos Cup', 'one cup, the Helionisos Cup');
      check(CHAMPIONSHIPS[0].events.join() === EVENTS.map((e) => e.id).join(), 'the cup runs every event in order');
      for (let k = 1; k < EVENTS.length; k++) check(EVENTS[k].sweep.from > EVENTS[k - 1].sweep.from, `${EVENTS[k].id} starts later in the day`);
      for (const e of EVENTS) check(weatherLabel(e) === 'Clear', `${e.id} is labelled ${weatherLabel(e)}`);
      const racing = new Set(EVENTS.flatMap((e) => e.rivals));
      for (const r of RIVALS) check(racing.has(r.id), `${r.id} races in the cup`);
    },
  },
  {
    name: 'placeProps keeps every fixed prop on both routes',
    run: () => {
      for (const id of ROAD_IDS) {
        const t = track(id);
        const want = kit.props.fixed!(t).length;
        const got = placeProps(t).length;
        check(got >= want, `${id}: ${want - got} of ${want} fixed props dropped`);
      }
    },
    timeout: 30000,
  },
  {
    name: 'no lettering: nothing under src/cities/greece draws text',
    run: () => {
      const bad = new RegExp(['fill', 'Text|stroke', 'Text'].join(''));
      const hits = sourceFiles(fileURLToPath(new URL('..', import.meta.url))).filter((f) => bad.test(readFileSync(f, 'utf8')));
      check(hits.length === 0, `text drawing in ${hits.join(', ')}`);
    },
  },
];
