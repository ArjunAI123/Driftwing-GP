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

describe('P6 nature', async () => {
  const { expect } = await import('vitest');
  const THREE = await import('three');
  const { ROUTES: ALL } = await import('../../src/world/routes');
  const { Track } = await import('../../src/world/track');
  const { placeScenery } = await import('../../src/world/sceneryLayout');
  const { placeProps } = await import('../../src/world/propsLayout');
  const { buildScenery, createSceneryMaterial } = await import('../../src/world/scenery');
  const { cityOf } = await import('../../src/cities');
  const T = await import('../../src/cities/amazon/trees');
  const { amazonTree } = await import('../../src/cities/amazon/art/trees');
  const { shellGeometry, shellHeight, SHELL } = await import('../../src/cities/amazon/art/shell');
  const { land } = await import('../../src/cities/amazon/land');
  const { canopyTop, amazonHeight } = await import('../../src/cities/amazon/terrain');
  const { FLIGHT_SPANS, CLEARINGS } = await import('../../src/cities/amazon/places');
  const { hash2 } = await import('../../src/core/rng');

  const tracks = Object.fromEntries(['amazon-canopy', 'amazon-varzea'].map((id) => [id, new Track(ALL[id]())]));
  const tris = (g: { getAttribute(n: string): { count: number } }) => g.getAttribute('position').count / 3;

  it('pick reproduces the weights over 10,000 candidates (where nothing thins it)', () => {
    const want: Record<string, number> = {}, got: Record<string, number> = {};
    let n = 0;
    const t = tracks['amazon-canopy'];
    for (let k = 0; n < 10000; k++) {
      const i = Math.floor(hash2(k, 7) * t.n), side = hash2(k, 11) < 0.5 ? -1 : 1, off = 12 + hash2(k, 13) * 600;
      const x = t.x[i] - t.tz[i] * side * off, z = t.z[i] + t.tx[i] * side * off;
      const rd = T.roadDist(x, z);
      if (rd < 45 || T.inClearing(x, z) || T.nearFlight(x, z)) continue;
      if (rd < 150 && T.inThin(x, z)) continue;
      const h = land.height(x, z), biome = land.biome(x, z);
      const w = T.weights(biome, h, 0.1, rd, x, z);
      for (const kind of T.KINDS) want[kind] = (want[kind] ?? 0) + (w[kind] ?? 0);
      const r = hash2(k, 17);
      const kind = T.pick(biome, x, z, h, 0.1, r);
      if (kind) got[kind] = (got[kind] ?? 0) + 1;
      n++;
    }
    for (const kind of T.KINDS) {
      const e = (want[kind] ?? 0) / n, o = (got[kind] ?? 0) / n;
      expect(Math.abs(o - e), `${kind}: ${o.toFixed(4)} against ${e.toFixed(4)}`).toBeLessThanOrEqual(Math.max(0.03 * e, 0.004));
    }
    expect(Object.values(got).reduce((a, b) => a + b, 0)).toBeGreaterThan(500);
  });

  it('only the verge near a ramp flight and in the clearings, and no crown over a flight\'s road', () => {
    for (const [id, t] of Object.entries(tracks)) {
      const items = placeScenery(t, 1, placeProps(t));
      const spans = FLIGHT_SPANS[id].flatMap(([a, b]) => Array.from({ length: Math.round((b - a) / t.ds) + 1 }, (_, k) => Math.round(a / t.ds) + k));
      for (const it of items) {
        const verge = it.kind === 'shrub' || it.kind === 'rock';
        if (!verge) for (const c of CLEARINGS) expect(Math.hypot(it.x - c.x, it.z - c.z), `${it.kind} in ${c.name}`).toBeGreaterThanOrEqual(c.r);
        if (verge) continue;
        const crown = amazonTree(it.kind, 1).boundingBox!;
        const half = Math.max(-crown.min.x, crown.max.x, -crown.min.z, crown.max.z) * it.scale;
        for (const i of spans) {
          const d = Math.hypot(it.x - t.x[i], it.z - t.z[i]);
          expect(d, `${it.kind} at ${it.x.toFixed(0)}, ${it.z.toFixed(0)} by ${id}'s flight`).toBeGreaterThanOrEqual(25);
          expect(d - half, `${it.kind}'s crown over ${id}'s flight road`).toBeGreaterThan(t.halfW[i] + t.shoulder);
        }
      }
    }
  }, 60000);

  it('each kind\'s triangles (section 10, the verge thinned) and its LOD1 keeps the crown\'s outline', () => {
    const want: Record<string, [number, number]> = { kapok: [610, 176], canopy: [308, 84], palm: [376, 78], shrub: [110, 40], strangler: [344, 80], rock: [80, 20] };
    for (const [kind, [a, b]] of Object.entries(want)) {
      const g0 = amazonTree(kind, 0), g1 = amazonTree(kind, 1);
      expect(Math.abs(tris(g0) - a), `${kind} LOD0 ${tris(g0)}`).toBeLessThanOrEqual(a * 0.03);
      expect(Math.abs(tris(g1) - b), `${kind} LOD1 ${tris(g1)}`).toBeLessThanOrEqual(b * 0.12);
      if (kind === 'shrub' || kind === 'rock') continue; // swapped at 50-70 m: only the trees' outlines count
      const b0 = g0.boundingBox!, b1 = g1.boundingBox!;
      expect(Math.abs(b1.max.y - b0.max.y), `${kind} height`).toBeLessThan(0.06 * b0.max.y + 0.2);
      expect(Math.abs(b1.max.x - b0.max.x) + Math.abs(b1.min.z - b0.min.z), `${kind} spread`).toBeLessThan(0.12 * (b0.max.x - b0.min.x) + 0.3);
    }
    expect(amazonTree('kapok', 0).boundingBox!.max.y).toBeGreaterThan(49);
    expect(cityOf('amazon').kit.scenery.kinds).toEqual(T.KINDS);
  });

  it('the canopy shell: nothing near a road, the skirt to 140 m, about 22 k triangles (5.5 k on Low), no shadow', () => {
    const g = shellGeometry(SHELL.grid), lo = shellGeometry(SHELL.lowGrid);
    expect(tris(g)).toBeGreaterThan(17000); expect(tris(g)).toBeLessThan(27000);
    expect(tris(lo)).toBeGreaterThan(4000); expect(tris(lo)).toBeLessThan(7500);
    const p = g.getAttribute('position');
    let full = 0;
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = T.roadDist(x, z);
      if (d < SHELL.hole) expect(y, `a shell vertex ${d.toFixed(0)} m from a road`).toBeLessThanOrEqual(Math.max(amazonHeight(x, z), -1) + 3.01);
      if (d >= SHELL.full && shellHeight(x, z) !== null) { expect(y).toBeCloseTo(canopyTop(x, z) - 1.5, 3); full++; }
    }
    expect(full).toBeGreaterThan(1000);
    expect(shellHeight(78, -508 + 0), 'the Mother Tree\'s glade is open').toBeNull();
  });

  it('the shell extra draws one mesh that casts no shadow and paints no lettering', async () => {
    const calls: string[] = [];
    const ctx2d = new Proxy({}, { get: (_t, k: string) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a: unknown[]) => { void a; calls.push(k); }), set: () => true });
    const g = globalThis as unknown as { document?: unknown };
    const had = g.document;
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
    try {
      const { shell } = await import('../../src/cities/amazon/art/shell');
      const { PRESETS } = await import('../../src/render/quality');
      const [x] = shell(tracks['amazon-canopy'], { shadows: true, preset: PRESETS.medium, renderer: null });
      const mesh = x.object as InstanceType<typeof THREE.Mesh>;
      expect(mesh.castShadow).toBe(false);
      expect(mesh.receiveShadow).toBe(true);
      expect(calls).not.toContain('fillText');
      expect(calls).not.toContain('strokeText');
      x.dispose();
    } finally { g.document = had; }
  });

  it('E5: other cities keep the base scenery; the Amazon draws tree by tree, each kind at its own distance', () => {
    const jk = cityOf('japan').kit.scenery;
    expect([jk.lodAt, jk.shadowLodBeyond, jk.casters, jk.perTree]).toEqual([undefined, undefined, undefined, undefined]);
    const t = tracks['amazon-canopy'];
    const items = placeScenery(t, 0.75, placeProps(t));
    const b = buildScenery(items, createSceneryMaterial(), true, 'amazon');
    const meshes = b.group.children as InstanceType<typeof THREE.InstancedMesh>[];
    expect(meshes.filter((m) => m.name.startsWith('shadow-')).map((m) => m.name).sort()).toEqual(['shadow-canopy', 'shadow-canopy~1', 'shadow-kapok', 'shadow-kapok~1', 'shadow-palm', 'shadow-palm~1', 'shadow-strangler', 'shadow-strangler~1']);
    expect(meshes.length).toBeLessThanOrEqual(6 * 3 + 8);
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 3600);
    const i = 300;
    cam.position.set(t.x[i] - t.tx[i] * 7, t.y[i] + 2.6, t.z[i] - t.tz[i] * 7);
    cam.lookAt(t.x[i] + t.tx[i] * 10, t.y[i] + 1.2, t.z[i] + t.tz[i] * 10);
    cam.updateMatrixWorld();
    b.update(cam, 650);
    const m4 = new THREE.Matrix4(), s = new THREE.Sphere();
    let checked = 0;
    for (const kind of T.KINDS) for (const lod of [0, 1]) {
      const mesh = b.group.getObjectByName(`${kind}-near${lod ? '~1' : ''}`) as InstanceType<typeof THREE.InstancedMesh> | undefined;
      if (!mesh) continue;
      const bs = amazonTree(kind, 0).boundingSphere!;
      for (let k = 0; k < mesh.count; k++) {
        mesh.getMatrixAt(k, m4);
        s.copy(bs).applyMatrix4(m4);
        const gap = cam.position.distanceTo(s.center) - s.radius;
        if (lod) expect(gap, `${kind} simple at ${gap.toFixed(0)} m`).toBeGreaterThan(T.LOD_AT[kind] - 0.01);
        else expect(gap, `${kind} detailed at ${gap.toFixed(0)} m`).toBeLessThanOrEqual(T.LOD_AT[kind] + 6.01);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(100);
    b.dispose();
  }, 60000);
});


// ---------------------------------------------------------------- P7

describe('P7 sky, water and life', () => {
  it.todo('P7\'s checks');
});


// ---------------------------------------------------------------- P8

describe('P8 assembly', () => {
  it.todo('P8\'s checks');
});
