// Sumaúma Falls (the Amazon): one describe block per build package (CITY.md 2.1). Each package
// edits only its own block, so merges touch separate hunks.

import { describe, it } from 'vitest';

// ---------------------------------------------------------------- P1

describe('P1 ground, routes and events', () => {
  it.todo('P1\'s checks');
});


// ---------------------------------------------------------------- P2

describe('P2 look core and giants', () => {
  // (imports are dynamic so this block never touches the shared import line)
  const load = async () => {
    const [{ expect, vi }, THREE, core, giants, atlas, places, quality] = await Promise.all([
      import('vitest'), import('three'), import('../../src/cities/amazon/art/core'), import('../../src/cities/amazon/art/giants'),
      import('../../src/cities/amazon/art/atlas'), import('../../src/cities/amazon/places'), import('../../src/render/quality'),
    ]);
    return { expect, vi, THREE, core, giants, atlas, places, quality };
  };

  it('importing the art module paints nothing and makes no canvas or texture', async () => {
    const { expect, vi } = await load();
    vi.resetModules();
    const g = globalThis as { document?: unknown };
    const createElement = vi.fn(() => { throw new Error('a canvas at import'); });
    g.document = { createElement };
    try {
      const reg = await import('../../src/cities/art');
      const amz = await import('../../src/cities/amazon/art/atlas');
      expect(typeof reg.cityArt('amazon').extras).toBe('function');
      expect(createElement).not.toHaveBeenCalled();
      expect(amz.atlasesPainted()).toBe(false);
    } finally {
      delete g.document;
      vi.resetModules();
    }
  });

  it('the atlas painters never write text', async () => {
    const { expect, atlas } = await load();
    const calls = new Map<string, number>();
    const ctx = new Proxy({}, {
      get: (_t, k) => (...args: unknown[]) => { void args; calls.set(String(k), (calls.get(String(k)) ?? 0) + 1); },
      set: () => true,
    }) as unknown as import('../../src/cities/amazon/art/atlas').Paint2D;
    atlas.paintAtlas(ctx);
    atlas.paintLeafs(ctx);
    atlas.paintEmit(ctx);
    expect(calls.get('fill')).toBeGreaterThan(100);
    expect(calls.has('fillText')).toBe(false);
    expect(calls.has('strokeText')).toBe(false);
  });

  it('the giants keep their triangles, heights and reaches', async () => {
    const { expect, core, giants, places } = await load();
    const near = (v: number, want: number) => expect(Math.abs(v - want) / want, `${v} vs ${want}`).toBeLessThanOrEqual(0.1);
    const parts = Object.fromEntries(giants.giants().map((p) => [p.id, p]));
    const build = (id: string, lod: 0 | 1 | 2) => {
      const k = new core.MergeKit('medium');
      parts[id].build(lod, k, null as never);
      return k;
    };
    const radial = (k: InstanceType<typeof core.MergeKit>, mat: 'solid' | 'leaf', x: number, z: number, y0 = -Infinity, y1 = Infinity) => {
      let r = 0;
      for (const c of k.chunks[mat]) for (let i = 0; i < c.pos.length; i += 3) {
        if (c.pos[i + 1] < y0 || c.pos[i + 1] > y1) continue;
        r = Math.max(r, Math.hypot(c.pos[i] - x, c.pos[i + 2] - z));
      }
      return r;
    };
    const { MOTHER, TURNSTILE, SENTINEL } = places;
    [7671, 1775, 312].forEach((n, lod) => near(build('mother-tree', lod as 0).tris(), n));
    [3964, 896, 180].forEach((n, lod) => near(build('turnstile-tree', lod as 0).tris(), n));
    [3964, 896, 180].forEach((n, lod) => near(build('sentinel', lod as 0).tris(), n));
    for (const lod of [0, 1] as const) {
      const m = build('mother-tree', lod);
      expect(Math.abs(m.bbox('leaf').max.y - MOTHER.top.y)).toBeLessThanOrEqual(2);
      expect(radial(m, 'leaf', MOTHER.x, MOTHER.z)).toBeLessThanOrEqual(MOTHER.crown.maxR);
    }
    for (const lod of [0, 1, 2] as const) {
      const s = build('sentinel', lod);
      expect(Math.abs(s.bbox().max.y - SENTINEL.y - SENTINEL.height)).toBeLessThanOrEqual(3);
      expect(radial(s, 'leaf', SENTINEL.x, SENTINEL.z)).toBeLessThanOrEqual(SENTINEL.crown);
      expect(radial(s, 'solid', SENTINEL.x, SENTINEL.z, SENTINEL.y, SENTINEL.y + 8)).toBeLessThanOrEqual(SENTINEL.buttress);
      const t = build('turnstile-tree', lod);
      expect(Math.abs(t.bbox().max.y - TURNSTILE.y - TURNSTILE.height)).toBeLessThanOrEqual(3);
    }
    // Low: the Mother Tree's LOD1 crown on its LOD0 trunk, and no cards
    const low = new core.MergeKit('low');
    parts['mother-tree'].build(0, low, null as never);
    expect(low.tris('solid')).toBeGreaterThan(build('mother-tree', 1).tris('solid'));
    expect(low.tris('leaf')).toBe(build('mother-tree', 1).tris('leaf'));
  });

  it('the LOD manager switches at 0.45 D and 1.5 D with hysteresis, every quarter second, with at most two casters', async () => {
    const { expect, THREE, core, giants, quality } = await load();
    const preset = { ...quality.PRESETS.medium, shadowExtent: 200 };
    const D = preset.sceneryDistance;
    const box = (id: string, district: import('../../src/cities/amazon/art/core').DistrictId, x: number, z: number): import('../../src/cities/amazon/art/core').Part => ({
      id, district, cls: 'large', build(lod, k) { k.box({ tint: '#888888' }, 4 - lod, 4, 4, x, 2, z); },
    });
    const small: import('../../src/cities/amazon/art/core').Part = { id: 'pebble', district: 'creek', cls: 'small', build(_l, k) { k.box({}, 1, 1, 1, -100, 0, 0); } };
    const parts = [...giants.giants(), box('a', 'creek', -300, 100), box('b', 'stair', -300, -200), box('c', 'lagoon', -200, 500), small,
      { ...box('only-loop', 'start', 100, 500), routes: ['amazon-varzea'] }];
    const track = { def: { id: 'amazon-canopy' } } as never;
    const x = core.districtsExtra(parts, track, { shadows: true, preset, renderer: null });
    const cam = new THREE.PerspectiveCamera();
    const vis = (name: string) => x.object.getObjectByName(name)?.visible;
    const lodOf = (id: string) => [0, 1, 2].find((l) => vis(`${id}-lod${l}`));
    let t = 10;
    const at = (px: number, pz: number, dt = 0.25) => { cam.position.set(px, 5, pz); cam.updateMatrixWorld(); t += dt; x.update!(t, null as never, cam); };
    // the plateau (x -20..560): its east edge at 560
    at(560 + 0.44 * D, -400);
    expect(lodOf('plateau')).toBe(0);
    at(560 + 0.47 * D, -400); // past 0.45 D, inside the 10 % band
    expect(lodOf('plateau')).toBe(0);
    at(560 + 0.5 * D, -400, 0.1); // too soon: no check
    expect(lodOf('plateau')).toBe(0);
    at(560 + 0.5 * D, -400, 0.15);
    expect(lodOf('plateau')).toBe(1);
    at(560 + 0.42 * D, -400);
    expect(lodOf('plateau')).toBe(1);
    at(560 + 0.4 * D, -400);
    expect(lodOf('plateau')).toBe(0);
    at(560 + 1.6 * D, -400);
    expect(lodOf('plateau')).toBe(1);
    at(560 + 1.7 * D, -400);
    expect(lodOf('plateau')).toBe(2);
    at(560 + 1.4 * D, -400);
    expect(lodOf('plateau')).toBe(2);
    at(560 + 1.3 * D, -400);
    expect(lodOf('plateau')).toBe(1);
    // keepLod1: the plateau's LOD2 is its giants' LOD1
    const verts = (n: string) => ((x.object.getObjectByName(n) as import('three').Mesh).geometry.getAttribute('position').count);
    expect(verts('plateau-lod2-solid')).toBe(verts('plateau-lod1-solid'));
    expect(verts('plateau-lod2-leaf')).toBe(verts('plateau-lod1-leaf'));
    // small parts only at LOD0; route-limited parts only on their routes
    expect(verts('creek-lod0-solid')).toBeGreaterThan(verts('creek-lod1-solid'));
    expect(x.object.getObjectByName('start-lod0')).toBeUndefined();
    // shadows: three districts within reach of (-160, -150), two cast
    at(-160, -150);
    const casting = ['creek', 'stair', 'plateau', 'lagoon'].filter((d) => vis(`${d}-shadow`));
    expect(casting.length).toBe(2);
    expect(casting).toContain('creek');
    expect(casting).toContain('stair');
    x.setShadows!(false);
    at(-160, -150);
    expect(['creek', 'stair', 'plateau'].filter((d) => vis(`${d}-shadow`)).length).toBe(0);
    // the shadow copies are on the shadow layer only
    const sh = x.object.getObjectByName('creek-shadow')!.children[0];
    expect(sh.layers.mask).toBe(1 << 7);
    x.dispose();
  });

  it('dispose releases every geometry, material and texture it made', async () => {
    const { expect, vi, THREE, core, giants, quality, atlas } = await load();
    const x = core.districtsExtra(giants.giants(), { def: { id: 'amazon-canopy' } } as never, { shadows: true, preset: quality.PRESETS.medium, renderer: null });
    const geos = new Set<import('three').BufferGeometry>(), mats = new Set<import('three').Material>();
    x.object.traverse((o) => {
      const m = o as import('three').Mesh;
      if (!m.isMesh) return;
      geos.add(m.geometry);
      mats.add(m.material as import('three').Material);
    });
    expect(geos.size).toBeGreaterThan(6);
    const spies = [...geos, ...mats, ...Object.values(atlas.amzAtlases())].map((d) => vi.spyOn(d, 'dispose'));
    x.dispose();
    for (const s of spies) expect(s).toHaveBeenCalled();
    void THREE;
  });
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
  it.todo('P5\'s checks');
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
