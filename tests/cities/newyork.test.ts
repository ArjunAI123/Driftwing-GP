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
  it('both routes show every structure: the circuit gets the bridge deck, the sprint the Flyover deck', async () => {
    const { buildP3 } = await import('../../src/cities/newyork/audit/p3');
    const sprint = buildP3('newyork-rainlight'), circuit = buildP3('newyork-lumen');
    const decks = (b: ReturnType<typeof buildP3>, f: (x: number, z: number) => boolean) => b.parts.filter((p) => p.kind === 'deck' && f((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)).length;
    const onBridge = (x: number, z: number) => x > -200 && x < 200 && Math.abs(z) < 10;
    const onBrooklyn = (x: number, z: number) => x > 450 && x < 780 && z > -10 && z < 140;
    const onFlyover = (x: number, z: number) => Math.abs(x + 340) < 12 && z > 120 && z < 300;
    expect(decks(circuit, onBridge)).toBeGreaterThan(20);
    expect(decks(circuit, onBrooklyn)).toBeGreaterThan(20);
    expect(decks(sprint, onFlyover)).toBeGreaterThan(20);
    // the driven route's own road is the engine's: no slab of ours on it
    expect(decks(sprint, onBridge)).toBe(0);
    expect(decks(circuit, onFlyover)).toBe(0);
    // every dressed span has its supports on both routes (the bridge's are its towers)
    for (const b of [sprint, circuit]) {
      const sup = (f: (x: number, z: number) => boolean) => b.parts.filter((p) => p.kind === 'support' && f((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)).length;
      expect(sup(onBrooklyn)).toBeGreaterThan(100);
      expect(sup(onFlyover)).toBeGreaterThan(20);
      expect(sup((x, z) => x < -320 && x > -600 && z > -120 && z < 15)).toBeGreaterThan(100); // Manhattan arches and the bastion
      expect(sup((x, z) => x > 538 && x < 590 && Math.abs(z - 200) < 12)).toBeGreaterThan(5); // the bascule's pier and abutment
      expect(b.parts.filter((p) => p.kind === 'tower').length).toBeGreaterThan(60);
    }
  });
  it('the bridge stays one shared mesh pair and builds quickly', async () => {
    const { buildP3 } = await import('../../src/cities/newyork/audit/p3');
    const t0 = performance.now();
    const b = buildP3('newyork-lumen');
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(b.tris.heroNear).toBeGreaterThan(8000);
    expect(b.tris.heroNear + b.tris.heroFar).toBeLessThan(25000 + 9000);
    // the arch: nothing of the towers within the 26 m opening between the deck and the springing
    const inArch = b.parts.filter((p) => p.kind === 'tower' && !p.q && p.y0 < 39 && p.y1 > 28 && p.z0 > -12.9 && p.z1 < 12.9);
    expect(inArch).toEqual([]);
  });
});
describe('newyork P4: heroes, Lumen Square, neon and screens', () => {
  it('audit', () => expect(p4()).toEqual([]));
});
describe('newyork P5: ground, trees, boats and the skyline', () => {
  it('audit', () => expect(p5()).toEqual([]));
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
