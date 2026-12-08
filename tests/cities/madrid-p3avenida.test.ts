// D5 Avenida de las Luces (P3): the frontage's distance from both routes' corridors, its heights,
// the district's triangles, and the tall parts' distance from the gate lines and flight zones.
// (To be folded into madrid.test.ts's P3 block.)

import { describe, it, expect } from 'vitest';
import { Track } from '../../src/world/track';
import { rampFlightZones } from '../../src/world/placements';
import { ROUTES, ROUTE_ORDER } from '../../src/cities/madrid/routes';
import { madridHeight } from '../../src/cities/madrid/land';
import { LM, AVENIDA } from '../../src/cities/madrid/places';
import { buildDistrictLod } from '../../src/cities/madrid/art/core';
import { avenida, avenidaPlots } from '../../src/cities/madrid/art/avenida';

const tracks = ROUTE_ORDER.map((id) => new Track(ROUTES[id]()));
const [def] = avenida();
const lods = ([0, 2] as const).map((lod) => ({ lod, ...buildDistrictLod(def, lod) }));

/** Every distinct vertex of a LOD (city and glow), to the centimetre. */
function vertices(geos: (typeof lods)[number]['geos']) {
  const seen = new Set<string>(), out: [number, number, number][] = [];
  for (const g of [geos.city, geos.glow]) {
    if (!g) continue;
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const v: [number, number, number] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = v.map((c) => Math.round(c * 100)).join(',');
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(v);
    }
  }
  return out;
}

/** Plan gap from (x, z) to the corridor edge (asphalt + shoulder) over samples a..b of a track. */
function corridorGap(t: Track, x: number, z: number, a = 0, b = t.n - 1) {
  let best = Infinity;
  for (let i = Math.max(0, a); i < Math.min(b, t.n - 1); i++) {
    const j = i + 1;
    const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(x - ax - dx * f, z - az - dz * f) - (t.halfW[i] * (1 - f) + t.halfW[j] * f) - t.shoulder;
    if (d < best) best = d;
  }
  return best;
}

/** The samples of a track within reach of the district (x -1,000…-60, z -320…200). */
function near(t: Track) {
  const out: number[] = [];
  for (let i = 0; i < t.n; i++) if (t.x[i] > -1000 && t.x[i] < -60 && t.z[i] > -320 && t.z[i] < 200) out.push(i);
  return out;
}

