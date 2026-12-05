import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildRoad, type RoadBuild } from '../src/world/roadMesh';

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
});
