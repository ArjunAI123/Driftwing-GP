// Madrid's building fabric (P4 fabric): about 3,000 buildings and 14 churches, every footprint held
// to CITY.md 8.1's rules against both routes, and the instanced meshes' draws and LOD.
// (To be folded into madrid.test.ts's P4 block.)

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { corridorDistance, glideDistance } from '../../src/world/sceneryLayout';
import { rampFlightZones } from '../../src/world/placements';
import { LM } from '../../src/cities/madrid/places';
import { land } from '../../src/cities/madrid/land';
import {
  fabricLayout, fabricTracks, fabricOccupied, perimeter, rectGap, landmarkRect, landmarkGap, pointGap, ROOF, type Rect,
} from '../../src/cities/madrid/art/blocks/layout';
import { buildingGeometry, farGeometry, M_FABRIC, M_FABRIC_DEPTH } from '../../src/cities/madrid/art/blocks/mesh';
import { fabric } from '../../src/cities/madrid/art/blocks';
import { PRESETS } from '../../src/render/quality';
import { atmosphereFor } from './madrid-p2core.helpers';

const tracks = fabricTracks();
const L = fabricLayout();
const LANDMARK_RECTS = Object.entries(LM).map(([k, p]) => ({ k, r: landmarkRect(p) }));

/** Every footprint the fabric draws: buildings, their turrets (as squares round the disc) and churches. */
function footprints() {
  const out: { name: string; r: Rect; top: number }[] = [];
  L.buildings.forEach((b, i) => {
    out.push({ name: `${b.family} ${i} (${b.x.toFixed(0)}, ${b.z.toFixed(0)})`, r: b, top: b.top });
    if (b.turret) out.push({ name: `turret ${i}`, r: { x: b.turret.x, z: b.turret.z, hw: b.turret.r, hd: b.turret.r, yaw: 0 }, top: b.turret.top });
  });
  L.churches.forEach((c, i) => out.push({ name: `church ${i}`, r: c, top: c.top }));
  return out;
}

