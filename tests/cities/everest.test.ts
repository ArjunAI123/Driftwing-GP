import { describe, it } from 'vitest';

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
describe('P4 look core and sacred sites', async () => {
  const { expect } = await import('vitest');
  const { Track } = await import('../../src/world/track');
  const { ROUTES: EV_ROUTES } = await import('../../src/cities/everest/routes');
  const { placeProps } = await import('../../src/world/propsLayout');
  const { CITIES } = await import('../../src/cities');
  const { gantryClear, CLEAR } = await import('../../src/world/gantry');
  const atlas = await import('../../src/cities/everest/art/atlas');
  const core = await import('../../src/cities/everest/art/core');
  const { EV } = await import('../../src/cities/everest/art/materials');
  const sacredKit = await import('../../src/cities/everest/kits/sacred');
  const villageKit = await import('../../src/cities/everest/kits/village');
  const { sacredExtras } = await import('../../src/cities/everest/art/sacred');
  const { villageExtras } = await import('../../src/cities/everest/art/village');
  const { flagsExtras } = await import('../../src/cities/everest/art/flags');
  const { RAMPS } = await import('../../src/cities/everest/places');
  const tracks = Object.keys(EV_ROUTES).map((id) => new Track(EV_ROUTES[id]()));
  const ctx = (name: 'low' | 'medium') => ({ shadows: true, preset: { name } as never, renderer: null });
  /** register P4's strings, zones and instances for a route, read them, and clear the registries */
  const registered = (t: InstanceType<typeof Track>, preset: 'low' | 'medium' = 'medium') => {
    sacredExtras(t, ctx(preset)); villageExtras(t, ctx(preset)); flagsExtras(t, ctx(preset));
    const out = {
      strings: [...core.pendingFlagStrings()],
      kept: core.flagStringsFor(core.pendingFlagStrings(), preset, t),
      zones: new Map(core.pendingZones()),
      wheels: core.pendingInstances().get('wheel')?.length ?? 0,
    };
    core.resetRegistries();
    return out;
  };

  it('paints both atlases without any lettering, quickly', () => {
    const mock = () => new Proxy({} as Record<string | symbol, unknown>, {
      get(t, k) {
        if (k === 'fillText' || k === 'strokeText') return () => { throw new Error('lettering in an atlas'); };
        return k in t ? t[k] : () => {};
      },
      set(t, k, v) { t[k] = v; return true; },
    }) as unknown as import('../../src/cities/everest/art/atlas').Paint2D;
    const t0 = performance.now();
    atlas.paintAtlasA(mock(), mock(), mock());
    atlas.paintAtlasF(mock());
    expect(performance.now() - t0).toBeLessThan(30);
    // cells sit inside their gutters; the plain cell is the default for vertex-coloured parts
    const c = atlas.atlasCell(0, 0);
    expect(c.u0).toBeCloseTo(2 / 512);
    expect(c.v1).toBeCloseTo(1 - 2 / 512);
    expect(atlas.CELL.plain).toEqual([7, 7]);
  });

  it('keeps every sacred site on the driver\'s right, clear of glides and kickers', () => {
    for (const t of tracks) {
      for (const s of sacredKit.sacredSites()) {
        const i = t.nearestGlobal(s.x, s.z);
        const d = Math.hypot(t.x[i] - s.x, t.z[i] - s.z);
        if (d > 60) continue;
        const lat = t.project(s.x, s.z, i).lat;
        expect(lat, `${s.kind} at (${s.x}, ${s.z}) on ${t.def.id}`).toBeGreaterThan(0);
      }
      for (const s of sacredKit.sacredSites()) {
        const r = sacredKit.SIZES[s.kind].radius * (s.scale ?? 1);
        for (const g of t.gates) {
          const ax = g.start[0], az = g.start[2], bx = g.target[0], bz = g.target[2];
          const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / (dx * dx + dz * dz)));
          expect(Math.hypot(s.x - ax - dx * f, s.z - az - dz * f) - r - 8.6).toBeGreaterThan(4);
        }
        for (const rp of RAMPS) expect(Math.hypot(s.x - rp.lip.x, s.z - rp.lip.z)).toBeGreaterThan(60);
      }
    }
  });

  it('keeps every sacred and village prop: none is dropped for crowding a road', () => {
    const kinds = new Set([...sacredKit.SACRED_KINDS, ...villageKit.VILLAGE_KINDS]);
    const want = sacredKit.sacredFixed(tracks[0]).length + villageKit.villageFixed(tracks[0]).length;
    for (const t of tracks) expect(placeProps(t).filter((p) => kinds.has(p.kind)).length, t.def.id).toBe(want);
  });

  it('hangs no flag string over the corridor except on the gantries', () => {
    for (const t of tracks) {
      const { strings } = registered(t);
      for (const s of strings) {
        if (s.gantry) continue;
        for (const o of tracks) {
          for (let k = 0; k <= 20; k++) {
            const p = core.flagPoint(s, k / 20);
            const i = o.nearestGlobal(p.x, p.z);
            const lat = o.project(p.x, p.z, i).lat;
            const near = Math.hypot(o.x[i] - p.x, o.z[i] - p.z) < 30;
            if (near) expect(Math.abs(lat), `string at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) over ${o.def.id}`).toBeGreaterThan(o.halfW[i] + o.shoulder);
          }
        }
      }
      expect(strings.filter((s) => s.gantry).length).toBe(t.closed ? 1 : 2);
    }
  });

  it('pins the zones, the flags, the wheels and the LOD distances', () => {
    const w = registered(tracks.find((t) => !t.closed)!);
    const flags = w.kept.reduce((n, s) => n + core.flagsOn(s), 0);
    // P4's share of the city's ~3,300 flags (the other packages hang the rest)
    expect(flags).toBeGreaterThan(1500);
    expect(flags).toBeLessThan(2600);
    expect(w.wheels).toBe(56);
    const tris = (z: string, lod: 'lod0' | 'lod1') => (w.zones.get(z as never) ?? []).reduce((n, e) => n + e[lod].tris(), 0);
    expect(tris('start', 'lod0')).toBeLessThan(12000);
    expect(tris('pilgrim', 'lod0')).toBeLessThan(7000);
    expect(tris('start', 'lod1')).toBeLessThan(tris('start', 'lod0'));
    const low = registered(tracks.find((t) => !t.closed)!, 'low');
    expect(low.kept.length).toBeLessThan(w.kept.length);
    expect(core.LOD_DIST).toEqual({
      low: { lod1: 250, hide: 1000 }, medium: { lod1: 350, hide: 1500 },
      high: { lod1: 500, hide: 2000 }, ultra: { lod1: 700, hide: 2500 },
    });
  });

  it('keeps EV one object whose values are written in place', () => {
    const before = EV.uSnowCover, dir = EV.uWindDir.value;
    EV.uSnowCover.value = 0.9;
    expect(EV.uSnowCover).toBe(before);
    EV.uSnowCover.value = 0.35;
    expect(Object.keys(EV).sort()).toEqual(['uCaveGlow', 'uGust', 'uSnowCover', 'uWind', 'uWindDir']);
    expect(EV.uWindDir.value).toBe(dir);
  });

  it('raises only Everest\'s gantry board (E14 is inert elsewhere)', () => {
    expect(CLEAR).toBe(5.8);
    for (const c of CITIES) expect(gantryClear(c.id)).toBe(c.id === 'everest' ? 8.5 : 5.8);
  });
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
  it.todo('pins the scatter counts, the ground paint and the ice sheet (CITY.md 4, 9)');
});

// ---------- P7: assembly ----------
describe('P7 assembly', () => {
  it.todo('pins the targets, the sun test and the kit\'s kinds (CITY.md 11.3, 15 P7)');
});
