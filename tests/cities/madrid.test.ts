// Madrid's tests: one describe block per build package (CITY.md 2.1, 15). Each package edits only
// its own block.

import { describe, expect, it } from 'vitest';
import { Track } from '../../src/world/track';
import { RAMP, rampFlightZones, resolveRings, routePlacements, validateRamps, validateRings } from '../../src/world/placements';
import { cityKeys, sunDirection } from '../../src/render/tod';
import { CITIES, cityOf } from '../../src/cities';
import { RADIO as ALL_RADIO } from '../../src/game/radio';
import { RIVALS } from '../../src/game/roster';
import { madrid } from '../../src/cities/madrid';
import { madridHeight, waterAt, WATERS, CANAL } from '../../src/cities/madrid/land';
import { ROUTES } from '../../src/cities/madrid/routes';
import { EVENTS, CHAMPIONSHIPS } from '../../src/cities/madrid/events';
import { RADIO } from '../../src/cities/madrid/radio';
import { SKY } from '../../src/cities/madrid/sky';
import { CHECK_KINDS, CHECK_SIZES, checkProps } from '../../src/cities/madrid/checks';
import { CALDERA_LINE, GEMELAS, lineAt } from '../../src/cities/madrid/places';

// ---------- P1: ground, routes and events ----------

