// Venice (CITY.md §16): one block per build package, in package order. Each package edits only its
// own block, and imports what it tests inside its block's beforeAll, so a module that isn't built
// yet fails only its own block. Nothing here makes a sound.

import { describe, it, beforeAll } from 'vitest';

describe('Venice P1: data, land, routes and events', () => {
  let places: typeof import('../../src/cities/venice/places');
  let checks: typeof import('../../src/cities/venice/checks');
  beforeAll(async () => {
    places = await import('../../src/cities/venice/places');
    checks = await import('../../src/cities/venice/checks');
  });
  it('loads the shared places and checks', () => {
    if (!places.LM.BT || typeof checks.clearFailures !== 'function') throw new Error('skeleton missing');
  });
  it.todo('pins the route numbers (CITY.md §4.5)');
  it.todo('validateRamps and validateRings return [] on both routes');
  it.todo('EC1: humps change nothing without humps, and every hump top is within 3 m of its at');
  it.todo('EC2: every bridge run lies inside a dressed span');
  it.todo('the land: quays, beds, the mainland, waterAt and fine');
  it.todo('the LM boxes stand where LAYOUT says, and landmarkChecks passes CLEAR');
  it.todo('VOLO_LINES match the built gates, and clearFailures flags each limit');
  it.todo('lampPosts keep off the glides, the arches and the bridge decks');
  it.todo('the events, the cup, the radio and the audio');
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
  beforeAll(async () => {
    await import('../../src/cities/venice/places');
  });
  it.todo('every landmark\'s LOD0 bounding box fits its LM box, + 0.5 m');
  it.todo('heights within 0.5 m of CITY.md §7');
  it.todo('triangles within + 15 % of LANDMARKS §13.1, totals within 34k / 8k / 4k');
  it.todo('the Torre del Globo\'s globe: centre y 20.3, r 2.1');
  it.todo('addBands received BT, C1, C2, DT, AR\'s piers and the Portici\'s piers');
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
  let expect: typeof import('vitest').expect;
  let THREE: typeof import('three');
  let tod: typeof import('../../src/render/tod');
  let sky: typeof import('../../src/cities/venice/sky');
  let rules: typeof import('../../src/cities/venice/art/atmo/rules');
  let atmo: typeof import('../../src/cities/venice/art/atmo/index');
  let uniforms: typeof import('../../src/cities/venice/art/core/uniforms');
  let places: typeof import('../../src/cities/venice/places');
  let laguna: import('../../src/world/track').Track;
  let ponte: import('../../src/world/track').Track;
  const PRESETS = ['low', 'medium', 'high', 'ultra'] as const;
  beforeAll(async () => {
    ({ expect } = await import('vitest'));
    THREE = await import('three');
    tod = await import('../../src/render/tod');
    sky = await import('../../src/cities/venice/sky');
    rules = await import('../../src/cities/venice/art/atmo/rules');
    atmo = await import('../../src/cities/venice/art/atmo/index');
    uniforms = await import('../../src/cities/venice/art/core/uniforms');
    places = await import('../../src/cities/venice/places');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/venice/routes');
    laguna = new Track(ROUTES['venice-laguna']());
    ponte = new Track(ROUTES['venice-ponte']());
  });
  const atmAt = (s: import('../../src/render/tod').SkySweep, p: number) => {
    const a = tod.createAtmosphere();
    tod.evaluate(a, tod.sweepHour(s, p), tod.sweepWeather(s, p), s.sunYaw ?? 0, s.baseCloud ?? 0.3, tod.cityKeys(sky.SKY.keys));
    return a;
  };
  const build = (track: import('../../src/world/track').Track, preset: (typeof PRESETS)[number]) => {
    const ctx = { track, preset, shadows: false, renderer: null } as unknown as import('../../src/cities/venice/art/contract').BuildCtx;
    return atmo.module.build(ctx);
  };
  const byName = (xs: import('../../src/cities/artTypes').CityExtra[], name: string) => xs.find((x) => x.object.name === name);

  it('every recipe\'s hours lie on the shared key ramp, and SKY inserts no key', () => {
    const shared = tod.cityKeys([]).map((k) => k.h);
    const keys = tod.cityKeys(sky.SKY.keys);
    expect(keys.length).toBe(shared.length);
    for (const k of sky.SKY.keys) expect(shared.some((h) => Math.abs(h - k.h) < 1e-9)).toBe(true);
    for (const s of Object.values(sky.RECIPES)) {
      expect(s.from).toBeGreaterThanOrEqual(0);
      expect(s.to).toBeLessThanOrEqual(24);
      expect(s.to).toBeGreaterThan(s.from);
    }
    // the lamps' ramp (ATMOSPHERE §9): 0.1 at 17.9, 0.45 at 18.9, 0.85 at 19.6, 1 at night
    const lightsAt = (h: number) => { const a = tod.createAtmosphere(); tod.evaluate(a, h, { t: 0, wet: 0, rain: 0, cloud: 0, fog: 0 }, 0, 0, keys); return a.lights; };
    expect(lightsAt(17.9)).toBeCloseTo(0.1, 5);
    expect(lightsAt(18.9)).toBeCloseTo(0.45, 5);
    expect(lightsAt(19.6)).toBeCloseTo(0.85, 5);
    expect(lightsAt(22)).toBeCloseTo(1, 5);
    // the windows' share through veniceUniforms (P2): 22, 34 and 38 %
    expect(uniforms.litShareFor(0.45)).toBeCloseTo(0.22, 5);
    expect(uniforms.litShareFor(1)).toBeCloseTo(0.38, 5);
  });

  it('the skyline at 2.2 km is fogged at most 45 % at 17.9 h', () => {
    for (const s of [sky.B, sky.C]) {
      const p = (17.9 - s.from) / (s.to - s.from);
      const a = atmAt(s, p);
      expect(a.fogDensity).toBeCloseTo(0.0006, 6);
      for (const y of [2, 12, 30]) expect(uniforms.skylineFog(2200, y, a.fogDensity)).toBeLessThanOrEqual(0.45);
    }
  });

  it('F\'s fog density is finite and at least 0', () => {
    for (const p of [0, 0.5, 1]) {
      const a = atmAt(sky.F, p);
      expect(Number.isFinite(a.fogDensity)).toBe(true);
      expect(a.fogDensity).toBeGreaterThanOrEqual(0);
      expect(rules.weatherFog(a)).toBeCloseTo(-0.25, 4);
    }
  });

  it('E\'s rainbow at lap 3\'s Volo', () => {
    const g = laguna.gates[0];
    const sLip = laguna.sAt(g.launch);
    const p = (2 * laguna.length + sLip) / (3 * laguna.length);
    expect(p).toBeGreaterThan(0.9);
    expect(p).toBeLessThan(0.94);
    const a = atmAt(sky.E, p);
    const f = rules.rainbowFrame(a.sunDir);
    expect(f.top).toBeGreaterThanOrEqual(18);
    expect(f.top).toBeLessThanOrEqual(26);
    const l = places.VOLO_LINES[0];
    const nose = rules.bearing(l.bx - l.ax, l.bz - l.az);
    expect(rules.bearingGap(f.centre, nose)).toBeLessThanOrEqual(25);
    // and the extra shows it there, after the storm's rain
    const xs = build(laguna, 'medium');
    const bow = byName(xs, 'venice-rainbow')!;
    const cam = new THREE.PerspectiveCamera();
    bow.update!(0, atmAt(sky.E, 0.3), cam);
    expect(bow.object.visible).toBe(false); // still raining
    bow.update!(1, a, cam);
    expect(bow.object.visible).toBe(true);
    expect(rules.rainbowStrength(a)).toBeGreaterThan(0.5);
  });

  it('D at S s 800: the sun within 1.5 degrees of the Campanile\'s bearing', () => {
    let i = 0;
    while (ponte.sAt(i) < 800) i++;
    const total = ponte.sAt(ponte.finishIndex) - ponte.sAt(ponte.startIndex);
    const p = (800 - ponte.sAt(ponte.startIndex)) / total;
    const a = atmAt(sky.D, p);
    expect(a.hour).toBeGreaterThan(6.4);
    expect(a.hour).toBeLessThan(6.56);
    const sun = rules.bearing(a.sunDir.x, a.sunDir.z);
    const bt = places.LM.BT;
    const tower = rules.bearing(bt.x - ponte.x[i], bt.z - ponte.z[i]);
    expect(rules.bearingGap(sun, tower)).toBeLessThanOrEqual(1.5);
  });

  it('the moon at 273 degrees in G and 90 in N', () => {
    for (const p of [0, 0.5, 1]) {
      const g = atmAt(sky.G, p), n = atmAt(sky.N, p);
      expect(rules.bearingGap(rules.bearing(g.moonDir.x, g.moonDir.z), 273)).toBeLessThanOrEqual(3);
      expect(rules.bearingGap(rules.bearing(n.moonDir.x, n.moonDir.z), 90)).toBeLessThanOrEqual(3);
    }
  });

  it('fireworks: at most 3 large flashes a second, each burst capped', () => {
    for (const preset of PRESETS) {
      const show = rules.fireworkShow(preset);
      expect(rules.maxFlashesPerSecond(show)).toBeLessThanOrEqual(rules.FIREWORK_CAPS.flashesPerSecond);
      const whites = show.bursts.filter((b) => b.colour === rules.WHITE).map((b) => b.t);
      for (let k = 1; k < whites.length; k++) expect(whites[k] - whites[k - 1]).toBeGreaterThanOrEqual(rules.FIREWORK_CAPS.whiteGap);
      for (const b of show.bursts) {
        expect(b.sparks).toBeLessThanOrEqual(rules.FIREWORK_CAPS.sparks);
        expect(b.radius).toBeLessThanOrEqual(rules.FIREWORK_CAPS.radius);
        expect(b.y).toBeGreaterThanOrEqual(110);
        expect(b.y).toBeLessThanOrEqual(180);
      }
      expect(show.total).toBeLessThanOrEqual(rules.SPARKS[preset]);
      expect(rules.peakLiveSparks(show)).toBeLessThanOrEqual(rules.SPARKS[preset]);
      expect(rules.FIREWORK_CAPS.flash).toBeLessThanOrEqual(2);
    }
  });

  it('the counts per preset, and each extra only at its hours and weather', () => {
    const want = { low: [8, 120, 1000], medium: [24, 250, 2500], high: [32, 250, 4000], ultra: [40, 250, 5000] } as const;
    for (const preset of PRESETS) {
      const xs = build(laguna, preset);
      const mist = byName(xs, 'venice-mist') as unknown as { sheets: unknown[] };
      const glows = byName(xs, 'venice-glows') as unknown as { sources: { what: string }[] };
      const fw = byName(xs, 'venice-fireworks') as unknown as { count: number };
      expect(mist.sheets.length).toBe(want[preset][0]);
      expect(glows.sources.length).toBeLessThanOrEqual(want[preset][1]);
      expect(glows.sources.filter((s) => s.what === 'pylon').length).toBe(2);
      expect(glows.sources.filter((s) => s.what === 'lamp').length).toBeGreaterThan(20);
      expect(fw.count).toBeLessThanOrEqual(want[preset][2]);
      expect(fw.count).toBeGreaterThan(want[preset][2] * 0.9);
    }
    // the sprint: the ring, the glows (with the cable's 5 lanterns) and the mist only
    const ps = build(ponte, 'medium');
    expect(ps.map((x) => x.object.name).sort()).toEqual(['venice-glows', 'venice-horizon', 'venice-mist']);
    expect((byName(ps, 'venice-glows') as unknown as { sources: { what: string }[] }).sources.filter((s) => s.what === 'cable').length).toBe(5);
    expect((byName(ps, 'venice-mist') as unknown as { sheets: unknown[] }).sheets.length).toBe(24);

    // on and off: which extras draw under each recipe
    const cam = new THREE.PerspectiveCamera();
    const xs = build(laguna, 'medium');
    const shown = (s: import('../../src/render/tod').SkySweep, p: number, set = xs) => {
      const a = atmAt(s, p);
      for (const x of set) x.update?.(100, a, cam);
      return set.filter((x) => x.object.visible).map((x) => x.object.name).sort();
    };
    // a storm first, so the rainbow has its rain to come after
    shown(sky.E, 0.3);
    expect(shown(sky.A, 0.5)).toEqual(['venice-glows', 'venice-horizon']);
    expect(shown(sky.C, 0.5)).toEqual(['venice-glows', 'venice-horizon']); // lights 0.1-0.45 at golden hour
    expect(shown(sky.F, 0.5)).toEqual(['venice-horizon']);
    expect(shown(sky.H, 0.5)).toEqual(['venice-flood', 'venice-horizon', 'venice-mist']);
    expect(shown(sky.E, 0.3)).toEqual(['venice-glows', 'venice-horizon', 'venice-mist']); // the storm lights the lamps
    expect(shown(sky.G, 0.5)).toEqual(['venice-glows', 'venice-horizon']);
    expect(shown(sky.N, 0.5)).toEqual(['venice-fireworks', 'venice-glows', 'venice-horizon']);
    shown(sky.E, 0.3); // a storm on laps 1-2
    expect(shown(sky.E, 0.92)).toContain('venice-rainbow');
    expect(shown(sky.E, 0.5)).not.toContain('venice-rainbow'); // still raining, before 17.2
    // no rainbow without a storm before it (a fresh build at the same hour)
    const fresh = build(laguna, 'medium');
    const dry = { ...sky.E, weather: [{ t: 0, wet: 0.4, rain: 0, cloud: 0.3, fog: 0 }] };
    expect(shown(dry, 0.92, fresh)).not.toContain('venice-rainbow');
    // the sprint's dawn mist lifts by the city
    expect(shown(sky.D, 0.05, ps)).toContain('venice-mist');
    expect(shown(sky.D, 0.95, ps)).not.toContain('venice-mist');
    expect(shown(sky.F, 0.5, ps)).toEqual(['venice-horizon']);
    // flood: only with the stones wet
    const dryH = { ...sky.H, weather: [{ t: 0, wet: 0.5, rain: 0, cloud: 0.6, fog: 0.2 }] };
    expect(shown(dryH, 0.5)).not.toContain('venice-flood');
    for (const x of [...xs, ...ps, ...fresh]) x.dispose();
  });

  it('the horizon ring: the Alps 1.4-2.1 degrees from 300 through north to 60, the hills to the WSW', async () => {
    const { crestAt } = await import('../../src/cities/venice/art/atmo/horizon');
    for (let b = 300; b <= 420; b += 1) {
      const c = crestAt(b);
      expect(c.kind).toBe('alps');
      expect(c.crest).toBeGreaterThanOrEqual(1.4);
      expect(c.crest).toBeLessThanOrEqual(2.1);
    }
    for (let b = 228; b < 262; b += 1) expect(crestAt(b).crest).toBeLessThanOrEqual(0.85);
    expect(crestAt(247).crest).toBeGreaterThan(0.75);
    expect(crestAt(150).crest).toBeCloseTo(0.05, 5);
  });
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
