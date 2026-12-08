// Runs the core test suite in Node (vm), no browser. Usage: node tests/node.js [filter]
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const ctx = { console, Math, Date, JSON, Object, Array, Float32Array, Float64Array, Uint8Array, Error, isFinite, parseInt,
  performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
  location: { search: process.argv[2] ? '?only=' + encodeURIComponent(process.argv[2]) : '' },
  document: { getElementById: () => ({ set textContent(t) { console.log(t); } }) } };
vm.createContext(ctx);
for (const f of ['dist/core-orig.js', 'dist/core-bundle.js', 'tests/harness.js', 'tests/core-tests.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
vm.runInContext('APEX_TEST.run()', ctx);
// syntax check of every inline script in the built page (the suite above never loads game.html itself)
(function () {
  const html = fs.readFileSync(path.join(root, 'dist/driftwing-gp.html'), 'utf8'), re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m, n = 0, bad = 0;
  while ((m = re.exec(html))) { n++; try { new vm.Script(m[1], { filename: 'driftwing-gp.html#script' + n }); } catch (e) { bad++; console.log('FAIL page script ' + n + ': ' + e.message); } }
  console.log(bad ? 'PAGE SYNTAX: ' + bad + ' of ' + n + ' inline scripts failed' : 'PAGE SYNTAX: ' + n + ' inline scripts ok');
  if (bad) process.exitCode = 1;
})();