describe('P4 fabric', () => {
  it('lays out about 3,000 buildings in five families and 14 churches 300-600 m apart', () => {
    expect(L.buildings.length).toBeGreaterThan(2700);
    expect(L.buildings.length).toBeLessThan(3300);
    const fam = new Set(L.buildings.map((b) => b.family));
    expect([...fam].sort()).toEqual(['ensanche', 'office', 'old', 'shed', 'slab']);
    expect(L.buildings.filter((b) => b.roof === ROOF.MANSARD).length).toBeGreaterThan(600);
    expect(L.buildings.filter((b) => b.turret).length).toBeGreaterThan(15);
    expect(L.churches).toHaveLength(14);
    for (const c of L.churches) {
      const d = Math.min(...L.churches.filter((o) => o !== c).map((o) => Math.hypot(o.x - c.x, o.z - c.z)));
      expect(d).toBeGreaterThanOrEqual(300);
      expect(d).toBeLessThanOrEqual(600);
      expect(c.top).toBeGreaterThan(46);
    }
    // the same layout whichever route asks first
    expect(fabricLayout(tracks[1])).toBe(L);
    expect(fabricOccupied(L.churches[0].x, L.churches[0].z)).toBe(true);
  });

  it('keeps every footprint 4 m from both corridors, 28.6 m from both gate lines and 20 m from the flight zones', () => {
    const zones = tracks.map((t) => {
      const pts: [number, number][] = [];
      for (const z of rampFlightZones(t.def)) for (let s = z.from; s <= z.to; s += t.ds) {
        const i = t.idx(Math.round(s / t.ds));
        pts.push([t.x[i], t.z[i]]);
      }
      return pts;
    });
    let worstRoad = Infinity, worstGlide = Infinity;
    for (const f of footprints()) {
      const pts = perimeter(f.r, 2);
      for (const [ti, t] of tracks.entries()) {
        for (const [x, z] of pts) {
          const road = corridorDistance(t, x, z), glide = glideDistance(t, x, z);
          worstRoad = Math.min(worstRoad, road);
          worstGlide = Math.min(worstGlide, glide);
          if (road < 4) expect.fail(`${f.name} ${road.toFixed(2)} m from ${t.def.id}'s corridor`);
          if (glide < 28.6) expect.fail(`${f.name} ${glide.toFixed(2)} m from ${t.def.id}'s gate line`);
        }
        if (f.top > 10) for (const [x, z] of zones[ti]) {
          if (Math.hypot(x - f.r.x, z - f.r.z) > 60) continue;
          const gap = pointGap(f.r, x, z) - 9.6;
          if (gap < 20) expect.fail(`${f.name} ${gap.toFixed(2)} m from ${t.def.id}'s flight zone`);
        }
      }
    }
    expect(worstRoad).toBeGreaterThanOrEqual(4);
    expect(worstGlide).toBeGreaterThanOrEqual(28.6);
  });

  it('builds nothing on water or in a landmark, and nothing over 26 m within 120 m of one', () => {
    for (const f of footprints()) {
      for (const [x, z] of perimeter(f.r, 3)) {
        if (land.height(x, z) < 0 || land.waterAt(x, z) !== null) expect.fail(`${f.name} on water at (${x.toFixed(0)}, ${z.toFixed(0)})`);
      }
      for (const l of LANDMARK_RECTS) {
        const gap = rectGap(l.r, f.r);
        if (gap <= 0) expect.fail(`${f.name} inside ${l.k}`);
        if (gap < 120 && f.top > 26) expect.fail(`${f.name} ${f.top.toFixed(1)} m tall ${gap.toFixed(0)} m from ${l.k}`);
      }
    }
    // the churches (48 m) stand clear of every landmark's 120 m
    for (const c of L.churches) expect(landmarkGap(c)).toBeGreaterThanOrEqual(120);
    // and the buildings don't overlap each other
    const all = footprints().filter((f) => !f.name.startsWith('turret'));
    const cell = new Map<string, typeof all>();
    for (const f of all) {
      const k = `${Math.floor(f.r.x / 100)},${Math.floor(f.r.z / 100)}`;
      (cell.get(k) ?? cell.set(k, []).get(k)!).push(f);
    }
    let overlaps = 0;
    for (const f of all) {
      const cx = Math.floor(f.r.x / 100), cz = Math.floor(f.r.z / 100);
      for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
        for (const o of cell.get(`${a},${b}`) ?? []) {
          if (o === f || Math.hypot(o.r.x - f.r.x, o.r.z - f.r.z) > 80) continue;
          // neighbours in a block touch; overlapping by more than a hand's width is a bug
          const c0 = Math.cos(f.r.yaw), s0 = Math.sin(f.r.yaw);
          const dx = o.r.x - f.r.x, dz = o.r.z - f.r.z;
          const lx = Math.abs(dx * c0 - dz * s0), lz = Math.abs(dx * s0 + dz * c0);
          if (rectGap(o.r, f.r) === 0 && lx < f.r.hw - 0.5 && lz < f.r.hd - 0.5) overlaps++;
        }
      }
    }
    expect(overlaps).toBe(0);
  });

  it('draws every building from one template with three roofs', () => {
    const g = buildingGeometry(), far = farGeometry();
    expect(g.getAttribute('position').count / 3).toBe(50);
    expect(far.getAttribute('position').count / 3).toBe(10);
    for (const a of ['position', 'normal', 'color', 'aCell', 'aTile', 'aFrac', 'aInfo']) {
      expect(g.getAttribute(a), a).toBeTruthy();
    }
    // triangles drawn per roof variant (the rest collapse)
    const info = g.getAttribute('aInfo');
    const drawn = (v: number) => {
      let n = 0;
      for (let i = 0; i < info.count; i += 3) if (info.getY(i) < -0.5 || info.getY(i) === v) n++;
      return n;
    };
    expect([drawn(0), drawn(1), drawn(2)]).toEqual([34, 30, 34]);
  });

  it('patches the city material and the shadow pass to place the instances', () => {
    const sh = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    } as unknown as THREE.WebGLProgramParametersWithUniforms;
    M_FABRIC.onBeforeCompile(sh, null as unknown as THREE.WebGLRenderer);
    expect(sh.vertexShader).toContain('transformed = position + aFrac * iSize.xyz;');
    // WebGL's 16 attribute slots: three's position, normal, uv, color and instanceMatrix (4), plus what the body declares
    const declared = [...sh.vertexShader.matchAll(/^\s*attribute\s+(\w+)\s+(\w+);/gm)].map((m) => m[2]);
    expect(declared.sort()).toEqual(['aCell', 'aFrac', 'aInfo', 'aTile', 'iSize', 'iStyle']);
    const slots = 4 + 4 + declared.length;
    expect(slots).toBeLessThanOrEqual(16);
    expect(sh.vertexShader.indexOf('vCell = vec4(fCol')).toBeLessThan(sh.vertexShader.indexOf('#include <project_vertex>'));
    expect(sh.vertexShader.indexOf('vUvM = uv;')).toBeLessThan(sh.vertexShader.indexOf('vUvM = abs(fN.y)'));
    expect(sh.uniforms.uAtlasA).toBeTruthy();
    const dh = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader } as unknown as THREE.WebGLProgramParametersWithUniforms;
    M_FABRIC_DEPTH.onBeforeCompile(dh, null as unknown as THREE.WebGLRenderer);
    expect(dh.vertexShader).toContain('transformed = position + aFrac * iSize.xyz;');
  });

  it('draws one instanced mesh per tile, near or far by distance, shadows from the shells', () => {
    const x = fabric(tracks[0], { shadows: true, preset: PRESETS.medium, renderer: null });
    expect(x).toHaveLength(1);
    const kids = x[0].object.children;
    const near = kids.filter((c) => c.name.endsWith('-near')) as THREE.InstancedMesh[];
    const far = kids.filter((c) => c.name.endsWith('-far')) as THREE.InstancedMesh[];
    const shadow = kids.filter((c) => c.name.endsWith('-shadow')) as THREE.InstancedMesh[];
    const churches = kids.find((c) => c.name === 'madrid-fabric-churches') as THREE.Mesh;
    expect(near.length).toBe(far.length);
    expect(near.length).toBeLessThanOrEqual(16);
    expect(near.reduce((s, m) => s + m.count, 0)).toBe(L.buildings.length);
    for (const m of shadow) {
      expect(m.layers.mask).toBe(1 << 7);
      expect(m.castShadow).toBe(true);
      expect(m.customDepthMaterial).toBe(M_FABRIC_DEPTH);
    }
    // churches and turrets: one merged mesh, about 200 triangles a church
    const tris = churches.geometry.getAttribute('position').count / 3;
    expect(tris).toBeGreaterThan(14 * 150);
    expect(tris).toBeLessThan(14 * 300 + 40 * 40);
    const cam = new THREE.PerspectiveCamera();
    const at = (px: number, pz: number) => { cam.position.set(px, 60, pz); cam.updateMatrixWorld(); x[0].update!(0, atmosphereFor(), cam); };
    // on the Gran Paseo: the tiles round the camera near, the rest far; never both
    at(0, -400);
    const shown = near.filter((m) => m.visible).length;
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(near.length);
    near.forEach((m, i) => expect(m.visible).toBe(!far[i].visible));
    // far away everything is a shell
    at(0, -6000);
    expect(near.some((m) => m.visible)).toBe(false);
    x[0].setShadows!(false);
    expect(shadow.every((m) => !m.visible)).toBe(true);
    expect(churches.castShadow).toBe(false);
    x[0].dispose();
  });
});
