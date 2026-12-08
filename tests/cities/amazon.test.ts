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
  it.todo('P5\'s checks');
});


// ---------------------------------------------------------------- P6

describe('P6 nature', () => {
  it.todo('P6\'s checks');
});


// ---------------------------------------------------------------- P7

describe('P7 sky, water and life', () => {
  // its own imports (dynamic, so this block's merge touches no other line); the extras paint a few
  // canvases, and a canvas that takes every call and draws nothing will do
  const load = async () => {
    const { vi, expect } = await import('vitest');
    const paint: unknown = new Proxy({}, {
      get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
        : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
        : () => {},
      set: () => true,
    });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    const THREE = await import('three');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/amazon/routes');
    const { PRESETS } = await import('../../src/render/quality');
    const tod = await import('../../src/render/tod');
    const { SKY } = await import('../../src/cities/amazon/sky');
    const places = await import('../../src/cities/amazon/places');
    const W = await import('../../src/cities/amazon/art/waters');
    const F = await import('../../src/cities/amazon/art/fallsWater');
    const X = await import('../../src/cities/amazon/art/fx');
    const L = await import('../../src/cities/amazon/art/life');
    const T = await import('../../src/cities/amazon/art/tepuis');
    const tracks = { canopy: new Track(ROUTES['amazon-canopy']()), varzea: new Track(ROUTES['amazon-varzea']()) };
    const ctx = (q: 'low' | 'medium' | 'high' | 'ultra') => ({ shadows: true, preset: PRESETS[q], renderer: null });
    const keys = tod.cityKeys(SKY.keys);
    const atm = (hour: number, rain = 0, yaw = -1) => {
      const a = tod.createAtmosphere();
      tod.evaluate(a, hour, { t: 0, wet: rain, rain, cloud: rain ? 1 : 0.35, fog: rain ? 0.3 : 0.12 }, yaw, 0.35, keys);
      a.fogDensity *= SKY.fogScale ?? 1;
      return a;
    };
    /** draws (meshes and points) and triangles under an object */
    const cost = (o: InstanceType<typeof THREE.Object3D>) => {
      let draws = 0, tris = 0;
      o.traverse((m) => {
        const g = (m as { geometry?: InstanceType<typeof THREE.BufferGeometry> }).geometry;
        if (!g) return;
        draws++;
        if (!(m as { isPoints?: boolean }).isPoints) tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      });
      return { draws, tris };
    };
    return { THREE, vi, expect, tracks, ctx, atm, cost, places, W, F, X, L, T };
  };
  let cached: ReturnType<typeof load> | null = null;
  const get = () => (cached ??= load());

  it('the plateau river: a ribbon along PLATEAU_RIVER at 47.5 m, 19 m each side, 2 m short of the lip, white over its last 12 m', async () => {
    const { expect, places, W, THREE, tracks, ctx, cost } = await get();
    const g = W.ribbonGeometry();
    const p = g.getAttribute('position'), c = g.getAttribute('color');
    const brown = new THREE.Color(W.RIBBON.colour), white = new THREE.Color(W.RIBBON.foam);
    const pts = places.PLATEAU_RIVER.pts;
    const lip = W.alongPolyline(pts, 150, places.FALLS.z);
    expect(W.ribbonEnd()).toBeCloseTo(lip - 2, 6);
    for (let v = 0; v < p.count; v += 2) {
      // each cross-section is 38 m wide, centred on the river's line
      const ax = p.getX(v), az = p.getZ(v), bx = p.getX(v + 1), bz = p.getZ(v + 1);
      expect(Math.hypot(ax - bx, az - bz)).toBeCloseTo(38, 3);
      const s = W.alongPolyline(pts, (ax + bx) / 2, (az + bz) / 2);
      const at = W.pointAlong(pts, s);
      expect(Math.hypot(at[0] - (ax + bx) / 2, at[1] - (az + bz) / 2)).toBeLessThan(0.5);
      expect(s).toBeLessThanOrEqual(lip - 2 + 1e-3);
      const toEnd = lip - 2 - s;
      if (toEnd > 12) expect(Math.abs(c.getX(v) - brown.r)).toBeLessThan(1e-4);
      if (toEnd < 8) expect(Math.abs(c.getX(v) - white.r)).toBeLessThan(1e-4);
    }
    // the last section ends 2 m before the lip's line (z −472), across the falls' 40 m
    const last = p.count - 2;
    expect((p.getZ(last) + p.getZ(last + 1)) / 2).toBeCloseTo(places.FALLS.z - 2, 0);
    const [extra] = W.waters(tracks.canopy, ctx('medium'));
    expect(extra.object.position.y).toBe(47.5);
    expect(cost(extra.object).draws).toBe(1);
    extra.dispose();
  });

  it('every effect buffer has 11.3\'s size for its preset and is never reallocated over 1,000 updates', async () => {
    const { expect, THREE, tracks, ctx, atm, X, L } = await get();
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000);
    const want = {
      low: { mist: 0, shafts: 0, streaks: 0, life: 150 },
      medium: { mist: 6, shafts: 8, streaks: 1800, life: 1100 },
      high: { mist: 6, shafts: 8, streaks: 3500, life: 1400 },
      ultra: { mist: 6, shafts: 8, streaks: 5000, life: 2000 },
    } as const;
    expect(L.LIFE_SIZES.medium.butterfly).toBe(120);
    for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
      for (const track of [tracks.canopy, tracks.varzea]) {
        const fx = X.fx(track, ctx(q));
        const lf = L.life(track, ctx(q));
        const quads = (name: string) => {
          const m = fx[0]?.object.getObjectByName(name) as InstanceType<typeof THREE.Mesh> | undefined;
          return m ? m.geometry.index!.count / 6 : 0;
        };
        expect(quads('amz-mist')).toBe(want[q].mist);
        expect(quads('amz-shafts')).toBe(want[q].shafts);
        expect(quads('amz-rain')).toBe(want[q].streaks);
        if (q === 'low') expect(fx).toHaveLength(0); // Low: no mist, shafts or streaks at all
        const pts = lf[0].object as InstanceType<typeof THREE.Points>;
        expect(pts.geometry.getAttribute('position').count).toBe(want[q].life);
        if (q === 'low') expect(L.LIFE_SIZES.low).toEqual({ firefly: 150, butterfly: 0, leaf: 0, mote: 0, bat: 0, foxfire: 0 });
        // a thousand frames through a storm, a sunset and a night: the same arrays, never replaced
        const arrays = [...fx, ...lf].flatMap((x) => {
          const out: unknown[] = [];
          x.object.traverse((m) => {
            const g = (m as { geometry?: InstanceType<typeof THREE.BufferGeometry> }).geometry;
            if (g) for (const a of Object.values(g.attributes)) out.push(a, (a as { array: unknown }).array);
          });
          return out;
        });
        const skies = [atm(15.2, 1, 0.4), atm(18.5), atm(20.5)];
        for (let f = 0; f < 1000; f++) {
          cam.position.set(Math.sin(f) * 40, 20, f * 0.5);
          for (const x of [...fx, ...lf]) x.update?.(f / 60, skies[f % 3], cam);
        }
        const after = [...fx, ...lf].flatMap((x) => {
          const out: unknown[] = [];
          x.object.traverse((m) => {
            const g = (m as { geometry?: InstanceType<typeof THREE.BufferGeometry> }).geometry;
            if (g) for (const a of Object.values(g.attributes)) out.push(a, (a as { array: unknown }).array);
          });
          return out;
        });
        expect(after.length).toBe(arrays.length);
        after.forEach((a, i) => expect(a).toBe(arrays[i]));
        for (const x of [...fx, ...lf]) x.dispose();
      }
    }
  });

  it('fireflies from about 19.4 h; butterflies by day; rain streaks only in the rain', async () => {
    const { expect, X, THREE, tracks, ctx, atm, L } = await get();
    expect(X.nightOf(12)).toBe(0);
    expect(X.nightOf(19.0)).toBe(0);
    expect(X.nightOf(19.4)).toBeGreaterThan(0.4);
    expect(X.nightOf(20.1)).toBe(1);
    expect(X.nightOf(2)).toBe(1);
    expect(X.nightOf(6)).toBe(0);
    const cam = new THREE.PerspectiveCamera();
    const [lf] = L.life(tracks.varzea, ctx('low'));
    const u = ((lf.object as InstanceType<typeof THREE.Points>).material as InstanceType<typeof THREE.ShaderMaterial>).uniforms;
    lf.update!(1, atm(17), cam);
    expect(u.uNight.value).toBe(0);
    expect(u.uDay.value).toBe(1);
    lf.update!(2, atm(20.1), cam);
    expect(u.uNight.value).toBe(1);
    expect(u.uDay.value).toBe(0);
    const [fx] = X.fx(tracks.canopy, ctx('medium'));
    const rain = fx.object.getObjectByName('amz-rain')!;
    fx.update!(1, atm(15.2, 0), cam);
    expect(rain.visible).toBe(false);
    fx.update!(2, atm(15.2, 1, 0.4), cam);
    expect(rain.visible).toBe(true);
    fx.dispose();
    lf.dispose();
  });

  it('the falls in 2 draws with about 1,000 curtain triangles; the streaks fall at the water\'s own speed', async () => {
    const { expect, tracks, ctx, cost, F, THREE } = await get();
    for (const q of ['low', 'medium'] as const) {
      const xs = F.fallsWater(tracks.canopy, ctx(q));
      expect(xs).toHaveLength(1);
      const c = cost(xs[0].object);
      expect(c.draws).toBe(2);
      const curtain = xs[0].object.getObjectByName('amz-falls-curtain') as InstanceType<typeof THREE.Mesh>;
      const ct = curtain.geometry.index!.count / 3;
      expect(ct).toBeGreaterThan(900);
      expect(ct).toBeLessThan(1200);
      // the curtain spans x 130–170 at the lip, from 47.5 m to the pool
      curtain.geometry.computeBoundingBox();
      const b = curtain.geometry.boundingBox!;
      expect(b.min.x).toBeGreaterThanOrEqual(129);
      expect(b.max.x).toBeLessThanOrEqual(171);
      expect(b.max.y).toBeCloseTo(47.5, 3);
      expect(b.min.y).toBeCloseTo(0, 3);
      xs[0].dispose();
    }
    expect(F.fallTime(0)).toBe(0);
    // 1.5 m/s over the lip; about 30.5 m/s at the foot: 47.5 m in about 2.96 s
    expect(F.fallTime(47.5)).toBeCloseTo((Math.sqrt(2 * 9.81 * 47.5 + 2.25) - 1.5) / 9.81, 9);
    expect(9.81 * F.fallTime(47.5) + 1.5).toBeCloseTo(30.56, 1);
  });

  it('the rainbow sits 40.6–42.3° from the antisolar point and the leap camera sees it at 18.52 h', async () => {
    const { expect, THREE } = await get();
    const tod = await import('../../src/render/tod');
    // the `leap` shot's camera (CITY.md 13.2) looking at the spray, Golden Canopy's sun at 18.52 h
    const sun = tod.sunDirection(18.52, -1.0);
    const cam = new THREE.Vector3(149.3, 60.5, -427.4);
    const anti = sun.clone().negate();
    // somewhere in the spray (the foot cloud's column and the veil over it) lies on the bow
    let hit = 0;
    for (let y = 3; y <= 70; y += 1) for (let x = 120; x <= 180; x += 2) for (let z = -470; z <= -440; z += 2) {
      const v = new THREE.Vector3(x, y, z).sub(cam).normalize();
      const a = THREE.MathUtils.radToDeg(Math.acos(v.dot(anti)));
      if (a > 40.6 && a < 42.3) hit++;
    }
    expect(hit).toBeGreaterThan(50);
    expect(sun.y).toBeGreaterThan(0.02); // the bow shows only with the sun up
  });

  it('the tepuis: 1 draw, 960 triangles (480 on Low), no shadow, drawn at the far plane', async () => {
    const { expect, tracks, ctx, cost, T, THREE } = await get();
    for (const [q, n] of [['low', 480], ['medium', 960], ['ultra', 960]] as const) {
      const [x] = T.tepuis(tracks.canopy, ctx(q));
      const c = cost(x.object);
      expect(c.draws).toBe(1);
      expect(c.tris - 2).toBe(n); // and the east tepui's 2-triangle waterfall thread
      const m = x.object as InstanceType<typeof THREE.Mesh>;
      expect(m.castShadow).toBe(false);
      expect(m.frustumCulled).toBe(false);
      expect((m.material as InstanceType<typeof THREE.ShaderMaterial>).vertexShader).toContain('p.z = p.w');
      x.dispose();
    }
    // the walls face out
    const g = T.tepuiGeometry(false);
    const p = g.getAttribute('position'), nr = g.getAttribute('normal');
    let out = 0;
    for (let i = 0; i < 64 * 6; i++) if ((p.getX(i) - 520) * nr.getX(i) + (p.getZ(i) + 2900) * nr.getZ(i) >= 0) out++;
    expect(out).toBe(64 * 6);
  });

  it('puts the document back for the blocks after it', async () => {
    const { vi } = await get();
    vi.unstubAllGlobals();
  });
});


// ---------------------------------------------------------------- P8

describe('P8 assembly', () => {
  it.todo('P8\'s checks');
});
