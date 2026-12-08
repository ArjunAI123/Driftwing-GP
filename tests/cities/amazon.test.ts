// Sumaúma Falls (the Amazon): one describe block per build package (CITY.md 2.1). Each package
// edits only its own block, so merges touch separate hunks.

import { describe, it } from 'vitest';

// ---------------------------------------------------------------- P1

// P1's imports sit with its block (imports are hoisted), each a namespace with a p1 prefix, so
// the other packages' blocks can import what they like without a clash.
import * as p1Track from '../../src/world/track';
import * as p1Place from '../../src/world/placements';
import * as p1Tod from '../../src/render/tod';
import * as p1Props from '../../src/world/propsLayout';
import * as p1Cities from '../../src/cities';
import * as p1Terrain from '../../src/cities/amazon/terrain';
import * as p1Land from '../../src/cities/amazon/land';
import * as p1Places from '../../src/cities/amazon/places';
import * as p1Routes from '../../src/cities/amazon/routes';
import * as p1Events from '../../src/cities/amazon/events';
import * as p1Radio from '../../src/cities/amazon/radio';
import * as p1Sky from '../../src/cities/amazon/sky';
import * as p1Checks from '../../src/cities/amazon/checks';
import * as p1RoadDist from '../../src/cities/amazon/roadDist';
import { amazon as p1Amazon } from '../../src/cities/amazon';

