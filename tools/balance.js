// node tools/balance.js '<cars json>' : bot lap totals over every course for each stat spread, with a drift
// boost every 6 s (roughly what a good driver gets), relative to the unbuffed baseline car
var vm = require('vm'), fs = require('fs'), path = require('path'), ctx = { console: console, Math: Math }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'core-bundle.js'), 'utf8') + ';this.CORE=CORE;', ctx);
var C = ctx.CORE, Ts = C.TRACKS.map(function (d) { return C.buildTrack(d); });
function run(r) { var tot = 0; Ts.forEach(function (T) { var c = C.newCar(T), inp = {}, nb = 6; c.started = true; c.st = r ? C.carStats(r) : { spd: 1, acc: 1, hnd: 1, hgrip: 1, drf: 1 };
  for (var s = 0; s < 120 * 240 && c.lap < 1; s++) { C.bot(T, c, inp); C.step(T, c, inp); c.events.length = 0; if (c.time > nb && c.ground) { c.boostT = Math.max(c.boostT, 0.9 * c.st.drf); nb += 6; } }
  tot += c.time; }); return tot; }
var cars = JSON.parse(process.argv[2]), base = run(null), out = ['baseline ' + base.toFixed(2) + ' s over ' + Ts.length + ' courses'];
Object.keys(cars).forEach(function (k) { var t = run(cars[k]); out.push(k.padEnd(9) + JSON.stringify(cars[k]) + '  ' + t.toFixed(2) + '  ' + ((t / base - 1) * 100).toFixed(2) + '%'); });
console.log(out.join('\n'));
