// Madrid's look core (P2): atlases never letter anything, the Kit's triangle counts, and the
// districts' LOD switching with hysteresis. (To be folded into madrid.test.ts's P2 block.)

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { paintAtlasA, paintAtlasC, paintAtlasD, cellRect, CELL_A, CELL_C, CELL_D, RECTS_C, RECTS_D } from '../../src/cities/madrid/art/atlas';
import { createKit, pickLod, lodEdges, districtsExtra, type DistrictDef } from '../../src/cities/madrid/art/core';
import { MAT, GLOW, CROWD, MAT_TABLE, M_CITY, M_GLOW, M_CROWD, M_CITY_I, MADRID_U } from '../../src/cities/madrid/art/materials';
import { SCENERY_SHADOW_LAYER } from '../../src/world/scenery';
import { worldUniforms } from '../../src/world/terrainMesh';
import { PRESETS } from '../../src/render/quality';
import { atmosphereFor } from './madrid-p2core.helpers';

/** A fake 2D context: every method is a no-op that returns another fake; calls are counted by name. */
function fakeContext(size: number) {
  const calls = new Map<string, number>();
  const make = (): unknown => new Proxy(function () { /* callable */ }, {
    get(_t, key) {
      if (key === 'canvas') return { width: size, height: size };
      if (typeof key === 'symbol') return undefined;
      return (..._args: unknown[]) => { calls.set(key, (calls.get(key) ?? 0) + 1); return make(); };
    },
    set() { return true; },
  });
  return { ctx: make() as CanvasRenderingContext2D, calls };
}

