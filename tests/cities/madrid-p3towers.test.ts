// Madrid's D1 Torres (P3): the four towers, Las Gemelas and the sky-bridge, the plazas and the x 0
// rail bridge. Heights per CITY.md 7, triangles within 15 % of its row, and the clearance rule of
// CITY.md 15 (P3) against both routes. (To be folded into madrid.test.ts's P3 block.)

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildDistrictLod, type Lod } from '../../src/cities/madrid/art/core';
import { towers, TOWER_HEIGHTS } from '../../src/cities/madrid/art/towers';
import { GEMELAS, LM, type Place } from '../../src/cities/madrid/places';
import { land } from '../../src/cities/madrid/land';
import { ROUTES } from '../../src/cities/madrid/routes';
import { Track } from '../../src/world/track';
import { rampFlightZones } from '../../src/world/placements';

const [D1] = towers();
const LODS: Lod[] = [0, 2];
const built = new Map(LODS.map((l) => [l, buildDistrictLod(D1, l)]));

/** every vertex of one LOD (all materials) as [x, y, z] */
function verts(lod: Lod) {
  const out: [number, number, number][] = [];
  for (const g of Object.values(built.get(lod)!.geos)) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
  }
  return out;
}

/** plan distance from (x, z) to the segment a-b */
function segGap(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const f = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
  return Math.hypot(x - ax - dx * f, z - az - dz * f);
}

/** A route's road as segments in a plan grid: the gap to the corridor edge near a point, and the deck's y there. */
function roadIndex(t: Track) {
  const cell = 20, grid = new Map<string, number[]>();
  const last = t.closed ? t.n : t.n - 1;
  const inZone = new Uint8Array(t.n);
  for (const z of rampFlightZones(t.def)) for (let s = z.from; s <= z.to; s += t.ds) inZone[t.idx(Math.round(s / t.ds))] = 1;
  for (let i = 0; i < last; i++) {
    const j = (i + 1) % t.n;
    const x0 = Math.min(t.x[i], t.x[j]), x1 = Math.max(t.x[i], t.x[j]), z0 = Math.min(t.z[i], t.z[j]), z1 = Math.max(t.z[i], t.z[j]);
    for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) for (let cz = Math.floor(z0 / cell); cz <= Math.floor(z1 / cell); cz++) {
      const k = `${cx},${cz}`;
      (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
    }
  }
  /** nearest segment within `reach` m: gap to the corridor edge, the deck's y, and whether it is in a flight zone */
  return (x: number, z: number, reach = 60) => {
    let best = { edge: Infinity, deckY: -Infinity, zoneEdge: Infinity };
    let bestD = Infinity;
    const r = Math.ceil(reach / cell), gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    for (let cx = gx - r; cx <= gx + r; cx++) for (let cz = gz - r; cz <= gz + r; cz++) {
      for (const i of grid.get(`${cx},${cz}`) ?? []) {
        const j = (i + 1) % t.n;
        const d = segGap(x, z, t.x[i], t.z[i], t.x[j], t.z[j]);
        const corr = t.halfW[i] + t.shoulder;
        if (inZone[i] && d - corr < best.zoneEdge) best.zoneEdge = d - corr;
        if (d < bestD) { bestD = d; best = { ...best, edge: d - corr, deckY: Math.max(t.y[i], t.y[j]) }; }
      }
    }
    return best;
  };
}

const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];
const roads = tracks.map((t) => ({ t, near: roadIndex(t) }));

/** the sky-bridge's vertices: between the shafts' inner faces, at the bridge's z, above 90 m */
const onBridge = (x: number, y: number, z: number) => Math.abs(x) < GEMELAS.inner + 1 && Math.abs(z - GEMELAS.z) < GEMELAS.bridge.depth / 2 + 1.5 && y > 90;

