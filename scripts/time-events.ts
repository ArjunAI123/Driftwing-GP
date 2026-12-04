// Times every event with the AI at the wheel of the player's car (the best car the event
// allows), against the event's rivals on Normal, to set fair medal targets. No browser: the
// race and physics run in Node at the game's own fixed step.
//
//   npx tsx scripts/time-events.ts                 every event
//   npx tsx scripts/time-events.ts dawn-patrol     just these

import { EVENTS, EVENT_BY_ID } from '../src/game/events';
import { Race } from '../src/game/race';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { CARS, CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { AIDriver } from '../src/game/ai';
import { DT } from '../src/car/physics';

const ids = process.argv.slice(2);
const list = ids.length ? ids.map((i) => EVENT_BY_ID[i]).filter(Boolean) : EVENTS;
const tracks = new Map<string, Track>();
const s = (ms: number) => (ms / 1000).toFixed(1);

for (const def of list) {
  let track = tracks.get(def.route);
  if (!track) tracks.set(def.route, (track = new Track(ROUTES[def.route]())));
  const race = new Race(def, track);
  race.difficulty = 'normal';
  def.rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes)], defaultCarSetup(r.colour), r.colour, r.style, k);
  });
  const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
  const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#ffffff', null, def.rivals.length);
  race.autopilot = new AIDriver(player.car, track, { id: 'pilot', name: 'Pilot', skill: 1, aggression: 0.6, line: 1, consistency: 1 });
  player.car.holoSolid = false;
  player.car.driftEnabled = true;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let glides = 0, respawns = 0;
  const t0 = performance.now();
  for (let n = 0; n < 1200 / DT; n++) {
    race.step(idle);
    for (const e of race.events) {
      if (e.type === 'glideStart') glides++;
      if (e.type === 'respawn' && !player.finished) respawns++;
    }
    if (race.state === 'finished' && race.racers.every((r) => r.finished || !r.ai)) break;
    if (race.state === 'finished' && race.time > player.finishMs / 1000 + 60) break;
  }
  const wall = performance.now() - t0;
  const rivals = race.racers.filter((r) => r.ai).map((r) => `${r.name} ${r.finished ? s(r.finishMs) : 'dnf'}`).join(', ');
  const line = def.type === 'drift' ? `score ${Math.round(race.score)}` : `${s(player.finishMs)} s`;
  console.log(
    `${def.id.padEnd(18)} ${def.type.padEnd(10)} ${car.padEnd(10)} ${line.padEnd(12)} P${player.position} ` +
    `glides ${glides} respawns ${respawns} medal ${race.medal()} ${race.sunsetHit ? 'SUNSET HIT ' : ''}(${(wall / 1000).toFixed(1)} s)` +
    (rivals ? `\n${' '.repeat(19)}${rivals}` : ''),
  );
}