describe('P3 Avenida de las Luces', () => {
  it('builds one district with LOD0 and LOD2 at the triangles CITY.md 7 gives (25 k / 2 k, ±15 %)', () => {
    expect(def.id).toBe('D5');
    const [l0, l2] = lods;
    expect(l0.tris).toBeGreaterThan(25000 * 0.85);
    expect(l0.tris).toBeLessThan(25000 * 1.15);
    expect(l2.tris).toBeGreaterThan(2000 * 0.85);
    expect(l2.tris).toBeLessThan(2000 * 1.15);
    // one city and one glow mesh at LOD0 (the neon, the screens, the lamps)
    expect(l0.geos.city).toBeTruthy();
    expect(l0.geos.glow).toBeTruthy();
    expect(l0.geos.crowd).toBeUndefined();
    expect(def.bands!.length).toBeGreaterThan(50);
  });

  it('lines both sides of the avenue from x -130 to -790 with plots 30-55 m tall', () => {
    const plots = avenidaPlots();
    expect(plots.length).toBeGreaterThan(55);
    for (const side of [1, -1]) {
      const mine = plots.filter((p) => p.side === side);
      const xs = mine.flatMap((p) => p.front.map((q) => q.x));
      expect(Math.max(...xs)).toBeGreaterThan(side > 0 ? AVENIDA.x1 - 2 : -150);
      expect(Math.min(...xs)).toBeLessThan(AVENIDA.x0 + 2);
      // continuous: plots touch except at the five cross streets (and the Plaza del Cine)
      let gaps = 0;
      for (let k = 1; k < mine.length; k++) if (mine[k].u0 - mine[k - 1].u1 > 0.01) gaps++;
      expect(gaps).toBe(5);
    }
    for (const p of plots) {
      expect(p.cornice).toBeGreaterThanOrEqual(30);
      expect(p.u1 - p.u0).toBeGreaterThan(10);
    }
    expect(plots.filter((p) => p.crown !== 'none')).toHaveLength(6);
    expect(plots.filter((p) => p.style === 'cinema').length).toBeGreaterThanOrEqual(5);
    // nothing along the avenue rises more than 55 m over its ground (crowns and rooftop signs included)
    for (const { geos } of lods) {
      for (const [x, y, z] of vertices(geos)) {
        if (x > AVENIDA.x1 + 10 || x < AVENIDA.x0 - 10 || corridorGap(tracks[0], x, z) > 40) continue;
        expect(y - madridHeight(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThanOrEqual(55.5);
      }
    }
  });

  it('keeps the façade line at least 4 m from both corridors at every road sample', () => {
    const plots = avenidaPlots();
    for (const t of tracks) {
      for (const i of near(t)) {
        const edge = t.halfW[i] + t.shoulder;
        let best = Infinity;
        for (const p of plots) {
          for (let k = 0; k + 1 < p.front.length; k++) {
            const a = p.front[k], b = p.front[k + 1];
            const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
            const f = l2 > 0 ? Math.max(0, Math.min(1, ((t.x[i] - a.x) * dx + (t.z[i] - a.z) * dz) / l2)) : 0;
            best = Math.min(best, Math.hypot(t.x[i] - a.x - dx * f, t.z[i] - a.z - dz * f));
          }
        }
        expect(best - edge, `${t.def.id} s ${t.sAt(i)}`).toBeGreaterThanOrEqual(4.2);
      }
    }
  });

  it('keeps every vertex off the road: 4 m from both corridors, tall parts 28.6 m from gate lines and 20 m from flight zones', () => {
    for (const { lod, geos } of lods) {
      const verts = vertices(geos);
      expect(verts.length).toBeGreaterThan(100);
      for (const t of tracks) {
        const idx = near(t);
        const a = idx.length ? Math.min(...idx) - 2 : 0, b = idx.length ? Math.max(...idx) + 2 : -1;
        const zones = rampFlightZones(t.def).map((z) => {
          const out: number[] = [];
          for (let s = z.from; s <= z.to; s += t.ds) out.push(t.idx(Math.round(s / t.ds)));
          return out;
        });
        // the worst of each rule, with where it happens
        let road = { gap: Infinity, at: '' }, glide = Infinity, flight = Infinity;
        for (const [x, y, z] of verts) {
          const up = y - madridHeight(x, z);
          if (Math.abs(up) > 0.3 && b > a) {
            const g = corridorGap(t, x, z, a, b);
            if (g < road.gap) road = { gap: g, at: `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}` };
          }
          if (up <= 10) continue;
          for (const g of t.gates) {
            const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
            const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
            glide = Math.min(glide, Math.hypot(x - ax - dx * f, z - az - dz * f));
          }
          for (const zone of zones) {
            for (const i of zone) flight = Math.min(flight, Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i] - t.shoulder);
          }
        }
        expect(road.gap, `LOD${lod} ${t.def.id} at ${road.at}`).toBeGreaterThanOrEqual(4);
        expect(glide, `LOD${lod} ${t.def.id} gate line`).toBeGreaterThanOrEqual(28.6);
        expect(flight, `LOD${lod} ${t.def.id} flight zones`).toBeGreaterThanOrEqual(20);
      }
    }
  }, 60000);

  it('builds the closing set at its heights: the Torre de la Plaza, the Torre de los Arcos, the Jinetes and the Templo', () => {
    const v = vertices(lods[0].geos);
    const top = (l: { x: number; z: number; y: number }, r: number) => {
      let m = -Infinity;
      for (const [x, y, z] of v) if (Math.hypot(x - l.x, z - l.z) < r) m = Math.max(m, y);
      return m - madridHeight(l.x, l.z);
    };
    expect(top(LM.torrePlaza, 25)).toBeCloseTo(140, 0);
    expect(top(LM.arcos, 36)).toBeCloseTo(115, 0);
    expect(top(LM.jinetes, 12)).toBeCloseTo(22, 0);
    expect(top(LM.templo, 25)).toBeLessThanOrEqual(10.5);
    // the Plaza del Cine's screens: 16 x 9, 12 x 20 and the 24 m band, in the glow mesh
    const glow = lods[0].geos.glow!.getAttribute('position');
    let near = 0;
    for (let i = 0; i < glow.count; i++) if (Math.hypot(glow.getX(i) - LM.cine.x, glow.getZ(i) - LM.cine.z) < 60) near++;
    expect(near).toBeGreaterThan(60);
  });
});
