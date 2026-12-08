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
