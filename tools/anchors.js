// node tools/anchors.js <course id> : prints the checkpoint anchors to put in the course's cpAnchors
var vm = require('vm'), fs = require('fs'), path = require('path'), ctx = { console: console, Math: Math }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'core-bundle.js'), 'utf8') + ';this.CORE=CORE;', ctx);
var d = (ctx.CORE.ALL_TRACKS || ctx.CORE.TRACKS).filter(function (t) { return t.id === process.argv[2]; })[0];
console.log(JSON.stringify(ctx.CORE.buildTrack(d).cps));
