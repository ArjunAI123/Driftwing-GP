import { describe, it, expect } from 'vitest';
import { Track } from '../../src/world/track';
import { ROUTES } from '../../src/world/routes';
import { placeScenery, type SceneryItem } from '../../src/world/sceneryLayout';
import { placeProps } from '../../src/world/propsLayout';
import { cityOf } from '../../src/cities';
import type { GroundSample, SceneryKit } from '../../src/cities/types';
import { hash2 } from '../../src/core/rng';
import { SCENERY, KIND_SOURCE, pickKind, inCamp, SCATTER_MIN_Y, type EverestKind } from '../../src/cities/everest/scenery';
import { sceneryGeometry } from '../../src/cities/everest/art/scenery';
import { paintGround, GROUND, STYLE, caveS } from '../../src/cities/everest/paint';
import { iceSheetGeometry, onIce, tarnOutline, waterExtras } from '../../src/cities/everest/art/water';
import { inTunnelFootprint } from '../../src/cities/everest/routes';
import { groundHeight, biomeAt } from '../../src/cities/everest/terrain';
import { noise } from '../../src/cities/everest/land';

// Everest's tests (docs/cities/everest/CITY.md 2.1): one describe block per build package. Each
// package edits only its own block, so the worktrees merge without conflicts.

// ---------- P1: land, routes, events and sound ----------
describe('P1 ground, routes and events', () => {
  it.todo('pins the routes, gates, ramps, rings, checkpoints, events, radio and sound (CITY.md 5.5, 11)');
});

// ---------- P2: the cave and the Sky Gate ----------
describe('P2 cave and Sky Gate', () => {
  it.todo('pins the shell, the formations, the cave light and the reveal (CITY.md 6.9)');
});

// ---------- P3: massif, sky and weather ----------
describe('P3 massif, sky and weather', () => {
  it.todo('pins the massif, the sightlines, the cloud deck, snow and the postcard (CITY.md 7)');
});

// ---------- P4: look core and sacred sites ----------
describe('P4 look core and sacred sites', () => {
  it.todo('pins the atlases, the sacred rules, the flags and the gantry clearance (CITY.md 3, 8.3)');
});

// ---------- P5a: camp ----------
describe('P5 camp, ice and furniture', () => {
  it.todo('pins base camp: tents, barrels, yaks and the crowd stands (CITY.md 8)');
});

// ---------- P5b: ice and furniture ----------
describe('P5b ice and furniture', () => {
  it.todo('pins the glacier, the lamp posts, the balcony and the Rift Bridge (CITY.md 8)');
});

