import { describe, it, expect } from 'vitest';
import { CAR_BY_ID } from '../src/car/carDefs';
import { Race } from '../src/game/race';
import { EVENT_BY_ID, FIRST_EVENT } from '../src/game/events';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import type { DriveInput } from '../src/core/input';

function setup() {
  const ev = EVENT_BY_ID[FIRST_EVENT];
  const track = new Track(ROUTES[ev.route]());
  const race = new Race(ev, track);
  race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 0);
  race.state = 'racing';
  race.countdown = 0;
  race.player.car.frozen = false;
  race.player.car.placeOnRoad(track.startIndex + 5, 0, 34);
  return race;
}
const inp = (handbrake: boolean, steer = 1): DriveInput => ({ throttle: 1, brake: 0, steer, handbrake, wing: false, nitro: false, analogSteer: false });

describe('hold-to-drift (player)', () => {
  it('the drift ends the moment the drift button is released', () => {
    const race = setup();
    let drifted = false;
    for (let i = 0; i < 45; i++) { race.step(inp(true)); drifted ||= race.player.car.drifting; }
    expect(drifted).toBe(true);
    race.step(inp(false, 0.45));
    expect(race.player.car.drifting).toBe(false);
    // and full throttle with no button never starts a new one
    for (let i = 0; i < 120; i++) { race.step(inp(false, 0.45)); expect(race.player.car.drifting).toBe(false); }
  });

  it('a wall hit ends the drift and blocks a new one until the button is pressed again', () => {
    const race = setup();
    const car = race.player.car;
    for (let i = 0; i < 45 && !car.drifting; i++) race.step(inp(true));
    expect(car.drifting).toBe(true);
    // slam it sideways into the barrier while still holding the button
    let hit = false;
    for (let i = 0; i < 600 && !hit; i++) {
      car.vx += Math.cos(car.heading) * 2; car.vz -= Math.sin(car.heading) * 2;
      race.step(inp(true));
      hit = car.events.impact > 1.5 || car.events.scrape > 3;
    }
    expect(hit).toBe(true);
    for (let i = 0; i < 240; i++) { race.step(inp(true)); expect(car.drifting).toBe(false); }
  });
});
