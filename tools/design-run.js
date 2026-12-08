// node tools/design-run.js tools/designs/<name>.js : runs a layout program against the course kit and
// prints each mark plus where the lap ends relative to the start (it must close).
const vm = require('vm'), fs = require('fs'), path = require('path');
const ctx = { console, Math, Float32Array, Float64Array, Uint8Array, Int32Array, Error, JSON, Object, Array, isFinite };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'core-bundle.js'), 'utf8'), ctx);
ctx.mark = (P, l) => { const a = P.at(); console.log(l.padEnd(14), 'x', a.x.toFixed(0).padStart(5), 'z', a.z.toFixed(0).padStart(5), 'h', a.h.toFixed(1).padStart(5), 'hdg', (((a.hdg % 360) + 360) % 360).toFixed(0)); };
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8') + '\nmark(P, "END"); var f = P.pts[0]; console.log("start          x", f[0], "z", f[1], "h", f[2]);', ctx);
