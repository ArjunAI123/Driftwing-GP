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
  // The block loads what it needs itself (the file's imports are shared by every package).
  type THREEm = typeof import('three');
  type Geo = import('three').BufferGeometry;
  type TrackT = import('../../src/world/track').Track;
  const load = async () => {
    const THREE: THREEm = await import('three');
    const { vi } = await import('vitest');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/world/routes');
    const { buildRoad } = await import('../../src/world/roadMesh');
    const spans = await import('../../src/cities/amazon/art/spans');
    const deck = await import('../../src/cities/amazon/art/deck');
    const casings = await import('../../src/cities/amazon/art/casings');
    const arches = await import('../../src/cities/amazon/art/arches');
    const places = await import('../../src/cities/amazon/places');
    return { THREE, vi, Track, ROUTES, buildRoad, spans, deck, casings, arches, places };
  };
  /** A Kit that keeps every piece, placed, in world coordinates. */
  const fakeKit = (THREE: THREEm) => {
    const geos: { mat: string; g: Geo }[] = [];
    let n = 0;
    const kit = {
      preset: 'medium',
      add(mat: string, g: Geo, o: { m?: import('three').Matrix4 } = {}) {
        if (o.m) g.applyMatrix4(o.m);
        n += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
        geos.push({ mat, g });
      },
      glow() {}, at() {}, tris: () => n,
      box() {}, cylinder() {}, lathe() {}, tube() {}, blob() {}, fin() {}, cards() {}, prism() {}, sag: () => [] as import('three').Vector3[],
    };
    void THREE;
    return { kit: kit as unknown as import('../../src/cities/amazon/art/core').Kit, geos, tris: () => n };
  };
  /** Every vertex of a kit's pieces. */
  const verts = (geos: { g: Geo }[], fn: (x: number, y: number, z: number) => void) => {
    for (const { g } of geos) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); }
  };
  /** A point's lateral offset from its nearest road sample, and that sample. */
  const lateral = (t: TrackT, x: number, z: number) => {
    const i = t.nearestGlobal(x, z);
    return { i, lat: (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i], along: (x - t.x[i]) * t.tx[i] + (z - t.z[i]) * t.tz[i] };
  };
  // buildRoad paints canvases: a canvas that takes every call and draws nothing will do
  const paint: unknown = new Proxy({}, {
    get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
      : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
      : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
      : () => {},
    set: () => true,
  });
  let M: Awaited<ReturnType<typeof load>>;
  const T: Record<string, TrackT> = {};
  const roadOf = new Map<string, import('../../src/world/roadMesh').RoadBuild>();
  const road = (id: string) => {
    if (!roadOf.has(id)) {
      M.vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
      try { roadOf.set(id, M.buildRoad(T[id] ?? new M.Track(M.ROUTES[id]()))); } finally { M.vi.unstubAllGlobals(); }
    }
    return roadOf.get(id)!;
  };
  /** The engine's pillar boxes in a road build: [x, top, foot, z]. */
  const pillarsOf = (id: string) => {
    const out: [number, number, number, number][] = [];
    road(id).group.traverse((o) => {
      const im = o as import('three').InstancedMesh;
      if (!im.isInstancedMesh || im.geometry.type !== 'BoxGeometry') return;
      if ((im.material as import('three').MeshStandardMaterial).color?.getHex() !== 0xbfb6a6) return;
      const m = new M.THREE.Matrix4(), p = new M.THREE.Vector3(), q = new M.THREE.Quaternion(), sc = new M.THREE.Vector3();
      for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m); m.decompose(p, q, sc); out.push([p.x, p.y + sc.y / 2, p.y - sc.y / 2, p.z]); }
    });
    return out;
  };
  const SPRINT = 'amazon-canopy', CIRCUIT = 'amazon-varzea';

  it('loads the routes', async () => {
    M = await load();
    for (const id of [SPRINT, CIRCUIT]) T[id] = new M.Track(M.ROUTES[id]());
  }, 30000);

  it('E3b: the sprint stands no pillar inside its gaps, and every other city\'s road keeps its pillars', ({ expect }) => {
    expect(T[SPRINT].def.pillarGaps).toEqual([[1385, 1450], [2076, 2112]]);
    for (const [x, , , z] of pillarsOf(SPRINT)) {
      const s = T[SPRINT].nearestGlobal(x, z) * T[SPRINT].ds;
      for (const [a, b] of T[SPRINT].def.pillarGaps!) expect(s < a - 2 || s > b + 2).toBe(true);
    }
    // Japan's counts, measured before the change (2 and 4) and after
    expect(pillarsOf('japan-gates').length).toBe(2);
    expect(pillarsOf('japan-lake').length).toBe(4);
    for (const id of Object.keys(M.ROUTES)) if (!id.startsWith('amazon-')) expect(M.ROUTES[id]().pillarGaps).toBeUndefined();
  });

  it('the casings match the engine\'s pillars to 0.05 m', ({ expect }) => {
    for (const id of [SPRINT, CIRCUIT]) {
      const eng = pillarsOf(id), mine = M.casings.enginePillars(T[id]);
      expect(mine.length).toBe(eng.length);
      expect(mine.length).toBeGreaterThan(10);
      for (const [x, top, foot, z] of eng) {
        const c = mine.find((p) => Math.hypot(p.x - x, p.z - z) < 0.05)!;
        expect(c).toBeDefined();
        expect(Math.abs(c.top - top)).toBeLessThan(0.05);
        expect(Math.abs(c.foot - foot)).toBeLessThan(0.05);
      }
      // and every casing part builds one casing round each
      let built = 0;
      for (const part of M.casings.casings()) {
        if (part.routes?.[0] !== id) continue;
        const k = fakeKit(M.THREE); part.build(1, k.kit, T[id]); built += k.geos.length;
      }
      expect(built).toBe(mine.length);
    }
  });

  it('each span\'s triangles are within 10 % of 8.1\'s, at LOD 0 and 1', ({ expect }) => {
    const defs = M.spans.spanDefs();
    expect(defs.length).toBe(8);
    for (const sp of defs) {
      const want = M.spans.SPAN_TRIS[`${sp.route}:${sp.from}`];
      for (const lod of [0, 1] as const) {
        const k = fakeKit(M.THREE);
        M.spans.buildSpan(k.kit, T[sp.route], sp, lod);
        const got = k.tris();
        expect(Math.abs(got / want[lod] - 1), `${sp.route} ${sp.from} LOD ${lod}: ${got} against ${want[lod]}`).toBeLessThan(0.1);
      }
    }
  });

  it('nothing of the spans, deck or casings stands above the deck on the open stretches', ({ expect }) => {
    for (const id of [SPRINT, CIRCUIT]) {
      const t = T[id];
      const parts = [...M.spans.spans(), ...M.deck.deck(), ...M.casings.casings()].filter((p) => !p.routes || p.routes.includes(id));
      for (const part of parts) for (const lod of [0, 1, 2] as const) {
        const k = fakeKit(M.THREE);
        part.build(lod, k.kit, t);
        verts(k.geos, (x, y, z) => {
          const { i, lat, along } = lateral(t, x, z);
          if (Math.abs(along) > t.ds || t.barrierAt(i) !== 'none') return;
          if (Math.abs(lat) > t.halfW[i] + t.shoulder) return;
          expect(y - t.pointAt(i, lat).y, `${part.id} at ${(i * t.ds).toFixed(0)} m`).toBeLessThan(0.2);
        });
      }
    }
  });

  it('the overlay lies within 0.05 m of the road surface at every sample it covers', ({ expect }) => {
    for (const d of M.deck.deckDefs()) {
      const t = T[d.route];
      const pos = road(d.route).group.getObjectByName('road-surface') as import('three').Mesh;
      const rp = pos.geometry.getAttribute('position');
      const cols = 11;
      const k = fakeKit(M.THREE);
      M.deck.buildDeck(k.kit, t, d, 0);
      const top = k.geos[0].g.getAttribute('position');
      let rows = 0;
      for (let v = 0; v < top.count; v += 1) {
        const x = top.getX(v), y = top.getY(v), z = top.getZ(v);
        const i = t.nearestGlobal(x, z);
        // the engine's row at that sample, its vertex nearest this one
        let best = Infinity, by = 0;
        for (let c = 1; c < cols - 1; c++) {
          const dd = Math.hypot(rp.getX(i * cols + c) - x, rp.getZ(i * cols + c) - z);
          if (dd < best) { best = dd; by = rp.getY(i * cols + c); }
        }
        if (best > 0.05) continue;
        rows++;
        expect(Math.abs(y - by), `${d.route} ${d.from}: sample ${i}`).toBeLessThan(0.05);
      }
      expect(rows).toBeGreaterThan(10);
    }
  });

  it('the Hollow: 16 m over the asphalt in the flight zone, posts 2.5 m past the wall line', ({ expect }) => {
    const H = M.arches.HOLLOW_GEO;
    const k = fakeKit(M.THREE);
    M.arches.buildHollow(k.kit, (x, z) => T[SPRINT].def.land.height(x, z), 0);
    // the triangles, for vertical rays
    const tris: number[][] = [];
    for (const { g } of k.geos) {
      const p = g.getAttribute('position'), ix = g.index;
      const n = ix ? ix.count : p.count;
      for (let a = 0; a < n; a += 3) {
        const v = [0, 1, 2].map((j) => (ix ? ix.getX(a + j) : a + j));
        tris.push(v.flatMap((j) => [p.getX(j), p.getY(j), p.getZ(j)]));
      }
    }
    const lowestOver = (x: number, z: number, above: number) => {
      let lo = Infinity;
      for (const q of tris) {
        const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = q;
        const d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
        if (Math.abs(d) < 1e-9) continue;
        const a = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d, b = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d, c = 1 - a - b;
        if (a < 0 || b < 0 || c < 0) continue;
        const y = a * y0 + b * y1 + c * y2;
        if (y > above && y < lo) lo = y;
      }
      return lo;
    };
    const spans: [string, number, number][] = [[SPRINT, ...M.places.FLIGHT_SPANS[SPRINT][0]], [CIRCUIT, 584, 620]];
    for (const [id, a, b] of spans) {
      const t = T[id];
      let checked = 0;
      for (let s = a; s <= b; s += t.ds) {
        const i = Math.round(s / t.ds);
        for (let f = -1; f <= 1; f += 0.25) {
          const p = t.pointAt(i, f * t.halfW[i]);
          const lo = lowestOver(p.x, p.z, p.y - 0.5);
          if (lo === Infinity) continue;
          checked++;
          expect(lo - p.y, `${id} ${s.toFixed(0)} m`).toBeGreaterThanOrEqual(16);
        }
      }
      expect(checked).toBeGreaterThan(40);
      // the inner shell meets the road's height beyond the wall line + 2.5 m on both sides
      for (let s = a; s <= b; s += t.ds) {
        const i = Math.round(s / t.ds);
        if (t.x[i] > H.x1 || t.x[i] < H.x0) continue;
        const dy = t.y[i] - H.axisY, half = Math.sqrt(H.rIn ** 2 - dy * dy);
        const off = Math.abs(t.z[i] - H.cz);
        expect(half - off).toBeGreaterThanOrEqual(t.wallOffset(i) + 2.5);
      }
    }
  });

  it('the Hollow\'s standing flanges stand 4 m beyond the corridor of both routes and over no road', ({ expect }) => {
    expect(M.arches.FLANGES.length).toBe(5);
    for (const f of M.arches.FLANGES) {
      if (f.side === 0) continue;
      const g = M.arches.flangeGeo(f, (x, z) => T[SPRINT].def.land.height(x, z), 0);
      verts([{ g }], (x, _y, z) => {
        for (const id of [SPRINT, CIRCUIT]) {
          const t = T[id], i = t.nearestGlobal(x, z);
          const d = Math.hypot(x - t.x[i], z - t.z[i]);
          expect(d).toBeGreaterThanOrEqual(t.halfW[i] + t.shoulder + 4);
        }
      });
    }
  });

  it('the Lianas: post faces at the wall line + 2.85 m, tips 4.5 m over the lanes', ({ expect }) => {
    const t = T[SPRINT];
    const sites = M.arches.lianaSites(t);
    expect(sites.length).toBe(9);
    for (const s of sites) expect(s.half - 1.7 - t.wallOffset(s.i)).toBeCloseTo(2.85, 2);
    let over = 0;
    for (const lod of [0, 1] as const) {
      const k = fakeKit(M.THREE);
      for (const p of M.arches.arches()) if (p.id === 'lianas') p.build(lod, k.kit, t);
      verts(k.geos, (x, y, z) => {
        const { i, lat, along } = lateral(t, x, z);
        if (Math.abs(along) > t.ds || Math.abs(lat) > t.halfW[i]) return;
        over++;
        expect(y - t.pointAt(i, lat).y).toBeGreaterThanOrEqual(4.45);
      });
    }
    expect(over).toBeGreaterThan(100);
  });

  it('P4\'s parts are district parts only, every one in a district of 3.4', ({ expect }) => {
    const all = [...M.spans.spans(), ...M.deck.deck(), ...M.casings.casings(), ...M.arches.arches()];
    expect(all.length).toBeGreaterThan(15);
    const ids = new Set<string>();
    for (const p of all) {
      expect(['start', 'creek', 'stair', 'plateau', 'causeway', 'finish', 'lagoon']).toContain(p.district);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
    }
    for (const r of roadOf.values()) r.dispose();
  });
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
