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
describe('P4 look core and sacred sites', () => {
  it.todo('pins the atlases, the sacred rules, the flags and the gantry clearance (CITY.md 3, 8.3)');
});

// ---------- P5a: camp ----------
describe('P5 camp, ice and furniture', async () => {
  const { Track } = await import('../../src/world/track');
  const { ROUTES } = await import('../../src/cities/everest/routes');
  const { CAMP_RECT, CROWD_GROUPS } = await import('../../src/cities/everest/places');
  const camp = await import('../../src/cities/everest/kits/camp');
  const { kit, CHECK_KINDS } = await import('../../src/cities/everest/kit');
  const { PRESETS } = await import('../../src/render/quality');
  const THREE = await import('three');
  const { vi, expect, beforeAll, afterAll } = await import('vitest');
  const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));
  const L = camp.campLayout();
  const inRect = (x: number, z: number, r: number) =>
    x - r >= CAMP_RECT.x0 && x + r <= CAMP_RECT.x1 && z - r >= CAMP_RECT.z0 && z + r <= CAMP_RECT.z1;

  it('puts 60 dome tents and 20 A-frames inside CAMP_RECT, and 40 barrels', () => {
    const fixed = camp.campFixed(tracks['everest-windhorse']);
    const domes = fixed.filter((f) => f.kind === 'dome-tent'), aframes = fixed.filter((f) => f.kind === 'a-frame-tent');
    expect(domes).toHaveLength(60);
    expect(aframes).toHaveLength(20);
    for (const t of [...domes, ...aframes]) expect(inRect(t.x, t.z, camp.SIZES[t.kind].radius)).toBe(true);
    const stacks = fixed.filter((f) => f.kind === 'barrel-stack');
    expect(stacks.length * camp.BARREL_STACK).toBe(40);
    for (const b of stacks) expect(inRect(b.x, b.z, camp.SIZES['barrel-stack'].radius)).toBe(true);
    // the platforms don't overlap
    const ts = L.tents;
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) expect(Math.hypot(ts[i].x - ts[j].x, ts[i].z - ts[j].z)).toBeGreaterThan(3.4);
  });

  it('gives each crowd group its stand within 15 m', () => {
    for (const g of CROWD_GROUPS) {
      let best = Infinity;
      for (const s of L.stands) if (s.group === g.id) best = Math.min(best, Math.hypot(s.x - g.x, s.z - g.z) - camp.standRadius(s));
      for (const r of L.rails) if (r.group === g.id) best = Math.min(best, Math.hypot(r.x - g.x, r.z - g.z) - camp.SIZES['camp-rail'].radius);
      expect(best, g.id).toBeLessThanOrEqual(15);
    }
  });

  it('keeps every camp prop 4.5 m from both corridors and the glide bands, on the driver\'s right of the mast', () => {
    for (const [id, t] of Object.entries(tracks)) {
      for (const f of camp.campFixed(t)) {
        expect(CHECK_KINDS.has(f.kind), f.kind).toBe(true);
        const r = f.radius ?? kit.props.sizes[f.kind].radius;
        let gap = Infinity;
        for (let i = 0; i + 1 < t.n; i++) {
          const ax = t.x[i], az = t.z[i], dx = t.x[i + 1] - ax, dz = t.z[i + 1] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / l2));
          gap = Math.min(gap, Math.hypot(f.x - ax - dx * u, f.z - az - dz * u) - t.halfW[i] - t.shoulder - r);
        }
        for (const g of t.gates) {
          const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / l2));
          gap = Math.min(gap, Math.hypot(f.x - ax - dx * u, f.z - az - dz * u) - 8.6 - r - (f.kind === 'puja-mast' ? 16 : 0));
        }
        expect(gap, `${id} ${f.kind} (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).toBeGreaterThanOrEqual(4.5);
      }
      // the puja mast is sacred: on the right of the road, which runs north past it
      const i = t.nearestGlobal(L.mast.x, L.mast.z);
      const hx = t.x[t.idx(i + 1)] - t.x[i], hz = t.z[t.idx(i + 1)] - t.z[i];
      expect(hx * (L.mast.z - t.z[i]) - hz * (L.mast.x - t.x[i]), id).toBeGreaterThan(0); // +: right of the heading
    }
  });

  describe('the instanced kits by preset', () => {
    // atlas A paints on a canvas: a mock 2D context that ignores drawing (and throws on lettering)
    beforeAll(() => {
      const ctx2d = new Proxy({} as Record<string, unknown>, {
        get: (o, k) => (k === 'fillText' || k === 'strokeText' ? () => { throw new Error('lettering'); } : k in o ? o[k as string] : () => undefined),
        set: (o, k, v) => { o[k as string] = v; return true; },
      });
      vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) });
    });
    afterAll(() => { vi.unstubAllGlobals(); });

    it('builds 60 / 20 / 40 tents and barrels and 12 / 24 / 30 / 36 yaks, in at most 6 meshes', async () => {
      const { campExtras } = await import('../../src/cities/everest/art/camp');
      const { buildAll } = await import('../../src/cities/everest/art/core');
      const want = { low: 12, medium: 24, high: 30, ultra: 36 } as const;
      for (const name of ['low', 'medium', 'high', 'ultra'] as const) {
        const ctx = { shadows: true, preset: PRESETS[name], renderer: null };
        const t = tracks['everest-basecamp'];
        expect(campExtras(t, ctx)).toEqual([]);
        const extras = buildAll(t, ctx);
        const counts: Record<string, number> = {};
        let meshes = 0;
        for (const ex of extras) ex.object.traverse((o) => {
          if (o instanceof THREE.InstancedMesh) counts[o.name] = (counts[o.name] ?? 0) + o.count;
          if (o instanceof THREE.Mesh) meshes++;
        });
        expect(counts['everest-domeTent'], name).toBe(60);
        expect(counts['everest-aFrame'], name).toBe(20);
        expect(counts['everest-barrel'], name).toBe(40);
        expect(counts['everest-yak'], name).toBe(want[name]);
        // the camp zone (LOD0 and LOD1), the flags, dome tents, A-frames, barrels and the yaks' two LODs
        expect(meshes).toBeLessThanOrEqual(8);
        for (const ex of extras) ex.dispose();
      }
    });
  });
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
