// node tools/trackcheck.js id [id...] : length, bot lap, and any place where the road crosses or runs into itself
var vm = require('vm'), fs = require('fs'), path = require('path'), ctx = { console: console, Math: Math, Date: Date }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'core-bundle.js'), 'utf8') + ';this.CORE=CORE;', ctx);
var C = ctx.CORE;
process.argv.slice(2).forEach(function (id) {
  var def = C.TRACKS.find(function (t) { return t.id === id; }); if (!def) { console.log(id, 'not found'); return; }
  var T = C.buildTrack(def), N = T.N, w = T.hw * 2 + 6, hits = [];
  for (var i = 0; i < N; i += 3) for (var j = i + 60; j < N; j += 3) {
    if (N - (j - i) < 60) continue;
    var dx = T.px[i] - T.px[j], dz = T.pz[i] - T.pz[j];
    if (dx * dx + dz * dz < w * w && Math.abs(T.py[i] - T.py[j]) < 9) { hits.push(i + '~' + j); j += 30; }
  }
  var c = C.newCar(T), inp = {}, s = 0; c.started = true;
  while (c.lap < 1 && s < 120 * 200) { C.bot(T, c, inp); C.step(T, c, inp); c.events.length = 0; s++; }
  console.log(id.padEnd(16), 'length', (T.L / 1000).toFixed(2) + ' km', '| bot lap', c.lap >= 1 ? c.time.toFixed(1) + ' s' : 'DNF', '| respawns', c.respawns, '| crossings', hits.length ? hits.slice(0, 6).join(' ') : 'none', '| height', T.minY.toFixed(0) + '..' + T.maxY.toFixed(0));
});
