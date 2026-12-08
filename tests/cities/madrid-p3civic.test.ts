// Madrid's D3 Paseo and D4 Diosa (P3): the Glorieta, the Columna's lid and column, the x -280 rail
// bridge, the Alameda, the Diosa, the Telégrafo, the Puerta and the Ave. Heights per CITY.md 7,
// triangles within 15 % of its rows, the lid's clearance and the clearance rule of CITY.md 15 (P3)
// against both routes. (To be folded into madrid.test.ts's P3 block.)

import { describe, it, expect } from 'vitest';
import { buildDistrictLod, type Lod } from '../../src/cities/madrid/art/core';
import { civic, COLUMNA } from '../../src/cities/madrid/art/civic';
import { LM, RAIL, UNDERPASS, type Place } from '../../src/cities/madrid/places';
import { land, DIOSA, waterAt } from '../../src/cities/madrid/land';
import { ROUTES } from '../../src/cities/madrid/routes';
import { Track } from '../../src/world/track';
import { rampFlightZones } from '../../src/world/placements';

const defs = civic();
const LODS: Lod[] = [0, 2];
const built = new Map(defs.map((d) => [d.id, new Map(LODS.map((l) => [l, buildDistrictLod(d, l)]))]));

type P3 = [number, number, number];
function verts(id: string, lod: Lod) {
  const out: P3[] = [];
  for (const g of Object.values(built.get(id as 'D3')!.get(lod)!.geos)) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
  }
  return out;
}

function segGap(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const f = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
  return Math.hypot(x - ax - dx * f, z - az - dz * f);
}

/** a route's road in a plan grid: gap to the corridor edge near a point, the deck's y, the gap to a flight zone's corridor */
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
const lid = UNDERPASS.lid;
/** the arch entry: the lid, the mouths' heads and everything riding on them, at or above the lid's underside */
const onLid = (x: number, y: number, z: number) =>
  Math.abs(x - UNDERPASS.x) <= COLUMNA.inner + COLUMNA.pier + 0.01 && z >= lid.z0 - COLUMNA.pierD - 0.3 && z <= lid.z1 + COLUMNA.pierD + 0.3 && y >= COLUMNA.under - 1e-3;

