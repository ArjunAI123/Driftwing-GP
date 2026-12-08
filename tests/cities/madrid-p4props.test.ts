// Madrid's furniture, lamps, crowds and tribunas (P4 props): every lamp post and bollard on CITY.md
// 8.2's rule, the 12 crowd groups and their 480 figures clear of both corridors, nothing dropped by
// the placer on either route, and the art's draws. (To be folded into madrid.test.ts's P4 block.)

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { Track } from '../../src/world/track';
import { ROUTES } from '../../src/cities/madrid/routes';
import { LM } from '../../src/cities/madrid/places';
import { CHECK_KINDS } from '../../src/cities/madrid/checks';
import { corridorDistance, glideDistance, itemClearance, SCENERY_CLEARANCE } from '../../src/world/sceneryLayout';
import { placeProps } from '../../src/world/propsLayout';
import { furnitureFixed, crowdGroups, figuresOf, POST_KINDS, CROWD_KINDS, FURNITURE_SIZES } from '../../src/cities/madrid/furniture';
import { buildProps, propInstances } from '../../src/cities/madrid/art/props';
import { fabricOccupied } from '../../src/cities/madrid/art/blocks/layout';

const tracks = ['madrid-paseo', 'madrid-anillo'].map((id) => new Track(ROUTES[id]()));
const fixed = furnitureFixed(tracks[0]);
const edge = (x: number, z: number) => Math.min(...tracks.map((t) => corridorDistance(t, x, z)));
const glide = (x: number, z: number) => Math.min(...tracks.map((t) => glideDistance(t, x, z)));

describe('P4 props: furniture, lamps, crowds and tribunas', () => {
  it('lays out every kind of Tier 1 furniture', () => {
    const count = (k: string) => fixed.filter((p) => p.kind === k).length;
    expect(count('lamp-baculo')).toBeGreaterThan(120);
    expect(count('lamp-villa')).toBeGreaterThan(80);
    expect(count('lamp-baliza')).toBeGreaterThan(30);
    expect(count('bollard')).toBeGreaterThan(40);
    expect(count('bench') + count('bin') + count('planter')).toBeGreaterThan(120);
    expect(count('kiosk')).toBe(12);
    expect(count('metro')).toBe(6);
    expect(count('shelter')).toBe(8);
    expect(count('pennant')).toBeGreaterThan(40);
    expect(count('tribuna')).toBe(9);
    for (const p of fixed) expect(FURNITURE_SIZES[p.kind], p.kind).toBeDefined();
    expect(count('church')).toBe(14);
  });

  it('stands every lamp post and bollard on CITY.md 8.2\'s rule (each one tested)', () => {
    const posts = fixed.filter((p) => POST_KINDS.has(p.kind));
    expect(posts.length).toBeGreaterThan(300);
    let ring = 0;
    for (const p of posts) {
      const d = edge(p.x, p.z);
      const where = `${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): ${d.toFixed(3)} m`;
      // never nearer either route's corridor than the edge + 4.6 m (14.2 m from either centre line)
      expect(d, where).toBeGreaterThanOrEqual(4.6);
      // a road's posts stand on that line; the plaza rings (the Diosa's island at r 28 and its
      // pavement at r 64, the globe at r 20) stand further out
      const rD = Math.hypot(p.x - LM.diosa.x, p.z - LM.diosa.z), rG = Math.hypot(p.x - LM.globo.x, p.z - LM.globo.z);
      const onRing = p.kind === 'lamp-villa' && (Math.abs(rD - 28) < 0.01 || Math.abs(rD - 64) < 0.01 || Math.abs(rG - 20) < 0.01);
      if (onRing) ring++;
      else expect(d, where).toBeLessThanOrEqual(4.7);
      // never within 12.6 m of a glide line (the placer's band needs 13.2 for a 0.1 m post)
      expect(glide(p.x, p.z), where).toBeGreaterThanOrEqual(12.6);
      // the Báculo's 0.6 m bracket keeps 4.0 m
      if (p.kind === 'lamp-baculo') expect(d - 0.6, where).toBeGreaterThanOrEqual(4.0 - 1e-9);
    }
    expect(ring).toBeGreaterThanOrEqual(16);
  });

  it('has 12 crowd groups and 480 figures, every one 4 m clear of both corridors but the Puente deck', () => {
    const groups = crowdGroups();
    expect(groups.length).toBe(12);
    expect(groups.reduce((n, g) => n + g.figures, 0)).toBe(480);
    let figures = 0;
    for (const g of groups) {
      const mine = g.props.flatMap((p) => figuresOf(p));
      expect(mine.length, g.name).toBe(g.figures);
      figures += mine.length;
      if (g.name === 'Puente deck') continue;
      for (const [x, z] of mine) expect(edge(x, z) - 0.35, `${g.name} (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeGreaterThanOrEqual(4);
    }
    expect(figures).toBe(480);
    const crowdProps = fixed.filter((p) => CROWD_KINDS.has(p.kind));
    expect(crowdProps.reduce((n, p) => n + figuresOf(p).length, 0)).toBe(480);
  });

  it('keeps every piece on both routes: nothing dropped by the placer, all 4 m from both corridors and glide bands', () => {
    for (const t of tracks) {
      const items = placeProps(t).filter((p) => !CHECK_KINDS.has(p.kind));
      expect(items.length, t.def.id).toBe(fixed.length);
      for (const p of items) {
        if (p.arch) continue;
        for (const u of tracks) expect(itemClearance(u, p), `${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) on ${u.def.id}`).toBeGreaterThanOrEqual(SCENERY_CLEARANCE);
      }
    }
  });

  it('draws everything instanced in eight draws, skipping the check-only kinds', () => {
    const items = placeProps(tracks[0]);
    const build = buildProps(items, true);
    const meshes = build.group.children as THREE.InstancedMesh[];
    expect(meshes.length).toBeLessThanOrEqual(8);
    let tris = 0;
    for (const m of meshes) {
      expect(m).toBeInstanceOf(THREE.InstancedMesh);
      tris += (m.geometry.getAttribute('position').count / 3) * m.count;
    }
    expect(tris).toBeLessThan(60000);
    const crowd = meshes.find((m) => m.name.endsWith('crowd'))!;
    const pennants = items.filter((p) => p.kind === 'pennant').length;
    expect(crowd.count).toBe(480 + pennants);
    // no check-only kind turns into instances
    expect(propInstances(items.filter((p) => CHECK_KINDS.has(p.kind) || p.kind === 'church')).length).toBe(0);
    build.dispose();
  });

  it('stands nothing inside the fabric\'s buildings', () => {
    for (const p of fixed) if (p.kind !== 'church') expect(fabricOccupied(p.x, p.z, p.kind === 'crowd-deck' ? 0 : FURNITURE_SIZES[p.kind].radius), `${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`).toBe(false);
  });

  it('letters nothing', () => {
    for (const f of ['src/cities/madrid/art/props.ts', 'src/cities/madrid/furniture.ts']) {
      const src = readFileSync(f, 'utf8');
      expect(src).not.toMatch(/fillText|strokeText/);
    }
  });
});
