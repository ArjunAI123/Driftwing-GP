import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildRoad, RAIL_END, type RoadBuild } from '../src/world/roadMesh';

// buildRoad paints a few canvas textures; a canvas that takes every call and draws nothing will do
const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
    : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

const roads: Record<string, { track: Track; road: RoadBuild }> = {};
beforeAll(() => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
  for (const id of Object.keys(ROUTES)) {
    const track = new Track(ROUTES[id]());
    roads[id] = { track, road: buildRoad(track) };
  }
});
afterAll(() => {
  for (const { road } of Object.values(roads)) road.dispose();
  vi.unstubAllGlobals();
});

describe('road mesh', () => {
  it('ends each rail at a run-off\'s far end as a real one does: bent down to the ground, flared out', () => {
    let checked = 0;
    for (const [id, { track, road }] of Object.entries(roads)) {
      if (track.closed || !track.def.runoff) continue;
      const kind = track.barrierAt(track.n - 1);
      if (kind !== 'guardrail' && kind !== 'wood') continue;
      let mesh: THREE.Mesh | undefined;
      road.group.traverse((o) => { if (o.name === 'barrier-' + kind) mesh = o as THREE.Mesh; });
      const pos = mesh!.geometry.getAttribute('position');
      const e = track.n - 1;
      let top = -Infinity, near = 0;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v), z = pos.getZ(v);
        // within half a metre of the road's last sample, on either side
        const along = (x - track.x[e]) * track.tx[e] + (z - track.z[e]) * track.tz[e];
        if (Math.abs(along) > 0.5) continue;
        const lat = Math.abs((x - track.x[e]) * track.rx[e] + (z - track.z[e]) * track.rz[e]);
        if (lat < track.halfW[e]) continue;
        near++;
        top = Math.max(top, pos.getY(v) - track.y[e]);
        expect(lat, id).toBeGreaterThan(track.wallOffset(e) + RAIL_END.flare * 0.9);
      }
      expect(near, id).toBeGreaterThan(0);
      // the rail's top ends a hand's width above the road, not at full height in mid-air
      expect(top, id).toBeLessThan(0.2);
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(1);
    // and every other kind of wall is left whole: no corner of any wall is out of place
    for (const [id, { road }] of Object.entries(roads)) {
      road.group.traverse((o) => {
        if (!o.name.startsWith('barrier-')) return;
        const pos = (o as THREE.Mesh).geometry.getAttribute('position');
        for (let v = 0; v < pos.count; v++) expect(Number.isFinite(pos.getX(v) + pos.getY(v) + pos.getZ(v)), `${id} ${o.name}`).toBe(true);
      });
    }
  });

  it('hangs each wing gate\'s arm across the road, from its pylon out over the kicker lane', () => {
    for (const [id, { track, road }] of Object.entries(roads)) {
      const steel: THREE.Mesh[] = [];
      road.group.traverse((o) => { if (o.name === 'gate-steel') steel.push(o as THREE.Mesh); });
      expect(steel.length, id).toBe(track.gates.length);
      steel.forEach((mesh, gi) => {
        const g = track.gates[gi], i = track.idx(g.kickFrom - 4);
        const pos = mesh.geometry.getAttribute('position');
        let near = Infinity, far = -Infinity, back = Infinity, ahead = -Infinity;
        // the pylon's 24 corners come first, then the arm's
        for (let v = 24; v < pos.count; v++) {
          const x = mesh.position.x + pos.getX(v) - track.x[i], z = mesh.position.z + pos.getZ(v) - track.z[i];
          const lat = (x * track.rx[i] + z * track.rz[i]) * g.side, along = x * track.tx[i] + z * track.tz[i];
          near = Math.min(near, lat);
          far = Math.max(far, lat);
          back = Math.min(back, along);
          ahead = Math.max(ahead, along);
        }
        const where = `${id} gate ${gi}`;
        expect(ahead - back, `${where}: along the road (m)`).toBeLessThan(1);
        expect(far, `${where}: reaches the pylon`).toBeGreaterThanOrEqual(track.wallOffset(i) + 1.4 - 0.1);
        expect(near, `${where}: reaches over the kicker lane`).toBeLessThanOrEqual(g.latIn);
      });
    }
  });

  it('runs a barrier on unbroken where it changes kind', () => {
    const ray = new THREE.Raycaster();
    let changes = 0;
    for (const [id, { track, road }] of Object.entries(roads)) {
      const walls = road.group.children.filter((o) => o.name.startsWith('barrier-'));
      for (let i = 1; i < track.n - 1; i++) {
        if (track.barrierAt(i) === track.barrierAt(i - 1) || track.barrierAt(i) === 'none' || track.barrierAt(i - 1) === 'none') continue;
        changes++;
        // look out from the road at rail height across every segment either side of the change
        for (const side of [1, -1] as const) for (let k = i - 3; k <= i + 2; k++) {
          if (track.inGap(k, side) || track.inGap(k + 1, side)) continue;
          const a = track.pointAt(k, 0), b = track.pointAt(k + 1, 0);
          const foot = (track.pointAt(k, track.wallOffset(k) * side).y + track.pointAt(k + 1, track.wallOffset(k + 1) * side).y) / 2;
          ray.set(new THREE.Vector3((a.x + b.x) / 2, foot + 0.6, (a.z + b.z) / 2),
            new THREE.Vector3(track.rx[k] * side, 0, track.rz[k] * side).normalize());
          ray.far = track.wallOffset(k) + 2;
          expect(ray.intersectObjects(walls).length, `${id}: side ${side} at ${(k + 0.5) * track.ds} m`).toBeGreaterThan(0);
        }
      }
    }
    // Thousand Gates' timber rails turn to stone at the great gate and on the causeway
    expect(changes).toBeGreaterThan(0);
  });
});