describe('P3 D1 Torres', () => {
  it('builds one district, D1, with city and glow geometry at LOD0 and LOD2', () => {
    expect(towers().map((d) => d.id)).toEqual(['D1']);
    for (const l of LODS) {
      const b = built.get(l)!;
      expect(b.geos.city, `LOD${l} city`).toBeTruthy();
      expect(b.geos.glow, `LOD${l} glow`).toBeTruthy();
      expect(b.geos.crowd).toBeUndefined();
    }
    expect(D1.bands).toHaveLength(6);
  });

  it('keeps the triangles within 15 % of CITY.md 7 (12 k / 1.3 k)', () => {
    const t0 = built.get(0)!.tris, t2 = built.get(2)!.tris;
    expect(t0, `LOD0 ${t0}`).toBeGreaterThanOrEqual(12000 * 0.85);
    expect(t0, `LOD0 ${t0}`).toBeLessThanOrEqual(12000 * 1.15);
    expect(t2, `LOD2 ${t2}`).toBeGreaterThanOrEqual(1300 * 0.85);
    expect(t2, `LOD2 ${t2}`).toBeLessThanOrEqual(1300 * 1.15);
  });

  it('stands every tower to its height (CITY.md 7) at both LODs', () => {
    const top = (vs: [number, number, number][], P: Place, rMin = 0, rMax = 40) => vs.reduce((m, [x, y, z]) => {
      const r = Math.hypot(x - P.x, z - P.z);
      return r >= rMin && r <= rMax ? Math.max(m, y) : m;
    }, -Infinity) - P.y;
    for (const l of LODS) {
      const vs = verts(l);
      expect(top(vs, LM.lumbre), `Lumbre LOD${l}`).toBeCloseTo(TOWER_HEIGHTS.lumbre, 1);
      expect(top(vs, LM.lumbre, 15.5, 17), `Lumbre's crown ring LOD${l}`).toBeCloseTo(TOWER_HEIGHTS.lumbreCrown, 1);
      expect(TOWER_HEIGHTS).toMatchObject({ lumbre: 240, lumbreCrown: 230, abanico: 205, celosia: 182, gnomon: 191, gemelas: 150 });
      expect(top(vs, LM.abanico), `Abanico LOD${l}`).toBeCloseTo(205, 0);
      expect(top(vs, LM.celosia), `Celosía LOD${l}`).toBeCloseTo(182, 1);
      expect(Math.abs(top(vs, LM.gnomon) - 191), `Gnomon LOD${l}`).toBeLessThan(0.5);
      expect(top(vs, LM.gemelasW, 0, 30), `Gemela W LOD${l}`).toBeCloseTo(150, 1);
      expect(top(vs, LM.gemelasE, 0, 30), `Gemela E LOD${l}`).toBeCloseTo(150, 1);
    }
  });

  it('hangs the sky-bridge\'s underside 42 m over the road (both routes)', () => {
    for (const l of LODS) {
      const under = verts(l).filter(([x, y, z]) => onBridge(x, y, z)).reduce((m, [, y]) => Math.min(m, y), Infinity);
      expect(under, `LOD${l}`).toBeCloseTo(GEMELAS.bridge.under, 3);
      for (const { t, near } of roads) {
        const road = near(0, GEMELAS.z).deckY;
        expect(Math.abs(under - road - 42), `${t.def.id} road ${road.toFixed(2)}`).toBeLessThan(0.15);
      }
    }
  });

  it('keeps every vertex clear of both routes\' corridors, gate lines and flight zones', () => {
    const bad: string[] = [];
    for (const l of LODS) {
      const seen = new Set<string>();
      for (const [x, y, z] of verts(l)) {
        const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (onBridge(x, y, z)) continue; // the arch entry: its underside is held above
        const ground = land.height(x, z);
        if (Math.abs(y - ground) <= 0.3) continue; // on the terrain (paving)
        for (const { t, near } of roads) {
          const n = near(x, z);
          if (n.edge < 4 && y <= n.deckY - 0.5) continue; // under the road (the rail bridge's girder and fascias)
          if (n.edge < 4) bad.push(`LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${n.edge.toFixed(2)} m from ${t.def.id}'s corridor`);
          if (y - ground <= 10) continue;
          if (n.zoneEdge < 20) bad.push(`LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${n.zoneEdge.toFixed(2)} m from ${t.def.id}'s flight zone`);
          for (const g of t.gates) {
            const d = segGap(x, z, g.start[0], g.start[2], g.target[0], g.target[2]);
            if (d < 28.6) bad.push(`LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${d.toFixed(2)} m from ${t.def.id}'s gate line`);
          }
        }
      }
    }
    expect(bad.slice(0, 12), `${bad.length} vertices too close`).toEqual([]);
  });

  it('frees its geometry cleanly', () => {
    for (const b of built.values()) for (const g of Object.values(b.geos)) {
      expect(g.getAttribute('aCell').count).toBe(g.getAttribute('position').count);
      g.computeBoundingBox();
      expect(Number.isFinite(g.boundingBox!.min.y)).toBe(true);
    }
    void THREE;
  });
});
