// node tools/closeloop.js "<path calls>" [radius] [startHeight]
// Prints a closing  .turn(a, r).straight(s).turn(b, r)  that brings an open KIT.path back to its start
// (position, heading, height), so a course can be laid out freely and then closed exactly.
var vm = require('vm'), fs = require('fs'), path = require('path'), ctx = { console: console, Math: Math }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'core-bundle.js'), 'utf8') + ';this.CORE=CORE;', ctx);
var KIT = ctx.CORE.KIT, body = process.argv[2], r = +(process.argv[3] || 60);
function make() { var P = KIT.path(0, 0, 0, 0); new Function('P', 'P' + body + ';')(P); return P; }
var at = make().at(), best = null;
for (var a = -270; a <= 270; a += 0.05) {
  var b = -(((at.hdg + a) % 360 + 540) % 360 - 180);
  if (Math.abs(b) > 200) continue;
  var P = make(); P.turn(a, r); var p1 = P.at(), d = [Math.cos(p1.hdg * Math.PI / 180), Math.sin(p1.hdg * Math.PI / 180)];
  var Q = KIT.path(0, 0, 0, p1.hdg); Q.turn(b, r); var e = Q.at();   // turn b from origin: its end offset
  var need = [0 - p1.x - e.x, 0 - p1.z - e.z], s = need[0] * d[0] + need[1] * d[1], res = Math.abs(need[0] * d[1] - need[1] * d[0]);
  if (s < 10) continue;
  var cost = res + Math.abs(a) * 0.002 + Math.abs(b) * 0.002;
  if (!best || cost < best.cost) best = { a: a, b: b, s: s, res: res, cost: cost };
}
if (!best) { console.log('no closing found'); process.exit(1); }
console.log('end heading ' + at.hdg.toFixed(1) + ', height ' + at.h.toFixed(1) + ', at (' + at.x.toFixed(0) + ',' + at.z.toFixed(0) + ')');
console.log('.turn(' + best.a.toFixed(2) + ', ' + r + ', ' + (-at.h / 3).toFixed(2) + ').straight(' + best.s.toFixed(1) + ', ' + (-at.h / 3).toFixed(2) + ').turn(' + best.b.toFixed(2) + ', ' + r + ', ' + (-at.h / 3).toFixed(2) + ')   residual ' + best.res.toFixed(2) + ' m');
