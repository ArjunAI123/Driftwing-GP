// Madrid's horizon ring and effects (P4 sky): the ring's size, draw and colours (CITY.md 10.3),
// the jets and night billboards (10.6), kept out of every collision list and off the roads.
// (To be folded into madrid.test.ts's P4 block.)

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { horizon, ringGeometry, ringCrest, ringTone, paintStrip, sierraMask, RING_QUADS, RING_FAR } from '../../src/cities/madrid/art/horizon';
import { fx, jetList, jetGeometry, glowList, JET_TRIS, LAMP_HEADS } from '../../src/cities/madrid/art/fx';
import { ROUTES } from '../../src/cities/madrid/routes';
import { land } from '../../src/cities/madrid/land';
import { checkProps, CHECK_KINDS } from '../../src/cities/madrid/checks';
import { furnitureFixed, furnitureWants } from '../../src/cities/madrid/furniture';
import { RING_CREST, SKY_KEYS, GOLDEN_YAW } from '../../src/cities/madrid/sky';
import { Track } from '../../src/world/track';
import { createAtmosphere, evaluate, cityKeys } from '../../src/render/tod';
import { PRESETS } from '../../src/render/quality';
import type { CityExtra } from '../../src/cities/artTypes';

const tracks = Object.values(ROUTES).map((r) => new Track(r()));
const calm = { t: 0, wet: 0, rain: 0, cloud: 0, fog: 0 };
const keys = cityKeys(SKY_KEYS);

function drawn(extras: CityExtra[]) {
  let draws = 0, tris = 0;
  for (const x of extras) x.object.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    draws++;
    const g = m.geometry as THREE.InstancedBufferGeometry;
    const t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    tris += t * (g.isInstancedBufferGeometry ? g.instanceCount : 1);
  });
  return { draws, tris };
}

/** Lateral distance from (x, z) to a route's corridor edge (negative inside it). */
function corridorGap(t: Track, x: number, z: number) {
  const i = t.nearestGlobal(x, z);
  const p = t.project(x, z, i);
  return Math.abs(p.lat) - (t.halfW[i] + t.shoulder);
}

