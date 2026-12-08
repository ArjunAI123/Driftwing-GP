// La Caldera (D2): CITY.md 6.4's six clearance rules at both built LODs against both routes' real
// gate lines (from Track) at their apex (the gate's minApex 12) and at CALDERA_LINE's, the triangle budget of 6.3, the draws, and the
// camera-driven staging of 6.6. (To be folded into madrid.test.ts's P2 block.)

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../src/world/track';
import { ROUTES } from '../../src/cities/madrid/routes';
import { madridHeight } from '../../src/cities/madrid/land';
import { CALDERA, CALDERA_LINE } from '../../src/cities/madrid/places';
import { createKit, buildDistrictLod, districtsExtra, type Lod } from '../../src/cities/madrid/art/core';
import { MADRID_U } from '../../src/cities/madrid/art/materials';
import { buildCaldera, caldera, stage, stagingState } from '../../src/cities/madrid/art/caldera';
import { AX, AZ, CX, CZ, diveDepth, lineNear, plazaAt, portalTop, type GateLine } from '../../src/cities/madrid/art/caldera/frame';
import { PRESETS } from '../../src/render/quality';
import { atmosphereFor } from './madrid-p2core.helpers';

const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];
const realLines: GateLine[] = tracks.map((t) => ({ start: t.gates[0].start, target: t.gates[0].target, apex: t.gates[0].apex }));
/** each route's real line at its own apex and at CALDERA_LINE's (both 12 now that the gate has minApex 12) */
const LINES: { name: string; l: GateLine }[] = [];
realLines.forEach((l, i) => {
  for (const apex of new Set([l.apex, CALDERA_LINE.apex, 12])) LINES.push({ name: `${tracks[i].def.id} apex ${apex.toFixed(2)}`, l: { ...l, apex } });
});

