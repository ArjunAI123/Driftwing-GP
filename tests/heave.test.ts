import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { Vehicle, DT, BOTTOM_OUT_VY_MAX } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';

// A car moved by something other than its own motion (Race.collideCars pushing two cars apart,
// a respawn, a rewind) must not read the jump in ground height as the ground rising under it:
// that used to throw cars hundreds of metres into the air after a push into a hillside.
const t = new Track(ROUTES.halvard());
const hold = { throttle: 0, brake: 0.3, steer: 0, handbrake: false, wing: false, analogSteer: false };

/** the steepest climb between the lines */
function steepest() {
  let best = t.startIndex;
  for (let i = t.startIndex; i <= t.finishIndex; i++) if (t.grade[i] > t.grade[best]) best = i;
  return best;
}

function settled(i: number) {
  const car = new Vehicle(CAR_BY_ID.albatross, t);
  car.placeOnRoad(i, 0, 0);
  for (let k = 0; k < 2 / DT; k++) car.step(hold);
  return car;
}

/** steps for 1.5 s after a disturbance: the largest upward speed, the longest time in the air and
 *  the most the body rose above where it rests */
function after(car: Vehicle, rest: number) {
  let vy = -Infinity, air = 0, longest = 0, rise = 0;
  for (let k = 0; k < 1.5 / DT; k++) {
    car.step(hold);
    vy = Math.max(vy, car.vy);
    air = car.airborne ? air + DT : 0;
    longest = Math.max(longest, air);
    rise = Math.max(rise, car.y - t.ground(car.x, car.z, car.index).y - rest);
  }
  return { vy, longest, rise };
}

describe('heave: only the car\'s own motion moves the ground under it', () => {
  it('a car pushed 2.5 m up a 12 % slope (0.3 m higher ground) only hops on its springs', () => {
    const i = steepest();
    expect(t.grade[i]).toBeGreaterThan(0.11);
    const car = settled(i);
    const rest = car.y - t.ground(car.x, car.z, car.index).y;
    // a push along the road, as collideCars separates two cars in one step
    car.x += Math.sin(car.heading) * 2.5;
    car.z += Math.cos(car.heading) * 2.5;
    car.movedBy();
    const r = after(car, rest);
    expect(r.vy, 'upward speed (m/s)').toBeLessThanOrEqual(BOTTOM_OUT_VY_MAX);
    expect(r.vy).toBeLessThan(3);
    expect(r.longest, 'time in the air (s)').toBeLessThanOrEqual(0.2);
    expect(r.rise, 'rise above its rest height (m)').toBeLessThan(0.2);
  });
});