describe('P1 ground, routes and events', () => {
  const timed = (id: string) => {
    const t0 = performance.now();
    const t = new p1Track.Track(p1Routes.ROUTES[id]());
    return { t, ms: performance.now() - t0 };
  };
  const S = timed('amazon-canopy'), C = timed('amazon-varzea');
  const sprint = S.t, circuit = C.t;
  const tracks = [sprint, circuit];
  const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
  /** smallest gap (m) from a disc to the corridor edge of either route */
  const corridorGap = (x: number, z: number, r: number) => {
    let best = Infinity;
    for (const t of tracks) {
      const n = t.closed ? t.n : t.n - 1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % t.n;
        const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[i] + t.shoulder) - r);
      }
    }
    return best;
  };

  it('holds the heights and zones of CITY.md 4.2 (±0.15 m)', ({ expect }) => {
    const P: [number, number, number, string][] = [
      [78, -508, 51.71, 'clearing'], [290, -345, 50.49, 'clearing'], [-565, -42, 5.13, 'varzea'], [476.8, -199.8, 49.46, 'terra'],
      [471.2, -168.2, 45.33, 'face'], [150, -472, 38.04, 'gorge'], [70, 478, 3.0, 'varzea'], [108, 540, 4.28, 'varzea'],
      [1295, 384, 0.58, 'beach'], [1295, 345, 3.46, 'varzea'], [230, -398, 51.07, 'clearing'], [-235, 518, -0.7, 'river'],
      [-360, 108, 0.4, 'beach'], [123.4, -505, 52.53, 'terra'], [171.1, -473.6, 52.32, 'terra'],
    ];
    for (const [x, z, h, zone] of P) {
      expect(p1Terrain.amazonHeight(x, z), `(${x}, ${z})`).toBeCloseTo(h, 0);
      expect(near(p1Terrain.amazonHeight(x, z), h, 0.15), `(${x}, ${z})`).toBe(true);
      // the table's zones; its '(clearing)' rows are clearings to the kit, as is the Mother Tree's glade
      expect(p1Terrain.zoneAt(x, z), `(${x}, ${z})`).toBe(zone === 'clearing' ? 'terra' : zone);
      if (zone === 'clearing') expect(p1Land.biomeAt(x, z)).toBe('clearing');
    }
    // the Sun Terrace is terra firme inside its clearing; the tepuis left the land
    expect(p1Terrain.amazonHeight(520, -2900)).toBeLessThan(200);
    // the plateau river holds water at 47.5, never over the gorge's pit
    expect(p1Terrain.plateauWaterAt(140, -800)).toBe(p1Places.AMZ.plateauWater);
    expect(p1Terrain.plateauWaterAt(150, -430)).toBeNull();
    expect(p1Amazon.land.waters[0].level).toBe(47.5);
  });

  it('paints the ground in range for every biome', ({ expect }) => {
    const o = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
    for (const [x, z] of [[78, -508], [-565, -42], [471.2, -168.2], [150, -472], [1295, 384], [-235, 518], [290, -345], [-300, 540], [600, 900], [140, -800]]) {
      for (const rd of [0, 2, 20, 99]) {
        const h = p1Terrain.amazonHeight(x, z);
        p1Land.ground(x, z, h, 0.8, rd, 'canopy', o);
        for (const v of [o.r, o.g, o.b, o.veg, o.rock]) expect(v >= 0 && v <= 1, `(${x}, ${z})`).toBe(true);
        expect(o.tone >= 0 && o.tone <= 2, `(${x}, ${z})`).toBe(true);
      }
    }
  });

  it('builds each route in under 300 ms', ({ expect }) => {
    // the best of three, so a busy machine's first, cold build doesn't decide it
    const best = (id: string, first: number) => Math.min(first, timed(id).ms, timed(id).ms);
    expect(best('amazon-canopy', S.ms)).toBeLessThan(300);
    expect(best('amazon-varzea', C.ms)).toBeLessThan(300);
  });

  it('pins the sprint\'s numbers (CITY.md 5.4)', ({ expect }) => {
    const t = sprint;
    expect(near(t.length, 3870, 2)).toBe(true);
    expect(t.sAt(t.startIndex)).toBe(36);
    expect(t.sAt(t.finishIndex)).toBe(3840);
    let minR = Infinity, minAt = 0, maxG = 0, maxAt = 0;
    for (let i = 0; i <= t.raceEnd; i++) {
      const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
      if (r < minR) { minR = r; minAt = t.sAt(i); }
      if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxAt = t.sAt(i); }
    }
    expect(near(minR, 22.7, 0.3) && near(minAt, 2186, 4)).toBe(true);
    expect(near(maxG, 0.099, 0.002) && near(maxAt, 1590, 4)).toBe(true);
    expect(maxG).toBeLessThanOrEqual(0.1);
  });

  it('pins the circuit\'s numbers (CITY.md 5.4)', ({ expect }) => {
    const t = circuit;
    expect(near(t.length, 1829, 2)).toBe(true);
    let minR = Infinity, maxG = 0;
    for (let i = 0; i < t.n; i++) {
      minR = Math.min(minR, 1 / Math.max(Math.abs(t.curv[i]), 1e-6));
      maxG = Math.max(maxG, Math.abs(t.grade[i]));
    }
    expect(near(minR, 35.6, 0.3)).toBe(true);
    expect(near(maxG, 0.077, 0.002)).toBe(true);
  });

  it('keeps the sprint 71 m from itself where it doubles back', ({ expect }) => {
    const t = sprint;
    let best = Infinity;
    for (let i = 0; i <= t.raceEnd; i += 1) {
      for (let j = i + 75; j <= t.raceEnd; j += 1) { // 150 m of road apart
        const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
        if (d < best) best = d;
      }
    }
    expect(near(best, 71.0, 1.5), `${best.toFixed(1)} m`).toBe(true);
  });

  /** Bridge stretches (road m) and the deck's height at each end. */
  const bridges = (t: p1Track.Track) => {
    const out: [number, number, number, number][] = [];
    const end = t.closed ? t.n : t.raceEnd + 1;
    let a = -1;
    for (let i = 0; i <= end; i++) {
      const b = i < end && t.bridge[i] === 1;
      if (b && a < 0) a = i;
      if (!b && a >= 0) { out.push([t.sAt(a), t.sAt(i - 1), t.y[a], t.y[i - 1]]); a = -1; }
    }
    return out;
  };

  it('puts the bridges where CITY.md 5.4 says (±2 m)', ({ expect }) => {
    const want: [number, number, number, number][] = [[780, 822, 5.0, 5.0], [1178, 1560, 9.5, 45.5], [2076, 2112, 53.4, 53.4], [2732, 2944, 39.5, 19.0]];
    const got = bridges(sprint);
    expect(got.length).toBe(want.length);
    got.forEach((g, k) => {
      for (let m = 0; m < 2; m++) expect(near(g[m], want[k][m], 2), `sprint span ${k}`).toBe(true);
      for (let m = 2; m < 4; m++) expect(near(g[m], want[k][m], 0.15), `sprint deck ${k}`).toBe(true);
    });
    const c = bridges(circuit);
    expect(c.length).toBe(1);
    expect(near(c[0][0], 1207, 2) && near(c[0][1], 1579, 2) && near(c[0][2], 1.8, 0.05)).toBe(true);
  });

  it('opens the edges CITY.md 5.4 says (±4 m), with open edges and Brink off', ({ expect }) => {
    const open = (t: p1Track.Track) => {
      let m = 0;
      for (let i = 0; i < (t.closed ? t.n : t.raceEnd + 1); i++) if (t.barrierAt(i) === 'none') m += t.ds;
      return m;
    };
    expect(near(open(sprint), 956, 4)).toBe(true);
    expect(near(open(circuit), 172, 4)).toBe(true);
    expect(p1Places.OPEN_EDGES).toBe(false);
    expect(p1Places.BRINK_OPEN).toBe(false);
  });

  it('flies the two wing gates as pinned, and GATE_LINES match Track\'s glides (±0.05 m)', ({ expect }) => {
    const want = [
      { t: sprint, lip: 1962, land: 2234, span: 198, round: 272, apex: 7.8, lat: 4.9 },
      { t: circuit, lip: 1301, land: 1569, span: 228, round: 268, apex: 5.0, lat: 4.87 },
    ];
    for (const w of want) {
      const g = w.t.gates[0];
      expect(near(w.t.sAt(g.launch), w.lip, 2) && near(w.t.sAt(g.land), w.land, 2)).toBe(true);
      expect(near(g.span, w.span, 1)).toBe(true);
      let road = 0;
      for (let i = g.launch; i !== g.land; i = w.t.idx(i + 1)) road += w.t.ds;
      expect(near(road, w.round, 2)).toBe(true);
      expect(near(g.apex, w.apex, 0.05)).toBe(true);
      const line = p1Places.GATE_LINES.find((l) => l.route === w.t.def.id)!;
      for (let k = 0; k < 3; k++) {
        expect(near(line.start[k], g.start[k], 0.05)).toBe(true);
        expect(near(line.target[k], g.target[k], 0.05)).toBe(true);
      }
      expect(near(line.lat, (g.side * (g.latIn + g.latOut)) / 2, 0.05)).toBe(true);
      expect(near(line.lat, w.lat, 0.05)).toBe(true);
      expect(near(line.apex, g.apex, 0.05)).toBe(true);
      // the glide's mid-point keeps to glideShape
      const mid = (line.start[1] + line.target[1]) / 2 + line.apex * p1Track.glideShape(0.5);
      expect(mid).toBeGreaterThan(Math.max(line.start[1], line.target[1]));
    }
  });

  it('passes the contract\'s ramp and ring rules, with flight zones and rings as pinned', ({ expect }) => {
    for (const t of tracks) {
      expect(p1Place.validateRamps(t), t.def.id).toEqual([]);
      expect(p1Place.validateRings(t), t.def.id).toEqual([]);
    }
    const zones = (t: p1Track.Track) => p1Place.rampFlightZones(t.def).map((z) => [z.from, z.to]);
    expect(zones(sprint)).toEqual(p1Places.FLIGHT_SPANS['amazon-canopy']);
    expect(zones(circuit)).toEqual(p1Places.FLIGHT_SPANS['amazon-varzea']);
    const rings: [p1Track.Track, [number, number, number, number][]][] = [
      [sprint, [[-235.1, 13.4, 115.1, -1.571], [-469.7, 14.7, 67.9, -2.442], [149.3, 60.5, -427.4, 1.596], [591.5, 49.9, -165.6, 1.414]]],
      [circuit, [[-368.7, 13.5, 230.7, -0.489], [-235.1, 7.5, 549.9, 1.592]]],
    ];
    for (const [t, want] of rings) {
      const got = p1Place.resolveRings(t);
      expect(got.length).toBe(want.length);
      got.forEach((q, k) => {
        expect(q, `${t.def.id} ring ${k}`).not.toBeNull();
        expect(near(q!.x, want[k][0], 0.2) && near(q!.y, want[k][1], 0.2) && near(q!.z, want[k][2], 0.2), `${t.def.id} ring ${k}`).toBe(true);
        expect(near(q!.yaw, want[k][3], 0.002), `${t.def.id} ring ${k} yaw`).toBe(true);
      });
    }
    // the first race's kicker: the Hollow Jump's lip 590 race m in (the brief's 150-600)
    const first = Math.min(...(sprint.def.ramps ?? []).filter((r) => r.kind === 'kicker').map((r) => r.s)) - sprint.sAt(sprint.startIndex);
    expect(first).toBe(590);
    expect(first >= 150 && first <= 600).toBe(true);
  });

  it('keeps checkpoints, kickers and drift zones apart (CITY.md 5.4)', ({ expect }) => {
    const cps = sprint.checkpoints.map((k) => sprint.sAt(k)).filter((s) => s !== sprint.sAt(sprint.finishIndex));
    expect(cps).toEqual([406, 776, 1146, 1516, 1886, 2256, 2626, 2996, 3366]);
    for (const t of tracks) {
      const ramps = t.def.ramps ?? [];
      const zones = p1Place.rampFlightZones(t.def);
      for (const k of t.checkpoints) {
        const s = t.sAt(k);
        for (const z of zones) expect(s > z.from && s < z.to, `${t.def.id} checkpoint ${s}`).toBe(false);
        for (const r of ramps) expect(s > r.s - (r.len ?? 16) - 2 && s < r.s + 2, `${t.def.id} checkpoint ${s} on a kicker`).toBe(false);
      }
      for (const d of t.def.driftZones ?? []) {
        for (const r of ramps) {
          const lo = r.s - (r.len ?? 16);
          expect(r.s > d.from && lo < d.to, `${t.def.id} kicker ${r.s} in ${d.name}`).toBe(false);
        }
      }
    }
  });

  it('keeps every check entry on legal ground, clear of both roads, and placed', ({ expect }) => {
    // The placer keeps its own 0.5 m margin over check-world's 4 m and leaves out fixed props inside
    // it: these stand 4.0-4.5 m out (legal, but not placed). The Brink anchors stand at the bridge's
    // ends, 2.9 m beyond its corridor, behind its rail (an open problem in DECISIONS.md).
    const unplaced = new Set(['platform-trunk', 'jaguar', 'leap-pole', 'lily-pole', 'brink-anchor']);
    for (const t of tracks) {
      const fixed = p1Checks.checkProps(t);
      const placed = p1Props.placeProps(t).filter((p) => p1Checks.CHECK_KINDS.has(p.kind));
      for (const f of fixed) {
        const got = placed.some((p) => p.kind === f.kind && p.x === f.x && p.z === f.z);
        if (!unplaced.has(f.kind)) expect(got, `${t.def.id}: ${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) placed`).toBe(true);
        if (f.arch || f.water) continue;
        const r = f.radius ?? p1Checks.CHECK_SIZES[f.kind].radius;
        const gap = corridorGap(f.x, f.z, r);
        if (f.kind === 'brink-anchor') expect(gap).toBeGreaterThan(2.5);
        else if (!f.underGlide) expect(gap, `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).toBeGreaterThanOrEqual(4);
        expect(p1Terrain.amazonHeight(f.x, f.z), `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) on water`).toBeGreaterThan(0);
      }
    }
    // about 40 root fins plus the Hollow's five butt flanges
    const fins = p1Places.ROOT_FINS.filter((f) => !f.flange);
    expect(fins.length >= 35 && fins.length <= 45).toBe(true);
    expect(p1Places.ROOT_FINS.filter((f) => f.flange).length).toBe(5);
    for (const f of fins) expect(f.h >= 2 && f.h <= 6 && f.len >= 8 && f.len <= 16).toBe(true);
  });

  it('keeps overhead things out of the flight zones and tall things off the glides (§11.4)', ({ expect }) => {
    const lineGap = (l: p1Places.GateLine, x: number, z: number) => {
      const ax = l.start[0], az = l.start[2], dx = l.target[0] - ax, dz = l.target[2] - az;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - dx * u, z - az - dz * u);
    };
    for (const t of tracks) {
      const zones = p1Place.rampFlightZones(t.def);
      const inZone = (s: number) => zones.some((z) => s >= z.from && s <= z.to);
      for (const f of p1Checks.checkProps(t)) {
        const height = f.height ?? p1Checks.CHECK_SIZES[f.kind].height;
        const r = f.radius ?? p1Checks.CHECK_SIZES[f.kind].radius;
        if (f.arch) {
          // the beam over a flight zone is at least road + 16 m
          const i = t.nearestGlobal(f.x, f.z);
          if (inZone(t.sAt(i))) expect((f.y ?? 0) + f.arch.clear - t.y[i], `${f.kind} over s ${t.sAt(i)}`).toBeGreaterThanOrEqual(16 - 1e-6);
          continue;
        }
        if (height <= 10) continue;
        for (const l of p1Places.GATE_LINES) expect(lineGap(l, f.x, f.z) - r, `${f.kind} from ${l.name}`).toBeGreaterThanOrEqual(28.6);
        // 20 m beyond the corridor of every flight zone's road
        for (const z of zones) {
          for (let s = z.from; s <= z.to; s += t.ds) {
            const i = t.idx(Math.round(s / t.ds));
            const gap = Math.hypot(f.x - t.x[i], f.z - t.z[i]) - (t.halfW[i] + t.shoulder) - r;
            expect(gap, `${f.kind} near ${t.def.id} s ${s}`).toBeGreaterThanOrEqual(20);
          }
        }
      }
    }
  });

  it('leaves room for the causeway\'s crowd group behind the ruin wall', ({ expect }) => {
    const i = sprint.idx(Math.round(2575 / sprint.ds));
    const p = sprint.pointAt(i, sprint.halfW[i] + sprint.shoulder + 6);
    expect(corridorGap(p.x, p.z, 1.5)).toBeGreaterThanOrEqual(4);
    expect(p1Terrain.amazonHeight(p.x, p.z)).toBeGreaterThan(1);
  });

  it('builds the road-distance grid fast and true (within 2 m of brute force)', ({ expect }) => {
    // the best of three builds, so a busy machine's first, cold build doesn't decide it
    let ms = Infinity;
    for (let k = 0; k < 3; k++) {
      const t0 = performance.now();
      p1RoadDist.buildRoadDist();
      ms = Math.min(ms, performance.now() - t0);
    }
    expect(ms).toBeLessThan(150);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const brute = (x: number, z: number) => {
      let best = Infinity;
      for (const t of tracks) {
        const n = t.closed ? t.n : t.n - 1;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % t.n;
          const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
          best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
        }
      }
      return best;
    };
    let n = 0, worst = 0;
    while (n < 1000) {
      const t = tracks[rnd() < 0.67 ? 0 : 1];
      const i = Math.floor(rnd() * t.n), a = rnd() * Math.PI * 2, r = rnd() * 300;
      const x = t.x[i] + Math.cos(a) * r, z = t.z[i] + Math.sin(a) * r;
      const b = brute(x, z);
      if (b > 300) continue;
      worst = Math.max(worst, Math.abs(p1RoadDist.roadDist(x, z) - Math.min(255, b)));
      n++;
    }
    expect(worst).toBeLessThanOrEqual(2);
    expect(p1RoadDist.roadDist(5000, 5000)).toBe(255);
  });

  it('runs the Sumaúma Cup exactly as CITY.md 12.1', ({ expect }) => {
    const E = p1Events.EVENTS;
    const row = (id: string) => E.find((e) => e.id === id)!;
    expect(E.map((e) => [e.id, e.name, e.type, e.route, e.laps])).toEqual([
      ['amazon-golden-canopy', 'Golden Canopy', 'sprint', 'amazon-canopy', 1],
      ['amazon-buttress-ballet', 'Buttress Ballet', 'drift', 'amazon-canopy', 1],
      ['amazon-cloudburst', 'Cloudburst', 'sprint', 'amazon-canopy', 1],
      ['amazon-sun-in-the-crown', 'Sun in the Crown', 'sunset', 'amazon-varzea', 2],
      ['amazon-firefly-night', 'Firefly Night', 'circuit', 'amazon-varzea', 5],
    ]);
    expect(E.map((e) => [e.sweep.sunYaw, e.sweep.baseCloud, e.reward])).toEqual([
      [-1.0, 0.35, 4000], [0, 0.3, 4500], [0.4, 0.6, 6000], [p1Events.CROWN.yaw, 0.2, 7000], [0, 0.25, 12000],
    ]);
    expect([row('amazon-golden-canopy').sweep.from, row('amazon-golden-canopy').sweep.to]).toEqual([17, 20]);
    expect([row('amazon-buttress-ballet').sweep.from, row('amazon-buttress-ballet').sweep.to]).toEqual([8, 9.2]);
    expect([row('amazon-cloudburst').sweep.from, row('amazon-cloudburst').sweep.to]).toEqual([14.6, 16.2]);
    expect([row('amazon-firefly-night').sweep.from, row('amazon-firefly-night').sweep.to]).toEqual([18.6, 21.4]);
    expect(row('amazon-golden-canopy').sweep.weather).toBe(p1Sky.HUMID_HAZE);
    expect(row('amazon-buttress-ballet').sweep.weather).toBe(p1Sky.MORNING_STEAM);
    expect(row('amazon-cloudburst').sweep.weather).toBe(p1Sky.CLOUDBURST);
    expect(row('amazon-firefly-night').sweep.weather).toBe(p1Sky.FIREFLY_NIGHT);
    expect(row('amazon-sun-in-the-crown').sweep.weather).toEqual(p1Sky.clear(0.2));
    expect(E.map((e) => e.rivals)).toEqual([
      ['mags', 'nyx', 'dario', 'celeste', 'rook'], [], ['nyx', 'dario', 'celeste', 'rook', 'pia'], [], ['nyx', 'mags', 'celeste', 'dario', 'pia'],
    ]);
    expect(E.map((e) => e.targets)).toEqual([
      [0, 0, 0, 104500], [2000, 4000, 6000, 10000], [0, 0, 0, 112500], [140000, 126500, 116500, 108500], [0, 0, 0, 266000],
    ]);
    for (const e of E) {
      expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
      expect(e.pace).toBeUndefined();
    }
    const cup = p1Events.CHAMPIONSHIPS;
    expect(cup.length).toBe(1);
    expect(cup[0]).toMatchObject({ id: 'amazon-cup', name: 'Sumaúma Cup', classes: ['A', 'B', 'C', 'D'], unlock: 0, bonus: 15000 });
    expect(cup[0].events).toEqual(E.map((e) => e.id));
    expect(p1Amazon.firstEvent).toBe('amazon-golden-canopy');
    // the game's own first race stays the first city's
    expect(p1Cities.FIRST_EVENT).toBe(p1Cities.CITIES[0].firstEvent);
    expect(p1Cities.CITIES[p1Cities.CITIES.length - 1].id === 'amazon' || p1Cities.CITIES.some((c) => c.id === 'amazon')).toBe(true);
  });

  it('gives each route\'s time trial its first non-sunset event (CITY.md 12.2)', ({ expect }) => {
    const first = (route: string) => p1Events.EVENTS.find((e) => e.route === route && e.type !== 'sunset')!.id;
    expect(first('amazon-canopy')).toBe('amazon-golden-canopy');
    expect(first('amazon-varzea')).toBe('amazon-firefly-night');
  });

  it('files the radio lines by the rules (CITY.md 12.3)', ({ expect }) => {
    const scopes = new Set(['amazon', ...Object.keys(p1Routes.ROUTES), ...p1Events.EVENTS.map((e) => e.id)]);
    const all = { ...p1Radio.RADIO, ...p1Radio.RADIO_B11 };
    expect(Object.keys(p1Radio.RADIO).length).toBe(9);
    expect(Object.keys(p1Radio.RADIO_B11).length).toBe(4);
    const ids: string[] = [];
    for (const [key, lines] of Object.entries(all)) {
      const scope = key.slice(key.lastIndexOf('_') + 1);
      expect(scopes.has(scope), key).toBe(true);
      for (const l of lines) {
        expect(['tess', 'nyx', 'dario']).toContain(l.who);
        expect(l.id.startsWith(`${l.who}_`), l.id).toBe(true);
        ids.push(l.id);
      }
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect(p1Radio.RADIO['win_amazon-sun-in-the-crown']).toBeDefined();
    // the city carries RADIO only until the radio test knows B11's groups
    expect(p1Amazon.radio).toBe(p1Radio.RADIO);
  });

  it('solves Sun in the Crown\'s sun onto the Mother Tree\'s crown (CITY.md 12.5)', ({ expect }) => {
    const dx = 78 - 92, dy = 150 - 5.2, dz = -508 - 470;
    const s = p1Tod.sunToward(dx, dy, dz);
    expect(Math.abs(s.hour - p1Events.CROWN.hour)).toBeLessThan(1e-3);
    expect(Math.abs(s.yaw - p1Events.CROWN.yaw)).toBeLessThan(1e-3);
    const e = p1Events.EVENTS.find((x) => x.id === 'amazon-sun-in-the-crown')!;
    const d = p1Tod.sunDirection(e.sweep.to, e.sweep.sunYaw);
    const l = Math.hypot(dx, dy, dz);
    const ang = Math.acos(Math.min(1, (d.x * dx + d.y * dy + d.z * dz) / l)) * 180 / Math.PI;
    expect(ang).toBeLessThan(0.3);
    expect(e.deadline).toBe(e.sweep.to);
    expect(e.sweep.to - e.sweep.from).toBeCloseTo(0.75, 9);
    expect(e.targets[0]).toBe(140000);
    for (const k of e.sweep.weather ?? []) expect(k.fog).toBe(0);
  });

  it('tints the shared sky keys as ATMOSPHERE.md 6.2', ({ expect }) => {
    const base = p1Tod.cityKeys([]);
    const keys = p1Tod.cityKeys(p1Sky.SKY.keys);
    expect(p1Sky.SKY.fogScale).toBe(1.35);
    // every key hour the table names, with its own fields, and the rest the shared values
    expect(keys.map((k) => k.h)).toEqual([0, 4.6, 5.6, 6.4, 8.5, 12.5, 16.2, 17.9, 18.9, 19.6, 20.6, 24]);
    for (const tint of p1Sky.SKY.keys) {
      const k = keys.find((x) => Math.abs(x.h - tint.h) < 1e-6)! as unknown as Record<string, number | string>;
      const b = base.find((x) => Math.abs(x.h - tint.h) < 1e-6)! as unknown as Record<string, number | string>;
      for (const [f, v] of Object.entries(k)) {
        const want = f in tint ? tint[f] : b[f];
        if (typeof v === 'number') expect(Math.abs(v - (want as number)), `${tint.h} ${f}`).toBeLessThan(1e-6);
        else expect(v, `${tint.h} ${f}`).toBe(want);
      }
    }
    const golden = keys.find((k) => k.h === 17.9)!;
    expect([golden.horizon, golden.sun, golden.sunI, golden.glow, golden.sat, golden.lift]).toEqual(['#ffa850', '#ffb866', 3.5, 1.45, 1.2, 0.004]);
  });
});


// ---------------------------------------------------------------- P2

describe('P2 look core and giants', () => {
  it.todo('P2\'s checks');
});


// ---------------------------------------------------------------- P3

describe('P3 ruins, falls and flight dress', () => {
  it.todo('P3\'s checks');
});


// ---------------------------------------------------------------- P4

describe('P4 spans, deck and arches', () => {
  it.todo('P4\'s checks');
});


// ---------------------------------------------------------------- P5

describe('P5 river, people and creatures', () => {
  // imported inside the block, so the other packages' import lines never meet this one's
  const load = async () => {
    const [{ Track }, { ROUTES }, river, { placeProps }, { PRESETS }, { land }, { GATE_LINES, SANDBARS }, { glideShape }] = await Promise.all([
      import('../../src/world/track'), import('../../src/cities/amazon/routes'), import('../../src/cities/amazon/riverside'),
      import('../../src/world/propsLayout'), import('../../src/render/quality'), import('../../src/cities/amazon/land'),
      import('../../src/cities/amazon/places'), import('../../src/world/track'),
    ]);
    const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));
    return { tracks, river, placeProps, PRESETS, land, GATE_LINES, SANDBARS, glideShape };
  };
  let ctx: Awaited<ReturnType<typeof load>>;
  const sprint = () => ctx.tracks['amazon-canopy'], circuit = () => ctx.tracks['amazon-varzea'];
  const preset = (name: 'low' | 'medium' | 'high') => ({ shadows: false, preset: ctx.PRESETS[name], renderer: null });

  it('loads the routes', async ({ expect }) => { ctx = await load(); expect(Object.keys(ctx.tracks).length).toBe(2); }, 30000);

  it('puts every fixed river prop 4 m beyond the corridor, the boats and the platform on water', ({ expect }) => {
    for (const t of Object.values(ctx.tracks)) {
      const fixed = ctx.river.riverFixed(t);
      expect(fixed.filter((f) => f.kind === 'riverboat').every((f) => f.water)).toBe(true);
      for (const f of fixed) {
        const r = f.radius ?? ctx.river.RIVER_SIZES[f.kind].radius;
        const gap = f.underGlide ? ctx.river.roadGap(t, f.x, f.z, r) : ctx.river.clearance(t, f.x, f.z, r);
        expect(gap, `${f.kind} at ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`).toBeGreaterThanOrEqual(4);
      }
      for (const w of ctx.river.riverWants(t)) if (w.kind === 'canoe') expect(['shore', 'water']).toContain(w.ground);
      // the placer finds every searched prop it asks for
      const props = ctx.placeProps(t);
      for (const k of ctx.river.DRAWN_PROPS) {
        const want = ctx.river.riverWants(t).filter((w) => w.kind === k).reduce((n, w) => n + (w.count ?? 1), 0);
        expect(props.filter((p) => p.kind === k).length, k).toBeGreaterThanOrEqual(want);
      }
    }
  });

  it('shows about 104 figures in the 11 groups of section 9.2, half on Low, all 4 m beyond the corridor', ({ expect }) => {
    const want: Record<string, number> = {
      'start-west': 14, 'start-east': 12, 'finish-beach': 16, 'finish-forest': 10, 'hollow-jump': 6, 'turnstile-launch': 8,
      'leap-lip': 6, 'leap-rim': 10, causeway: 6, 'root-hop': 6, 'lagoon-platform': 10,
    };
    const seen: Record<string, number> = {};
    for (const t of Object.values(ctx.tracks)) {
      for (const g of ctx.river.crowdGroups(t)) {
        seen[g.id] = g.figures.length;
        for (const f of g.figures) expect(ctx.river.roadGap(t, f.x, f.z, 0.6), `${g.id}`).toBeGreaterThanOrEqual(4);
      }
      const all = ctx.river.crowdFigures(t, false).length, low = ctx.river.crowdFigures(t, true).length;
      expect(low).toBeGreaterThanOrEqual(Math.floor(all / 2));
      expect(low).toBeLessThanOrEqual(Math.ceil(all / 2) + 11);
    }
    expect(seen).toEqual(want);
    expect(Object.values(seen).reduce((a, b) => a + b, 0)).toBe(104);
  });

  it('lays the caimans on sand 4 m beyond the corridor, swimmers in water, the falls pool 10 m under the glide', ({ expect }) => {
    const leap = ctx.GATE_LINES[0];
    for (const t of Object.values(ctx.tracks)) {
      const list = ctx.river.caimans(t);
      expect(list.length).toBeGreaterThanOrEqual(30);
      expect(list.filter((c) => c.bar === 2 && !c.swim).length).toBeGreaterThanOrEqual(4); // Caiman Crossing
      for (const c of list) {
        const r = ctx.river.caimanRadius(c.scale);
        expect(ctx.river.roadGap(t, c.x, c.z, r)).toBeGreaterThanOrEqual(4);
        if (c.swim) expect(ctx.land.height(c.x, c.z)).toBeLessThan(-0.6);
        else expect(ctx.land.height(c.x, c.z)).toBeGreaterThan(0.2);
        if (c.underGlide) {
          const ax = leap.start[0], az = leap.start[2], dx = leap.target[0] - ax, dz = leap.target[2] - az;
          const u = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / (dx * dx + dz * dz)));
          const y = leap.start[1] + (leap.target[1] - leap.start[1]) * u + leap.apex * ctx.glideShape(u);
          expect(y - (c.y + 0.6)).toBeGreaterThan(10);
        } else expect(ctx.river.glideGap(t, c.x, c.z, r)).toBeGreaterThanOrEqual(4);
      }
      // the falls pool's are on the sprint
      if (t.def.id === 'amazon-canopy') expect(list.some((c) => c.underGlide)).toBe(true);
    }
  });

  it('keeps every lily pad 8.6 m from the Lily glide line, 300 of them (150 on Low)', ({ expect }) => {
    const pads = ctx.river.lilyPads(300);
    expect(pads.length).toBe(300);
    expect(ctx.river.lilyPads(150).length).toBe(150);
    for (const p of pads) expect(ctx.river.glideOff(ctx.river.LILY_GLIDE, p.x, p.z) - p.r).toBeGreaterThanOrEqual(8.6);
    expect(pads.filter((p) => p.flower).length).toBe(25);
  });

  it('draws crowds in 2, creatures in 4 (caimans 2, lilies 1, macaws 1), props in at most 4; three flocks, one on Low', async ({ expect }) => {
    const [{ crowd }, { creatures }, { buildProps }] = await Promise.all([
      import('../../src/cities/amazon/art/crowd'), import('../../src/cities/amazon/art/creatures'), import('../../src/cities/amazon/art/props'),
    ]);
    const THREE = await import('three');
    const meshes = (o: import('three').Object3D) => { let n = 0; o.traverse((m) => { if ((m as import('three').Mesh).isMesh) n++; }); return n; };
    for (const t of [sprint(), circuit()]) {
      const c = crowd(t, preset('medium'));
      expect(meshes(c[0].object)).toBe(2);
      const cr = creatures(t, preset('medium'));
      expect(meshes(cr[0].object)).toBe(4);
      const birds = cr[0].object.getObjectByName('amz-macaws') as import('three').Mesh;
      const flocks = new Set<number>();
      const a = birds.geometry.getAttribute('aPath');
      for (let i = 0; i < a.count; i += 30) flocks.add(a.getX(i));
      expect(flocks.size).toBe(3);
      const lowBirds = (creatures(t, preset('low'))[0].object.getObjectByName('amz-macaws') as import('three').Mesh).geometry.getAttribute('aPath');
      const lowFlocks = new Set<number>();
      for (let i = 0; i < lowBirds.count; i++) lowFlocks.add(lowBirds.getX(i));
      expect(lowFlocks.size).toBe(1);
      const p = buildProps(ctx.placeProps(t), false);
      expect(p.group.children.length).toBeLessThanOrEqual(4);
      expect(p.group.children.length).toBeGreaterThan(0);
      // update() allocates nothing: run it 1,000 times through a day and a night
      const atm = { hour: 20, lights: 1 } as unknown as import('../../src/render/tod').Atmosphere;
      const cam = new THREE.PerspectiveCamera();
      for (let k = 0; k < 1000; k++) { atm.hour = (k / 40) % 24; atm.lights = k % 2; cr[0].update?.(k, atm, cam); c[0].update?.(k, atm, cam); }
      for (const f of [cr[0].update, c[0].update]) if (f) expect(String(f)).not.toMatch(/new |\[\]|=> \{|\{ *[a-z]+:/);
      c[0].dispose(); cr[0].dispose(); p.dispose();
    }
  });

  it('paints the banners with shapes only, never lettering', async ({ expect }) => {
    const { paintBanners } = await import('../../src/cities/amazon/art/crowd');
    const calls: string[] = [];
    const g = new Proxy({}, {
      get: (_o, k: string) => (k === 'fillStyle' ? '' : (...a: unknown[]) => { void a; calls.push(k); }),
      set: () => true,
    });
    paintBanners(g as unknown as CanvasRenderingContext2D);
    expect(calls.length).toBeGreaterThan(10);
    expect(calls).not.toContain('fillText');
    expect(calls).not.toContain('strokeText');
  });
});


// ---------------------------------------------------------------- P6

describe('P6 nature', () => {
  it.todo('P6\'s checks');
});


// ---------------------------------------------------------------- P7

describe('P7 sky, water and life', () => {
  it.todo('P7\'s checks');
});


// ---------------------------------------------------------------- P8

describe('P8 assembly', () => {
  it.todo('P8\'s checks');
});
