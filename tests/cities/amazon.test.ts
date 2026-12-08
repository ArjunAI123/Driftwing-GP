// Sumaúma Falls (the Amazon): one describe block per build package (CITY.md 2.1). Each package
// edits only its own block, so merges touch separate hunks.

import { describe, it } from 'vitest';

// ---------------------------------------------------------------- P1

describe('P1 ground, routes and events', () => {
  it.todo('P1\'s checks');
});


// ---------------------------------------------------------------- P2

describe('P2 look core and giants', () => {
  it.todo('P2\'s checks');
});


// ---------------------------------------------------------------- P3

describe('P3 ruins, falls and flight dress', async () => {
  // P3's imports live inside its block, so the packages' merges touch separate hunks
  const { expect, it: test } = await import('vitest');
  const THREE = await import('three');
  const { Track, glideShape } = await import('../../src/world/track');
  type WingGate = import('../../src/world/track').WingGate;
  type Vehicle = import('../../src/car/physics').Vehicle;
  const { ROUTES } = await import('../../src/world/routes');
  const { CameraRig, gateLookWeight } = await import('../../src/game/camera');
  type CameraRig = import('../../src/game/camera').CameraRig;
  const it = test;

  // E8: the gate `look` turns the chase camera toward the falls during the Leap, and changes nothing elsewhere
  describe('E8 gate look', () => {
    const canopy = new Track(ROUTES['amazon-canopy']());
    const leap = canopy.gates[0];
    const plain: WingGate = { ...leap };
    delete (plain as { look?: unknown }).look;
    const fakeCar = (g: WingGate | null, x: number, y: number, z: number, idx: number) => {
      const h = Math.atan2(leap.target[0] - leap.start[0], leap.target[2] - leap.start[2]);
      return {
        speed: 40, vx: Math.sin(h) * 40, vz: Math.cos(h) * 40, heading: h, yawRate: 0, boost: 0,
        airborne: true, glideGate: g, index: idx, def: { length: 4.3 },
      } as unknown as Vehicle;
    };
    const fly = (g: WingGate | null, onFrame: (u: number, rig: CameraRig) => void) => {
      const rig = new CameraRig(16 / 9);
      const root = new THREE.Object3D();
      const dt = 1 / 60, steps = Math.round(leap.span / 40 / dt);
      root.position.set(leap.start[0], leap.start[1], leap.start[2]);
      rig.snap(fakeCar(g, 0, 0, 0, leap.launch), root);
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        root.position.set(
          leap.start[0] + (leap.target[0] - leap.start[0]) * u,
          leap.start[1] + (leap.target[1] - leap.start[1]) * u + leap.apex * glideShape(u),
          leap.start[2] + (leap.target[2] - leap.start[2]) * u,
        );
        root.updateMatrixWorld();
        rig.follow(dt, fakeCar(g, 0, 0, 0, leap.launch), root, canopy);
        onFrame(u, rig);
      }
    };
    const yawOf = (rig: CameraRig) => (rig as unknown as { yaw: number }).yaw;

    it('the Leap carries the look; no other gate in any city does', () => {
      expect(leap.look).toEqual({ yaw: -0.45, from: 0.05, to: 0.6 });
      for (const id of Object.keys(ROUTES)) {
        if (id === 'amazon-canopy') continue;
        for (const g of new Track(ROUTES[id]()).gates) expect(g.look, id).toBeUndefined();
      }
    });

    it('the weight is 0 before 0.05, full over about 0.22-0.43, 0 again from 0.6', () => {
      const w = (u: number) => {
        const x = leap.start[0] + (leap.target[0] - leap.start[0]) * u, z = leap.start[2] + (leap.target[2] - leap.start[2]) * u;
        return gateLookWeight(leap, 0.05, 0.6, x, z);
      };
      for (const u of [0, 0.02, 0.0499]) expect(w(u)).toBe(0);
      expect(w(0.05)).toBeLessThan(1e-12);
      for (let u = 0.22; u <= 0.43; u += 0.01) expect(w(u)).toBeGreaterThan(0.995);
      for (const u of [0.6001, 0.7, 1]) expect(w(u)).toBe(0);
    });

    it('the chase camera turns 0.45 rad left over the glide and back', () => {
      const base: number[] = [], with_: number[] = [], us: number[] = [];
      fly(plain, (u, rig) => { base.push(yawOf(rig)); us.push(u); });
      fly(leap, (u, rig) => { with_.push(yawOf(rig)); });
      // offset in this file's convention, + to the car's right (the rig's yaw grows to the left)
      const off = with_.map((y, i) => -(y - base[i]));
      let peak = 0;
      us.forEach((u, i) => {
        if (u < 0.05) expect(Math.abs(off[i])).toBeLessThan(1e-9);
        if (u >= 0.3 && u <= 0.43) expect(off[i]).toBeCloseTo(-0.45, 1);
        if (u >= 0.72) expect(Math.abs(off[i])).toBeLessThan(0.01);
        peak = Math.min(peak, off[i]);
      });
      expect(peak).toBeGreaterThan(-0.4501);
      expect(peak).toBeLessThan(-0.44);
    });

    it('without a look, follow() gives exactly the same camera, frame by frame', () => {
      const a: number[] = [], b: number[] = [];
      const out = (arr: number[]) => (_u: number, rig: CameraRig) => {
        const c = rig.camera;
        arr.push(c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, c.fov);
      };
      // a look that never applies takes the same path as no look at all
      fly(plain, out(a));
      fly({ ...leap, look: { yaw: -0.45, from: 2, to: 3 } }, out(b));
      expect(b).toEqual(a);
    });

    it('follow() and the weight allocate nothing', () => {
      const src = CameraRig.prototype.follow.toString() + gateLookWeight.toString();
      expect(src).not.toMatch(/\bnew\s|\{\s*\.\.\.|\[\s*\.\.\./);
    });
  });
});


// ---------------------------------------------------------------- P4

describe('P4 spans, deck and arches', () => {
  it.todo('P4\'s checks');
});


// ---------------------------------------------------------------- P5

describe('P5 river, people and creatures', () => {
  it.todo('P5\'s checks');
});


// ---------------------------------------------------------------- P6

describe('P6 nature', () => {
  it.todo('P6\'s checks');
});


// ---------------------------------------------------------------- P7

describe('P7 sky, water and life', () => {
  it.todo('P7\'s checks');
});


// ---------------------------------------------------------------- P8

describe('P8 assembly', () => {
  it.todo('P8\'s checks');
});