describe('P3 D3 Paseo and D4 Diosa', () => {
  it('builds D3 and D4, each a city and a glow mesh at LOD0 and LOD2', () => {
    expect(defs.map((d) => d.id)).toEqual(['D3', 'D4']);
    for (const d of defs) for (const l of LODS) {
      const b = built.get(d.id)!.get(l)!;
      expect(b.geos.city, `${d.id} LOD${l}`).toBeTruthy();
      if (l === 0) expect(b.geos.glow, `${d.id} LOD0 glow`).toBeTruthy();
      expect(b.geos.crowd).toBeUndefined();
      expect(b.group.children.length).toBeLessThanOrEqual(2);
    }
  });

  it('keeps the triangles within 15 % of CITY.md 7 (D3 9 k / 0.8 k, D4 13.5 k / 1 k)', () => {
    const want: Record<string, [number, number]> = { D3: [9000, 800], D4: [13500, 1000] };
    for (const d of defs) {
      const [w0, w2] = want[d.id];
      const t0 = built.get(d.id)!.get(0)!.tris, t2 = built.get(d.id)!.get(2)!.tris;
      expect(Math.abs(t0 / w0 - 1), `${d.id} LOD0 ${t0}`).toBeLessThanOrEqual(0.15);
      expect(Math.abs(t2 / w2 - 1), `${d.id} LOD2 ${t2}`).toBeLessThanOrEqual(0.15);
    }
  });

  it('stands every landmark to its height (CITY.md 7, 7.9) at both LODs', () => {
    const top = (vs: P3[], P: { x: number; z: number }, r: number) =>
      vs.reduce((m, [x, y, z]) => (Math.hypot(x - P.x, z - P.z) <= r ? Math.max(m, y) : m), -Infinity);
    const inBox = (vs: P3[], P: Place) =>
      vs.reduce((m, [x, y, z]) => (Math.abs(x - P.x) <= P.w / 2 + 6 && Math.abs(z - P.z) <= P.d / 2 + 6 ? Math.max(m, y) : m), -Infinity);
    for (const l of LODS) {
      const d3 = verts('D3', l), d4 = verts('D4', l);
      expect(top(d3, LM.globo, 12) - LM.globo.y, `globe LOD${l}`).toBeCloseTo(24, 0);
      expect(top(d3, LM.columna, 3) - LM.columna.y, `column LOD${l}`).toBeCloseTo(48.2, 0);
      expect(top(d4, DIOSA, 17) - DIOSA.level, `Diosa LOD${l}`).toBeCloseTo(9, 1);
      expect(inBox(d4, LM.telegrafo) - LM.telegrafo.y, `Telégrafo LOD${l}`).toBeCloseTo(70, 1);
      expect(inBox(d4, LM.puerta) - LM.puerta.y, `Puerta LOD${l}`).toBeCloseTo(20, 1);
      expect(Math.abs(top(d4, LM.ave, 40) - LM.ave.y - 45), `Ave LOD${l}`).toBeLessThan(0.8);
      expect(top(d3, LM.alamedaPavilion, 25) - LM.alamedaPavilion.y, `pavilion LOD${l}`).toBeLessThanOrEqual(LM.alamedaPavilion.h);
      expect(top(d3, LM.alamedaColonnade, 25) - LM.alamedaColonnade.y, `colonnade LOD${l}`).toBeLessThanOrEqual(LM.alamedaColonnade.h);
      // the x -280 bridge's pylons stay 3 m tall
      for (const [x, y, z] of d3) if (Math.abs(x - RAIL.bridges[1]) > 12 && Math.abs(x - RAIL.bridges[1]) < 20 && Math.abs(z - RAIL.z) < 20) {
        expect(y - land.height(x, z), `pylon LOD${l}`).toBeLessThanOrEqual(RAIL.pylon.h + 0.15);
      }
    }
  });

  it('holds the lid\'s underside 6.9 m over the underpass road', () => {
    const paseo = roads[0];
    for (const l of LODS) {
      for (const [x, y, z] of verts('D3', l)) {
        if (Math.abs(x) > 10 || z < lid.z0 - 2 || z > lid.z1 + 2) continue;
        const road = paseo.near(x, z).deckY;
        expect(y - road, `LOD${l} (${x.toFixed(1)}, ${y.toFixed(2)}, ${z.toFixed(1)})`).toBeGreaterThanOrEqual(lid.clear - 0.02);
      }
    }
  });

  it('keeps every vertex clear of both routes\' corridors, gate lines and flight zones, and off the water', () => {
    const bad: string[] = [];
    for (const d of defs) for (const l of LODS) {
      const seen = new Set<string>();
      for (const [x, y, z] of verts(d.id, l)) {
        const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const at = `${d.id} LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;
        const ground = land.height(x, z);
        if (waterAt(x, z) !== null && Math.hypot(x - DIOSA.x, z - DIOSA.z) > DIOSA.r + 0.01) bad.push(`${at} on water`);
        if (Math.abs(y - ground) <= 0.3) continue; // on the terrain
        const arch = onLid(x, y, z);
        for (const { t, near } of roads) {
          const n = near(x, z);
          if (!arch && n.edge < 4 && !(y <= n.deckY - 0.5)) bad.push(`${at} ${n.edge.toFixed(2)} m from ${t.def.id}'s corridor`);
          if (y - ground <= 10) continue;
          if (n.zoneEdge < 20) bad.push(`${at} ${n.zoneEdge.toFixed(2)} m from ${t.def.id}'s flight zone`);
          for (const g of t.gates) {
            const gd = segGap(x, z, g.start[0], g.start[2], g.target[0], g.target[2]);
            if (gd < 28.6) bad.push(`${at} ${gd.toFixed(2)} m from ${t.def.id}'s gate line`);
          }
        }
      }
    }
    expect(bad.slice(0, 12), `${bad.length} vertices too close`).toEqual([]);
  });

  it('writes every attribute the materials read', () => {
    for (const m of built.values()) for (const b of m.values()) for (const g of Object.values(b.geos)) {
      for (const a of ['normal', 'uv', 'color', 'aCell', 'aTile', 'aMat', 'aSeed', 'aVar']) expect(g.getAttribute(a).count).toBe(g.getAttribute('position').count);
      g.computeBoundingBox();
      expect(Number.isFinite(g.boundingBox!.min.y)).toBe(true);
    }
  });
});
