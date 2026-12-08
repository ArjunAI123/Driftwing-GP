// Madrid's nature (P4): the five tree kinds, `pick`'s zones and clearances, the trees' draw calls on
// Medium along both routes, and the two ponds. (To be folded into madrid.test.ts's P4 block.)

import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../src/world/track';
import { placeScenery, itemClearance, type SceneryItem } from '../../src/world/sceneryLayout';
import { PRESETS } from '../../src/render/quality';
import { hash2 } from '../../src/core/rng';
import { ROUTES } from '../../src/cities/madrid/routes';
import { biomeAt, madridHeight, WATERS } from '../../src/cities/madrid/land';
import { scenery, SCENERY_KINDS, ROUTE_CLEAR, NEAR, routeIndex, zoneAt } from '../../src/cities/madrid/trees';
import { madridTree, madridColour } from '../../src/cities/madrid/art/trees';
import { ponds, pondShape } from '../../src/cities/madrid/art/ponds';
import type { ExtrasContext } from '../../src/cities/artTypes';

// the water paints a few canvas textures; a canvas that takes every call and draws nothing will do
const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];

/** Distance from (x, z) to a track's centre line (its 2 m samples as a polyline). */
function centreDist(t: Track, x: number, z: number) {
  let best = Infinity;
  t.forEachSampleNear(x, z, 40, (i) => {
    for (const j of [i - 1, i]) {
      const a = t.closed ? (j + t.n) % t.n : j;
      if (a < 0 || (!t.closed && a + 1 >= t.n)) continue;
      const b = (a + 1) % t.n;
      const ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
      const f = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
    }
  });
  return best;
}

function slopeAt(x: number, z: number) {
  const h = madridHeight(x, z), e = 1.6;
  return Math.hypot(madridHeight(x + e, z) - h, madridHeight(x, z + e) - h) / e;
}

