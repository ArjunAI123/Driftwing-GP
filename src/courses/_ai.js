/* ===== APEX RUSH AI driver (pure, no THREE) =====
   Used only by the AI opponents in races against AI. The reference bot (C.bot) is untouched, so medal
   ghosts, golden tokens and the tests keep exactly the same laps.

   On top of the reference bot it adds:
   - a lane: each driver aims at its own line across the road, and moves over to pass a car ahead
   - aggression: how close to the grip limit it takes corners (higher = later braking, faster corners)
   - drift boosts: on long corners it holds the drift and releases on the exit, like a player does
   o (per driver, kept between steps): { lane, aggr, drift, dr, laneNow } */
(function (C) {
  'use strict';
  var ST1 = { spd: 1, acc: 1, hnd: 1, hgrip: 1, drf: 1 };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  C.aiDrive = function (T, c, inp, o) {
    if (c.gliding || !c.S || c.sinkT > 0) { o.dr = false; return C.bot(T, c, inp); }
    var N = T.N, v = Math.max(0, c.vf), st = c.st || ST1, look = Math.round(12 + v * 0.45), j = (c.idx + look) % N;
    // lane: ease toward the wanted line, staying clear of the barriers
    var lim = Math.max(0, T.hw - 2.4), want = clamp(o.lane || 0, -lim, lim);
    o.laneNow = o.laneNow == null ? want : o.laneNow + clamp(want - o.laneNow, -0.08, 0.08);
    var L = o.laneNow, tx = T.px[j] + T.rx[j] * L, ty = T.py[j] + T.ry[j] * L, tz = T.pz[j] + T.rz[j] * L;
    var dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, dl = Math.hypot(dx, dy, dz) || 1;
    var nx = c.S.nx || 0, ny = c.S.ny || 1, nz = c.S.nz || 0;
    var rx = c.fy * nz - c.fz * ny, ry = c.fz * nx - c.fx * nz, rz = c.fx * ny - c.fy * nx;
    inp.steer = clamp((dx * rx + dy * ry + dz * rz) / dl * 3.2, -1, 1);
    // corner speed: the reference bot's rule, scaled by aggression
    var maxK = 0;
    for (var q = 10; q < 40 + v * 1.3; q += 3) maxK = Math.max(maxK, Math.abs(T.kc[(c.idx + q) % N]));
    var vcorner = maxK > 0 ? C.yawMax(v) * st.hnd / maxK * 1.05 * (o.aggr || 1) : 999;
    inp.thr = v < vcorner ? 1 : 0; inp.brk = v > vcorner + 3 ? 1 : 0; inp.hb = false;
    // drift boost on long, steady corners (added courses only: the drift charge lives in the course kit)
    if (o.drift && T.kit) {
      var sum = 0, sgn = 0, same = true;
      for (var k = 4; k < 34; k += 3) { var kk = T.kc[(c.idx + k) % N]; sum += Math.abs(kk); var sg = kk > 0 ? 1 : -1; if (Math.abs(kk) > 0.004) { if (sgn && sg !== sgn) same = false; sgn = sg; } }
      var avg = sum / 10, soon = 0;
      for (k = 0; k < 14; k += 2) soon = Math.max(soon, Math.abs(T.kc[(c.idx + k) % N]));
      if (!o.dr) { if (c.ground && v > 22 && avg > (o.dk || 0.016) && same && Math.abs(c.steerS) > 0.3) o.dr = true; }
      else if (v < 15 || (soon < 0.007 && avg < 0.009) || !same || (c.driftTier >= 3 && soon < 0.012)) o.dr = false;
      if (o.dr) { inp.hb = true; inp.brk = 0; if (v < vcorner + 6) inp.thr = 1; }
    }
    return inp;
  };
})(CORE);