interface Built { pos: Float32Array[]; tris: Record<string, number> }
const built = new Map<Lod, Built>();
function lod(l: Lod): Built {
  if (!built.has(l)) {
    const kit = createKit();
    buildCaldera(l, kit);
    const pos: Float32Array[] = [];
    const tris: Record<string, number> = {};
    for (const m of ['city', 'glow', 'crowd'] as const) {
      const g = kit.geometry(m);
      tris[m] = g ? g.getAttribute('position').count / 3 : 0;
      if (g) pos.push(g.getAttribute('position').array as Float32Array);
    }
    built.set(l, { pos, tris });
  }
  return built.get(l)!;
}
function eachVertex(b: Built, fn: (x: number, y: number, z: number) => void) {
  for (const a of b.pos) for (let i = 0; i < a.length; i += 3) fn(a[i], a[i + 1], a[i + 2]);
}
const ellE = (x: number, z: number) => Math.hypot((x - CX) / AX, (z - CZ) / AZ);
const onTerrain = (x: number, y: number, z: number) => Math.abs(y - madridHeight(x, z)) <= 0.3;
const fmt = (x: number, y: number, z: number) => `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;

describe('P2 La Caldera', () => {
  it('builds both routes\' gate lines within 0.5 m of the design line through the stadium', () => {
    for (const l of realLines) for (let z = -976; z <= -824; z += 8) {
      const g = lineNear(0, z, l), d = lineNear(0, z, CALDERA_LINE);
      expect(Math.abs(g.y - d.y)).toBeLessThan(0.5);
    }
  });

  for (const L of [0, 2] as Lod[]) {
    it(`LOD${L}: rule 1 and 2, the slot and the lintels (nothing in the 12.6 m band but under the slot, on the ground or over the lintel)`, () => {
      const bad: string[] = [];
      let lintel = Infinity, slot = Infinity;
      for (const { name, l } of LINES) eachVertex(lod(L), (x, y, z) => {
        const g = lineNear(x, z, l);
        if (g.lat >= 12.6 || g.t <= 0 || g.t >= 1) return;
        if (ellE(x, z) > 1.001) {
          if (y > madridHeight(x, z) + 0.3) bad.push(`${name}: outside the façade ${fmt(x, y, z)}`);
          return;
        }
        if (onTerrain(x, y, z)) return;
        if (y <= g.y) { slot = Math.min(slot, g.y - y); if (y > g.y - 10) bad.push(`${name}: ${(g.y - y).toFixed(2)} m under the line at ${fmt(x, y, z)}`); }
        else { lintel = Math.min(lintel, y - g.y); if (y < g.y + 5.6) bad.push(`${name}: ${(y - g.y).toFixed(2)} m over the line at ${fmt(x, y, z)}`); }
      });
      expect(bad.slice(0, 8)).toEqual([]);
      expect(slot).toBeGreaterThanOrEqual(10);
      expect(lintel).toBeGreaterThanOrEqual(5.6);
      // rule 2 on the frame itself: the lintel's underside across each soffit's depth
      for (const p of [CALDERA.north, CALDERA.south]) for (const { l } of LINES) {
        for (let dx = -(p.half - 3); dx <= p.half - 3; dx += 1) for (let dz = 0; dz <= p.soffit; dz += 0.4) {
          const x = p.x + dx, z = p.z + (p === CALDERA.north ? dz : -dz);
          const g = lineNear(x, z, l);
          if (g.lat > 12.6) continue;
          expect(plazaAt(x, z) + portalTop(x, z) - g.y).toBeGreaterThanOrEqual(5.6);
        }
      }
    });

    it(`LOD${L}: rule 3, the piers 20.3 m from the lines and nothing tall within 28.6 m but the end walls`, () => {
      const bad: string[] = [];
      let pier = Infinity;
      for (const { name, l } of LINES) eachVertex(lod(L), (x, y, z) => {
        const g = lineNear(x, z, l);
        if (g.t <= 0 || g.t >= 1 || g.lat >= 28.6) return;
        const wall = ellE(x, z) >= 1 - 7 / AZ; // the end walls: fins, plinth, glass, rim, soffits
        if (wall) {
          // floor-level parts (the tiers' tops, the concourse) are rule 1's; piers rise above the plaza
          if (onTerrain(x, y, z) || y >= g.y + 5.6 || y <= g.y - 10 || y < plazaAt(x, z) + 1) return;
          const p = z < CZ ? CALDERA.north : CALDERA.south;
          if (y >= plazaAt(x, z) + p.clear - 3 - 0.01) {
            // the arch over the opening (its rounded corners included): on or above the opening's edge
            if (y < plazaAt(x, z) + portalTop(x, z) - 0.05) bad.push(`${name}: ${fmt(x, y, z)} hangs into the opening`);
            return;
          }
          pier = Math.min(pier, g.lat);
          if (g.lat < 20.3) bad.push(`${name}: pier ${g.lat.toFixed(2)} m from the line at ${fmt(x, y, z)}`);
        } else if (y > plazaAt(x, z) + 10) bad.push(`${name}: ${fmt(x, y, z)} is over plaza + 10 m ${g.lat.toFixed(1)} m from the line`);
      });
      expect(bad.slice(0, 8)).toEqual([]);
      expect(pier).toBeGreaterThanOrEqual(20.3);
    });

    it(`LOD${L}: rule 4, the flyer's envelope inside each portal with 3 m at the sides and top and 2 m over the plaza`, () => {
      for (const p of [CALDERA.north, CALDERA.south]) for (const { name, l } of LINES) {
        const g0 = lineNear(p.x, p.z, l);
        const lx = l.start[0] + (l.target[0] - l.start[0]) * g0.t;
        // sides
        expect(lx - 11.1 - (p.x - p.half), name).toBeGreaterThanOrEqual(3);
        expect(p.x + p.half - (lx + 11.1), name).toBeGreaterThanOrEqual(3);
        for (let dz = 0; dz <= p.soffit; dz += 0.6) {
          const z = p.z + (p === CALDERA.north ? dz : -dz);
          const g = lineNear(lx, z, l);
          const ground = madridHeight(lx, z);
          const dive = g.t >= 0.35 ? Math.max(g.y - diveDepth(g.t), ground + 3) : g.y;
          const bottom = Math.min(g.y - 1, dive), top = g.y + 1.5;
          for (let dx = -11.1; dx <= 11.1; dx += 1.1) {
            const plaza = plazaAt(lx + dx, z);
            expect(plaza + portalTop(lx + dx, z) - top, `${name} lintel`).toBeGreaterThanOrEqual(3);
            // the floor in the façade's plane (inside it the ground falls away into the bowl)
            if (dz === 0) expect(bottom - plaza, `${name} floor`).toBeGreaterThanOrEqual(2);
          }
        }
        // and no vertex of the stadium inside the opening's envelope box
        eachVertex(lod(L), (x, y, z) => {
          if (Math.abs(z - p.z) > p.soffit + 0.5) return;
          const g = lineNear(x, z, l);
          if (g.lat > 14.1 || onTerrain(x, y, z)) return;
          if (y > g.y - 4 && y < g.y + 4.5) expect.fail(`${name}: ${fmt(x, y, z)} in the portal's envelope`);
        });
      }
    });

    it(`LOD${L}: rule 5, the upper structure 7.2 m from both routes' corridor edges`, () => {
      let worst = Infinity, at = '';
      for (const t of tracks) {
        let hint = -1;
        eachVertex(lod(L), (x, y, z) => {
          if (y <= madridHeight(x, z) + 1) return;
          hint = hint < 0 ? t.nearestGlobal(x, z) : t.nearestLocal(x, z, hint, 60);
          const i = t.nearestLocal(x, z, hint, 60);
          const pr = t.project(x, z, i);
          const gap = Math.abs(pr.lat) - (t.halfW[pr.a] + t.shoulder);
          if (gap < worst) { worst = gap; at = `${t.def.id} ${fmt(x, y, z)}`; }
        });
      }
      expect(worst, at).toBeGreaterThanOrEqual(7.2);
    });

    it(`LOD${L}: rule 6, a car diving to the limit between the portals keeps 4 m over everything under it`, () => {
      let worst = Infinity, at = '';
      for (const { name, l } of LINES) eachVertex(lod(L), (x, y, z) => {
        if (z < CALDERA.north.z || z > CALDERA.south.z) return;
        const g = lineNear(x, z, l);
        if (g.lat > 11.1 || g.t <= 0 || g.t >= 1) return;
        const car = g.t >= 0.35 ? Math.max(g.y - diveDepth(g.t), madridHeight(x, z) + 3) : g.y - 1;
        if (y > car) return;
        if (car - y < worst) { worst = car - y; at = `${name} ${fmt(x, y, z)}`; }
      });
      expect(worst, at).toBeGreaterThanOrEqual(4);
    });
  }

  it('keeps the triangle budget of CITY.md 6.3 (within 10 %)', () => {
    const t0 = lod(0).tris, t2 = lod(2).tris;
    const within = (v: number, want: number) => v >= want * 0.9 && v <= want * 1.1;
    expect(within(t0.city + t0.glow, 21500), `LOD0 ${t0.city + t0.glow}`).toBe(true);
    expect(within(t0.crowd, 6000), `LOD0 crowd ${t0.crowd}`).toBe(true);
    expect(within(t2.city + t2.glow, 3400), `LOD2 ${t2.city + t2.glow}`).toBe(true);
    expect(t2.crowd).toBe(0);
  });

  it('draws in 3 main calls and casts from 1 shadow proxy', () => {
    const def = caldera();
    expect(buildDistrictLod(def, 0).group.children).toHaveLength(3);
    expect(buildDistrictLod(def, 2).group.children.length).toBeLessThanOrEqual(3);
    const x = districtsExtra([def], { shadows: true, preset: PRESETS.medium, renderer: null });
    const meshes: THREE.Mesh[] = [];
    x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    const shadows = meshes.filter((m) => m.castShadow);
    expect(shadows).toHaveLength(1);
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, 60, -900); cam.updateMatrixWorld();
    x.update!(1, atmosphereFor(), cam);
    const shown = meshes.filter((m) => !m.castShadow && m.parent!.visible);
    expect(shown).toHaveLength(3);
    expect(x.bands!.length).toBeGreaterThan(4);
    x.dispose();
  });

  it('stages the wave, the LED wake and the floods from the camera (no E15)', () => {
    const s = stagingState();
    const clear = { cloudCover: 0.2 }, storm = { cloudCover: 0.9 };
    // idle: the wave goes round once in 12 s; the LED sleeps
    stage(s, 0, clear, 0, 60, -1600);
    for (let k = 1; k <= 20; k++) stage(s, k * 0.1, clear, 0, 60, -1600);
    expect(Math.abs(Math.atan2(Math.sin(s.phi - 0.52 * 2), Math.cos(s.phi - 0.52 * 2)))).toBeLessThan(0.2);
    expect(s.wake).toBe(0);
    // racing south towards the north portal: the LED wakes within a second
    let z = -1200;
    for (let k = 1; k <= 12; k++) { z += 4; stage(s, 2 + k * 0.1, clear, 0, 56, z); }
    expect(s.wake).toBeGreaterThan(0.9);
    // flying the bowl: the wave rises beside the camera (east of the centre: angle pi / 2)
    for (let k = 1; k <= 20; k++) stage(s, 4 + k * 0.1, clear, 30, 60, -900);
    expect(Math.abs(s.phi - Math.PI / 2)).toBeLessThan(0.05);
    // gone: the LED fades over 5 s; a storm sky lights the floods
    for (let k = 1; k <= 60; k++) stage(s, 6 + k * 0.1, storm, 0, 60, -1600);
    expect(s.wake).toBe(0);
    expect(s.flood).toBeGreaterThan(0.9);
    // the district's update writes the shared uniforms
    const def = caldera(), cam = new THREE.PerspectiveCamera();
    cam.position.set(30, 60, -900); cam.updateMatrixWorld();
    def.update!(1, atmosphereFor(), cam);
    expect(MADRID_U.uWavePhi.value).toBeCloseTo(Math.atan2(30, 0), 3);
  });
});
