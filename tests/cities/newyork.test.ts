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
import { audit as street } from '../../src/cities/newyork/audit/street';

describe('newyork P1: routes, land, events and checks', () => {
  it('audit', () => expect(p1()).toEqual([]));
});
describe('newyork P2: look core, districts and street', () => {
  it('audit', () => expect(p2()).toEqual([]));
  it('street furniture: clear of the corridors, flight zones and glide lines; set pieces in place', () => expect(street()).toEqual([]), 30000);
});
describe('newyork P3: civil structures', () => {
  it('audit', () => expect(p3()).toEqual([]));
  it('the El: clear of the Leap line by 10 m, of the roads under it by 4.8 m; bollards off the corridors', async () => {
    const { audit } = await import('../../src/cities/newyork/audit/el');
    expect(audit()).toEqual([]);
  });
  it('the El and the quays build into the L0 tiles, cheaply', async () => {
    const { TileSink, HeroSink, Kit } = await import('../../src/cities/newyork/art/core');
    const { el } = await import('../../src/cities/newyork/art/el');
    const { quays } = await import('../../src/cities/newyork/art/quays');
    const { nyTracks } = await import('../../src/cities/newyork/art');
    const tracks = nyTracks();
    const c = {
      track: tracks['newyork-lumen'], route: 'newyork-lumen', tracks, tiles: new TileSink(), lattice: new Kit(), heroes: new HeroSink(),
      glows: [], lights: [], neon: [], bands: [],
    } as unknown as Parameters<typeof el>[0];
    expect(el(c)).toEqual([]);
    let near = 0;
    for (const t of c.tiles.near.values()) near += t.kit.triangles;
    // about 2,850 m of El: at most ~300 triangles per 15 m bay at L0
    expect(near).toBeGreaterThan(20000);
    expect(near).toBeLessThan(190 * 300 + 2000);
    expect(c.bands.length).toBeGreaterThan(20);
    expect(c.glows.length).toBeGreaterThan(10);
    const before = near;
    quays(c);
    near = 0;
    for (const t of c.tiles.near.values()) near += t.kit.triangles;
    expect(near - before).toBeGreaterThan(1000);
    expect(near - before).toBeLessThan(12000);
  });
});
describe('newyork P4: heroes, Lumen Square, neon and screens', () => {
  it('audit', () => expect(p4()).toEqual([]));
  it('heroes: footprints and heights match the check props, the Terrace and the sheds clear the glides', async () => {
    const { auditHeroes } = await import('../../src/cities/newyork/audit/p4');
    expect(auditHeroes()).toEqual([]);
  });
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
