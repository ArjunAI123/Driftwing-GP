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

describe('P3 ruins, falls and flight dress', async () => {
  // P3's imports live inside its block, so the packages' merges touch separate hunks
  const { expect, it: test } = await import('vitest');
  const THREE = await import('three');
  const { Track, glideShape } = await import('../../src/world/track');
  type WingGate = import('../../src/world/track').WingGate;
  type Vehicle = import('../../src/car/physics').Vehicle;
  const { ROUTES } = await import('../../src/world/routes');
  const { CameraRig, gateLookWeight } = await import('../../src/game/camera');
  type CameraRig = import('../../src/game/camera').CameraRig;
  const it = test;
  const { MergeKit, distToBounds } = await import('../../src/cities/amazon/art/core');
  const ruinsM = await import('../../src/cities/amazon/art/ruins');
  const { fallsFrame } = await import('../../src/cities/amazon/art/falls');
  const { flightDress, buildRingSkin } = await import('../../src/cities/amazon/art/flight');
  const { GATE_LINES, FLIGHT_SPANS, JAGUARS, ROOT_FINS } = await import('../../src/cities/amazon/places');
  const { checkProps } = await import('../../src/cities/amazon/checks');
  const { resolveRings } = await import('../../src/world/placements');
  type Kit = import('../../src/cities/amazon/art/core').MergeKit;
  type Part = import('../../src/cities/amazon/art/core').Part;
  const p3Tracks: Record<string, InstanceType<typeof Track>> = {
    'amazon-canopy': new Track(ROUTES['amazon-canopy']()),
    'amazon-varzea': new Track(ROUTES['amazon-varzea']()),
  };
  const p3Parts = (): Part[] => [...ruinsM.ruins(), ...fallsFrame(), ...flightDress()];
  const kitOf = (p: Part, lod: 0 | 1 | 2, route: string) => { const k = new MergeKit('medium'); p.build(lod, k, p3Tracks[route]); return k; };
  const partById = (id: string) => p3Parts().find((p) => p.id === id)!;
  /** every vertex of a kit, as [x, y, z] */
  const verts = (k: Kit, mat?: 'solid' | 'leaf') => {
    const out: [number, number, number][] = [];
    for (const m of ['solid', 'leaf'] as const) if (!mat || mat === m) for (const c of k.chunks[m]) for (let i = 0; i < c.pos.length; i += 3) out.push([c.pos[i], c.pos[i + 1], c.pos[i + 2]]);
    return out;
  };
  const within = (n: number, want: number, tol = 0.1) => expect(Math.abs(n - want) / want, `${n} against ${want}`).toBeLessThanOrEqual(tol);
  /** plan distance from (x, z) to a gate's line, start to target */
  const lineDist = (g: { start: number[]; target: number[] }, x: number, z: number) => {
    const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2], L2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - g.start[0]) * dx + (z - g.start[2]) * dz) / L2));
    return Math.hypot(x - g.start[0] - dx * u, z - g.start[2] - dz * u);
  };

  describe('the parts', () => {
    it('triangles within 10 % of LANDMARKS\' measured counts', () => {
      // the Sun Terrace with its fig (1,676 + 2,096 and 628 + 564; leaf cards are single-sided here, so
      // the prototype's double cards count half)
      within(kitOf(partById('sun-terrace'), 0, 'amazon-canopy').tris(), 1676 - 96 + 2096 - 40);
      within(kitOf(partById('sun-terrace'), 1, 'amazon-canopy').tris(), 628 + 564);
      for (const id of ['jaguar-0', 'jaguar-1']) {
        within(kitOf(partById(id), 0, 'amazon-canopy').tris(), 596);
        within(kitOf(partById(id), 1, 'amazon-canopy').tris(), 262);
        within(kitOf(partById(id), 2, 'amazon-canopy').tris(), 104);
      }
      // 32 fire bowls, 160 / 96 each (the corbel's 12 at LOD 0)
      const bowls = partById('fire-bowls');
      within(kitOf(bowls, 0, 'amazon-canopy').tris() / 32, 160);
      within(kitOf(bowls, 1, 'amazon-canopy').tris() / 32, 96);
      // the root fins, about 70 each
      const fins = ROOT_FINS.filter((f) => !f.flange).length;
      within(kitOf(partById('root-fins'), 0, 'amazon-canopy').tris() / fins, 70);
      // the falls' frame: five lip boulders (the +21 one dropped) 400, the log 60, ledges 200, fern cards
      // 120 (single-sided), pool boulders 640
      within(kitOf(partById('falls-frame'), 0, 'amazon-canopy').tris(), 400 + 60 + 200 + 120 + 640);
      // a ring skin, about 220
      const ring = new MergeKit('medium');
      buildRingSkin(ring, 0, 4.5);
      within(ring.tris(), 220);
    });

    it('builds on every route at every LOD, inside its district', () => {
      for (const [id, t] of Object.entries(p3Tracks)) {
        let total = 0;
        for (const p of p3Parts()) {
          if (p.routes && !p.routes.includes(id)) continue;
          for (const L of [0, 1, 2] as const) {
            const k = kitOf(p, L, id);
            for (const v of verts(k)) expect(Number.isFinite(v[0] + v[1] + v[2]), p.id).toBe(true);
            if (L === 0) total += k.tris();
            if (L === 0 && k.tris()) {
              // inside its district's bounds, or nearly (the LOD manager measures to them)
              const b = k.bbox();
              expect(distToBounds(p.district, (b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2), p.id).toBeLessThan(30);
            }
          }
        }
        // about 12 k planned; the parts' own counts add to more (DECISIONS.md, P3)
        expect(total, id).toBeLessThan(18000);
        expect(t.def.id).toBe(id);
      }
    });
  });

  describe('the gates\' dress', () => {
    it('blocks and poles 12.6 m from the glide line in plan, poles under 10 m, the crowd south', () => {
      const t = p3Tracks['amazon-canopy'];
      const line = GATE_LINES.find((g) => g.route === 'amazon-canopy')!;
      for (const [x, , z] of verts(kitOf(partById('leap-dress'), 0, 'amazon-canopy'))) {
        expect(lineDist(line, x, z)).toBeGreaterThanOrEqual(12.6);
      }
      const checks = checkProps(t);
      for (const b of checks.filter((c) => c.kind === 'leap-block')) expect(lineDist(line, b.x, b.z) - (b.radius ?? 0)).toBeGreaterThanOrEqual(12.6);
      for (const p of checks.filter((c) => c.kind === 'leap-pole')) expect(lineDist(line, p.x, p.z)).toBeGreaterThanOrEqual(12.6);
      // the poles stand under 10 m over their ground
      const k = kitOf(partById('leap-dress'), 0, 'amazon-canopy');
      for (const p of checks.filter((c) => c.kind === 'leap-pole')) {
        const top = Math.max(...verts(k).filter(([x, , z]) => Math.hypot(x - p.x, z - p.z) < 0.5).map((v) => v[1]));
        expect(top - t.terrainHeight(p.x, p.z)).toBeLessThan(10);
      }
      // the lip crowd's discs on the south side (+z: the Leap heads east), away from the falls
      for (const c of checks.filter((q) => q.kind === 'leap-crowd')) expect(c.z).toBeGreaterThan(line.start[2] + 12.6);
      // Lily Lagoon: its lantern poles and jetty
      const lily = GATE_LINES.find((g) => g.route === 'amazon-varzea')!;
      for (const p of checkProps(p3Tracks['amazon-varzea']).filter((c) => c.kind === 'lily-pole')) expect(lineDist(lily, p.x, p.z)).toBeGreaterThanOrEqual(12.6);
    });
  });

  describe('the ruins', () => {
    it('fire bowls: 32, rims 0.2 m under the deck and 9.6 m from the centre', () => {
      const t = p3Tracks['amazon-canopy'];
      const spots = ruinsM.bowlSpots(t);
      expect(spots.length).toBe(32);
      for (const b of spots) {
        const r = ruinsM.bowlRim(t, b.i, b.side);
        expect(r.y).toBeLessThanOrEqual(t.y[b.i] - 0.2 + 1e-9);
        expect(Math.hypot(r.x - t.x[b.i], r.z - t.z[b.i])).toBeCloseTo(9.6, 2);
      }
      // nothing of a bowl stands higher than its rim (the flame is a disc inside it)
      const k = new MergeKit('medium');
      ruinsM.buildFireBowl(0, k, 1);
      expect(k.bbox().max.y).toBeLessThanOrEqual(ruinsM.BOWL.top + 1e-6);
    });

    it('the jaguars stand inside r 2.5', () => {
      JAGUARS.forEach((j, n) => {
        for (const L of [0, 1, 2] as const) for (const [x, , z] of verts(kitOf(partById(`jaguar-${n}`), L, 'amazon-canopy'))) {
          expect(Math.hypot(x - j.x, z - j.z)).toBeLessThanOrEqual(2.5);
        }
      });
    });

    it('the root fins keep 4 m beyond the corridor of both routes', () => {
      const k = kitOf(partById('root-fins'), 0, 'amazon-canopy');
      for (const t of Object.values(p3Tracks)) for (const [x, , z] of verts(k)) {
        const i = t.nearestGlobal(x, z);
        const pr = t.project(x, z, i);
        expect(Math.abs(pr.lat) - (t.halfW[pr.a] + t.shoulder)).toBeGreaterThanOrEqual(4);
      }
    });
  });

  it('nothing of P3\'s over a road inside the flight zones (the ring skins are the rings)', () => {
    for (const [id, t] of Object.entries(p3Tracks)) {
      const spans = FLIGHT_SPANS[id];
      for (const p of p3Parts()) {
        if (p.id.startsWith('ring-skins') || (p.routes && !p.routes.includes(id))) continue;
        for (const [x, y, z] of verts(kitOf(p, 0, id))) {
          const i = t.nearestGlobal(x, z);
          const pr = t.project(x, z, i);
          const s = t.sAt(pr.a);
          if (!spans.some(([a, b]) => s >= a && s <= b)) continue;
          if (Math.abs(pr.lat) > t.halfW[pr.a] + t.shoulder) continue;
          expect(y, `${p.id} at s ${s.toFixed(0)}`).toBeLessThan(t.y[pr.a] - 0.1);
        }
      }
    }
  });

  it('every ring gets its skin', () => {
    for (const [id, t] of Object.entries(p3Tracks)) {
      const rings = resolveRings(t).filter((q) => q);
      let skins = 0;
      for (const p of p3Parts()) if (p.id.startsWith('ring-skins')) skins += kitOf(p, 0, id).tris();
      expect(skins, id).toBe(rings.length * 208);
    }
  });

  // E8: the gate `look` turns the chase camera toward the falls during the Leap, and changes nothing elsewhere
  describe('E8 gate look', () => {
    const canopy = new Track(ROUTES['amazon-canopy']());
    const leap = canopy.gates[0];
    const plain: WingGate = { ...leap };
    delete (plain as { look?: unknown }).look;
    const fakeCar = (g: WingGate | null, x: number, y: number, z: number, idx: number) => {
      const h = Math.atan2(leap.target[0] - leap.start[0], leap.target[2] - leap.start[2]);
      return {
        speed: 40, vx: Math.sin(h) * 40, vz: Math.cos(h) * 40, heading: h, yawRate: 0, boost: 0,
        airborne: true, glideGate: g, index: idx, def: { length: 4.3 },
      } as unknown as Vehicle;
    };
    const fly = (g: WingGate | null, onFrame: (u: number, rig: CameraRig) => void) => {
      const rig = new CameraRig(16 / 9);
      const root = new THREE.Object3D();
      const dt = 1 / 60, steps = Math.round(leap.span / 40 / dt);
      root.position.set(leap.start[0], leap.start[1], leap.start[2]);
      rig.snap(fakeCar(g, 0, 0, 0, leap.launch), root);
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        root.position.set(
          leap.start[0] + (leap.target[0] - leap.start[0]) * u,
          leap.start[1] + (leap.target[1] - leap.start[1]) * u + leap.apex * glideShape(u),
          leap.start[2] + (leap.target[2] - leap.start[2]) * u,
        );
        root.updateMatrixWorld();
        rig.follow(dt, fakeCar(g, 0, 0, 0, leap.launch), root, canopy);
        onFrame(u, rig);
      }
    };
    const yawOf = (rig: CameraRig) => (rig as unknown as { yaw: number }).yaw;

    it('the Leap carries the look; no other gate in any city does', () => {
      expect(leap.look).toEqual({ yaw: -0.45, from: 0.05, to: 0.6 });
      for (const id of Object.keys(ROUTES)) {
        if (id === 'amazon-canopy') continue;
        for (const g of new Track(ROUTES[id]()).gates) expect(g.look, id).toBeUndefined();
      }
    });

    it('the weight is 0 before 0.05, full over about 0.22-0.43, 0 again from 0.6', () => {
      const w = (u: number) => {
        const x = leap.start[0] + (leap.target[0] - leap.start[0]) * u, z = leap.start[2] + (leap.target[2] - leap.start[2]) * u;
        return gateLookWeight(leap, 0.05, 0.6, x, z);
      };
      for (const u of [0, 0.02, 0.0499]) expect(w(u)).toBe(0);
      expect(w(0.05)).toBeLessThan(1e-12);
      for (let u = 0.22; u <= 0.43; u += 0.01) expect(w(u)).toBeGreaterThan(0.995);
      for (const u of [0.6001, 0.7, 1]) expect(w(u)).toBe(0);
    });

    it('the chase camera turns 0.45 rad left over the glide and back', () => {
      const base: number[] = [], with_: number[] = [], us: number[] = [];
      fly(plain, (u, rig) => { base.push(yawOf(rig)); us.push(u); });
      fly(leap, (u, rig) => { with_.push(yawOf(rig)); });
      // offset in this file's convention, + to the car's right (the rig's yaw grows to the left)
      const off = with_.map((y, i) => -(y - base[i]));
      let peak = 0;
      us.forEach((u, i) => {
        if (u < 0.05) expect(Math.abs(off[i])).toBeLessThan(1e-9);
        if (u >= 0.3 && u <= 0.43) expect(off[i]).toBeCloseTo(-0.45, 1);
        if (u >= 0.72) expect(Math.abs(off[i])).toBeLessThan(0.01);
        peak = Math.min(peak, off[i]);
      });
      expect(peak).toBeGreaterThan(-0.4501);
      expect(peak).toBeLessThan(-0.44);
    });

    it('without a look, follow() gives exactly the same camera, frame by frame', () => {
      const a: number[] = [], b: number[] = [];
      const out = (arr: number[]) => (_u: number, rig: CameraRig) => {
        const c = rig.camera;
        arr.push(c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, c.fov);
      };
      // a look that never applies takes the same path as no look at all
      fly(plain, out(a));
      fly({ ...leap, look: { yaw: -0.45, from: 2, to: 3 } }, out(b));
      expect(b).toEqual(a);
    });

    it('follow() and the weight allocate nothing', () => {
      const src = CameraRig.prototype.follow.toString() + gateLookWeight.toString();
      expect(src).not.toMatch(/\bnew\s|\{\s*\.\.\.|\[\s*\.\.\./);
    });
  });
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