describe('P1 ground, routes and events', () => {
  const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
  const t0 = performance.now();
  const paseo = new Track(ROUTES['madrid-paseo']());
  const paseoMs = performance.now() - t0;
  const t1 = performance.now();
  const anillo = new Track(ROUTES['madrid-anillo']());
  const anilloMs = performance.now() - t1;
  const tracks = [paseo, anillo];
  /** Race samples: start to finish on the sprint, the whole lap on the circuit. */
  const raceIdx = (t: Track) => {
    const out: number[] = [];
    if (t.closed) for (let i = 0; i < t.n; i++) out.push(i);
    else for (let i = t.startIndex; i <= t.finishIndex; i++) out.push(i);
    return out;
  };

  it('stands the land at CITY.md 4.2\'s heights (±0.15 m)', () => {
    const pts: [number, number, number][] = [
      [0, -1814, 59.57], [0, -1664, 58.24], [-600, -1470, 48.27], [-600, -1490, 57.27], [0, -990, 52.69], [0, -900, 37.79],
      [0, -810, 51.49], [0, -550, 41.83], [40, -550, 49.9], [-48, 30, 43.42], [-800, -10, 43.75], [-950, -220, 46.39],
      [-980, 450, 42.9], [-1000, 610, 41.16], [-1433, 600, 7.01], [-1470, 0, -3.5], [-2000, 0, 23.38], [-2600, -500, 78.7],
      [0, -3600, 240.82], [-800, -4200, 314.35], [0, -4800, 479.33], [3000, -800, 79.39], [0, 3000, 23.89],
      [-48, 0, 42.4], [520, -80, 43.74],
    ];
    for (const [x, z, y] of pts) expect(near(madridHeight(x, z), y, 0.15), `(${x}, ${z})`).toBe(true);
  });

  it('keeps water where it belongs: ponds in hollows, the canal the only land under 0', () => {
    for (const w of WATERS) {
      for (const e of w.ellipses!) {
        expect(madridHeight(e.x, e.z), `${w.id} centre`).toBeLessThan(w.level);
        expect(waterAt(e.x, e.z)).toBe(w.level);
      }
      // just outside the outline, all round: at or above the level, and dry
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        for (const e of w.ellipses!) {
          const x = e.x + Math.cos(a) * (e.rx + 0.6), z = e.z + Math.sin(a) * (e.rz + 0.6);
          if (w.ellipses!.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 1)) continue;
          expect(madridHeight(x, z), `${w.id} rim`).toBeGreaterThanOrEqual(w.level);
        }
      }
    }
    // land under 0 only between the canal walls, and the canal's bed at -3.5 under a water level of 0
    expect(madrid.land.seaLevel).toBe(0);
    for (let z = -4000; z <= 4000; z += 500) {
      expect(waterAt(-1470, z)).toBe(0);
      for (let x = -3000; x <= 3000; x += 25) {
        const h = madridHeight(x, z);
        if (h < 0) expect(x > CANAL.x0 - 1.5 && x < CANAL.x1 + 1.5, `(${x}, ${z}) ${h}`).toBe(true);
      }
    }
  });

  it('builds both routes fast, at CITY.md 5.5\'s numbers', () => {
    expect(paseoMs).toBeLessThan(300);
    expect(anilloMs).toBeLessThan(300);
    // the sprint: road 4,122 m, start s 36 and finish s 4,092 heading south, race 4,056 m
    expect(near(paseo.length, 4122, 2)).toBe(true);
    expect(near(paseo.sAt(paseo.startIndex), 36, 2)).toBe(true);
    expect(near(paseo.sAt(paseo.finishIndex), 4092, 2)).toBe(true);
    const S = paseo.startIndex, F = paseo.finishIndex;
    expect([paseo.x[S], paseo.y[S], paseo.z[S]].map((v, k) => near(v, [0, 59.6, -1814][k], 0.3))).toEqual([true, true, true]);
    expect([paseo.x[F], paseo.y[F], paseo.z[F]].map((v, k) => near(v, [-1433, 7.0, 813.1][k], 0.3))).toEqual([true, true, true]);
    expect(paseo.tz[S]).toBeGreaterThan(0.99);
    expect(paseo.tz[F]).toBeGreaterThan(0.99);
    // the circuit: 2,494 m a lap from (-280, 52.3, -1,000) heading north
    expect(near(anillo.length, 2494, 2)).toBe(true);
    const A = anillo.startIndex;
    expect([anillo.x[A], anillo.y[A], anillo.z[A]].map((v, k) => near(v, [-280, 52.3, -1000][k], 0.3))).toEqual([true, true, true]);
    expect(anillo.tz[A]).toBeLessThan(-0.99);
    // y ranges and the steepest grades: 9.5 % at s 3,408 on the Cuesta, 2.1 % on the circuit
    const range = (t: Track) => raceIdx(t).reduce(([a, b], i) => [Math.min(a, t.y[i]), Math.max(b, t.y[i])], [Infinity, -Infinity]);
    const [p0, p1] = range(paseo), [a0, a1] = range(anillo);
    expect(near(p0, 7.0, 0.3) && p1 > 59.3 && p1 < 60.2).toBe(true);
    expect(near(a0, 51.4, 0.3) && near(a1, 59.0, 0.3)).toBe(true);
    const steep = (t: Track) => raceIdx(t).reduce((b, i) => (Math.abs(t.grade[i]) > b.g ? { g: Math.abs(t.grade[i]), s: t.sAt(i) } : b), { g: 0, s: 0 });
    const ps = steep(paseo), as = steep(anillo);
    expect(near(ps.g, 0.095, 0.002) && near(ps.s, 3408, 6)).toBe(true);
    expect(near(as.g, 0.021, 0.002)).toBe(true);
    // minimum radius: 16.1 m on the sprint, 15.5 m on the circuit (±2 m)
    const minR = (t: Track) => raceIdx(t).reduce((m, i) => Math.min(m, 1 / Math.max(1e-9, Math.abs(t.curv[i]))), Infinity);
    expect(near(minR(paseo), 16.1, 2)).toBe(true);
    expect(near(minR(anillo), 15.5, 2)).toBe(true);
    // checkpoints
    const cps = (t: Track) => t.checkpoints.map((i) => Math.round(t.sAt(i)));
    expect(cps(paseo).every((s, k) => near(s, [396, 756, 1210, 1476, 1836, 2196, 2556, 2916, 3276, 3636, 4092][k], 2))).toBe(true);
    expect(cps(anillo).slice(0, 7).every((s, k) => near(s, [300, 600, 900, 1200, 1500, 1916, 2100][k], 2))).toBe(true);
  });

  it('has no grade over 10 % on either route (the underpass ramps under 9 %)', () => {
    for (const t of tracks) for (const i of raceIdx(t)) expect(Math.abs(t.grade[i]), `${t.def.id} s ${t.sAt(i)}`).toBeLessThanOrEqual(0.1);
    let under = 0;
    for (const i of raceIdx(paseo)) if (Math.abs(paseo.x[i]) < 1 && paseo.z[i] > -740 && paseo.z[i] < -360) under = Math.max(under, Math.abs(paseo.grade[i]));
    // CITY.md quotes 8.4 % (final.ts's coarse probe); the steepest 2 m sample is 8.9 %
    expect(under).toBeGreaterThan(0.08);
    expect(under).toBeLessThan(0.092);
  });

  it('flies La Caldera on CITY.md 6.1\'s line on both routes', () => {
    const want = [
      { kick: 840, launch: 858, land: 1196, apex: 12 },
      { kick: 1546, launch: 1564, land: 1902, apex: 12 },
    ];
    tracks.forEach((t, k) => {
      expect(t.gates.length).toBe(1);
      const g = t.gates[0], w = want[k];
      expect(near(t.sAt(g.kickFrom), w.kick, 2) && near(t.sAt(g.launch), w.launch, 2) && near(t.sAt(g.land), w.land, 2)).toBe(true);
      expect(g.side).toBe(1);
      expect(near(g.apex, w.apex, 0.02)).toBe(true);
      expect(near(Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]), 222.5, 0.5)).toBe(true);
      // within ±0.5 m in plan and ±0.3 m in height of CALDERA_LINE for z -990..-810
      const line = { start: g.start, target: g.target, apex: g.apex };
      for (let z = -990; z <= -810; z += 5) {
        const a = lineAt(z), b = lineAt(z, line);
        expect(Math.abs(a.x - b.x), `${t.def.id} z ${z}`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(a.y - b.y), `${t.def.id} z ${z}`).toBeLessThanOrEqual(0.3);
      }
    });
    expect(CALDERA_LINE.apex).toBe(12);
  });

  it('places ramps and rings by the contract, the first race\'s lip 150-600 m in, no checkpoint in a flight', () => {
    for (const t of tracks) {
      expect(validateRamps(t), t.def.id).toEqual([]);
      expect(validateRings(t), t.def.id).toEqual([]);
      const { ramps } = routePlacements(t.def);
      for (const r of ramps) {
        for (const c of t.checkpoints) {
          const s = t.sAt(c);
          expect(s >= r.s - 6 && s <= r.s + (r.flight ?? RAMP.flight) + 6, `${t.def.id} checkpoint ${s} in ramp ${r.s}`).toBe(false);
        }
      }
    }
    const first = routePlacements(paseo.def).ramps[0];
    const raceM = first.s - paseo.sAt(paseo.startIndex);
    expect(raceM).toBeGreaterThanOrEqual(150);
    expect(raceM).toBeLessThanOrEqual(600);
    expect(near(raceM, 234, 2)).toBe(true);
    // ramp lips and nominal landings (CITY.md 5.5)
    const pt = (t: Track, s: number) => { const i = Math.round(s / t.ds); return [t.x[i], t.y[i], t.z[i]]; };
    const close = (a: number[], b: number[]) => a.every((v, k) => near(v, b[k], 0.3));
    expect(close(pt(paseo, 270), [0, 57.9, -1580])).toBe(true);
    expect(close(pt(paseo, 350), [0, 58.3, -1500])).toBe(true);
    expect(close(pt(paseo, 2980), [-914, 43.8, -39.2])).toBe(true);
    expect(close(pt(paseo, 3070), [-986.9, 39.7, 13.6])).toBe(true);
    expect(close(pt(anillo, 1040), [0, 58.4, -1514.6])).toBe(true);
    // rings: A under the sky-bridge and over the cutting, B in the bowl (27 m over the pitch with minApex 12)
    const rings = (t: Track) => resolveRings(t).map((r) => [r!.x, r!.y, r!.z]);
    const [pa, pb] = rings(paseo), [aa, ab] = rings(anillo);
    expect(close(pa, [0, 66.8, -1528]) && close(pb, [1.7, 65.1, -898.8])).toBe(true);
    expect(close(aa, [0, 68.0, -1469.6]) && close(ab, [1.9, 65.1, -897.2])).toBe(true);
    // flight zones
    expect(rampFlightZones(paseo.def).map((z) => [z.from, z.to])).toEqual([[255, 375], [2965, 3085]]);
    expect(rampFlightZones(anillo.def).map((z) => [z.from, z.to])).toEqual([[1025, 1145]]);
  });

  it('keeps landmarks and overhead items clear of flights (the contract\'s 11.4)', () => {
    const props = checkProps();
    for (const p of props) expect(CHECK_KINDS.has(p.kind), p.kind).toBe(true);
    /** Plan gap from a prop's footprint to (x, z): the Gemelas' square shafts by their faces, the rest by their circles. */
    const gap = (p: (typeof props)[number], x: number, z: number) => {
      if (p.kind === 'gemelas') {
        const h = 18;
        return Math.hypot(Math.max(0, Math.abs(x - p.x) - h), Math.max(0, Math.abs(z - p.z) - h));
      }
      return Math.hypot(x - p.x, z - p.z) - (p.radius ?? CHECK_SIZES[p.kind].radius);
    };
    const CORRIDOR = 9.6;
    for (const t of tracks) {
      for (const zone of rampFlightZones(t.def)) {
        for (let s = zone.from; s <= zone.to; s += t.ds) {
          const i = t.idx(Math.round(s / t.ds));
          for (const p of props) {
            if (p.arch) {
              // over the road: the underside at road + 16 or higher, or the arch away from this stretch
              const along = Math.hypot(t.x[i] - p.x, t.z[i] - p.z);
              if (along < p.arch.half) expect((p.y ?? 0) + p.arch.clear, `${p.kind} over ${t.def.id} s ${s}`).toBeGreaterThanOrEqual(t.y[i] + 16);
            } else if ((p.height ?? CHECK_SIZES[p.kind].height) > 10) {
              expect(gap(p, t.x[i], t.z[i]) - CORRIDOR, `${p.kind} by ${t.def.id} s ${s}`).toBeGreaterThanOrEqual(20);
            }
          }
        }
      }
      // tall landmarks keep 20 m in plan from the gate's glide line
      for (const g of t.gates) {
        for (let k = 0; k <= 100; k++) {
          const f = k / 100, x = g.start[0] + (g.target[0] - g.start[0]) * f, z = g.start[2] + (g.target[2] - g.start[2]) * f;
          for (const p of props) {
            if (p.arch || p.underGlide || (p.height ?? CHECK_SIZES[p.kind].height) <= 10) continue;
            expect(gap(p, x, z), `${p.kind} by ${t.def.id}'s glide`).toBeGreaterThanOrEqual(20);
          }
        }
      }
    }
    // the sky-bridge: 42 m over the road
    expect(GEMELAS.bridge.under - GEMELAS.road).toBeCloseTo(42, 6);
  });

  it('registers the Copa del Ocaso and its five events exactly', () => {
    expect(CITIES[CITIES.length - 1].id).toBe('madrid');
    expect(madrid.firstEvent).toBe('madrid-hora-dorada');
    expect(madrid.routeOrder).toEqual(['madrid-paseo', 'madrid-anillo']);
    expect(EVENTS.map((e) => e.id)).toEqual(['madrid-hora-dorada', 'madrid-calima', 'madrid-tormenta', 'madrid-ultimo-sol', 'madrid-noche-caldera']);
    const rows: [string, string, number, number, number, number][] = [
      ['sprint', 'madrid-paseo', 1, 17.9, 18.7, -0.6], ['drift', 'madrid-anillo', 2, 16.6, 17.4, -0.6],
      ['sprint', 'madrid-paseo', 1, 17.6, 18.3, -0.6], ['sunset', 'madrid-paseo', 1, 18.45, 18.9, -0.6],
      ['circuit', 'madrid-anillo', 3, 20.8, 21.8, -1.8],
    ];
    EVENTS.forEach((e, k) => {
      const [type, route, laps, from, to, yaw] = rows[k];
      expect([e.type, e.route, e.laps, e.sweep.from, e.sweep.to, e.sweep.sunYaw]).toEqual([type, route, laps, from, to, yaw]);
      expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
      expect(e.rivals.length, e.id).toBe(type === 'drift' || type === 'sunset' ? 0 : 5);
      for (const r of e.rivals) expect(RIVALS.some((x) => x.id === r), r).toBe(true);
      expect(cityOf(e.id).id).toBe('madrid');
    });
    expect(EVENTS[3].deadline).toBe(18.9);
    expect(EVENTS.map((e) => e.reward)).toEqual([3000, 3500, 4500, 6000, 12000]);
    expect(CHAMPIONSHIPS).toHaveLength(1);
    const cup = CHAMPIONSHIPS[0];
    expect([cup.id, cup.name, cup.bonus, cup.events]).toEqual(['madrid-cup', 'Copa del Ocaso', 15000, EVENTS.map((e) => e.id)]);
  });

  it('scopes every radio group to a known key and a Madrid id', () => {
    const plain = new Set(Object.keys(ALL_RADIO).filter((k) => !k.includes('_') || /^(passed|bump)_[a-z]+$/.test(k)));
    const scopes = ['madrid', ...Object.keys(ROUTES), ...EVENTS.map((e) => e.id)];
    for (const key of Object.keys(RADIO)) {
      expect(scopes.some((s) => key.endsWith(`_${s}`) && plain.has(key.slice(0, -s.length - 1))), key).toBe(true);
    }
    const ids = Object.values(RADIO).flat().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('reproduces ATMOSPHERE 5.1\'s full key table and stands the sun down the Cuesta at R2', () => {
    const keys = cityKeys(SKY.keys);
    expect(keys.map((k) => k.h)).toEqual(FULL_KEYS.map((k) => k.h));
    keys.forEach((k, i) => {
      for (const [f, v] of Object.entries(FULL_KEYS[i])) {
        const got = (k as unknown as Record<string, number | string>)[f];
        if (typeof v === 'number') expect(Math.abs((got as number) - v), `h ${k.h} ${f}`).toBeLessThan(1e-6);
        else expect(got, `h ${k.h} ${f}`).toBe(v);
      }
    });
    expect(SKY.fogScale).toBe(1);
    const d = sunDirection(18.47, -0.6);
    expect(Math.abs((Math.asin(d.y) * 180) / Math.PI - 8.3)).toBeLessThanOrEqual(0.2);
    expect(Math.abs((((Math.atan2(d.x, -d.z) * 180) / Math.PI + 360) % 360) - 227)).toBeLessThanOrEqual(1);
  });
});