// ---------- P6: nature, ground paint and water ----------
describe('P6 nature and water', () => {
  const wTrack = new Track(ROUTES['everest-windhorse']());
  const cTrack = new Track(ROUTES['everest-basecamp']());
  const kit = SCENERY;
  /** Place a route's scatter on Medium with the props, and the arguments of every pick that grew something. */
  function placeWith(track: Track, pick: SceneryKit['pick'] = kit.pick) {
    const orig = kit.pick, grew: { kind: string; x: number; z: number; h: number }[] = [];
    kit.pick = (b, x, z, h, sl, r, rd) => { const k = pick(b, x, z, h, sl, r, rd); if (k) grew.push({ kind: k, x, z, h }); return k; };
    try { return { items: placeScenery(track, 0.75, placeProps(track)), grew }; } finally { kit.pick = orig; }
  }
  const count = (items: SceneryItem[]) => {
    const per: Record<string, [number, number]> = {};
    for (const it of items) (per[KIND_SOURCE[it.kind as EverestKind]] ??= [0, 0])[it.far ? 1 : 0]++;
    return per;
  };
  const near = (a: number, b: number, tol = 0.15) => Math.abs(a - b) <= tol * b;

  it('has six kinds at most, boulders first as `rock` (radius over 2 m), juniper as `shrub`', () => {
    expect(kit.kinds.length).toBeLessThanOrEqual(6);
    expect(kit.kinds[0]).toBe('rock');
    expect(kit.radius.rock).toBeGreaterThan(2);
    expect(KIND_SOURCE.rock).toBe('boulder');
    expect(KIND_SOURCE.shrub).toBe('juniper');
    expect([...kit.shadowless].sort()).toEqual(['rhodo', 'shrub', 'tussock']);
    for (const k of kit.kinds) {
      for (const lod of [0, 1]) {
        const g = sceneryGeometry(k, lod);
        expect(g.getAttribute('color'), `${k} ${lod}`).toBeDefined();
        expect(g.getAttribute('aSway'), `${k} ${lod}`).toBeDefined();
        expect(g.boundingSphere).not.toBeNull();
      }
    }
  });

  it('picks the same kind for the same inputs', () => {
    for (let i = 0; i < 400; i++) {
      const x = -600 + hash2(i, 1) * 1200, z = -3000 + hash2(i, 2) * 3200, h = 60 + hash2(i, 3) * 400;
      const b = ['pasture', 'moraine', 'tarn', 'glacier', 'icefall', 'crevasse', 'icecap', 'snow', 'rock', 'rift'][i % 10];
      const a = kit.pick(b, x, z, h, hash2(i, 4), hash2(i, 5), hash2(i, 6) * 400);
      expect(kit.pick(b, x, z, h, hash2(i, 4), hash2(i, 5), hash2(i, 6) * 400)).toBe(a);
    }
  });

  it('places ATMOSPHERE 3.3\'s Medium counts within 15 % (the far band from E16; the cloud-deck rule aside)', () => {
    // 3.3's table predates the "nothing below y 62" rule: lift it to compare kind by kind
    const lifted: SceneryKit['pick'] = (b, x, z, h, sl, r, rd) => pickKind(b, x, z, Math.max(h, SCATTER_MIN_Y), sl, r, rd);
    const w = count(placeWith(wTrack, lifted).items);
    const table: Record<string, [number, number]> = {
      juniper: [342, 0], rhodo: [103, 0], tussock: [1230, 0], boulder: [1806, 922], serac: [462, 124], snowrock: [412, 1040],
    };
    for (const [k, [n, f]] of Object.entries(table)) {
      expect(near(w[k]?.[0] ?? 0, n), `windhorse ${k} near ${w[k]?.[0]} vs ${n}`).toBe(true);
      if (f) expect(near(w[k][1], f), `windhorse ${k} far ${w[k][1]} vs ${f}`).toBe(true);
      else expect(w[k]?.[1] ?? 0, `no far ${k}`).toBe(0);
    }
    const c = count(placeWith(cTrack, lifted).items);
    const total = Object.values(c).reduce((a, [n, f]) => a + n + f, 0);
    expect(near(total, 2516), `basecamp ${total}`).toBe(true);
    const ct: Record<string, [number, number]> = { juniper: [75, 0], tussock: [528, 0], boulder: [801, 385], serac: [25, 88], snowrock: [10, 578] };
    for (const [k, [n, f]] of Object.entries(ct)) {
      if (n >= 50) expect(near(c[k][0], n), `basecamp ${k} near ${c[k][0]} vs ${n}`).toBe(true);
      if (f >= 50) expect(near(c[k][1], f), `basecamp ${k} far ${c[k][1]} vs ${f}`).toBe(true);
    }
  }, 60000);

  it('grows nothing in the cave, under the cloud deck or (but boulders) among the tents', () => {
    for (const t of [wTrack, cTrack]) {
      const { items, grew } = placeWith(t);
      expect(items.length).toBeGreaterThan(1000);
      for (const g of grew) {
        expect(g.h, `${g.kind} at ${g.x.toFixed(0)}, ${g.z.toFixed(0)}`).toBeGreaterThanOrEqual(SCATTER_MIN_Y);
        expect(inTunnelFootprint(g.x, g.z) && g.h < groundHeight(g.x, g.z) - 0.3).toBe(false);
        if (inCamp(g.x, g.z)) expect(g.kind).toBe('rock');
      }
      for (const it of items) if (inCamp(it.x, it.z)) expect(it.kind).toBe('rock');
    }
    // the far band holds no small kinds
    for (const it of placeWith(wTrack).items) if (it.far) expect(['rock', 'serac', 'snowrock']).toContain(it.kind);
  }, 60000);

  it('keeps E16 inert: Japan\'s scatter is item for item the same without the seventh argument', () => {
    const jk = cityOf('japan').kit.scenery;
    const orig = jk.pick;
    for (const id of ['japan-gates', 'japan-lake']) {
      const t = new Track(ROUTES[id]());
      const withE16 = placeScenery(t, 0.75);
      let seventh = 0;
      jk.pick = (b, x, z, h, sl, r, ...rest: unknown[]) => { if (rest.length) seventh++; return orig(b, x, z, h, sl, r); };
      let without: SceneryItem[];
      try { without = placeScenery(t, 0.75); } finally { jk.pick = orig; }
      expect(seventh).toBeGreaterThan(0); // the engine passes it
      expect(without).toEqual(withE16);
    }
  }, 60000);

  it('keeps the scatter within its draw and triangle budget in the views of 3.3 (Medium)', () => {
    // ATMOSPHERE's counter (atmo/scatter.ts): one InstancedMesh per kind per cell in a 91.5° view
    // within the scenery distance; simple meshes in far cells and past 60 % of it
    const tris: Record<string, [number, number]> = {};
    for (const k of kit.kinds) tris[k] = [0, 1].map((l) => { const g = sceneryGeometry(k, l); return (g.index ? g.index.count : g.getAttribute('position').count) / 3; }) as [number, number];
    const dist = 650;
    const views: [Track, string, number, number, number, number, number][] = [
      [wTrack, 'grid', 0, 24, 0, 63, 73.1e3], [wTrack, 'base camp straight', 198, -1000, 0, 57, 44e3],
      [wTrack, 'glacier run', 150, -1600, 350, 57, 44e3], [wTrack, 'Sky Gate lip', 172.7, -2878, 351, 57, 44e3],
      [cTrack, 'start line', 197.5, -960, 0, 57, 44e3], [cTrack, 'Tarn Gate', -65.8, -1031.8, 178, 57, 44e3],
      [cTrack, 'Mani Sweep', -0.3, -560, 55, 57, 44e3],
    ];
    const placed = new Map<Track, SceneryItem[]>();
    for (const [t, name, vx, vz, hd, maxDraws, maxTris] of views) {
      if (!placed.has(t)) placed.set(t, placeWith(t).items);
      const cells = new Set<string>();
      let tri = 0;
      const fx = Math.sin((hd * Math.PI) / 180), fz = -Math.cos((hd * Math.PI) / 180);
      for (const it of placed.get(t)!) {
        const d = Math.hypot(it.x - vx, it.z - vz);
        const size = it.far ? 400 : 160, cx = Math.floor(it.x / size), cz = Math.floor(it.z / size);
        const ccx = (cx + 0.5) * size - vx, ccz = (cz + 0.5) * size - vz, cd = Math.hypot(ccx, ccz);
        const ang = (Math.acos(Math.max(-1, Math.min(1, (ccx * fx + ccz * fz) / Math.max(cd, 1)))) * 180) / Math.PI;
        const inView = (cd < size * 0.71 || ang < 46 + (Math.asin(Math.min(1, (size * 0.71) / Math.max(cd, 1))) * 180) / Math.PI) && cd - size * 0.71 < dist;
        if (!inView || d > dist + 60) continue;
        cells.add(`${it.far ? 'f' : 'n'}${cx},${cz},${it.kind}`);
        tri += tris[it.kind][it.far || d > 0.6 * dist ? 1 : 0];
      }
      expect(cells.size, `${name} draws`).toBeLessThanOrEqual(maxDraws);
      expect(tri, `${name} triangles`).toBeLessThanOrEqual(maxTris);
    }
  }, 60000);

  // ---- ground paint (CITY.md 4.2)
  const paint = (x: number, z: number, h: number, ny: number, roadDist: number) => {
    const o: GroundSample = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 1 };
    paintGround(x, z, h, ny, roadDist, o);
    return o;
  };
  const dist3 = (o: GroundSample, c: readonly number[]) => Math.hypot(o.r - c[0], o.g - c[1], o.b - c[2]);
  const at = (t: Track, s: number) => Math.round(s / t.ds);

  it('paints the tarn\'s silt ring at h 113', () => {
    const o = paint(-200, -860, 113, 1, 99);
    expect(biomeAt(-200, -860, 113)).toBe('tarn');
    expect(dist3(o, GROUND.silt)).toBeLessThan(1e-6);
  });

  it('paints the verge packed snow at y 260, 3 m past the shoulder, and dirt low down', () => {
    const i = at(wTrack, 2600);
    const x = wTrack.x[i] + wTrack.rx[i] * 14, z = wTrack.z[i] + wTrack.rz[i] * 14;
    expect(dist3(paint(x, z, 260, 1, 3), GROUND.vergeSnow)).toBeLessThan(1e-6);
    expect(dist3(paint(x, z, 200, 1, 3), GROUND.vergeDirt)).toBeLessThan(1e-6);
    // fades out from 8 to 12 m
    expect(dist3(paint(x, z, 260, 1, 12.5), GROUND.vergeSnow)).toBeGreaterThan(0.01);
  });

  it('paints the cave floor deep ice at s 3480, and the portal\'s first metres dark rock', () => {
    for (const [s, c] of [[3480, GROUND.deepIce], [3256, GROUND.portalRock]] as const) {
      const i = at(wTrack, s), x = wTrack.x[i], z = wTrack.z[i];
      const h = wTrack.terrainHeight(x, z);
      expect(h, `the floor at s ${s} is under the lid`).toBeLessThan(groundHeight(x, z) - 2);
      expect(dist3(paint(x, z, h, 1, 0), c), `s ${s}`).toBeLessThan(1e-6);
    }
  });

  it('paints snow on a ledge at y 320 with ny 0.9, and leaves the steep face dark', () => {
    // a rock point on the Sky Ledge's slopes where the wavy snow line lies at or under 300 m
    let found = false;
    for (let s = 3700; s < 4250 && !found; s += 10) {
      const i = at(wTrack, s);
      for (const off of [-60, -40, 40, 60]) {
        const x = wTrack.x[i] + wTrack.rx[i] * off, z = wTrack.z[i] + wTrack.rz[i] * off;
        if (biomeAt(x, z, 320) !== 'rock' || noise(x, z, 0.02) > 0 || caveS(x, z) >= 0) continue;
        found = true;
        const ledge = paint(x, z, 320, 0.9, 99), face = paint(x, z, 320, 0.4, 99);
        expect(dist3(ledge, GROUND.snow)).toBeLessThan(dist3(ledge, STYLE.rock.base));
        expect(ledge.r).toBeGreaterThan(0.45);
        expect(face.r).toBeLessThan(0.15);
        break;
      }
    }
    expect(found).toBe(true);
  });

  it('paints each biome\'s base: its base and alternate colours mixed by noise', () => {
    const want: Record<string, number> = { pasture: 100, moraine: 100, tarn: 100, glacier: 100, icefall: 100, crevasse: 100, rock: 100, rift: 100, icecap: 350, snow: 500 };
    const seen = new Set<string>();
    for (let x = -1500; x <= 1500; x += 20) for (let z = -3600; z <= 1500; z += 20) {
      for (const [biome, h] of Object.entries(want)) {
        if (seen.has(biome) || biomeAt(x, z, h) !== biome || inCamp(x, z) || caveS(x, z) >= 0) continue;
        if (biome === 'glacier' && Math.abs(Math.sin(x * 0.045 + 1.7 * noise(x, z, 0.004))) > 0.85) continue; // a moraine stripe
        const o = paint(x, z, h, 1, 99), st = STYLE[biome as keyof typeof STYLE];
        // on the segment from base to alt
        const d = [st.alt[0] - st.base[0], st.alt[1] - st.base[1], st.alt[2] - st.base[2]];
        const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
        const t = ((o.r - st.base[0]) * d[0] + (o.g - st.base[1]) * d[1] + (o.b - st.base[2]) * d[2]) / l2;
        expect(t, biome).toBeGreaterThanOrEqual(-1e-6);
        expect(t, biome).toBeLessThanOrEqual(1 + 1e-6);
        expect(Math.hypot(o.r - st.base[0] - t * d[0], o.g - st.base[1] - t * d[1], o.b - st.base[2] - t * d[2]), biome).toBeLessThan(1e-5);
        seen.add(biome);
      }
    }
    expect([...seen].sort()).toEqual(Object.keys(want).sort());
  });

  // ---- the ice sheet (CITY.md 4.4)
  it('lays the ice sheet at y 112.04 inside the bowl ellipse, west of its ragged edge, in one draw', () => {
    const g = iceSheetGeometry();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      expect(p.getY(i)).toBeCloseTo(112.04, 5);
      expect(Math.hypot((p.getX(i) + 200) / 120, (p.getZ(i) + 1000) / 170)).toBeLessThanOrEqual(1.0005);
    }
    const idx = g.getIndex()!;
    const tris = idx.count / 3;
    expect(tris).toBeLessThanOrEqual(700);
    let on = 0, area = 0;
    for (let k = 0; k < idx.count; k += 3) {
      const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2);
      const ar = Math.abs((p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) - (p.getX(c) - p.getX(a)) * (p.getZ(b) - p.getZ(a))) / 2;
      if (ar < 1e-3) continue;
      // wound to face up (three.js culls back faces): (b - a) x (c - a) has y > 0
      expect((p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a))).toBeGreaterThan(0);
      area += ar;
      if (onIce((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)) on += ar;
    }
    expect(on / area).toBeGreaterThan(0.97);
    // the west half of the bowl: some open water east of it
    expect(area).toBeGreaterThan(0.3 * Math.PI * 120 * 170);
    expect(area).toBeLessThan(0.7 * Math.PI * 120 * 170);
    expect(onIce(-300, -1000)).toBe(true);
    expect(onIce(-110, -1000)).toBe(false);
    // in Node only the ice is built (the tarn's water needs a document for its textures)
    const ex = waterExtras(wTrack, { shadows: false, preset: {} as never, renderer: null });
    expect(ex.map((e) => e.object.name)).toEqual(['everest-ice']);
    ex[0].dispose();
    // the water's outline: on the edge of the bowl or the bay all round
    for (const [x, z] of tarnOutline()) {
      const d = Math.min(...[[-200, -1000, 120, 170], [-95, -950, 108, 32]].map(([ex2, ez, rx, rz]) => Math.hypot((x - ex2) / rx, (z - ez) / rz)));
      expect(d).toBeCloseTo(1, 3);
    }
  });
});

// ---------- P7: assembly ----------
describe('P7 assembly', () => {
  it.todo('pins the targets, the sun test and the kit\'s kinds (CITY.md 11.3, 15 P7)');
});
