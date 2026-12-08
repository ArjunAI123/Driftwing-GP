// Sumaúma Falls (the Amazon): one describe block per build package (CITY.md 2.1). Each package
// edits only its own block, so merges touch separate hunks.

import { describe, it } from 'vitest';

// ---------------------------------------------------------------- P1

describe('P1 ground, routes and events', () => {
  it.todo('P1\'s checks');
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