/** ATMOSPHERE 5.1's keys with every field (the tints in sky.ts are these minus the shared fields). */
const FULL_KEYS = [
  { h: 0,    zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2,  env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008,  exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 4.6,  zenith: '#070b22', horizon: '#33294a', away: '#1e1d3e', ground: '#0e0d18', sun: '#9aacff', sunI: 0.22, env: 0.42, fog: '#1f1d3c', fogSun: '#2c2648', fogD: 0.0008,  exp: 1.2,  cloudLit: '#544466', cloudShade: '#131226', stars: 0.7,  lights: 1,    bloom: 1.08, tint: '#d0cef6', sat: 1.06, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 5.6,  zenith: '#2a3270', horizon: '#e89a8a', away: '#6a6492', ground: '#2e2430', sun: '#ffa27e', sunI: 0.9,  env: 0.55, fog: '#6c6690', fogSun: '#d6a0a0', fogD: 0.00085, exp: 1.15, cloudLit: '#ffbaa2', cloudShade: '#4e3f72', stars: 0.2,  lights: 0.7,  bloom: 0.95, tint: '#ffe2e2', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.0 },
  { h: 6.4,  zenith: '#4766b0', horizon: '#ffc48c', away: '#b0b4d6', ground: '#3e3228', sun: '#ffbe86', sunI: 2.5,  env: 0.75, fog: '#b6b4cc', fogSun: '#f6c09a', fogD: 0.0006,  exp: 1.05, cloudLit: '#ffe2c0', cloudShade: '#7e6e9a', stars: 0,    lights: 0.25, bloom: 0.8,  tint: '#fff0e4', sat: 1.12, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5,  zenith: '#2f6fd0', horizon: '#dfe6ee', away: '#b4cdea', ground: '#403a32', sun: '#fff0d6', sunI: 3.7,  env: 0.85, fog: '#b6c8e0', fogSun: '#ece2d4', fogD: 0.0004,  exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#98a6c0', stars: 0,    lights: 0,    bloom: 0.6,  tint: '#fffaf2', sat: 1.07, con: 1.09, lift: 0,     glow: 0.5 },
  { h: 12.5, zenith: '#1f5fca', horizon: '#cfe0f2', away: '#a9c8ea', ground: '#433d34', sun: '#fff6e6', sunI: 4.1,  env: 0.9,  fog: '#b0c8e4', fogSun: '#d8e4f0', fogD: 0.00038, exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#a0b0c8', stars: 0,    lights: 0,    bloom: 0.55, tint: '#fffaf4', sat: 1.07, con: 1.09, lift: 0,     glow: 0.4 },
  { h: 16.2, zenith: '#2a62c0', horizon: '#f0d8b8', away: '#aac4e4', ground: '#433a2e', sun: '#ffe2b2', sunI: 3.8,  env: 0.85, fog: '#b0c2dc', fogSun: '#ecd2b2', fogD: 0.00042, exp: 1.0,  cloudLit: '#fff0d6', cloudShade: '#a296ae', stars: 0,    lights: 0,    bloom: 0.65, tint: '#fff6ea', sat: 1.14, con: 1.09, lift: 0,     glow: 0.7 },
  { h: 17.9, zenith: '#2c5aac', horizon: '#ffae5c', away: '#a6b4d2', ground: '#34291f', sun: '#ffbe70', sunI: 3.5,  env: 0.8,  fog: '#a6b0c8', fogSun: '#f6aa70', fogD: 0.0005,  exp: 1.0,  cloudLit: '#ffcc96', cloudShade: '#7c76a0', stars: 0,    lights: 0.1,  bloom: 0.9,  tint: '#fff0dc', sat: 1.18, con: 1.09, lift: 0,     glow: 1.35 },
  { h: 18.9, zenith: '#283a7e', horizon: '#ff7444', away: '#cc96b8', ground: '#3a2726', sun: '#ff8648', sunI: 2.2,  env: 0.65, fog: '#a87a96', fogSun: '#ff8656', fogD: 0.00065, exp: 1.08, cloudLit: '#ff9466', cloudShade: '#5c3a66', stars: 0.04, lights: 0.45, bloom: 1.1,  tint: '#ffe4d4', sat: 1.18, con: 1.08, lift: 0.008, glow: 1.55 },
  { h: 19.6, zenith: '#1b2256', horizon: '#e0567a', away: '#544478', ground: '#2a1f30', sun: '#ff5a52', sunI: 0.6,  env: 0.5,  fog: '#46396a', fogSun: '#b84c6c', fogD: 0.00075, exp: 1.18, cloudLit: '#d66094', cloudShade: '#30224a', stars: 0.3,  lights: 0.85, bloom: 1.15, tint: '#f2d0e8', sat: 1.15, con: 1.07, lift: 0.01,  glow: 1.0 },
  { h: 20.6, zenith: '#080b20', horizon: '#30264a', away: '#1e1c3c', ground: '#0e0c18', sun: '#9aacff', sunI: 0.2,  env: 0.4,  fog: '#1d1a36', fogSun: '#28204a', fogD: 0.0008,  exp: 1.22, cloudLit: '#544262', cloudShade: '#140f24', stars: 0.7,  lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 24,   zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2,  env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008,  exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
];

// ---------- P2: look core and La Caldera ----------

describe('P2 look core and La Caldera', () => {
  it.todo('P2 acceptance');
});

// ---------- P3: landmarks ----------

describe('P3 landmarks', () => {
  it.todo('P3 acceptance');
});

// ---------- P4: fabric, nature and light ----------

describe('P4 fabric, nature and light', () => {
  it.todo('P4 acceptance');
});

// ---------- P5: assembly ----------

describe('P5 assembly', () => {
  it.todo('P5 acceptance');
});
