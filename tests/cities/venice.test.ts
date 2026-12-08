// Venice (CITY.md §16): one block per build package, in package order. Each package edits only its
// own block, and imports what it tests inside its block's beforeAll, so a module that isn't built
// yet fails only its own block. Nothing here makes a sound.

import { describe, it, expect, beforeAll } from 'vitest';

describe('Venice P1: data, land, routes and events', () => {
  let places: typeof import('../../src/cities/venice/places');
  let checks: typeof import('../../src/cities/venice/checks');
  let region: typeof import('../../src/cities/venice/region');
  let routes: typeof import('../../src/cities/venice/routes');
  let lamps: typeof import('../../src/cities/venice/lamps');
  let events: typeof import('../../src/cities/venice/events');
  let radio: typeof import('../../src/cities/venice/radio');
  let city: typeof import('../../src/cities/venice');
  let P: typeof import('../../src/world/placements');
  let career: typeof import('../../src/game/career');
  let TrackC: typeof import('../../src/world/track').Track;
  let ROUTES: typeof import('../../src/world/routes').ROUTES;
  type T = InstanceType<typeof TrackC>;
  let L: T, S: T;
  beforeAll(async () => {
    places = await import('../../src/cities/venice/places');
    checks = await import('../../src/cities/venice/checks');
    region = await import('../../src/cities/venice/region');
    routes = await import('../../src/cities/venice/routes');
    lamps = await import('../../src/cities/venice/lamps');
    events = await import('../../src/cities/venice/events');
    radio = await import('../../src/cities/venice/radio');
    city = await import('../../src/cities/venice');
    P = await import('../../src/world/placements');
    career = await import('../../src/game/career');
    TrackC = (await import('../../src/world/track')).Track;
    ROUTES = (await import('../../src/world/routes')).ROUTES;
    L = new TrackC(routes.laguna());
    S = new TrackC(routes.ponteLungo());
  });
  const near = (a: number[], b: number[], tol: number, what: string) => {
    for (let k = 0; k < b.length; k++) expect(Math.abs(a[k] - b[k]), `${what}: ${a.map((v) => v.toFixed(2))} vs ${b}`).toBeLessThanOrEqual(tol);
  };
  const steepest = (t: T) => {
    let g = 0;
    const last = t.closed ? t.n : t.raceEnd + 1;
    for (let i = 1; i < last; i++) g = Math.max(g, Math.abs(t.y[t.idx(i)] - t.y[i - 1]) / t.ds);
    return g;
  };

  it('pins the lengths, the grades and the gate (CITY.md §4.5)', () => {
    expect(Math.abs(L.length - 2647)).toBeLessThanOrEqual(3);
    expect(Math.abs(S.raceEnd * S.ds - 3472)).toBeLessThanOrEqual(3);
    expect(Math.abs(S.finishIndex * S.ds - 3442)).toBeLessThanOrEqual(3);
    expect(steepest(L)).toBeLessThanOrEqual(0.1 + 1e-6);
    expect(steepest(S)).toBeLessThanOrEqual(0.1 + 1e-6);
    const pins: [T, number[], number[], number][] = [
      [L, [-418.1, 3.5, 195.5], [-224.1, 2.5, 121.1], 8.03],
      [S, [-417.4, 3.5, 195.5], [-223.6, 2.5, 121.1], 7.99],
    ];
    for (const [t, lip, target, apex] of pins) {
      expect(t.gates.length).toBe(1);
      const g = t.gates[0];
      near(g.start, lip, 0.5, 'lip');
      near(g.target, target, 0.5, 'target');
      expect(Math.abs(g.apex - apex)).toBeLessThanOrEqual(0.3);
      expect(Math.abs(g.span - 208)).toBeLessThanOrEqual(1);
    }
  });

  it('pins the ramps, their flight zones and the rings, and the contract finds nothing wrong', () => {
    expect(P.validateRamps(L)).toEqual([]);
    expect(P.validateRamps(S)).toEqual([]);
    expect(P.validateRings(L)).toEqual([]);
    expect(P.validateRings(S)).toEqual([]);
    const ramps: [T, number, number[], number[], number][] = [
      [L, 1261, [-327.1, 7.5, -70.0], [-407.1, 2.6, -70.0], 9.6],
      [S, 430, [-2133.8, 3.8, -694.5], [-2063.8, 2.6, -692.1], 8.4],
      [S, 2420, [-656.0, 4.1, -141.0], [-656.2, 2.6, -71.0], 8.4],
    ];
    for (const [t, s, start, target, apex] of ramps) {
      const r = t.def.ramps!.find((x) => x.s === s)!;
      const f = P.nominalFlight(t, r);
      near(f.start, start, 0.5, `ramp ${s} start`);
      near(f.target, target, 0.5, `ramp ${s} target`);
      expect(Math.abs(f.apex - apex)).toBeLessThanOrEqual(0.3);
    }
    expect(P.rampFlightZones(L.def).map((z) => [z.from, z.to])).toEqual([[1221, 1386]]);
    expect(P.rampFlightZones(S.def).map((z) => [z.from, z.to])).toEqual([[415, 535], [2380, 2545]]);
    const rings: [T, number[][]][] = [
      [L, [[-359.9, 8.9, 173.1, 4.5], [-304.2, 10.3, 144.3, 3.5], [-357.1, 14.1, -70.0, 4.5]]],
      [S, [[-2098.8, 11.6, -693.3, 4.5], [-656.1, 10.4, -117.0, 4.5], [-359.3, 8.9, 173.2, 4.5], [-303.6, 10.3, 144.3, 3.5]]],
    ];
    for (const [t, want] of rings) {
      const got = P.resolveRings(t);
      expect(got.length).toBe(want.length);
      got.forEach((r, k) => { near([r!.x, r!.y, r!.z], want[k].slice(0, 3), 0.5, `ring ${k}`); expect(r!.r).toBe(want[k][3]); });
    }
    // La Passerella, 150-600 m into the city's first race
    expect(Math.abs(430 - S.startIndex * S.ds - 394)).toBeLessThanOrEqual(1);
  });

  it('EC1: humps lay the bridges, and a route without them keeps its heights', () => {
    const top = (t: T, at: [number, number]) => {
      const i = t.nearestGlobal(at[0], at[1]);
      let best = i;
      for (let k = -40; k <= 40; k++) { const j = t.idx(i + k); if (t.y[j] > t.y[best]) best = j; }
      return best;
    };
    for (const t of [L, S]) {
      for (const h of t.def.humps!) {
        const i = top(t, h.at);
        expect(Math.hypot(t.x[i] - h.at[0], t.z[i] - h.at[1]), h.name).toBeLessThanOrEqual(3);
      }
    }
    expect(Math.abs(L.y[top(L, places.HUMPS.grande.at)] - 7.5)).toBeLessThanOrEqual(0.3);
    expect(Math.abs(S.y[top(S, places.HUMPS.sfide.at)] - 4.1)).toBeLessThanOrEqual(0.3);
    for (const id of ['japan-lake', 'japan-gates']) {
      const d = ROUTES[id]();
      const a = new TrackC(d), b = new TrackC({ ...d, humps: [] });
      expect(Array.from(b.y), id).toEqual(Array.from(a.y));
    }
  });

  it('EC2: every bridge run lies inside a dressed span, and the road draws no pillars there', async () => {
    for (const t of [L, S]) {
      const spans = t.def.dressedSpans!;
      for (let i = 0; i < t.n; i++) {
        if (!t.bridge[i]) continue;
        const s = i * t.ds;
        expect(spans.some((d) => s >= d.from && s <= d.to), `${t.def.id} bridge at s ${s}`).toBe(true);
      }
    }
    const { vi } = await import('vitest');
    const { buildRoad } = await import('../../src/world/roadMesh');
    const THREE = await import('three');
    const paint: unknown = new Proxy({}, {
      get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
        : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
        : () => {},
      set: () => true,
    });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    try {
      const pillars = (t: T) => {
        const road = buildRoad(t);
        let n = 0;
        road.group.traverse((o) => {
          const g = (o as import('three').InstancedMesh).geometry;
          if ((o as import('three').InstancedMesh).isInstancedMesh && g instanceof THREE.BoxGeometry && g.parameters.width === 1.6) n += (o as import('three').InstancedMesh).count;
        });
        road.dispose();
        return n;
      };
      expect(pillars(S)).toBe(0);
      expect(pillars(new TrackC({ ...routes.ponteLungo(), dressedSpans: undefined }))).toBeGreaterThan(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('the land: quays, beds, the mainland, the water and no fine terrain', () => {
    const land = city.venice.land;
    expect(land.height(-100, -70)).toBe(2.0); // the Piazza
    expect(land.height(300, 121)).toBe(2.0); // the Riva
    expect(land.height(-328, 40)).toBe(-2.6); // the Grand Canal under the Ponte di Legno
    expect(land.height(0, 250)).toBe(-3.4); // the Bacino
    expect(land.height(-2800, -600)).toBe(3.0); // the mainland
    expect(land.waterAt(-328, 40)).toBe(0);
    expect(land.waterAt(0, 250)).toBe(0);
    expect(land.waterAt(-100, -70)).toBeNull();
    expect(land.waterAt(300, 121)).toBeNull();
    expect(land.seaLevel).toBe(0);
    expect(land.fine(-400, 0, -300, 100)).toBe(false);
    expect(land.biome(-328, 40)).toBe('canal');
    expect(land.biome(0, 250)).toBe('lagoon');
    expect(land.biome(-100, -70)).toBe('campo');
    expect(land.trees(-100, -70)).toBeLessThan(0.1);
  });

  it('stands every land box on land, and holds the landmarks to CLEAR on both Volo lines', () => {
    for (const [tag, b] of Object.entries(places.LM)) {
      if (b.water) continue;
      expect(region.isWater(b.x, b.z), tag).toBe(false);
    }
    expect(places.LM.AS.water).toBe(true);
    for (const t of [L, S]) expect(checks.clearFailures(t, checks.clearItems(t)), t.def.id).toEqual([]);
    // every check-only kind has a size, and the landmarks are among them
    const props = city.venice.kit.props;
    for (const f of props.fixed!(L)) expect(props.sizes[f.kind], f.kind).toBeDefined();
    for (const tag of Object.keys(places.LM)) expect(checks.CHECK_KINDS).toContain(checks.lmKind(tag));
    for (const k of ['fabric', 'campanile', 'pontoon', 'pt-cable', 'pylon-globo', 'board-punta']) expect(checks.CHECK_KINDS).toContain(k);
  });

  it('matches VOLO_LINES to the built gates, and clearFailures flags each limit', () => {
    for (const l of places.VOLO_LINES) {
      const g = (l.route === 'venice-laguna' ? L : S).gates[0];
      near([l.ax, l.az], [g.start[0], g.start[2]], 0.5, 'Volo lip');
      near([l.bx, l.bz], [g.target[0], g.target[2] + l.landLat], 0.5, 'Volo target');
    }
    const fails = (t: T, it: import('../../src/cities/venice/checks').ClearItem) => checks.clearFailures(t, [it]);
    const glideOff = (x: number, z: number) => Math.min(...places.VOLO_LINES.map((l) => places.voloDist(l, x, z)));
    // a spot south of the Volo, over the Bacino
    const gx = -320, gz = 185, off = glideOff(gx, gz);
    expect(fails(L, { name: 'low', x: gx, z: gz, r: off - 12.55, h: 3 }).length).toBe(1);
    expect(fails(L, { name: 'low', x: gx, z: gz, r: off - 12.65, h: 3 })).toEqual([]);
    expect(fails(L, { name: 'tall', x: gx, z: gz, r: off - 28.55, h: 11 }).length).toBe(1);
    expect(fails(L, { name: 'tall', x: gx, z: gz, r: off - 28.65, h: 11 })).toEqual([]);
    // a registered footprint beside the Fondamenta dei Greci (s 500)
    const i = Math.round(500 / L.ds), edge = L.halfW[i] + L.shoulder;
    const at = (lat: number) => ({ x: L.x[i] + L.rx[i] * lat, z: L.z[i] + L.rz[i] * lat });
    expect(fails(L, { name: 'reg', ...at(edge + 1 + 3.95), r: 1, h: 3, registered: true }).length).toBe(1);
    expect(fails(L, { name: 'reg', ...at(edge + 1 + 4.05), r: 1, h: 3, registered: true })).toEqual([]);
    // overhead in R2's flight span (s 1350), and tall beside it (s 1300)
    const j = Math.round(1350 / L.ds);
    expect(fails(L, { name: 'over', x: L.x[j], z: L.z[j], r: 1, h: 2, underside: 15.9 }).length).toBe(1);
    expect(fails(L, { name: 'over', x: L.x[j], z: L.z[j], r: 1, h: 2, underside: 16.1 })).toEqual([]);
    const k = Math.round(1300 / L.ds), side = (lat: number) => ({ x: L.x[k] + L.rx[k] * lat, z: L.z[k] + L.rz[k] * lat });
    const ek = L.halfW[k] + L.shoulder;
    const besideGap = (lat: number) => {
      const p = side(lat);
      let g = Infinity;
      for (let q = Math.floor(1221 / L.ds); q <= Math.ceil(1420 / L.ds); q++) g = Math.min(g, Math.hypot(L.x[q] - p.x, L.z[q] - p.z) - 1 - L.halfW[q] - L.shoulder);
      return g;
    };
    let lat = ek + 1 + 20;
    while (besideGap(lat) < 20.05) lat += 0.01;
    expect(fails(L, { name: 'beside', ...side(lat - 0.1), r: 1, h: 11 }).length).toBe(1);
    expect(fails(L, { name: 'beside', ...side(lat), r: 1, h: 11 })).toEqual([]);
  });

  it('keeps the lamps off the Volo, out from under the arches and off the bridge decks', () => {
    for (const t of [L, S]) {
      const posts = lamps.lampPosts(t);
      expect(posts.length, t.def.id).toBeGreaterThan(20);
      for (const p of posts) {
        for (const l of places.VOLO_LINES) expect(places.voloDist(l, p.x, p.z)).toBeGreaterThanOrEqual(12.6);
        expect(places.inLm(places.LM.AR, p.x, p.z)).toBe(false);
        expect(t.bridge[Math.round(p.s / t.ds)]).toBe(0);
        expect(p.y).toBeGreaterThan(0);
      }
    }
  });

  it('runs the cup through the day: five events, their rivals, skies and labels', () => {
    const ev = events.EVENTS;
    expect(ev.map((e) => e.id)).toEqual(['venice-arrivo', 'venice-acqua-alta', 'venice-temporale', 'venice-ultimo-raggio', 'venice-notte-dei-fuochi']);
    expect(events.CHAMPIONSHIPS[0].events).toEqual(ev.map((e) => e.id));
    expect(city.venice.firstEvent).toBe('venice-arrivo');
    for (const e of ev) {
      expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
      if (e.type === 'drift' || e.type === 'sunset') expect(e.rivals, e.id).toEqual([]);
      else { expect(e.rivals.length, e.id).toBe(5); expect(new Set(e.rivals).size).toBe(5); }
    }
    const raggio = ev[3];
    expect(raggio.deadline).toBe(raggio.sweep.to);
    expect(raggio.sweep.to).toBe(19.0);
    for (let k = 1; k < 4; k++) expect(raggio.targets[k]).toBeLessThan(raggio.targets[k - 1]);
    for (let k = 2; k < ev.length; k++) expect(ev[k].sweep.to, ev[k].id).toBeGreaterThanOrEqual(ev[k - 1].sweep.to);
    expect(ev.map((e) => career.weatherLabel(e))).toEqual(['Clear', 'Low cloud', 'Storm', 'Clear', 'Clear']);
    expect(L.def.driftZones).toEqual([{ from: 1500, to: 1830, name: 'Campo dei Remi and the Zattere turn' }]);
    expect(S.def.driftZones).toEqual([{ from: 1040, to: 1300, name: 'Porta di Terra' }]);
  });

  it('files the radio under known groups, and sets the two ambience beds', () => {
    const plain = ['start', 'wingFull', 'gateRefused', 'glideClean', 'glideRough', 'driftZone', 'lead', 'lostLead', 'finalLap', 'respawn', 'win', 'podium', 'finish'];
    const scopes = ['venice', 'venice-laguna', 'venice-ponte', ...events.EVENTS.map((e) => e.id)];
    for (const key of Object.keys(radio.RADIO)) {
      const cut = key.indexOf('_');
      expect(plain.includes(key.slice(0, cut)) && scopes.includes(key.slice(cut + 1)), key).toBe(true);
    }
    const ids = [...Object.values(radio.RADIO), ...Object.values(radio.RADIO_PENDING)].flat().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(city.venice.radio).toBe(radio.RADIO);
    const audio = city.venice.audio;
    expect(audio.place(L.def)).toBe('venice_canal');
    expect(audio.place(S.def)).toBe('venice_lagoon');
    expect(audio.beds(L.def)).toEqual({ water: 0.3, trees: 0.1 });
    expect(audio.beds(S.def)).toEqual({ water: 0.45, trees: 0.15 });
  });
});

describe('Venice P2: the look core', () => {
  let THREE: typeof import('three');
  let kit: typeof import('../../src/cities/venice/art/core/kit');
  let cells: typeof import('../../src/cities/venice/art/core/cells');
  let batch: typeof import('../../src/cities/venice/art/core/batch');
  let core: typeof import('../../src/cities/venice/art/core/core');
  let uni: typeof import('../../src/cities/venice/art/core/uniforms');
  let atlasMod: typeof import('../../src/cities/venice/art/core/atlas');
  let PRESETS: typeof import('../../src/render/quality').PRESETS;
  let built: import('../../src/cities/venice/art/core/core').Core;
  let extra: import('../../src/cities/artTypes').CityExtra;
  let fakeTrack: import('../../src/world/track').Track;

  beforeAll(async () => {
    THREE = await import('three');
    kit = await import('../../src/cities/venice/art/core/kit');
    cells = await import('../../src/cities/venice/art/core/cells');
    batch = await import('../../src/cities/venice/art/core/batch');
    core = await import('../../src/cities/venice/art/core/core');
    uni = await import('../../src/cities/venice/art/core/uniforms');
    atlasMod = await import('../../src/cities/venice/art/core/atlas');
    PRESETS = (await import('../../src/render/quality')).PRESETS;
    fakeTrack = {} as import('../../src/world/track').Track;
    // placeholder pieces: a box per LM entry (a hero, LOD0/1/2, floodlit, casting, on the skyline),
    // plus a fabric piece repeated on a grid with tints
    const { LM } = await import('../../src/cities/venice/places');
    built = core.createCore(fakeTrack, { preset: PRESETS.medium, shadows: true, renderer: null });
    const c = built.ctx;
    for (const [tag, b] of Object.entries(LM)) {
      const l0 = kit.toGeometry(c.kit().add(kit.sboxNB(b.w, b.h, b.d), 'T_ISTRIAN').add(kit.hip(b.w, b.d, 3, 0, b.h, 0), 'T_ROOF'));
      const l1 = kit.toGeometry(c.kit().add(kit.sboxNB(b.w, b.h, b.d), 'T_FAR'));
      const l2 = kit.toGeometry(c.kit().add(kit.sbox(b.w, b.h, b.d), 'SW_ISTRIAN'));
      const m = new THREE.Matrix4().makeRotationY(b.rot ?? 0).setPosition(b.x, 0, b.z);
      c.addPiece({ name: tag, kind: 'hero', lods: [l0, l1, l2], instances: [{ matrix: m, flood: { colour: '#ffd9a0', strength: 1, y0: 0, y1: b.h, falloff: 0.35 } }], shadow: 'lod2', skyline: true });
    }
    const f0 = kit.toGeometry(c.kit().add(kit.walls(10, 12, 8), 'T_HOUSE').add(kit.gable(10, 3, 8, 0, 12, 0), 'T_ROOF'));
    const f1 = kit.toGeometry(c.kit().add(kit.walls(10, 12, 8), 'T_FAR'));
    const inst = [];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) inst.push({ matrix: new THREE.Matrix4().setPosition(-900 + i * 70, 0, 300 + j * 70), tint: '#e8b878' });
    c.addPiece({ name: 'fabric:test', kind: 'fabric', lods: [f0, f1], instances: inst });
    c.addSkyline({ name: 'far:test', kind: 'building', lods: [f1], instances: [{ matrix: new THREE.Matrix4().setPosition(3000, 0, -2000) }] });
    extra = built.finish();
  });

  it('toGeometry and mergeKeep keep uv and aCell', () => {
    const k = new kit.Kit('t').add(kit.sbox(4, 6, 2), 'T_BRICK').add(kit.cyl(1, 1, 3, 8), 'SW_ISTRIAN', '#ff8040');
    const g = kit.toGeometry(k);
    for (const a of ['position', 'normal', 'uv', 'color', 'aCell']) if (!g.getAttribute(a)) throw new Error(`toGeometry lacks ${a}`);
    // uv in metres: the 6 m tall box's faces run 0..6 in v
    const uv = g.getAttribute('uv');
    let vmax = 0;
    for (let i = 0; i < uv.count; i++) vmax = Math.max(vmax, uv.getY(i));
    if (Math.abs(vmax - 6) > 1e-4) throw new Error(`uv not in metres: v max ${vmax}`);
    const m = kit.mergeKeep([g, g.clone().translate(10, 0, 0)]);
    if (m.getAttribute('position').count !== 2 * g.getAttribute('position').count) throw new Error('merge lost vertices');
    if (m.index!.count !== 2 * g.index!.count) throw new Error('merge lost indices');
    const cellsSeen = new Set<number>();
    const ac = m.getAttribute('aCell');
    for (let i = 0; i < ac.count; i++) cellsSeen.add(ac.getX(i));
    const want = [cells.CELL_INDEX.T_BRICK, cells.CELL_INDEX.SW_ISTRIAN].sort();
    if ([...cellsSeen].sort().join() !== want.join()) throw new Error(`aCell lost: ${[...cellsSeen]}`);
    if (!m.getAttribute('uv') || m.getAttribute('uv').getY(0) !== g.getAttribute('uv').getY(0)) throw new Error('uv lost');
    // an unknown cell is refused
    let threw = false;
    try { new kit.Kit('x').add(kit.sbox(1, 1, 1), 'NOPE'); } catch { threw = true; }
    if (!threw) throw new Error('unknown cell accepted');
  });

  it("the ArchBatch's merged cells hold every piece the modules added", () => {
    const r = built.batch()!.report;
    if (r.pieceVerts[0] === 0) throw new Error('no pieces');
    for (let i = 0; i < 3; i++) if (r.pieceVerts[i] !== r.mergedVerts[i]) throw new Error(`LOD${i}: ${r.pieceVerts[i]} piece vertices, ${r.mergedVerts[i]} merged`);
    // merged per 160 m cell: the 144 fabric copies 70 m apart land in fewer, larger meshes
    if (r.cells < 10 || r.cells > 200) throw new Error(`${r.cells} cells`);
    for (const c of built.batch()!.cells) {
      const m0 = c.meshes[0]!;
      const b = m0.geometry.boundingBox!;
      // a cell's content centre lies in its own 160 m square, but a hero may stick out of it
      if (Math.floor(c.cx / 160) !== Math.floor(((b.min.x + b.max.x) / 2) / 160) && c.r0 < 300) throw new Error(`cell ${m0.name} off its square`);
    }
    if (r.sectors < 2) throw new Error(`${r.sectors} skyline sectors`);
    // the buffer-size report: ~28 bytes a vertex, plus indices
    const perVert = r.bytes.cells / (r.mergedVerts[0] + r.mergedVerts[1]);
    if (perVert > 40) throw new Error(`${perVert.toFixed(1)} bytes a vertex`);
    console.info(`[venice P2] test batch: ${r.cells} cells, ${(r.bytes.total / 1048576).toFixed(2)} MB, ${perVert.toFixed(1)} B/vertex with indices`);
  });

  it('LOD: 10 % hysteresis, switched per cell', () => {
    const { nextLod, HYSTERESIS, LOD_TABLE, lodRadii } = batch;
    if (HYSTERESIS !== 0.1) throw new Error('hysteresis');
    const [r0, r1] = lodRadii({ kind: 'hero' }, 'medium');
    if (r0 !== LOD_TABLE.medium.lod0 || r1 !== 650) throw new Error('radii');
    if (lodRadii({ kind: 'fabric' }, 'medium')[0] !== 390) throw new Error('fabric LOD0 radius');
    if (lodRadii({ kind: 'fabric' }, 'low')[0] !== 228) throw new Error('fabric LOD0 radius on Low');
    // going out: stays at 0 until 5 % past r0; coming back: stays at 1 until 5 % inside
    if (nextLod(0, r0 * 1.04, r0, r1) !== 0) throw new Error('switched too early');
    if (nextLod(0, r0 * 1.06, r0, r1) !== 1) throw new Error('did not switch out');
    if (nextLod(1, r0 * 0.96, r0, r1) !== 1) throw new Error('switched back too early');
    if (nextLod(1, r0 * 0.94, r0, r1) !== 0) throw new Error('did not switch back');
    if (nextLod(1, r1 * 1.06, r0, r1) !== 2 || nextLod(2, r1 * 0.96, r0, r1) !== 2 || nextLod(2, r1 * 0.94, r0, r1) !== 1) throw new Error('LOD1 band');
    // per cell, in the extra's update: a camera far away hides near cells, and each cell holds one level
    const b = built.batch()!;
    const cam = new THREE.PerspectiveCamera();
    const atm = { lights: 0, rain: 0, wetness: 0 } as import('../../src/render/tod').Atmosphere;
    cam.position.set(-900, 2, 300);
    extra.update!(0, atm, cam);
    const levels = new Set(b.cells.map((c) => c.lod));
    if (levels.size < 2) throw new Error('every cell at one level');
    for (const c of b.cells) {
      const vis = c.meshes.map((m) => !!m?.visible);
      if (c.lod === 2 ? vis.some(Boolean) : !vis[c.lod] && !!c.meshes[c.lod]) throw new Error('a cell shows the wrong level');
      if (vis[0] && vis[1]) throw new Error('a cell shows two levels');
    }
  });

  it('the shadow proxies are on layer 7 only', async () => {
    const { SCENERY_SHADOW_LAYER } = await import('../../src/world/scenery');
    if (batch.SHADOW_LAYER !== SCENERY_SHADOW_LAYER) throw new Error('shadow layer');
    let proxies = 0;
    extra.object.traverse((o) => {
      const m = o as import('three').Mesh;
      if (!m.isMesh) return;
      const isProxy = m.name.endsWith(':proxy');
      if (isProxy) {
        proxies++;
        if (m.layers.mask !== 1 << SCENERY_SHADOW_LAYER) throw new Error(`${m.name} on layers ${m.layers.mask}`);
        if (!m.castShadow) throw new Error(`${m.name} casts no shadow`);
      } else {
        if (m.layers.isEnabled(SCENERY_SHADOW_LAYER)) throw new Error(`${m.name} on the shadow layer`);
        if (m.castShadow) throw new Error(`${m.name} casts`);
      }
    });
    if (proxies === 0) throw new Error('no proxies');
    // near the camera only
    const b = built.batch()!;
    const visible = b.cells.filter((c) => c.proxy?.visible).length;
    if (visible > 4) throw new Error(`${visible} proxies drawn`);
  });

  it('at most 72 cells, all in the atlas', () => {
    if (cells.CELLS.length > 72 || cells.CELLS.length !== cells.MAX_CELLS - 4) throw new Error(`${cells.CELLS.length} cells`);
    if (!cells.CELL.T_RUSTIC) throw new Error('T_RUSTIC missing');
    const ids = new Set(cells.CELLS.map((c) => c.id));
    if (ids.size !== cells.CELLS.length) throw new Error('duplicate cell ids');
    for (const size of [2048, 1024, 512]) {
      const slots = atlasMod.layout(size);
      if (slots.length !== cells.CELLS.length) throw new Error('a cell has no slot');
      for (const a of slots) for (const b of slots) if (a !== b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) throw new Error(`${a.cell.id} overlaps ${b.cell.id}`);
    }
    const at = built.atlas;
    if (at.size !== 2048 || at.mask.image.width !== 1024) throw new Error('Medium atlas sizes');
    for (let i = 0; i < cells.CELLS.length; i++) if (!(at.rects[i * 4 + 2] > 0)) throw new Error(`no rect for ${cells.CELLS[i].id}`);
    // the tint mask: plaster cells are tinted, stone isn't
    const px = (id: string, u: number, v: number) => {
      const i = cells.CELL_INDEX[id];
      const x = Math.floor((at.rects[i * 4] + u * at.rects[i * 4 + 2]) * at.size), y = Math.floor((at.rects[i * 4 + 1] + v * at.rects[i * 4 + 3]) * at.size);
      const d = at.colour.image.data as Uint8Array;
      return d.subarray((y * at.size + x) * 4, (y * at.size + x) * 4 + 4);
    };
    if (px('SW_PLASTER', 0.5, 0.5)[3] !== 255 || px('T_ISTRIAN', 0.5, 0.5)[3] !== 0) throw new Error('tint mask');
    console.info(`[venice P2] atlas 2048 painted in ${at.ms.toFixed(0)} ms`);
  });

  it('litShare is 22, 34 and 38 % at dusk, evening and night', () => {
    const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
    if (!near(uni.litShareFor(0.45), 0.22) || !near(uni.litShareFor(0.85), 0.34) || !near(uni.litShareFor(1), 0.38) || uni.litShareFor(0) !== 0) throw new Error('litShare');
    const cam = new THREE.PerspectiveCamera();
    extra.update!(12, { lights: 0.85, rain: 0, wetness: 0.3 } as import('../../src/render/tod').Atmosphere, cam);
    if (!near(uni.veniceUniforms.litShare.value, 0.34) || uni.veniceUniforms.uTime.value !== 12 || uni.veniceUniforms.wet.value !== 0.3) throw new Error('uniforms not updated');
    if (built.ctx.uniforms !== uni.veniceUniforms) throw new Error('the uniforms are not shared');
  });

  it('the skyline haze fogs the skyline at 2.2 km 45 % or less at 17.9 h', async () => {
    const { SKY } = await import('../../src/cities/venice/sky');
    const key = SKY.keys.find((k) => k.h === 17.9)!;
    const d = key.fogD;
    if (typeof d !== 'number') throw new Error('no fog density at 17.9 h');
    const f = uni.skylineFog(2200, 10, d * (SKY.fogScale ?? 1));
    if (!(f <= 0.45 && f > 0.1)) throw new Error(`fogged ${f}`);
  });

  it('no BatchedMesh anywhere in the Tier 1 art', async () => {
    const { art } = await import('../../src/cities/venice/art');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/world/routes');
    const tr = new Track(ROUTES[Object.keys(ROUTES)[0]]());
    const xs = art.extras(tr, { preset: PRESETS.low, shadows: false, renderer: null });
    for (const e of [...xs, extra]) e.object.traverse((o) => { if ((o as unknown as { isBatchedMesh?: boolean }).isBatchedMesh || o instanceof THREE.BatchedMesh) throw new Error(`BatchedMesh ${o.name}`); });
    for (const e of xs) e.dispose();
  });

  it('the packed attributes survive the merge', () => {
    const b = built.batch()!;
    let checked = 0;
    for (const c of b.cells) for (const m of c.meshes) {
      if (!m) continue;
      const g = m.geometry;
      const pack = g.getAttribute('aCellFlood');
      if (!(pack.array instanceof Uint8Array) || pack.itemSize !== 2) throw new Error('aCellFlood not a Uint8 pair');
      if (!(g.getAttribute('normal').array instanceof Int8Array) || !(g.getAttribute('color').array instanceof Uint8Array)) throw new Error('normals or colours not packed');
      for (let i = 0; i < pack.count; i++) {
        const { cell, flood } = batch.readPacked(g, i);
        if (!cells.CELLS[cell]) throw new Error(`bad cell ${cell}`);
        checked++;
        // the LM heroes are floodlit (rows 1..n); the fabric is not
        const id = cells.CELLS[cell].id;
        if (id === 'T_HOUSE' && flood !== 0) throw new Error('fabric got a flood row');
        if (id === 'T_ISTRIAN' && flood === 0) throw new Error('a hero lost its flood row');
      }
    }
    if (checked === 0) throw new Error('nothing checked');
    if (b.report.floodRows === 0) throw new Error('no flood rows written');
  });
});

describe('Venice P3: landmarks', () => {
  // P3a: the San Marco group (BT BA DP C1 C2 CT PN PS AR LI PR FL LN). The Punta's tags (DT's globe
  // included) are P3b's, in its own block.
  let places: typeof import('../../src/cities/venice/places');
  let sm: typeof import('../../src/cities/venice/art/landmarks/sanmarco');
  let rc: typeof import('../../src/cities/venice/art/landmarks/recipes');
  let pieces: import('../../src/cities/venice/art/contract').ArchPiece[];
  let bands: import('../../src/game/tvCams').BandLike[];
  let expect: typeof import('vitest').expect;
  beforeAll(async () => {
    expect = (await import('vitest')).expect;
    places = await import('../../src/cities/venice/places');
    sm = await import('../../src/cities/venice/art/landmarks/sanmarco');
    rc = await import('../../src/cities/venice/art/landmarks/recipes');
    pieces = []; bands = [];
    const ctx = {
      addPiece: (p: import('../../src/cities/venice/art/contract').ArchPiece) => { pieces.push(p); },
      addBands: (b: import('../../src/game/tvCams').BandLike[]) => { bands.push(...b); },
    } as unknown as import('../../src/cities/venice/art/contract').BuildCtx;
    sm.buildSanMarco(ctx);
  });
  const TAGS = ['BT', 'BA', 'DP', 'C1', 'C2', 'CT', 'PN', 'PS', 'AR', 'LI', 'PR', 'FL', 'LN'];
  // LANDMARKS §13.1 (LI adds §6's estimate for the Mint: 60 / 20 / 10)
  const TRIS: Record<string, number[]> = {
    BT: [3002, 292, 46], BA: [6490, 1976, 390], DP: [5355, 343, 28], C1: [372, 264], C2: [320, 272],
    CT: [626, 390, 22], PN: [1908, 46, 10], PS: [2315, 46, 10], LI: [3248, 72, 20],
  };

  it('adds one hero piece per tag, with its LODs, shadow and skyline flags', () => {
    expect(pieces.map((p) => p.name)).toEqual(TAGS);
    for (const p of pieces) {
      expect(p.kind).toBe('hero');
      expect(p.instances.length).toBe(1);
      for (const g of p.lods) if (g) { expect(g.getAttribute('aCell')).toBeTruthy(); expect(g.getAttribute('uv')).toBeTruthy(); }
    }
    const by = Object.fromEntries(pieces.map((p) => [p.name, p]));
    expect(by.BT.skyline).toBe(true);
    expect(by.BT.lods[2]).toBeTruthy();
    expect(by.BT.shadow).toBe('lod2');
    for (const t of ['C1', 'C2', 'PN', 'PS', 'AR', 'LI']) expect(by[t].shadow).toBe('lod1');
    for (const t of ['BT', 'BA', 'DP', 'C1', 'C2']) expect(by[t].instances[0].flood).toBeTruthy();
    // the instance stands at its LM box on the quay
    for (const p of pieces) {
      const e = p.instances[0].matrix.elements;
      expect(e[12]).toBeCloseTo(places.LM[p.name].x, 6);
      expect(e[13]).toBeCloseTo(places.QUAY_Y, 6);
      expect(e[14]).toBeCloseTo(places.LM[p.name].z, 6);
    }
  });

  it('every landmark\'s bounding box fits its LM box, + 0.5 m, at every LOD', () => {
    for (const h of sm.SAN_MARCO) for (const part of h.parts) for (let l = 0; l < h.lods; l++) {
      const b = places.LM[part.box];
      const bb = part.build(l).apply(rc.M(h.x, places.QUAY_Y, h.z)).bbox();
      const tol = 0.5 + 1e-3;
      const msg = `${h.tag}/${part.box} LOD${l}`;
      expect(bb.lo[0], msg).toBeGreaterThanOrEqual(b.x - b.w / 2 - tol);
      expect(bb.hi[0], msg).toBeLessThanOrEqual(b.x + b.w / 2 + tol);
      expect(bb.lo[2], msg).toBeGreaterThanOrEqual(b.z - b.d / 2 - tol);
      expect(bb.hi[2], msg).toBeLessThanOrEqual(b.z + b.d / 2 + tol);
      expect(bb.lo[1], msg).toBeGreaterThanOrEqual(places.QUAY_Y - 1e-3);
      expect(bb.hi[1] - places.QUAY_Y, msg).toBeLessThanOrEqual(b.h + tol);
    }
  });

  it('heights within 0.5 m of CITY.md §7', () => {
    for (const h of sm.SAN_MARCO) for (const part of h.parts) {
      const bb = part.build(0).bbox();
      expect(Math.abs(bb.hi[1] - places.LM[part.box].h), `${h.tag}/${part.box}`).toBeLessThanOrEqual(0.5);
    }
  });

  it('triangles within + 15 % of LANDMARKS §13.1; the group within 26k / 6k / 3k, all P3 within 34k / 8k / 4k', () => {
    const tot = [0, 0, 0];
    for (const p of pieces) p.lods.forEach((g, l) => { if (g) tot[l] += g.index!.count / 3; });
    for (const h of sm.SAN_MARCO) {
      const want = TRIS[h.tag];
      for (let l = 0; l < h.lods; l++) {
        const n = sm.heroKit(h, l).tris();
        if (want) expect(n, `${h.tag} LOD${l}`).toBeLessThanOrEqual(want[l] * 1.15);
      }
      if (want) expect(h.lods).toBe(want.length);
    }
    expect(tot[0]).toBeLessThanOrEqual(26000);
    expect(tot[1]).toBeLessThanOrEqual(6000);
    expect(tot[2]).toBeLessThanOrEqual(3000);
  });

  it('addBands received BT, C1, C2, AR\'s piers and the Portici\'s piers', () => {
    const covers = (x: number, z: number, y: number) => bands.some((b) => Math.hypot(b.x - x, b.z - z) <= b.r && y >= b.y0 && y <= b.y1);
    const { LM, QUAY_Y } = places;
    expect(covers(LM.BT.x, LM.BT.z, QUAY_Y + 90)).toBe(true);
    expect(covers(LM.C1.x, LM.C1.z, QUAY_Y + 18)).toBe(true);
    expect(covers(LM.C2.x, LM.C2.z, QUAY_Y + 18)).toBe(true);
    // AR: both piers covered, the road through the arch (z -70, 9.6 m either side) open
    for (const dz of [-40, -20, 20, 40]) expect(covers(LM.AR.x, LM.AR.z + dz, QUAY_Y + 10), `AR ${dz}`).toBe(true);
    for (const b of bands) if (Math.abs(b.x - LM.AR.x) < 12) expect(Math.abs(b.z - LM.AR.z) - b.r).toBeGreaterThan(9.6);
    // the Portici: a pier at each end of both arcades and along them
    for (const [x, z] of [[-185, -106], [-45, -106], [-12, -34], [-182.8, -34]]) expect(covers(x, z, QUAY_Y + 3), `pier ${x}`).toBe(true);
    expect(bands.filter((b) => b.r < 1).length).toBe(51 + 62);
  });
});

describe('Venice P4: cityscape', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/fabricLayout');
  });
  it.todo('fabricLayout is deterministic, and no two lots overlap');
  it.todo('the exclusions: LM + 6 m, OPEN_ZONES, water, gardens and parks, the corridor + 4 m, GATE_DRESS + 3 m');
  it.todo('the height rules near the Volo lines and the flight zones');
  it.todo('2,000-2,600 lots within 650 m of the routes');
  it.todo('the campanili keep 120 m from the Campanile d\'Oro and every clearance');
  it.todo('fabricChecks registers every lot within 40 m of a corridor, and nothing farther');
  it.todo('canal fronts stand within 0.1 m of the quay wall line');
  it.todo('the Porta di Terra cable\'s lowest point is at least 12.5 m over the road');
});

