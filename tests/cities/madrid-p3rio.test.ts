// Madrid P3, D6 Cuesta and D7 Río: triangle budgets, the Puente's land arch over the run-off, the
// piers, the Pasarela's ends and the teleférico's pylons where CITY.md 7.9 puts them, and every
// vertex's clearance from both routes' corridors, gate lines and flight zones (CITY.md 15, P3).
// (To be folded into madrid.test.ts's P3 block.)

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Track } from '../../src/world/track';
import { rampFlightZones } from '../../src/world/placements';
import { ROUTES } from '../../src/cities/madrid/routes';
import { madridHeight, waterAt } from '../../src/cities/madrid/land';
import { PROMENADE, PUENTE, TELEFERICO, LM, MADRID } from '../../src/cities/madrid/places';
import { createKit, type Lod } from '../../src/cities/madrid/art/core';
import {
  rio, puenteArches, puentePiers, archUnderside, PASARELA_ENDS, telefericoSupports, beachLayout, PARASOL_R,
  miradorFrame, PUENTE_SPRING,
} from '../../src/cities/madrid/art/rio';

const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];

/** Plan gap from (x, z) to the nearest corridor edge (asphalt + shoulder) of a track, with the road's y there. */
class Corridor {
  private cell = 40;
  private grid = new Map<number, number[]>();
  constructor(public t: Track) {
    const segs = t.closed ? t.n : t.n - 1;
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % t.n;
      const x0 = Math.min(t.x[i], t.x[j]), x1 = Math.max(t.x[i], t.x[j]), z0 = Math.min(t.z[i], t.z[j]), z1 = Math.max(t.z[i], t.z[j]);
      for (let cx = Math.floor(x0 / this.cell); cx <= Math.floor(x1 / this.cell); cx++)
        for (let cz = Math.floor(z0 / this.cell); cz <= Math.floor(z1 / this.cell); cz++) {
          const k = cx * 100003 + cz;
          (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(i);
        }
    }
  }
  /** { gap, d (to the centre line), y (road) }; gap is Infinity when no road is within 40 m */
  near(x: number, z: number) {
    const t = this.t;
    let best = { gap: Infinity, d: Infinity, y: 0, i: -1 };
    const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
      for (const i of this.grid.get(a * 100003 + b) ?? []) {
        const j = (i + 1) % t.n;
        const dx = t.x[j] - t.x[i], dz = t.z[j] - t.z[i], l2 = dx * dx + dz * dz;
        const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - t.x[i]) * dx + (z - t.z[i]) * dz) / l2)) : 0;
        const d = Math.hypot(x - t.x[i] - dx * f, z - t.z[i] - dz * f);
        const gap = d - (t.halfW[i] * (1 - f) + t.halfW[j] * f + t.shoulder);
        if (gap < best.gap) best = { gap, d, y: t.y[i] * (1 - f) + t.y[j] * f, i };
      }
    }
    return best;
  }
}
const corridors = tracks.map((t) => new Corridor(t));

/** Every vertex of a district at a LOD (all materials). */
function vertices(id: 'D6' | 'D7', lod: Lod) {
  const def = rio().find((d) => d.id === id)!;
  const kit = createKit();
  def.build(lod, kit);
  const out: number[] = [];
  for (const m of ['city', 'glow', 'crowd'] as const) {
    const g = kit.geometry(m);
    if (g) out.push(...(g.getAttribute('position').array as Float32Array));
  }
  return { pos: out, tris: kit.tris(), city: kit.tris('city') };
}

/** On the terrain: within 0.3 m of the land (or below it) here or 2 m either side (the canal walls' slope cells). */
const onTerrain = (x: number, y: number, z: number) =>
  y <= Math.max(madridHeight(x, z), madridHeight(x + 2, z), madridHeight(x - 2, z), madridHeight(x, z + 2), madridHeight(x, z - 2)) + 0.3;

