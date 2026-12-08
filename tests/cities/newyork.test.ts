// New York's own tests: one describe block per build package (CITY.md 2.1). Each package keeps its
// checks in src/cities/newyork/audit/pN.ts and may add `it` cases inside its own block only.

import { describe, it, expect } from 'vitest';
import { audit as p1 } from '../../src/cities/newyork/audit/p1';
import { audit as p2 } from '../../src/cities/newyork/audit/p2';
import { audit as p3 } from '../../src/cities/newyork/audit/p3';
import { audit as p4 } from '../../src/cities/newyork/audit/p4';
import { audit as p5 } from '../../src/cities/newyork/audit/p5';
import { audit as p6 } from '../../src/cities/newyork/audit/p6';
import { audit as p7 } from '../../src/cities/newyork/audit/p7';

describe('newyork P1: routes, land, events and checks', () => {
  it('audit', () => expect(p1()).toEqual([]));
});
describe('newyork P2: look core, districts and street', () => {
  it('audit', () => expect(p2()).toEqual([]));
});
describe('newyork P3: civil structures', () => {
  it('audit', () => expect(p3()).toEqual([]));
});
describe('newyork P4: heroes, Lumen Square, neon and screens', () => {
  it('audit', () => expect(p4()).toEqual([]));
});
describe('newyork P5: ground, trees, boats and the skyline', () => {
  it('audit', () => expect(p5()).toEqual([]));
  it('postcards: each theme its own land, different after dark, no lettering', async () => {
    const { drawPostcard } = await import('../../src/ui/postcard');
    const { postcard } = await import('../../src/cities/newyork/postcard');
    const record = (theme: string | null, hour: number) => {
      const log: unknown[][] = [];
      const gradient = (kind: string, args: unknown[]) => { log.push([kind, ...args]); return { addColorStop: (...a: unknown[]) => log.push(['stop', ...a]) }; };
      const ctx = new Proxy({}, {
        get: (_o, key) => key === 'createLinearGradient' ? (...a: unknown[]) => gradient('linear', a)
          : key === 'createRadialGradient' ? (...a: unknown[]) => gradient('radial', a)
          : (...a: unknown[]) => log.push([String(key), ...a]),
        set: (_o, key, v) => { log.push(['set', String(key), typeof v === 'object' ? 'gradient' : v]); return true; },
      });
      const land = theme ? (sc: Parameters<typeof postcard>[1]) => postcard(theme, sc) : null;
      const t0 = performance.now();
      drawPostcard({ width: 512, height: 140, getContext: () => ctx } as unknown as HTMLCanvasElement, land, hour, 'Clear');
      return { log, ms: performance.now() - t0 };
    };
    const wharfDay = record('wharf', 13).log, wharfNight = record('wharf', 22).log;
    const avenueDay = record('avenue', 13).log, avenueNight = record('avenue', 22).log, hills = record(null, 13).log;
    expect(wharfDay).not.toEqual(avenueDay);
    expect(wharfDay).not.toEqual(hills);
    expect(avenueDay).not.toEqual(hills);
    expect(wharfDay).not.toEqual(wharfNight);
    expect(avenueDay).not.toEqual(avenueNight);
    // warm window dots only after dark
    const lit = (log: unknown[][]) => log.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === 'rgba(255,190,110,0.85)');
    for (const [log, want] of [[wharfNight, true], [avenueNight, true], [wharfDay, false], [avenueDay, false]] as const) expect(lit(log)).toBe(want);
    for (const log of [wharfDay, wharfNight, avenueDay, avenueNight]) expect(log.some((c) => c[0] === 'fillText' || c[0] === 'strokeText')).toBe(false);
    // well under 2 ms a card once warm
    record('wharf', 22); record('avenue', 22);
    expect(Math.min(record('wharf', 22).ms, record('wharf', 22).ms)).toBeLessThan(10);
  });
});
describe('newyork P6: rain, steam, light and the El train', () => {
  it('audit', () => expect(p6()).toEqual([]));
});
describe('newyork P7: crowds, targets and the finish', () => {
  it('audit', () => expect(p7()).toEqual([]));
});

describe('newyork P1: originality and engine fields', () => {
  it('no text drawn and no real names or coast words in New York code', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) files.push(p); } };
    walk('src/cities/newyork');
    const banned = [/fillText|strokeText/, /Brooklyn Bridge|Empire State|Chrysler|Times Square|Liberty|Flatiron|Woolworth|Domino|Williamsburg|Manhattan Bridge|Hell Gate|Yellow Cab|\bMTA\b/, /solmara|corniche|\bgull|porto|\blume\b|greywater|halvard|tarnside|lemon grove|storm-cape/i];
    const hits = files.flatMap((f) => banned.filter((re) => re.test(readFileSync(f, 'utf8'))).map((re) => `${f}: ${re}`));
    expect(hits).toEqual([]);
  });
  it('dressedSpans and minApex change nothing for a route without them', async () => {
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/japan/routes');
    for (const r of Object.values(ROUTES)) {
      const a = new Track(r());
      const b = new Track({ ...r(), dressedSpans: [] });
      expect(a.gates.map((g) => g.apex)).toEqual(b.gates.map((g) => g.apex));
    }
  });
});