describe('P4 horizon ring and effects', () => {
  it('builds the ring as 128 quads, 256 triangles, one draw on every preset', () => {
    const g = ringGeometry();
    expect(RING_QUADS).toBe(128);
    expect(g.index!.count / 3).toBe(256);
    for (const p of Object.values(PRESETS)) {
      const ex = horizon(tracks[1], { shadows: false, preset: p, renderer: null });
      expect(drawn(ex)).toEqual({ draws: 1, tris: 256 });
      const m = ex[0].object as THREE.Mesh;
      const mat = m.material as THREE.ShaderMaterial;
      expect(m.renderOrder).toBe(-8);
      expect(mat.depthTest).toBe(true);
      expect(mat.depthWrite).toBe(false);
      expect(mat.fog).toBe(false);
      ex.forEach((x) => x.dispose());
    }
  });

  it('puts each top at crest + 2.5 deg (at least) and the foot at -3 deg, round the camera at 0.94 far', () => {
    const g = ringGeometry();
    const pos = g.attributes.position;
    for (let j = 0; j <= RING_QUADS; j++) {
      const b = (j / RING_QUADS) * 360;
      const foot = Math.atan(pos.getY(j * 2)) * 180 / Math.PI, top = Math.atan(pos.getY(j * 2 + 1)) * 180 / Math.PI;
      expect(foot).toBeCloseTo(-3, 5);
      expect(top).toBeGreaterThanOrEqual(ringCrest(b) + RING_CREST.over - 1e-3);
      // no higher than the highest crest over the column's two quads
      let span = -90;
      for (let q = b - 360 / RING_QUADS; q <= b + 360 / RING_QUADS; q += 0.25) span = Math.max(span, ringCrest(q));
      expect(top).toBeLessThanOrEqual(span + RING_CREST.over + 1e-3);
      expect(Math.hypot(pos.getX(j * 2), pos.getZ(j * 2))).toBeCloseTo(1, 6);
    }
    const ex = horizon(tracks[1], { shadows: false, preset: PRESETS.medium, renderer: null });
    const cam = new THREE.PerspectiveCamera(60, 1.6, 0.5, 3600);
    cam.position.set(-280, 60, -1200);
    cam.updateMatrixWorld();
    const atm = evaluate(createAtmosphere(), 17.9, calm, GOLDEN_YAW, 0.2, keys);
    ex[0].update!(0, atm, cam);
    expect(ex[0].object.position.toArray()).toEqual([-280, 60, -1200]);
    expect(ex[0].object.scale.x).toBeCloseTo(RING_FAR * 3600, 6);
  });

  it('follows the crest table, with the Sierra at 5.5-9 deg from bearing 299 to 34', () => {
    expect(ringCrest(90)).toBeGreaterThan(1.2);
    expect(ringCrest(90)).toBeLessThan(2.2);
    expect(ringCrest(200)).toBeCloseTo(1.6, 0);
    expect(ringCrest(180)).toBeLessThan(1.2);
    expect(ringCrest(270)).toBeGreaterThan(1.5);
    expect(ringCrest(270)).toBeLessThan(3);
    let lo = 99, hi = -99;
    for (let b = 309; b <= 384; b += 0.5) { lo = Math.min(lo, ringCrest(b)); hi = Math.max(hi, ringCrest(b)); }
    expect(lo).toBeGreaterThanOrEqual(5.5 - 1e-9);
    expect(hi).toBeLessThanOrEqual(9 + 1e-9);
    expect(hi).toBeGreaterThan(8.3);
    expect(sierraMask(120)).toBe(0);
    expect(sierraMask(346)).toBe(1);
  });

  it('paints the strip: land under the crest, snow on the Sierra top only, nothing above', () => {
    const w = 512, h = 128;
    const d = paintStrip(w, h);
    const at = (b: number, r: number) => ((r * w + Math.floor((b / 360) * w)) * 4);
    expect(d[at(90, 2) + 3]).toBe(255); // land at the foot
    expect(d[at(90, h - 2) + 3]).toBe(0); // sky above
    let snowN = 0, snowS = 0;
    for (let r = 0; r < h; r++) { snowN += d[at(346, r)]; snowS += d[at(180, r)]; }
    expect(snowN).toBeGreaterThan(0);
    expect(snowS).toBe(0);
  });

  it('colours the ring per 10.3: #8a8070 at 0.25 by day, #4a3e5e at 0.35 at dusk, #141428 at 0.35 at night', () => {
    const c = new THREE.Color();
    const sunY = (h: number) => evaluate(createAtmosphere(), h, calm, GOLDEN_YAW, 0.2, keys).sunDir.y;
    expect(ringTone(sunY(12.5), c)).toBeCloseTo(0.25, 6);
    expect(c.getHexString()).toBe('8a8070');
    expect(ringTone(sunY(17.9), c)).toBeCloseTo(0.25, 6);
    expect(c.getHexString()).toBe('8a8070');
    expect(ringTone(Math.sin(-2 * Math.PI / 180), c)).toBeCloseTo(0.35, 6);
    expect(c.getHexString()).toBe('4a3e5e');
    expect(ringTone(sunY(22), c)).toBeCloseTo(0.35, 6);
    expect(c.getHexString()).toBe('141428');
  });

  it('builds about 155 jets of 48 triangles in one draw, fewer on Low, and the billboards in one', () => {
    const all = jetList((x, z) => land.height(x, z), false);
    expect(JET_TRIS).toBe(48);
    expect(all.length).toBe(155);
    expect(jetGeometry(all).index!.count / 3).toBe(155 * 48);
    const counts = (s: string) => all.filter((j) => j.site === s).length;
    expect([counts('curtain'), counts('beach'), counts('diosa'), counts('jinetes'), counts('glorieta'), counts('columna')]).toEqual([40, 84, 9, 6, 12, 4]);
    expect(jetList((x, z) => land.height(x, z), true).length).toBe(139);
    for (const p of Object.values(PRESETS)) {
      const ex = fx(tracks[0], { shadows: false, preset: p, renderer: null });
      const meshes: THREE.Mesh[] = [];
      ex.forEach((x) => x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); }));
      expect(meshes.length).toBe(2); // jets 1 + night billboards 1
      expect(ex.every((x) => !x.bands || x.bands.length === 0)).toBe(true);
      ex.forEach((x) => x.dispose());
    }
  });

  it('keeps the jets out of every collision list and off both roads', () => {
    const kinds = new Set<string>();
    for (const t of tracks) {
      for (const f of [...checkProps(), ...furnitureFixed(t)]) kinds.add(f.kind);
      for (const w of furnitureWants(t)) kinds.add(w.kind);
    }
    for (const k of kinds) expect(k).not.toMatch(/jet|fountain|surtidor/);
    for (const k of CHECK_KINDS) expect(k).not.toMatch(/jet|fountain|surtidor/);
    const jets = jetList((x, z) => land.height(x, z), false);
    for (const t of tracks) for (const j of jets) {
      // nozzle and landing at least 2 m beyond the corridor edge (the curtain stands beside the promenade)
      const gap = Math.min(corridorGap(t, j.x, j.z), corridorGap(t, j.x + j.dx * j.reach, j.z + j.dz * j.reach));
      const i = t.nearestGlobal(j.x, j.z);
      const near = Math.hypot(t.x[i] - j.x, t.z[i] - j.z);
      // the Columna's fountains stand on the lid, 8 m over the sprint's underpass
      if (near < 60 && j.y - t.y[i] < 5) expect(gap, `${j.site} at ${j.x.toFixed(0)}, ${j.z.toFixed(0)} on ${t.def.id}`).toBeGreaterThan(2);
    }
  });

  it('lights lamps, beacons and the Puente globes only at night, without allocating per frame', () => {
    const lamps = [
      { kind: 'lamp-villa', x: 0, z: 0, y: 44, rot: 0 }, { kind: 'lamp-baculo', x: 10, z: 0, y: 44, rot: Math.PI / 2 },
      { kind: 'lamp-baliza', x: 20, z: 0, y: 7, rot: 0 }, { kind: 'bench', x: 30, z: 0, rot: 0 },
    ];
    const g = glowList(lamps, () => 0);
    const lampGlows = g.filter((x) => x.colour !== '#ff2a1a' && x.colour !== '#e6ecff');
    expect(lampGlows.length).toBe(LAMP_HEADS['lamp-villa'].n + 1 + 1);
    expect(g.filter((x) => x.colour === '#e6ecff').length).toBe(18);
    expect(g.filter((x) => x.flash).length).toBe(8);
    const baculo = lampGlows[3];
    expect(baculo.x).toBeCloseTo(10.6, 6);
    expect(baculo.y).toBeCloseTo(44 + 8.8, 6);

    const ex = [...fx(tracks[1], { shadows: false, preset: PRESETS.medium, renderer: null }),
      ...horizon(tracks[1], { shadows: false, preset: PRESETS.medium, renderer: null })];
    const glows = ex[1].object;
    const cam = new THREE.PerspectiveCamera(60, 1.6, 0.5, 3600);
    cam.updateMatrixWorld();
    const day = evaluate(createAtmosphere(), 12.5, calm, GOLDEN_YAW, 0.2, keys);
    const night = evaluate(createAtmosphere(), 22, calm, -1.8, 0.2, keys);
    ex.forEach((x) => x.update!(1, day, cam));
    expect(glows.visible).toBe(false);
    ex.forEach((x) => x.update!(2, night, cam));
    expect(glows.visible).toBe(true);
    // the uniform objects stay the same ones frame after frame
    const before = ex.map((x) => Object.values(((x.object as THREE.Mesh).material as THREE.ShaderMaterial).uniforms).map((u) => u.value));
    for (let k = 0; k < 50; k++) ex.forEach((x) => x.update!(3 + k * 0.016, k % 2 ? day : night, cam));
    const after = ex.map((x) => Object.values(((x.object as THREE.Mesh).material as THREE.ShaderMaterial).uniforms).map((u) => u.value));
    after.forEach((vals, i) => vals.forEach((v, k) => { if (typeof v === 'object') expect(v).toBe(before[i][k]); }));
    ex.forEach((x) => x.dispose());
  });
});