/** The Puente's land arch: the arch entry over the run-off (between its posts' outer faces, the deck's width). */
const LAND = { x0: PUENTE.landPosts[1] - 1.75, x1: PUENTE.landPosts[0] + 1.75, z0: PUENTE.z - PUENTE.deckW / 2 - 0.6, z1: PUENTE.z + PUENTE.deckW / 2 + 0.6 };
const inLandArch = (x: number, z: number) => x >= LAND.x0 && x <= LAND.x1 && z >= LAND.z0 && z <= LAND.z1;

describe('P3 D6 Cuesta and D7 Río', () => {
  const built = {
    D6: [vertices('D6', 0), vertices('D6', 2)],
    D7: [vertices('D7', 0), vertices('D7', 2)],
  };

  it('builds both districts at LOD0 and LOD2 within the triangle budget', () => {
    // D7 is all hero (beach, canal walls, Puente) or small: 12.3 k / 1.5 k (CITY.md 7) ± 15 %
    expect(built.D7[0].tris).toBeGreaterThan(12300 * 0.85);
    expect(built.D7[0].tris).toBeLessThan(12300 * 1.15);
    expect(built.D7[1].tris).toBeLessThan(1500 * 1.15);
    // D6: the Basílica at full recipe (4.5 k), the gardens and the palace as massing (a quarter of 3.5 k + 5 k)
    expect(built.D6[0].tris).toBeGreaterThan(4500 + 0.25 * 8500 * 0.85);
    expect(built.D6[0].tris).toBeLessThan(13000 * 1.15);
    expect(built.D6[1].tris).toBeLessThan(1200 * 1.15);
    for (const k of ['D6', 'D7'] as const) expect(built[k][1].tris).toBeLessThan(built[k][0].tris);
  });

  it('spans the run-off with the 30 m land arch, 6.59 m over the road edge, the piers where 7.9 puts them', () => {
    const arches = puenteArches();
    expect(arches).toHaveLength(9);
    expect(arches.map(([a, b]) => +(a - b).toFixed(2))).toEqual([28, 28, 28, 28, 27, 30, 27, 28, 28]);
    expect(arches[0][0]).toBe(PUENTE.x0);
    expect(arches[8][1]).toBe(PUENTE.x1);
    const [xa, xb] = arches[5];
    expect((xa + xb) / 2).toBeCloseTo(PROMENADE.landArch.x, 6);
    const road = 7.0;
    expect(PUENTE_SPRING).toBeCloseTo(road, 6);
    expect(archUnderside(xa, xb, PROMENADE.landArch.x + 7)! - road).toBeCloseTo(6.59, 2);
    expect(archUnderside(xa, xb, PROMENADE.landArch.x - 7)! - road).toBeCloseTo(6.59, 2);
    expect(archUnderside(xa, xb, PROMENADE.landArch.x + 9.6)! - road).toBeGreaterThanOrEqual(5.2);
    // piers: 7.9's six centres plus the land arch's posts, 3.5 m thick; only the canal's are in water
    const piers = puentePiers();
    expect(piers.map((p) => p.x)).toEqual([...PUENTE.piers, ...PUENTE.landPosts]);
    for (const p of piers) expect(p.w).toBe(3.5);
    expect(piers.filter((p) => p.wet).map((p) => p.x).sort()).toEqual([-1480.25, -1449.75].sort());
    for (const p of piers) expect(p.wet).toBe(waterAt(p.x, PUENTE.z) !== null);
    // the built arch: nothing over the road lower than the arch allows, and the road really runs under it
    for (const c of corridors) {
      const n = c.near(PROMENADE.landArch.x, PUENTE.z);
      if (c.t.def.id === 'madrid-paseo') { expect(n.d).toBeLessThan(0.5); expect(n.y).toBeCloseTo(road, 1); }
    }
    let lowest = Infinity;
    for (const lod of [0, 1] as const) {
      const p = built.D7[lod].pos;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        if (z < LAND.z0 || z > LAND.z1) continue;
        const off = Math.abs(x - PROMENADE.landArch.x);
        if (off <= 7) lowest = Math.min(lowest, y - road);
        if (off <= 9.6) expect(y - road, `arch at x ${x.toFixed(2)}`).toBeGreaterThanOrEqual(5.2);
      }
    }
    expect(lowest).toBeGreaterThanOrEqual(6.59 - 0.01);
    expect(lowest).toBeLessThan(6.7);
  });

  it('stands the Pasarela on both banks and the teleférico\'s pylons off the canal', () => {
    expect(PASARELA_ENDS.map((e) => [e.x, e.z])).toEqual([[-1443, 200], [-1507, 200]]);
    for (const e of PASARELA_ENDS) {
      expect(Math.hypot(e.hx, e.hz)).toBeLessThanOrEqual(3); // inside the check radius
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = e.x + sx * e.hx, z = e.z + sz * e.hz;
        expect(waterAt(x, z)).toBeNull();
        expect(madridHeight(x, z)).toBeGreaterThan(6.9);
      }
    }
    const S = telefericoSupports();
    expect(S.filter((s) => s.kind === 'pylon').map((s) => [s.x, s.z])).toEqual(TELEFERICO.pylons);
    expect([S[0].x, S[0].z]).toEqual(TELEFERICO.from);
    expect([S[S.length - 1].x, S[S.length - 1].z]).toEqual(TELEFERICO.to);
    for (const s of S) {
      for (const [dx, dz] of [[0, 0], [2.1, 2.1], [-2.1, 2.1], [2.1, -2.1], [-2.1, -2.1]]) expect(waterAt(s.x + dx, s.z + dz)).toBeNull();
      if (s.kind === 'pylon') { expect(s.h).toBeGreaterThanOrEqual(30); expect(s.h).toBeLessThanOrEqual(50); }
      // far from any road (LANDMARKS 9.8 says 380 m)
      for (const t of tracks) {
        let d = Infinity;
        for (let i = 0; i < t.n; i++) d = Math.min(d, Math.hypot(t.x[i] - s.x, t.z[i] - s.z));
        expect(d, `${s.kind} at ${s.x}`).toBeGreaterThan(s.kind === 'station' ? 380 : 150);
      }
    }
    // the cable clears the canal by more than 40 m
    const [a, b] = [S[1], S[2]];
    const f = (MADRID.riverEastWall - 24 - a.x) / (b.x - a.x);
    expect(a.top + (b.top - a.top) * f - 4 * 0.015 * Math.hypot(b.x - a.x, b.z - a.z) * f * (1 - f)).toBeGreaterThan(40);
  });

  it('keeps the parasols and the mirador 4 m from both corridors', () => {
    const L = beachLayout();
    expect(L.parasols).toHaveLength(60);
    expect(L.loungers).toHaveLength(80);
    for (const p of L.parasols) for (const c of corridors) expect(c.near(p.x, p.z).gap - PARASOL_R).toBeGreaterThanOrEqual(4);
    const M = miradorFrame();
    for (const lat of M.lat) for (const al of M.along) {
      const x = M.lip.x + M.r.x * lat + M.f.x * al, z = M.lip.z + M.r.z * lat + M.f.z * al;
      for (const c of corridors) expect(c.near(x, z).gap, `mirador ${lat} ${al}`).toBeGreaterThanOrEqual(4);
    }
    // the mirador sits beside R2's lip (s 2,980), on the road's right
    const t = tracks[0], i = Math.round(2980 / t.ds);
    expect(Math.hypot(t.x[i] - M.lip.x, t.z[i] - M.lip.z)).toBeLessThan(0.5);
    expect(t.rx[i] * M.r.x + t.rz[i] * M.r.z).toBeGreaterThan(0.99);
  });

  it('keeps every vertex clear of both routes\' corridors, gate lines and flight zones', () => {
    const zones = tracks.map((t) => rampFlightZones(t.def).map((zn) => {
      const out: [number, number][] = [];
      for (let s = zn.from; s <= zn.to; s += t.ds) { const i = t.idx(Math.round(s / t.ds)); out.push([t.x[i], t.z[i]]); }
      return out;
    }).flat());
    const glide = (x: number, z: number) => {
      let best = Infinity;
      for (const t of tracks) for (const g of t.gates) {
        const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
        const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
      }
      return best;
    };
    const fails: string[] = [];
    let checked = 0;
    for (const id of ['D6', 'D7'] as const) for (const lod of [0, 1] as const) {
      const p = built[id][lod].pos;
      const seen = new Set<string>();
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        const key = `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (inLandArch(x, z)) continue; // the arch entry, checked above
        if (onTerrain(x, y, z)) continue;
        checked++;
        for (const c of corridors) {
          const n = c.near(x, z);
          if (n.gap < 4) fails.push(`${id} lod${lod * 2} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${n.gap.toFixed(2)} m from ${c.t.def.id}`);
        }
        if (y - madridHeight(x, z) > 10) {
          if (glide(x, z) < 28.6) fails.push(`${id} tall vertex ${x},${z} by a gate line`);
          for (const zn of zones) for (const [qx, qz] of zn) if (Math.hypot(qx - x, qz - z) - 9.6 < 20) { fails.push(`${id} tall vertex ${x.toFixed(1)},${z.toFixed(1)} by a flight`); break; }
        }
        if (fails.length > 20) break;
      }
    }
    expect(fails.slice(0, 20)).toEqual([]);
    expect(checked).toBeGreaterThan(1000);
  });

  it('puts nothing in water but the canal\'s walls, steps and piers, and leaves the promenade\'s edge open', () => {
    const fails: string[] = [];
    const wE = PROMENADE.wallE, wW = PROMENADE.wallW;
    const wetPiers = puentePiers().filter((q) => q.wet);
    for (const lod of [0, 1] as const) {
      const p = built.D7[lod].pos;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        const w = waterAt(x, z);
        if (w !== null && y < w - 0.01) {
          const byWall = x > wE - 1.7 || x < wW + 1.7;
          const byPier = Math.abs(z - PUENTE.z) < PUENTE.deckW / 2 + 2.5 && wetPiers.some((q) => Math.abs(x - q.x) <= q.w / 2 + 0.01);
          if (!byWall && !byPier) fails.push(`(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
        }
        // no railing (nothing standing) on the east wall's coping along the open edge, except the Puente itself
        if (x > wE - 0.3 && x < wE + 2 && z > PROMENADE.open[0] + 1 && z < PROMENADE.open[1] - 1 && Math.abs(z - PUENTE.z) > PUENTE.deckW / 2 + 3 && y > MADRID.parkY + 0.1) {
          fails.push(`standing on the open edge at (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
        }
        if (fails.length > 10) break;
      }
    }
    expect(fails).toEqual([]);
    // D6 and the beach stay out of the water entirely
    const d6 = built.D6[0].pos;
    for (let i = 0; i < d6.length; i += 3) expect(waterAt(d6[i], d6[i + 2])).toBeNull();
  });

  it('places the districts\' centres from places.ts and letters nothing', () => {
    const src = readFileSync('src/cities/madrid/art/rio.ts', 'utf8');
    expect(src).not.toMatch(/fillText|strokeText/);
    // the Basílica's finial reaches 72 m, the Palacio's cupola 48 m above their ground
    const p = built.D6[0].pos;
    let top = -Infinity, ocasoTop = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      if (Math.hypot(p[i] - LM.basilica.x, p[i + 2] - LM.basilica.z) < 40) top = Math.max(top, p[i + 1]);
      if (Math.abs(p[i] - LM.ocaso.x) < 75 && Math.abs(p[i + 2] - LM.ocaso.z) < 75) ocasoTop = Math.max(ocasoTop, p[i + 1]);
    }
    expect(top - LM.basilica.y).toBeCloseTo(72, 0);
    expect(ocasoTop - LM.ocaso.y).toBeGreaterThan(46);
    expect(ocasoTop - LM.ocaso.y).toBeLessThan(50);
  });
});