describe('P4 nature: trees and ponds', () => {
  it('has six kinds with shapes at the designed triangle counts', () => {
    expect(SCENERY_KINDS).toEqual(['plane', 'poplar', 'grove', 'pine', 'shrub', 'rock']);
    expect(scenery.kinds.length).toBeLessThanOrEqual(6);
    const tris: Record<string, [number, number]> = { plane: [340, 64], poplar: [296, 44], grove: [320, 40], pine: [472, 50] };
    const c = new THREE.Color();
    for (const k of SCENERY_KINDS) {
      for (const lod of [0, 1]) {
        const g = madridTree(k, lod);
        if (tris[k]) expect(g.getAttribute('position').count / 3, `${k} LOD${lod}`).toBe(tris[k][lod]);
        else expect(g.getAttribute('position').count / 3, `${k} LOD${lod}`).toBeLessThanOrEqual(lod ? 60 : 200);
        expect(g.getAttribute('color')).toBeTruthy();
        expect(g.getAttribute('aSway')).toBeTruthy();
        g.computeBoundingBox();
        const bb = g.boundingBox!;
        // the kit's footprint radius is the canopy's, within a metre (the stone pine's crown leans)
        expect(Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), k).toBeLessThan(scenery.radius[k] + 1);
        g.dispose();
      }
      for (const t of [0, 0.5, 0.99]) {
        madridColour(k, t, c);
        expect(Math.min(c.r, c.g, c.b)).toBeGreaterThan(0.7);
        expect(Math.max(c.r, c.g, c.b)).toBeLessThan(1.25);
      }
      expect(scenery.bands[k].length).toBeGreaterThan(0);
    }
  });

  it('never grows within 14 m of either route\'s centre line (4 m grid near both routes)', () => {
    const seen = new Set<string>();
    let tested = 0;
    for (const t of tracks) {
      for (let i = 0; i < t.n; i += 2) {
        for (let gx = Math.floor((t.x[i] - 24) / 4); gx <= Math.ceil((t.x[i] + 24) / 4); gx++) {
          for (let gz = Math.floor((t.z[i] - 24) / 4); gz <= Math.ceil((t.z[i] + 24) / 4); gz++) {
            const k = `${gx},${gz}`;
            if (seen.has(k)) continue;
            seen.add(k);
            const x = gx * 4, z = gz * 4;
            const d = Math.min(centreDist(tracks[0], x, z), centreDist(tracks[1], x, z));
            if (d >= ROUTE_CLEAR) continue;
            tested++;
            const h = madridHeight(x, z);
            // the most willing pick (r 0) on the land's own biome and on every biome that grows trees
            for (const biome of [biomeAt(x, z), 'avenue', 'park', 'garden', 'terrace', 'dehesa', 'beach', 'plaza']) {
              expect(scenery.pick(biome, x, z, h, 0, 0), `${biome} at ${x}, ${z} (${d.toFixed(1)} m)`).toBeNull();
            }
          }
        }
      }
    }
    expect(tested).toBeGreaterThan(5000);
  });

  it('grows ATMOSPHERE 3.2\'s tree counts per zone at density 1 (within 10 %)', () => {
    // the world's scatter grid (6.5 m cells near either route, 14 m beyond), each cell's chance from
    // pick (its largest r that still grows), the engine's corridor and glide clearance for both routes
    const expected: Record<string, number> = {};
    const Q = { d: [0, 0], s: [0, 0] };
    for (const [band, cell] of [[0, 6.5], [1, 14]] as const) {
      for (let gx = Math.floor(-2400 / cell); gx <= Math.ceil(1100 / cell); gx++) {
        for (let gz = Math.floor(-1000 / cell); gz <= Math.ceil(1600 / cell); gz++) {
          const x = (gx + 0.15 + hash2(gx * 3 + band, gz * 5) * 0.7) * cell, z = (gz + 0.15 + hash2(gz * 7 + 11, gx * 13 + band) * 0.7) * cell;
          const zone = zoneAt(x, z);
          if (!zone) continue;
          const q = routeIndex().query(x, z, Q);
          if ((Math.min(q.d[0], q.d[1]) < NEAR) !== (band === 0)) continue;
          const h = madridHeight(x, z), slope = slopeAt(x, z), biome = biomeAt(x, z);
          const kind = scenery.pick(biome, x, z, h, slope, 0);
          if (!kind) continue;
          let lo = 0, hi = 1;
          for (let k = 0; k < 12; k++) {
            const m = (lo + hi) / 2;
            if (scenery.pick(biome, x, z, h, slope, m)) lo = m; else hi = m;
          }
          const radius = scenery.radius[kind] * scenery.scale(kind, hash2(gx * 101, gz * 7 + 3), band === 1);
          if (tracks.some((t) => itemClearance(t, { x, z, radius }) < 4.5)) continue;
          expected[zone] = (expected[zone] ?? 0) + lo;
        }
      }
    }
    const want: [string[], number][] = [
      [['alameda-west', 'alameda-north'], 241], [['alameda-groves'], 146], [['espana'], 45],
      [['cuesta'], 188], [['pine-walk'], 133], [['casa-de-campo'], 1112],
    ];
    for (const [ids, n] of want) {
      const got = ids.reduce((a, id) => a + (expected[id] ?? 0), 0);
      expect(got, ids.join(' + ')).toBeGreaterThan(n * 0.9);
      expect(got, ids.join(' + ')).toBeLessThan(n * 1.1);
    }
  }, 30000);

  it('keeps the trees to 26 calls at p95 and 34 at most on Medium along both routes', () => {
    const preset = PRESETS.medium;
    const maxDist = preset.sceneryDistance;
    const half = Math.atan(Math.tan(Math.PI / 6) * 16 / 9); // the race camera: 60 degrees tall, 16:9
    const geoR: Record<string, number> = {};
    for (const k of SCENERY_KINDS) {
      const g = madridTree(k, 0);
      g.computeBoundingSphere();
      geoR[k] = g.boundingSphere!.radius + g.boundingSphere!.center.length();
      g.dispose();
    }
    const calls: number[] = [];
    for (const t of tracks) {
      const items = placeScenery(t, Math.min(1, preset.scenery));
      // buildScenery's cells: 160 m near, 400 m far; one instanced mesh per kind per cell
      const cells = new Map<string, SceneryItem[]>();
      for (const it of items) {
        const size = it.far ? 400 : 160;
        const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key)!.push(it);
      }
      // each mesh: its own bounding circle and its cell's centre and show distance
      const meshes: { cx: number; cz: number; r: number; ccx: number; ccz: number; lim: number }[] = [];
      for (const [key, list] of cells) {
        const far = key[0] === 'f';
        let cx = 0, cz = 0, cr = 0;
        for (const it of list) { cx += it.x; cz += it.z; }
        cx /= list.length; cz /= list.length;
        for (const it of list) cr = Math.max(cr, Math.hypot(it.x - cx, it.z - cz) + it.radius);
        const lim = (far ? maxDist : Math.min(maxDist, 900)) + cr;
        for (const kind of SCENERY_KINDS) {
          const mine = list.filter((it) => it.kind === kind);
          if (!mine.length) continue;
          let mx = 0, mz = 0, r = 0;
          for (const it of mine) { mx += it.x; mz += it.z; }
          mx /= mine.length; mz /= mine.length;
          for (const it of mine) r = Math.max(r, Math.hypot(it.x - mx, it.z - mz) + geoR[kind] * it.scale * it.stretch);
          meshes.push({ cx: mx, cz: mz, r, ccx: cx, ccz: cz, lim });
        }
      }
      for (let s = 0; s < t.length; s += 25) {
        const i = Math.min(t.n - 1, Math.round(s / t.ds));
        const hx = t.tx[i], hz = t.tz[i], px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
        let n = 0;
        for (const m of meshes) {
          // the cell is shown within the scenery distance, and the frustum keeps the mesh's sphere
          if (Math.hypot(m.ccx - px, m.ccz - pz) >= m.lim) continue;
          const dx = m.cx - px, dz = m.cz - pz, d = Math.hypot(dx, dz);
          if (d > m.r) {
            const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d)));
            if (ang > half + Math.asin(Math.min(1, m.r / d))) continue;
          }
          n++;
        }
        calls.push(n);
      }
    }
    calls.sort((a, b) => a - b);
    const p95 = calls[Math.floor(calls.length * 0.95)], max = calls[calls.length - 1];
    expect(p95).toBeLessThanOrEqual(26);
    expect(max).toBeLessThanOrEqual(34);
  }, 30000);

  it('draws both ponds on their outlines at their levels, under the banks', () => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    const ctx = { shadows: false, preset: PRESETS.medium, renderer: null } as unknown as ExtrasContext;
    const extras = ponds(tracks[0], ctx);
    expect(extras.length).toBe(2);
    for (const [k, body] of WATERS.entries()) {
      const mesh = extras[k].object as THREE.Mesh;
      expect(mesh.position.y).toBe(body.level);
      const { geo, cx, cz } = pondShape(body);
      const p = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        expect(Math.abs(p.getY(i))).toBeLessThan(1e-6);
        const x = cx + p.getX(i), z = cz + p.getZ(i);
        // the outline is just past the ellipses, where the bank stands above the water
        const d = Math.min(...body.ellipses!.map((l) => Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz)));
        if (i > 0) expect(d).toBeGreaterThan(0.97);
        expect(d).toBeLessThan(1.04);
        if (d > 1) expect(madridHeight(x, z)).toBeGreaterThanOrEqual(body.level);
      }
      // the water covers the middle of every lobe
      for (const l of body.ellipses!) expect(madridHeight(l.x, l.z)).toBeLessThan(body.level);
      geo.dispose();
    }
    for (const e of extras) e.dispose();
    vi.unstubAllGlobals();
  });
});
