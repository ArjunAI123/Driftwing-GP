/* Tiny test runner. Results go into #out so headless Chrome --dump-dom can read them. */
var APEX_TEST = (function () {
  var tests = [], only = (location.search.match(/[?&]only=([^&]+)/) || [])[1];
  function test(name, fn) { tests.push({ name: name, fn: fn }); }
  function eq(a, b, msg) { if (a !== b) throw new Error((msg || '') + ' expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }
  function ok(v, msg) { if (!v) throw new Error(msg || 'assertion failed'); }
  function run() {
    var lines = [], pass = 0, fail = 0, t0 = performance.now();
    tests.forEach(function (t) {
      if (only && t.name.indexOf(decodeURIComponent(only)) < 0) return;
      var s = performance.now();
      try { var note = t.fn(); pass++; lines.push('ok   ' + t.name + (note ? '  — ' + note : '') + '  (' + Math.round(performance.now() - s) + ' ms)'); }
      catch (e) { fail++; lines.push('FAIL ' + t.name + '\n       ' + (e && e.message || e)); }
    });
    lines.push('', 'RESULT ' + pass + ' passed, ' + fail + ' failed in ' + Math.round(performance.now() - t0) + ' ms');
    document.getElementById('out').textContent = lines.join('\n');
  }
  return { test: test, eq: eq, ok: ok, run: run };
})();
