#!/usr/bin/env python3
"""Builds ios/preview/index.html: the web game with the iOS app's driving rules, for testing on a Mac.

Same physics engine as the iOS app (the Swift port is golden-tested against it). On top of the web
game it applies what the iOS app changes:
  - the player only steers (← / → or A / D, or hold the left or right half of the screen);
  - gas and brakes are automatic: up to 83.3 m/s (300 km/h), easing off for corners (Autopilot.swift);
  - no drifting; the gas, brake and drift buttons are hidden;
  - the speedometer shows m/s.
Menus, courses and scenery are the web game's, not the iOS app's SwiftUI screens.

Usage: python3 build.py && python3 ios/tools/make-web-preview.py [output folder, default ios/preview]
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'dist', 'driftwinggp.html')
OUT_DIR = os.path.join(ROOT, 'ios', 'preview')

PATCHES = [
    # speedometer in m/s
    ("$('#h-speed').textContent = kmh;", "$('#h-speed').textContent = Math.round(Math.max(0, c.vf));"),
    ('<div class="unit">KM/H</div>', '<div class="unit">M/S</div>'),
    # the game runs inside a closure, so hand its input state to the preview's readInput
    ('function readInput() {', 'function readInput() { if (window.stemInput) return window.stemInput(S, inp, keys, touch);'),
    # no ads in the preview
    ('<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9922226676562167" crossorigin="anonymous"></script>', ''),
]

STYLE = """<style>
#t-drift, #t-brake, #t-gas { display: none !important; }
#stem-badge { position: fixed; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 9999;
  font: 600 12px system-ui, sans-serif; color: #fff; background: rgba(10,14,25,.75); padding: 6px 12px;
  border-radius: 999px; pointer-events: none; }
</style>
<script>try { localStorage.setItem('apex:tutSeen', '1'); } catch (e) {}  // the web tutorial teaches gas and drift: skip it</script>"""

SCRIPT = r"""<div id="stem-badge">STEM Racing preview · steer with ← → or hold either side of the screen · the car does the rest</div>
<script>
(function () {
  // Autopilot.swift: the player steers, the game works the pedals.
  var C = CORE, DT = CORE.DT, CRUISE = 300 / 3.6;
  function cornerSpeed(T, c) {
    var N = T.N, v = Math.max(0, c.vf), maxK = 0;
    for (var q = 10; q < 40 + v * 1.3; q += 3) maxK = Math.max(maxK, Math.abs(T.kc[(c.idx + q) % N]));
    return maxK > 0 ? C.yawMax(v) * (c.st || { hnd: 1 }).hnd / maxK * 1.05 : Infinity;
  }
  function pedals(T, c, inp) {
    inp.hb = false;
    if (c.gliding) { var b = { thr: 0, brk: 0, steer: 0, hb: false }; C.bot(T, c, b); inp.thr = b.thr; inp.brk = b.brk; return; }
    var v = Math.max(0, c.vf), corner = cornerSpeed(T, c);
    if (v > corner + 3) { inp.thr = 0; inp.brk = 1; return; }
    var boosting = c.boostT > 0 || c.ringT > 0;
    if (v < Math.min(corner, CRUISE) || (boosting && v < corner)) { inp.thr = 1; inp.brk = 0; }
    else if (v > CRUISE + 1.5 && !boosting) { inp.thr = 0; inp.brk = Math.min(0.5, (v - CRUISE) / 30); }
    else { inp.thr = 0; inp.brk = 0; }
  }

  // hold the left or right half of the screen (the iOS app's no-tilt steering)
  var held = {};
  function side(e) { return e.clientX < innerWidth / 2 ? -1 : 1; }
  var S = null;   // the game's state, passed in on every input read
  function inRace() { return S && S.phase === 'race' && !S.paused && !S.screen; }
  addEventListener('pointerdown', function (e) {
    if (!inRace() || (e.target.closest && e.target.closest('button, a, input, select, .panel'))) return;
    held[e.pointerId] = side(e);
  });
  addEventListener('pointermove', function (e) { if (held[e.pointerId] !== undefined) held[e.pointerId] = side(e); });
  function up(e) { delete held[e.pointerId]; }
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', function () { held = {}; });

  window.stemInput = function (state, inp, keys, touch) {
    S = state; window.stemState = state;
    if (typeof PORTAL !== 'undefined' && PORTAL.adBusy) { inp.thr = 0; inp.brk = 0; inp.steer = 0; inp.hb = false; return inp; }
    var want = 0;
    if (S.autopilot && S.car && S.T) { var b = { thr: 0, brk: 0, steer: 0, hb: false }; C.bot(S.T, S.car, b); want = b.steer; }
    else {
      var l = keys.KeyA || keys.ArrowLeft || touch.l, r = keys.KeyD || keys.ArrowRight || touch.r;
      for (var id in held) { if (held[id] < 0) l = true; else r = true; }
      want = (r ? 1 : 0) - (l ? 1 : 0);
    }
    var cur = S.steerF || 0, rate = (Math.abs(want) > Math.abs(cur) && want * cur >= 0) ? 5.5 : 8.5;
    cur += Math.max(-rate * DT, Math.min(rate * DT, want - cur));
    S.steerF = cur;
    inp.steer = cur; inp.rate = 7;
    if (S.car && S.T) pedals(S.T, S.car, inp); else { inp.thr = 0; inp.brk = 0; inp.hb = false; }
    return inp;
  };
})();
</script>"""


def main():
    html = open(SRC, encoding='utf-8').read()
    for a, b in PATCHES:
        if a not in html:
            raise SystemExit('patch target not found (rebuild dist with build.py?): ' + a)
        html = html.replace(a, b, 1)
    html = html.replace('</head>', STYLE + '\n</head>', 1)
    i = html.rfind('</body>')
    if i < 0:
        raise SystemExit('no </body> in ' + SRC)
    html = html[:i] + SCRIPT + '\n' + html[i:]
    out = os.path.abspath(os.path.expanduser(sys.argv[1])) if len(sys.argv) > 1 else OUT_DIR
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    print('wrote ' + os.path.join(out, 'index.html'))


if __name__ == '__main__':
    main()