describe('P2 look core and La Caldera', () => {
  it('paints the atlases without any lettering', () => {
    for (const [paint, size] of [[paintAtlasA, 1024], [paintAtlasA, 2048], [paintAtlasC, 1024], [paintAtlasD, 1024]] as const) {
      const { ctx, calls } = fakeContext(size);
      paint(ctx, size);
      expect(calls.get('fillText') ?? 0).toBe(0);
      expect(calls.get('strokeText') ?? 0).toBe(0);
      expect(calls.get('fillRect') ?? 0).toBeGreaterThan(50);
      expect(calls.get('drawImage') ?? 0).toBeGreaterThan(0); // the wrapped gutters
    }
  });

  it('keeps every atlas cell inside its atlas with gutters', () => {
    const cells: ['A' | 'C' | 'D', number][] = [
      ...Object.values(CELL_A).map((c) => ['A', c] as ['A', number]),
      ...Object.values(CELL_C).map((c) => ['C', c] as ['C', number]),
      ...Object.values(CELL_D).map((c) => ['D', c] as ['D', number]),
    ];
    expect(Object.keys(CELL_A)).toHaveLength(64);
    expect(RECTS_C.length).toBe(Object.keys(CELL_C).length);
    expect(RECTS_D.length).toBe(Object.keys(CELL_D).length);
    for (const [a, c] of cells) {
      const [u, v, du, dv] = cellRect(a, c);
      expect(u).toBeGreaterThan(0);
      expect(v).toBeGreaterThan(0);
      expect(u + du).toBeLessThan(1);
      expect(v + dv).toBeLessThan(1);
    }
    // grid cells don't overlap in C and D
    for (const rects of [RECTS_C, RECTS_D]) {
      const used = new Set<number>();
      for (const [c, r, w, h] of rects) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
        const k = (r + j) * 8 + c + i;
        expect(used.has(k)).toBe(false);
        used.add(k);
      }
    }
  });

  it('has the 16 material classes and the shared uniforms', () => {
    expect(Object.keys(MAT)).toHaveLength(16);
    expect(MAT_TABLE).toHaveLength(16);
    expect(MAT_TABLE[MAT.COPPER].slice(0, 2)).toEqual([0.38, 0.85]);
    expect(MAT_TABLE[MAT.GILT].slice(0, 2)).toEqual([0.25, 1]);
    expect(MAT_TABLE[MAT.GLASS_BRONZE].slice(0, 2)).toEqual([0.08, 0.9]);
    expect(MADRID_U.uLights).toBe(worldUniforms.uLights);
    for (const k of ['uWavePhi', 'uChase', 'uGateLive', 'uLeaderZ'] as const) expect(MADRID_U[k].value).toBe(0);
    expect(M_CROWD.alphaTest).toBe(0.5);
    expect(M_GLOW.visible).toBe(false); // until atlas C is painted after the first frame
    expect(M_CITY).not.toBe(M_CITY_I);
  });

  it('counts the Kit triangles of every shape', () => {
    const p = { cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR };
    const steps: [(k: ReturnType<typeof createKit>) => void, number][] = [
      [(k) => k.box(2, 3, 4, p), 12],
      [(k) => k.box(2, 3, 4, p, [10, 0, 5, 0.5]), 12],
      [(k) => k.cylinder(1, 1, 4, 8, p), 32],
      [(k) => k.cylinder(1, 1, 4, 8, p, undefined, true), 16],
      [(k) => k.lathe([[1, 0], [2, 1], [0.5, 3]], 12, p), 48],
      [(k) => k.torus(5, 0.5, 6, 10, p), 120],
      [(k) => k.prism([[0, 0], [4, 0], [4, 4], [0, 4]], 0, 10, p), 12],
      [(k) => k.prism([[0, 0], [0, 4], [4, 4], [4, 0]], 0, 10, p), 12],
      [(k) => k.fan([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 1, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 1, 0)], p), 3],
      [(k) => k.grid([0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => new THREE.Vector3(j, i, 0))), p), 12],
      [(k) => k.tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(5, 2, 0), new THREE.Vector3(10, 0, 0)], 0.3, 8, 6, p), 96],
      [(k) => k.quad(3, 2, { cls: CROWD.FIGURES, cell: CELL_D.STRIP_SEATED_A, mat: 'crowd' }), 2],
      [(k) => k.add('glow', new THREE.PlaneGeometry(1, 1), GLOW.LED_DAY, CELL_C.LED_RIBBON), 2],
    ];
    for (const [f, n] of steps) {
      const k = createKit();
      f(k);
      expect(k.tris()).toBe(n);
    }
    const k = createKit();
    k.box(2, 3, 4, p);
    k.quad(3, 2, { cls: CROWD.FIGURES, cell: CELL_D.STRIP_SEATED_A, mat: 'crowd' });
    k.add('glow', new THREE.PlaneGeometry(1, 1), GLOW.NIGHT, CELL_C.GLOBE);
    expect([k.tris('city'), k.tris('glow'), k.tris('crowd'), k.tris()]).toEqual([12, 2, 2, 16]);
  });

  it('writes the per-vertex attributes the materials read', () => {
    const k = createKit();
    k.box(10, 20, 10, { cls: MAT.STUCCO, cell: CELL_A.STOREY_OCHRE_BALCONY, tint: '#ffffff', seed: 7 }, [100, 50, -900]);
    const g = k.geometry('city')!;
    expect(k.geometry('glow')).toBeNull();
    for (const a of ['position', 'normal', 'uv', 'color', 'aCell', 'aTile', 'aMat', 'aSeed', 'aVar']) expect(g.getAttribute(a)).toBeTruthy();
    expect(g.getAttribute('position').count).toBe(36);
    const uv = g.getAttribute('uv'), pos = g.getAttribute('position'), nor = g.getAttribute('normal');
    // on the walls uv.y is the height above the piece's base (50)
    let walls = 0;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(nor.getY(i)) > 0.7) continue;
      walls++;
      expect(uv.getY(i)).toBeCloseTo(pos.getY(i) - 50, 4);
    }
    expect(walls).toBe(24);
    const [u0, v0] = cellRect('A', CELL_A.STOREY_OCHRE_BALCONY);
    expect(g.getAttribute('aCell').getX(0)).toBeCloseTo(u0, 3);
    expect(g.getAttribute('aCell').getY(0)).toBeCloseTo(v0, 3);
    expect(g.getAttribute('aMat').getX(0)).toBe(MAT.STUCCO);
    expect(g.getAttribute('aSeed').getX(5)).toBe(7);
    expect(g.boundingBox!.min.y).toBeCloseTo(50);
    expect(g.boundingBox!.max.y).toBeCloseTo(70);
  });

  it('starts tiles at each face edge, so a card shows its cell once', () => {
    for (const yaw of [0, Math.PI, 1.1]) {
      const k = createKit();
      k.quad(2, 1.6, { mat: 'crowd', cls: CROWD.STATIC, cell: CELL_D.TIFO }, [37.3, 4, -911.7, yaw]);
      const g = k.geometry('crowd')!, uv = g.getAttribute('uv'), t = g.getAttribute('aTile');
      const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i)), vs = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
      expect(Math.min(...us)).toBeCloseTo(0, 5);
      expect(Math.max(...us)).toBeCloseTo(2, 5);
      expect(Math.min(...vs)).toBeCloseTo(0, 5);
      expect(Math.max(...vs)).toBeCloseTo(1.6, 5);
      expect([t.getX(0), t.getY(0)]).toEqual([2, expect.closeTo(1.6, 5)]);
    }
  });

  it('picks LODs by distance with 10 % hysteresis', () => {
    expect(lodEdges(650)).toEqual([390, 1300]);
    // Medium, Tier 1 (LOD0 and LOD2 built): LOD0 out to the LOD1 edge
    expect(pickLod(1000, 0, 650, false)).toBe(0);
    expect(pickLod(1350, 0, 650, false)).toBe(0); // inside 1300 x 1.1
    expect(pickLod(1440, 0, 650, false)).toBe(2);
    expect(pickLod(1350, 2, 650, false)).toBe(2);
    expect(pickLod(1290, 2, 650, false)).toBe(0);
    // Low: LOD2 beyond the LOD0 edge (228 m)
    expect(pickLod(240, 0, 380, true)).toBe(0);
    expect(pickLod(260, 0, 380, true)).toBe(2);
    expect(pickLod(240, 2, 380, true)).toBe(2);
    expect(pickLod(220, 2, 380, true)).toBe(0);
    // all three LODs (Tier 2)
    const all = [0, 1, 2] as const;
    expect(pickLod(420, 0, 650, false, all)).toBe(0);
    expect(pickLod(440, 0, 650, false, all)).toBe(1);
    expect(pickLod(380, 1, 650, false, all)).toBe(0);
    expect(pickLod(1400, 1, 650, false, all)).toBe(1);
    expect(pickLod(1500, 1, 650, false, all)).toBe(2);
    expect(pickLod(3000, 0, 650, false, all)).toBe(2);
    expect(pickLod(10, 2, 650, false, all)).toBe(0);
  });

  it('switches a district by its bounding box and casts from the proxy', () => {
    const built: number[] = [];
    const def: DistrictDef = {
      id: 'D5',
      build(lod, kit) {
        built.push(lod);
        // a long district: 600 m along x
        kit.box(600, lod ? 10 : 20, 20, { cls: MAT.STONE, cell: CELL_A.LIMESTONE }, [0, 0, 0]);
        if (lod === 0) kit.add('glow', new THREE.PlaneGeometry(2, 2), GLOW.NIGHT, CELL_C.GLOBE);
      },
    };
    const x = districtsExtra([def], { shadows: true, preset: PRESETS.medium, renderer: null });
    expect(built.sort()).toEqual([0, 2]);
    const groups = x.object.children.filter((c) => c instanceof THREE.Group);
    const shadow = x.object.children.find((c) => c.name.endsWith('shadow')) as THREE.Mesh;
    expect(groups).toHaveLength(2);
    expect(shadow.layers.mask).toBe(1 << SCENERY_SHADOW_LAYER);
    expect(shadow.castShadow).toBe(true);
    const cam = new THREE.PerspectiveCamera();
    const at = (px: number, pz: number) => { cam.position.set(px, 5, pz); cam.updateMatrixWorld(); x.update!(0, atmosphereFor(), cam); };
    const shown = () => groups.findIndex((g) => g.visible);
    at(1200, 0); // 900 m from the box's end, though 1200 from its centre
    expect(shown()).toBe(0);
    expect(groups[0].children.map((m) => (m as THREE.Mesh).receiveShadow)).toEqual([true, false]);
    at(300 + 1400, 0);
    expect(shown()).toBe(0); // hysteresis
    at(300 + 1500, 0);
    expect(shown()).toBe(1); // LOD2's group
    at(300 + 1350, 0);
    expect(shown()).toBe(1);
    at(300 + 1200, 0);
    expect(shown()).toBe(0);
    x.setShadows!(false);
    expect(shadow.visible).toBe(false);
    x.dispose();
  });
});
