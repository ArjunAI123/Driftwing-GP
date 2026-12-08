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
});
describe('newyork P6: rain, steam, light and the El train', () => {
  it('audit', () => expect(p6()).toEqual([]));
  it('the El train is steered to the camera, never jumps in view (10.4)', async () => {
    const { audit: p6train } = await import('../../src/cities/newyork/audit/p6train');
    expect(p6train()).toEqual([]);
  });
});
describe('newyork P7: crowds, targets and the finish', () => {
  it('audit', () => expect(p7()).toEqual([]));
  it('crowds: counts by preset, one instanced draw, off the corridors (8.4)', async () => {
    const { buildCrowds } = await import('../../src/cities/newyork/art/crowds');
    const { Track } = await import('../../src/world/track');
    const { lumenLoop } = await import('../../src/cities/newyork/routes');
    const built = buildCrowds(new Track(lumenLoop()), 'newyork-lumen', 'low');
    expect(built?.mesh.isInstancedMesh).toBe(true);
    expect(built?.people.byGroup.terrace).toBe(60);
    expect(built?.people.byGroup.start).toBeUndefined();
  });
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