describe('Venice P5: waterfront', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/waterfrontLayout');
  });
  it.todo('the quay pieces follow quayEdges(), clear of the glide lines');
  it.todo('about 471 mooring groups');
  it.todo('one dress per dressed span; R2 keeps 6.5 m clear under its arch');
  it.todo('every boat on water and outside both glide bands');
  it.todo('the pontoons and AS are registered water: true');
  it.todo('addBands received a band for every bridge\'s arch');
});

describe('Venice P6: nature and street', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/trees');
    await import('../../src/cities/venice/furniture');
  });
  it.todo('pick returns null in fabric, quay and water');
  it.todo('the cypresses: 24, 14, 10 and 6, on land, clear of both Volo lines');
  it.todo('furnitureFixed passes CLEAR; no laundry line over a route or low in a flight zone');
  it.todo('lamp types by zone');
  it.todo('buildProps draws nothing for any kind in CHECK_KINDS');
});

describe('Venice P7: sky and atmosphere', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/sky');
  });
  it.todo('every recipe\'s hours lie on the shared key ramp, and SKY inserts no key');
  it.todo('the skyline at 2.2 km is fogged at most 45 % at 17.9 h');
  it.todo('F\'s fog density is finite and at least 0');
  it.todo('E\'s rainbow at lap 3\'s Volo');
  it.todo('D at S s 800: the sun within 1.5 degrees of the Campanile\'s bearing');
  it.todo('the moon at 273 degrees in G and 90 in N');
  it.todo('fireworks: at most 3 large flashes a second, each burst capped');
  it.todo('the counts per preset, and each extra only at its hours and weather');
});

describe('Venice P8: race day and the whole city', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/raceday');
  });
  it.todo('GATE_DRESS passes CLEAR on both Volo variants');
  it.todo('the global CLEAR test over every pure module\'s clearItems');
  it.todo('the TV bands, SET_PIECES and PHOTO_SPOTS');
  it.todo('the target ladders');
  it.todo('the Fanali hop lands inside the walls');
  it.todo('the sprint\'s run-off and L\'Ultimo Raggio\'s stop');
  it.todo('the Volo landing with C1, Ring B, no dry dive, the crest flights, rivals sharing the gate');
});
