// Dev tool: the first career events with their real rivals, the autopilot standing in for the
// player (no wing gates, like a newcomer). Prints each rival's finish against the player's.
// npx tsx scripts/rival-sim.ts [difficulty] [playerSkill]
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { CAR_BY_ID } from '../src/car/carDefs';
import { Race } from '../src/game/race';
import { EVENTS } from '../src/game/events';
import { AIDriver, PILOT } from '../src/game/ai';
import { RIVAL_BY_ID, rivalCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';

const difficulty = (process.argv[2] ?? 'normal') as 'easy' | 'normal' | 'hard';
const skill = Number(process.argv[3] ?? PILOT.skill);
const carId = process.argv[4] ?? 'albatross';
for (const def of EVENTS.filter((e) => e.rivals.length).slice(0, 4)) {
  const track = new Track(ROUTES[def.route]());
  const race = new Race(def, track);
  race.difficulty = difficulty;
  def.rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[carId].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
  });
  race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, def.rivals.length);
  const pilot = new AIDriver(race.player.car, track, { ...PILOT, skill });
  pilot.useGates = false;
  race.player.car.holoSolid = false;
  race.autopilot = pilot;
  race.state = 'racing'; race.countdown = 0;
  for (const r of race.racers) r.car.frozen = false;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  while (race.racers.some((r) => !r.finished) && race.time < 900) race.step(noInput);
  const you = race.player.finishMs / 1000;
  console.log(`${def.name} (pace ${def.pace ?? 1}, ${difficulty}): you P${race.player.position} ${you.toFixed(1)} s`);
  for (const r of [...race.racers].sort((a, b) => a.position - b.position)) if (r !== race.player)
    console.log(`  P${r.position} ${r.name.padEnd(8)} ${r.finished ? ((r.finishMs / 1000 - you >= 0 ? '+' : '') + (r.finishMs / 1000 - you).toFixed(1) + ' s') : 'dnf'}`);
}
