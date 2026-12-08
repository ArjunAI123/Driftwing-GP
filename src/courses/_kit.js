/* ===== DRIFTWING GP course kit (core, no THREE) =====
   Shared helpers for the added courses. Each wrap checks the track id against KIT.ids,
   so every original course runs the untouched core code path. */
(function (C) {
  'use strict';
  var KIT = C.KIT = { ids: {}, defs: {}, order: [] };
  var base = { buildTrack: C.buildTrack, step: C.step, respawn: C.respawn, newCar: C.newCar };
  KIT.base = base;

  /* map-space authoring: [mapX, mapY, height, flag] -> metres via SC (m per px) and origin OX/OZ */
  C.addCourse = function (d) {
    if (KIT.ids[d.id]) throw new Error('Driftwing GP: course id used twice: ' + d.id);
    if (d.id.length > 24) throw new Error('Driftwing GP: course id longer than 24 chars: ' + d.id);
    var SC = d.SC || 1, OX = d.OX || 0, OZ = d.OZ || 0, H = d.HS || 1;
    d.pts = d.map.map(function (p) { var q = [(p[0] - OX) * SC, (p[1] - OZ) * SC, p[2] * H]; if (p[3]) q.push(p[3]); return q; });
    KIT.ids[d.id] = true; KIT.defs[d.id] = d; KIT.order.push(d.id);
    C.TRACKS.push(d);
    return d;
  };

  /* Path builder: lay a course out as driving instructions. Heading in degrees, 0 = +x,
     positive turns go clockwise in plan view (right-handers when z points down the map). */
  KIT.path = function (x, z, h, hdg) {
    var pts = [[x, z, h]], X = x, Z = z, H = h, A = hdg * Math.PI / 180, open = false;
    function push() { var p = [X, Z, H]; if (open) p.push('n'); pts.push(p); }
    function mark(f) { var l = pts[pts.length - 1]; l[3] = (l[3] || '') + f; }
    var api = {
      pts: pts,
      at: function () { return { x: X, z: Z, h: H, hdg: A * 180 / Math.PI, i: pts.length - 1 }; },
      open: function (on) { open = on !== false; if (open) mark('n'); return api; },
      straight: function (len, dh, step) {
        dh = dh || 0; var n = Math.max(1, Math.round(len / (step || 55)));
        for (var k = 0; k < n; k++) { X += Math.cos(A) * len / n; Z += Math.sin(A) * len / n; H += dh / n; push(); }
        return api;
      },
      turn: function (deg, r, dh, step) {
        dh = dh || 0; var s = deg > 0 ? 1 : -1, rad = deg * Math.PI / 180, n = Math.max(2, Math.round(Math.abs(rad) * r / (step || 32)));
        var cx = X + s * r * -Math.sin(A), cz = Z + s * r * Math.cos(A);
        for (var k = 0; k < n; k++) { A += rad / n; X = cx + s * r * Math.sin(A); Z = cz - s * r * Math.cos(A); H += dh / n; push(); }
        return api;
      },
      // single flagged segments
      gap: function (len, dh) { mark('g'); return api.straight(len, dh, len); },
      panel: function (len, dh) { mark('p'); return api.straight(len, dh, len); },
      glide: function (len, dh) { mark('G'); return api.straight(len, dh, len); },
      boost: function (len, dh) { mark('b'); return api.straight(len, dh, len); },
      // close the loop: the last point must land on the first
      done: function (tol) {
        var l = pts[pts.length - 1], f = pts[0], d = Math.hypot(l[0] - f[0], l[1] - f[1]), dh = Math.abs(l[2] - f[2]);
        var turn = ((((A * 180 / Math.PI - api.start) % 360) + 540) % 360) - 180;
        api.residual = { d: d, dh: dh, turn: turn };
        if (d > (tol || 6) || dh > 1.5 || Math.abs(turn) > 4) throw new Error('Driftwing GP path does not close: off by ' + d.toFixed(1) + ' m, ' + dh.toFixed(1) + ' m high, ' + turn.toFixed(1) + ' deg');
        pts.pop(); return pts;
      }
    };
    api.start = hdg;
    return api;
  };

  function boxSmooth(arr, N, w) {
    var out = new Float32Array(N), acc = 0, q;
    for (q = -w; q <= w; q++) acc += arr[(q + N) % N];
    for (q = 0; q < N; q++) { out[q] = acc / (2 * w + 1); acc += arr[(q + w + 1) % N] - arr[(q - w + N) % N]; }
    return out;
  }
  /* wide, fast-banking courses: bank smoothed over +-45 m (3 box passes), clamped to +-0.20 rad */
  function smoothBank(T, def) {
    var N = T.N, bs = def.bank || 12, raw = new Float32Array(N), i;
    for (i = 0; i < N; i++) raw[i] = Math.max(-0.45, Math.min(0.45, T.kc[i] * bs));
    var w = Math.max(1, Math.round(45 / T.ds));
    var b = boxSmooth(boxSmooth(boxSmooth(raw, N, w), N, w), N, w);
    for (i = 0; i < N; i++) {
      var bk = Math.max(-0.2, Math.min(0.2, b[i])); T.bank[i] = bk;
      var tx = T.tx[i], ty = T.ty[i], tz = T.tz[i];
      var u0x = -tx * ty, u0y = 1 - ty * ty, u0z = -tz * ty, ul = Math.hypot(u0x, u0y, u0z);
      u0x /= ul; u0y /= ul; u0z /= ul;
      var r1x = ty * u0z - tz * u0y, r1y = tz * u0x - tx * u0z, r1z = tx * u0y - ty * u0x;
      var c = Math.cos(bk), sn = Math.sin(bk);
      T.ux[i] = u0x * c + r1x * sn; T.uy[i] = u0y * c + r1y * sn; T.uz[i] = u0z * c + r1z * sn;
      T.rx[i] = ty * T.uz[i] - tz * T.uy[i]; T.ry[i] = tz * T.ux[i] - tx * T.uz[i]; T.rz[i] = tx * T.uy[i] - ty * T.ux[i];
    }
  }
  /* Surface refinement for the added courses: heights and bank are smoothed so the road has no
     kinks that bounce the car or twitch its tilt. Jump lips, glider ramps and gaps keep their exact
     shape (the smoothing fades out within 40 m of them). Sample count and indices never change, so
     gates, anchors and leaderboards are unaffected. */
  function refine(T, def) {
    var N = T.N, i, k, W = 70, keep = new Float32Array(N);
    for (i = 0; i < N; i++) if (T.flag[i] & (1 | 8 | 16)) for (k = -W; k <= W; k++) {
      var j = (i + k + N) % N, f = Math.max(0, Math.min(1, (Math.abs(k) - 6) / (W - 6))), wgt = 1 - f * f * (3 - 2 * f);
      keep[j] = Math.max(keep[j], wgt);
    }
    keep = boxSmooth(keep, N, 6);
    var raw = Float32Array.from(T.py), sm = boxSmooth(boxSmooth(boxSmooth(raw, N, 24), N, 24), N, 24);
    for (i = 0; i < N; i++) T.py[i] = sm[i] + (raw[i] - sm[i]) * keep[i];
    for (i = 0; i < N; i++) {
      var ip = (i + 1) % N, im = (i - 1 + N) % N, x = T.px[ip] - T.px[im], y = T.py[ip] - T.py[im], z = T.pz[ip] - T.pz[im], l = Math.hypot(x, y, z);
      T.tx[i] = x / l; T.ty[i] = y / l; T.tz[i] = z / l;
    }
    var kc = new Float32Array(N);
    for (i = 0; i < N; i++) {
      var a = (i + 1) % N, b = (i - 1 + N) % N, r0x = -T.tz[i], r0z = T.tx[i], rl = Math.hypot(r0x, r0z) || 1;
      kc[i] = ((T.tx[a] - T.tx[b]) * r0x + (T.tz[a] - T.tz[b]) * r0z) / rl / (2 * T.ds);
    }
    kc = boxSmooth(boxSmooth(kc, N, 18), N, 18); T.kc = kc;
    var bs = def.bank || 12, lim = def.smoothBank ? 0.2 : 0.45, w = Math.round((def.smoothBank ? 45 : 30) / T.ds), bk = new Float32Array(N);
    for (i = 0; i < N; i++) bk[i] = Math.max(-0.45, Math.min(0.45, kc[i] * bs));
    bk = boxSmooth(boxSmooth(boxSmooth(bk, N, w), N, w), N, w);
    for (i = 0; i < N; i++) {
      var bb = Math.max(-lim, Math.min(lim, bk[i])); T.bank[i] = bb;
      var tx = T.tx[i], ty = T.ty[i], tz = T.tz[i], u0x = -tx * ty, u0y = 1 - ty * ty, u0z = -tz * ty, ul = Math.hypot(u0x, u0y, u0z);
      u0x /= ul; u0y /= ul; u0z /= ul;
      var r1x = ty * u0z - tz * u0y, r1y = tz * u0x - tx * u0z, r1z = tx * u0y - ty * u0x, c = Math.cos(bb), sn = Math.sin(bb);
      T.ux[i] = u0x * c + r1x * sn; T.uy[i] = u0y * c + r1y * sn; T.uz[i] = u0z * c + r1z * sn;
      T.rx[i] = ty * T.uz[i] - tz * T.uy[i]; T.ry[i] = tz * T.ux[i] - tx * T.uz[i]; T.rz[i] = tx * T.uy[i] - ty * T.ux[i];
    }
    var lo = 1e9, hi = -1e9; for (i = 0; i < N; i++) { lo = Math.min(lo, T.py[i]); hi = Math.max(hi, T.py[i]); }
    T.minY = lo; T.maxY = hi;
    // the ground must stay below the smoothed road everywhere (courses without a set ground level)
    if (def.groundY === undefined) {
      var low = 1e9; for (i = 0; i < N; i++) low = Math.min(low, T.py[i] - Math.abs(T.ry[i]) * (T.hw + 1));
      T.groundY = Math.min(T.groundY, low - 0.6);
    }
  }
  KIT.refine = refine;

  /* gates: K evenly spaced by index, pushed forward off gaps, panels, glide gaps and boost pads */
  var AVOID = 1 | 2 | 8 | 16;
  function gateBad(T, ci) {
    var N = T.N, m = Math.round(30 / T.ds);
    for (var o = -m; o <= m; o++) if (T.flag[(ci + o + N) % N] & AVOID) return true;
    return false;
  }
  function gates(T, K) {
    // nearest legal spot to each even split, preferring forward, always in order and clear of the line
    var N = T.N, out = [], prev = 20, reach = Math.floor(N / (K + 1));
    for (var j = 1; j <= K; j++) {
      var base = Math.round(j * N / (K + 1)), ci = -1;
      for (var d = 0; d <= reach && ci < 0; d++) {
        var a = base + d, b = base - d;
        if (a < N - 20 && a > prev + 20 && !gateBad(T, a)) ci = a;
        else if (d && b > prev + 20 && !gateBad(T, b)) ci = b;
      }
      if (ci < 0) throw new Error('Driftwing GP: no legal position for gate ' + j + ' on ' + T.def.id);
      out.push(ci); prev = ci;
    }
    return out;
  }
  KIT.gateBad = gateBad;
  function segToIdx(T, s) {
    var N = T.N, n = T.def.pts.length; s = ((s % n) + n) % n;
    for (var i = 0; i < N; i++) if (T.seg[i] >= s) return i;
    return 0;
  }
  KIT.segToIdx = segToIdx;
  /* hazard floors: unsafe run-up zones before every gap respawn 40 m before the run-up */
  function hazardInfo(T, def) {
    var hz = def.hazard, N = T.N, ds = T.ds, unsafe = [], i;
    for (i = 0; i < N; i++) {
      if ((T.flag[i] & 1) && !(T.flag[(i - 1 + N) % N] & 1)) {
        var e = i; while (T.flag[(e + 1) % N] & 1) e = (e + 1) % N;
        var glide = !!(T.flag[i] & 16), run = glide ? (hz.runup || 240) : (hz.jumpRunup || 140);
        var a = (i - Math.round(run / ds) + N) % N, r = (i - Math.round((run + 40) / ds) + N) % N;
        while (T.flag[r] & 1) r = (r - 1 + N) % N;
        unsafe.push([a, e, r]);
      }
    }
    return { y: hz.y, kind: hz.kind || 'lava', sink: hz.sink || 0.5, speed: hz.speed || 28, back: Math.round((hz.back || 12) / ds), unsafe: unsafe };
  }
  function inRange(i, a, b) { return a <= b ? i >= a && i <= b : i >= a || i <= b; }
  KIT.inRange = inRange;
  function safeIndex(T, last) {
    var H = T.hazard, N = T.N;
    // in a run of hops, go back before the whole run so the run-up covers every gap
    var best = -1, back = -1;
    for (var k = 0; k < H.unsafe.length; k++) if (inRange(last, H.unsafe[k][0], H.unsafe[k][1])) { var d = (last - H.unsafe[k][2] + N) % N; if (d > back) { back = d; best = k; } }
    if (best >= 0) return H.unsafe[best][2];
    var i = (last - H.back + N) % N, g = 0;
    while ((T.flag[i] & 1) && g++ < N) i = (i - 1 + N) % N;
    return i;
  }
  KIT.safeIndex = safeIndex;

  C.buildTrack = function (def) {
    var T = base.buildTrack(def);
    if (!KIT.ids[def.id]) return T;
    if (def.joins >= '2026-10-16') refine(T, def);       // the current course set
    else if (def.smoothBank) smoothBank(T, def);          // earlier layouts keep their original surface
    if (def.noRings) T.rings = [];
    T.cps = gates(T, def.cps || 10);
    if (def.sprintAt != null) {
      // a sprint course ends at the last gate, evenly spaced gates up to it (the lap back is never driven)
      var end = segToIdx(T, def.sprintAt), K = def.cps || 5; T.sprintEnd = end;
      T.cps = []; for (var g = 1; g <= K; g++) T.cps.push(Math.round(end * g / K));
    }
    if (def.cpAnchors) {
      var same = def.cpAnchors.length === T.cps.length && def.cpAnchors.every(function (v, k) { return v === T.cps[k]; });
      if (!same) throw new Error('Driftwing GP: checkpoint anchors moved on ' + def.id + ' (expected ' + def.cpAnchors.join(',') + ' got ' + T.cps.join(',') + ')');
    }
    T.zones = {};
    Object.keys(def.zones || {}).forEach(function (k) { var z = def.zones[k]; T.zones[k] = [segToIdx(T, z[0]), segToIdx(T, z[1])]; });
    if (def.hazard) T.hazard = hazardInfo(T, def);
    T.kit = true;
    return T;
  };

  C.newCar = function (T) {
    var c = base.newCar(T);
    if (T.kit) { c.sinkT = 0; c.lastRoad = 0; c.sinkKind = null; driftReset(c); }
    return c;
  };

  C.respawn = function (T, c) {
    if (T.kit) { c.sinkT = 0; driftReset(c); }
    return base.respawn(T, c);
  };

  /* bot: on added courses, once the glide gap is behind it the bot sets the car down on the road
     instead of riding the glide down every descent (the original courses keep the original bot) */
  var baseBot = C.bot;
  KIT.base.bot = baseBot;
  C.bot = function (T, c, inp) {
    baseBot(T, c, inp);
    if (T.kit && c.gliding && !(T.flag[c.idx] & 16)) {
      var j = (c.idx + 50) % T.N, want = Math.atan2(T.py[j] + 0.4 - c.y, 50);
      inp.thr = want < c.gp - 0.03 ? 1 : 0; inp.brk = want > c.gp + 0.03 ? 1 : 0;
    }
    return inp;
  };

  var DT = C.DT;

  /* Drift boost: hold the drift button while steering into a corner to charge. Three tiers
     (blue, orange, rainbow); letting go on the ground fires a boost whose length grows with the
     tier. A hard wall hit or a long time in the air drops the charge. */
  var TIER_AT = [0.7, 1.6, 2.8], TIER_BOOST = [0.5, 0.9, 1.5];
  KIT.DRIFT = { TIER_AT: TIER_AT, TIER_BOOST: TIER_BOOST };
  function driftReset(c) { c.driftOn = false; c.driftT = 0; c.driftTier = 0; c.driftAir = 0; }
  function drift(T, c, inp) {
    if (c.gliding || c.sinkT > 0 || !c.started || c.finished) { if (c.driftOn) driftReset(c); return; }
    var hold = !!inp.hb && c.speed > 15;
    if (hold) {
      if (!c.driftOn) { if (!(c.ground && Math.abs(c.steerS) > 0.3)) return; c.driftOn = true; c.driftDir = c.steerS > 0 ? 1 : -1; c.driftT = 0; c.driftTier = 0; c.driftAir = 0; }
      if (c.ground) {
        c.driftAir = 0;
        var st = Math.abs(c.steerS), into = (c.steerS > 0 ? 1 : -1) === c.driftDir ? 1 : 0.35;
        if (st > 0.15) c.driftT += DT * into * (0.55 + 0.45 * Math.min(1, st));
        var tier = c.driftT >= TIER_AT[2] ? 3 : c.driftT >= TIER_AT[1] ? 2 : c.driftT >= TIER_AT[0] ? 1 : 0;
        if (tier > c.driftTier) { c.driftTier = tier; c.events.push('dtier'); }
      } else if ((c.driftAir += DT) > 0.6) driftReset(c);
      if (c.events.indexOf('wall') >= 0 && (c.wallImpact || 0) > 12) driftReset(c);
    } else if (c.driftOn) {
      if (c.driftTier > 0 && c.ground) { c.boostT = Math.max(c.boostT, TIER_BOOST[c.driftTier - 1] * (c.st ? c.st.drf : 1)); c.dboost = c.driftTier; c.events.push('dboost'); }
      driftReset(c);
    }
  }
  KIT.drift = drift;

  /* Glide landing (switched on by the CrazyGames build only; the website keeps the original glider):
     once the car leaves the glide zone, or stalls, without touching down, it is guided onto the road ahead,
     pulled inside the barriers and set down, keeping its forward speed. */
  C.opts = C.opts || { glideLand: false };
  var LS0 = {};
  function glideLand(T, c) {
    if (c.events.indexOf('respawn') >= 0) { c.landing = false; return; }
    if (c.gliding) {   // while gliding: never below the glide line, never far outside the track
      var G0 = C.surf(T, c.x, c.y, c.z, c.idx, LS0);
      if (G0.h < 1.5) { var up = 1.5 - G0.h; c.x += G0.nx * up; c.y += G0.ny * up; c.z += G0.nz * up; if (c.gp < 0) c.gp *= 0.6; }
      var wl = T.hw + 10;
      if (Math.abs(G0.l) > wl) {
        var back = Math.sign(G0.l) * wl - G0.l; c.x += G0.rx * back; c.y += G0.ry * back; c.z += G0.rz * back;
        var th = Math.hypot(G0.tx, G0.tz) || 1, kh = Math.min(1, DT * 4), hx = c.fx + (G0.tx / th - c.fx) * kh, hz = c.fz + (G0.tz / th - c.fz) * kh, hl = Math.hypot(hx, hz) || 1;
        c.fx = hx / hl; c.fz = hz / hl;
      }
      c.fallT = 0;
    }
    if (c.gliding && !c.ground && !(T.flag[c.idx] & 16)) { c.gliding = false; c.armed = false; c.landing = true; }
    else if (!c.landing && !c.ground && !c.gliding && c.events.indexOf('stall') >= 0) c.landing = true;
    if (!c.landing) return;
    var S = C.surf(T, c.x, c.y, c.z, c.idx, LS0), road = !(S.flag & 1);
    if (c.ground) {   // touchdown: point straight down the road, carrying the speed forward
      c.landing = false; var sp = Math.max(0, c.vx * S.tx + c.vy * S.ty + c.vz * S.tz);
      c.fx = S.tx; c.fy = S.ty; c.fz = S.tz; c.vx = S.tx * sp; c.vy = S.ty * sp; c.vz = S.tz * sp; c.vf = sp; return;
    }
    var lim = T.hw - 2.5, lt = Math.max(-lim, Math.min(lim, S.l));
    var vt = Math.max(24, c.vx * S.tx + c.vy * S.ty + c.vz * S.tz), vl = (lt - S.l) * 2.5;
    var vn = road ? -Math.min(18, Math.max(5, S.h * 1.6)) : (S.h > 3 ? -4 : 0);
    if (road && S.h < 0) { c.x -= S.nx * S.h; c.y -= S.ny * S.h; c.z -= S.nz * S.h; vn = 0; }   // never below the road
    c.vx = S.tx * vt + S.rx * vl + S.nx * vn; c.vy = S.ty * vt + S.ry * vl + S.ny * vn; c.vz = S.tz * vt + S.rz * vl + S.nz * vn;
    var k = Math.min(1, DT * 6);
    c.fx += (S.tx - c.fx) * k; c.fy += (S.ty - c.fy) * k; c.fz += (S.tz - c.fz) * k; var fl = Math.hypot(c.fx, c.fy, c.fz); c.fx /= fl; c.fy /= fl; c.fz /= fl;
    c.ux += (S.nx - c.ux) * k; c.uy += (S.ny - c.uy) * k; c.uz += (S.nz - c.uz) * k; var ul = Math.hypot(c.ux, c.uy, c.uz); c.ux /= ul; c.uy /= ul; c.uz /= ul;
    c.vf = vt; c.speed = Math.hypot(c.vx, c.vy, c.vz); c.fallT = 0;   // the guide brings it back, so it never counts as a fall
  }
  KIT.glideLand = glideLand;
  C.step = function (T, c, inp) {
    if (!T.kit) return base.step(T, c, inp);
    var H = T.hazard;
    if (H && c.sinkT > 0) {
      // sinking: the car settles into the hazard, the clock keeps running, then it returns to the road
      c.sinkT -= DT;
      var k = Math.exp(-7 * DT); c.vx *= k; c.vz *= k; c.vy = -1.6;
      c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT;
      c.speed = Math.hypot(c.vx, c.vy, c.vz); c.vf = c.speed; c.slip = 0;
      if (c.started && !c.finished) c.time += DT;
      if (c.sinkT <= 0) {
        var si = safeIndex(T, c.lastRoad);
        C.placeAt(T, c, si, H.speed); c.sinkT = 0; c.respawns++; c.lastRoad = si; c.events.push('respawn');
      }
      return c;
    }
    var wasGround = c.ground;
    base.step(T, c, inp);
    if ((T.def.rolling || T.def.joins >= '2026-10-16') && wasGround && !c.ground && !c.gliding) {
      // continuous rolling contact: small crests never lift the wheels
      var S = c.S;
      if (!(S.flag & 1) && Math.abs(S.l) <= T.hw + 0.3 && S.h > 0 && S.h < 0.6) {
        c.x -= S.nx * S.h; c.y -= S.ny * S.h; c.z -= S.nz * S.h;
        var vn = c.vx * S.nx + c.vy * S.ny + c.vz * S.nz;
        if (vn > 0) { c.vx -= S.nx * vn; c.vy -= S.ny * vn; c.vz -= S.nz * vn; }
        c.ground = true; c.airT = 0;
      }
    }
    // past the end of a glide gap the glider is brought down onto the road ahead (CrazyGames build)
    if (C.opts.glideLand) glideLand(T, c);
    drift(T, c, inp);
    if (H) {
      if (c.ground) c.lastRoad = c.idx;
      else if (c.y <= H.y + 0.35) {
        c.sinkT = H.sink; c.fallT = 0; c.gliding = false; c.armed = false; c.sinkKind = H.kind;
        c.sinkX = c.x; c.sinkZ = c.z; c.events.push(H.kind);
      } else c.fallT = 0; // the hazard below catches every fall
    }
    return c;
  };
})(CORE);
