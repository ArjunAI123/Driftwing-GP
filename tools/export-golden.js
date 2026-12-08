// Dumps reference numbers from the web CORE for the Swift port's golden tests.
// Usage: python3 build.py && node tools/export-golden.js > ios/Packages/ApexKit/Tests/ApexCoreTests/Fixtures/golden.json
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const ctx = { console, Math, Date, JSON, Object, Array, Float32Array, Float64Array, Uint8Array, Error, isFinite, parseInt };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'dist/core-bundle.js'), 'utf8'), ctx, { filename: 'core-bundle.js' });
const C = vm.runInContext('CORE', ctx);

// every course the Swift port has: the two practice courses and the web game's current set
const IDS = ['practice-straight', 'practice-circle', 'red-rock-2', 'jade-ruins-2', 'meridian-boulevard-2',
  'backyard-grand-prix', 'gus-loop', 'arcade-overload', 'ocean-floor-drive', 'overclock', 'midnight-matinee-2', 'quarry-hollow-2',
  'cascade-caverns-2', 'lava-gorge-2', 'starfall-ridge-2', 'sky-bazaar', 'orbit-station', 'neon-helix-2', 'prism-ribbon-2'];
const CARS = { formula: { spd: 6, acc: 6, hnd: 6, drf: 6 }, wedge: { spd: 8, acc: 5, hnd: 6, drf: 5 }, mouse: { spd: 5, acc: 8, hnd: 6, drf: 5 }, duck: { spd: 4, acc: 6, hnd: 6, drf: 8 },
  cheese: { spd: 5, acc: 6, hnd: 7, drf: 6 }, hotdog: { spd: 7, acc: 4, hnd: 5, drf: 8 }, vortex: { spd: 7, acc: 6, hnd: 5, drf: 6 } /* web id: lambo */,
  toaster: { spd: 7, acc: 7, hnd: 4, drf: 6 }, chicken: { spd: 7, acc: 6, hnd: 6, drf: 5 } };
const find = id => C.TRACKS.find(t => t.id === id) || C.PRACTICE.find(t => t.id === id);
const r6 = x => Math.round(x * 1e6) / 1e6;

function botLap(T, st) {
  const c = C.newCar(T), inp = {}, ev = {}; let s = 0; c.started = true; if (st) c.st = st;
  const done = () => c.lap >= 1 || (T.sprintEnd && c.nextCp >= T.cps.length);
  while (!done() && s < 120 * 240) { C.bot(T, c, inp); C.step(T, c, inp); c.events.forEach(e => { ev[e] = (ev[e] || 0) + 1; }); c.events.length = 0; s++; }
  return { time: done() ? c.time : null, steps: s, splits: c.splits.map(r6), respawns: c.respawns, events: ev };
}

// a fixed input script: launch, weave, a drift, a brake; the same function is written in Swift
function script(k) {
  const t = k / 120;
  return {
    thr: t < 9 || t > 11 ? 1 : 0,
    brk: t >= 9 && t <= 11 ? 1 : 0,
    steer: t < 3 ? 0 : Math.round(Math.sin(t * 0.9) * 100) / 100,
    hb: t > 14 && t < 17,
    rate: 7
  };
}
function trace(T, st) {
  const c = C.newCar(T); c.started = true; if (st) c.st = st;
  const out = [];
  for (let k = 0; k < 120 * 30; k++) {
    C.step(T, c, script(k)); c.events.length = 0;
    if (k % 60 === 59) out.push([c.x, c.y, c.z, c.vx, c.vy, c.vz, c.idx, c.lap, c.nextCp, c.boostT, c.driftTier || 0, c.gliding ? 1 : 0].map(r6));
  }
  return out;
}

// hazard courses: drive off the edge on purpose (full lock), so the car sinks and comes back
function hazardTrace(T, st) {
  const c = C.newCar(T); c.started = true; if (st) c.st = st;
  const out = [], ev = {};
  for (let k = 0; k < 120 * 25; k++) {
    const t = k / 120;
    C.step(T, c, { thr: 1, brk: 0, steer: t > 2 ? (Math.floor(t / 4) % 2 ? -1 : 1) : 0, hb: false, rate: 7 });
    c.events.forEach(e => { ev[e] = (ev[e] || 0) + 1; }); c.events.length = 0;
    if (k % 60 === 59) out.push([c.x, c.y, c.z, c.idx, c.sinkT, c.respawns, c.lastRoad, c.time].map(r6));
  }
  return { rows: out, events: ev };
}

const out = { generated: 'tools/export-golden.js', physicsVersion: C.PHYSICS_VERSION, carStats: {}, tracks: {} };
Object.keys(CARS).forEach(k => { const s = C.carStats(CARS[k]); out.carStats[k] = { spd: s.spd, acc: s.acc, hnd: s.hnd, hgrip: s.hgrip, drf: s.drf }; });
IDS.forEach(id => {
  const d = find(id), T = C.buildTrack(d), N = T.N, samples = [];
  for (let i = 0; i < N; i += 37) samples.push([i, T.px[i], T.py[i], T.pz[i], T.tx[i], T.ty[i], T.tz[i], T.ux[i], T.uy[i], T.uz[i], T.rx[i], T.ry[i], T.rz[i], T.bank[i], T.kc[i], T.flag[i]]);
  let flagSum = 0; for (let i = 0; i < N; i++) flagSum += T.flag[i] * ((i % 7) + 1);
  out.tracks[id] = {
    pts: d.pts, N, L: T.L, ds: T.ds, cps: T.cps, groundY: T.groundY, minY: T.minY, maxY: T.maxY, sprintEnd: T.sprintEnd == null ? null : T.sprintEnd,
    rings: T.rings.map(r => [r.i, r.x, r.y, r.z]), zones: T.zones || {}, flagSum, samples,
    hazard: T.hazard ? { y: T.hazard.y, kind: T.hazard.kind, back: T.hazard.back, unsafe: T.hazard.unsafe, safe: [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000].filter(i => i < N).map(i => C.KIT.safeIndex(T, i)) } : null,
    bot: botLap(T, null), hazardDrive: T.hazard ? hazardTrace(T, C.carStats(CARS.formula)) : null, botFormula: botLap(T, C.carStats(CARS.formula)), trace: trace(T, C.carStats(CARS.formula))
  };
});
process.stdout.write(JSON.stringify(out));
