/* Driftwing GP core tests: run against the built core bundle (no THREE, no DOM use). */
(function () {
  var test = APEX_TEST.test, eq = APEX_TEST.eq, ok = APEX_TEST.ok;
  var C = CORE, O = CORE_ORIG, KIT = C.KIT, built = {};
  var ORIGINAL_IDS = ['red-rock', 'neon-helix'];
  function T(id) { return built[id] || (built[id] = C.buildTrack(C.TRACKS.find(function (t) { return t.id === id; }))); }
  function botLap(Tr, limit) {
    var c = C.newCar(Tr), inp = {}, s = 0, ev = {}; c.started = true;
    while (c.lap < 1 && s < 120 * (limit || 240)) { C.bot(Tr, c, inp); C.step(Tr, c, inp); c.events.forEach(function (e) { ev[e] = (ev[e] || 0) + 1; }); c.events.length = 0; s++; }
    return { t: c.lap >= 1 ? c.time : null, car: c, ev: ev };
  }

  test('25 courses with unique ids and every field', function () {
    eq(C.TRACKS.length, 25, 'course count');
    eq(C.TRACKS.map(function (t) { return t.id; }).join(','), 'red-rock-2,jade-ruins-2,meridian-boulevard-2,quarry-hollow-2,midnight-matinee-2,cascade-caverns-2,starfall-ridge-2,neon-helix-2,lava-gorge-2,prism-ribbon-2,gus-loop,backyard-grand-prix,ocean-floor-drive,arcade-overload,sky-bazaar,orbit-station,overclock,gumdrop-gulch,snowball-sprint,harbor-hustle,neon-alley,desert-drift,volcano-hop,toy-box-turbo,cloud-hop', 'lineup');
    var seen = {};
    C.TRACKS.forEach(function (d) {
      ok(!seen[d.id], 'duplicate id ' + d.id); seen[d.id] = 1;
      ok(d.id.length <= 24 && /^[a-z0-9-]+$/.test(d.id), 'bad id ' + d.id);
      ok(d.name && d.tag && d.diff >= 1 && d.diff <= 5 && d.laps >= 1 && d.width >= 15 && d.theme, 'fields on ' + d.id);
    });
    return C.TRACKS.length + ' courses';
  });

  test('no Nintendo names in any course name or tag', function () {
    var banned = /mario|luigi|peach|bowser|yoshi|toad|koopa|wario|donkey|\bdk\b|boo\b|cheep|shy guy|dandelion depths|rainbow road|crown city|whistlestop|starview|great \?|salty|dry bones|kart|nintendo/i;
    C.TRACKS.forEach(function (d) { ok(!banned.test(d.name + ' ' + d.tag), 'banned word in ' + d.id + ': ' + d.name + ' / ' + d.tag); });
  });

  C.TRACKS.forEach(function (d) {
    test('builds closed with finite frames: ' + d.id, function () {
      var Tr = T(d.id), N = Tr.N;
      ok(Math.abs(N - Tr.L / C.DS) < 1, 'N vs L/DS');
      ok(Math.abs(Tr.ds - 1) < 0.01, 'spacing ' + Tr.ds);
      var gap = Math.hypot(Tr.px[0] - Tr.px[N - 1], Tr.py[0] - Tr.py[N - 1], Tr.pz[0] - Tr.pz[N - 1]);
      ok(gap < 1.5, 'loop not closed: ' + gap);
      ['px', 'py', 'pz', 'tx', 'ty', 'tz', 'ux', 'uy', 'uz', 'rx', 'ry', 'rz'].forEach(function (k) { for (var i = 0; i < N; i++) if (!isFinite(Tr[k][i])) throw new Error(k + '[' + i + '] not finite'); });
      for (var i = 0; i < N; i++) if (Tr.uy[i] < 0.75) throw new Error('road too steep or banked at ' + i + ' uy=' + Tr.uy[i].toFixed(2));
      return (Tr.L / 1000).toFixed(2) + ' km, N=' + N;
    });

    test('road surface stays above the ground: ' + d.id, function () {
      var Tr = T(d.id), worst = 1e9, at = -1;
      for (var i = 0; i < Tr.N; i++) { if ((Tr.flag[i] & 1) && !(Tr.flag[i] & 16)) continue; var edge = Tr.py[i] - Math.abs(Tr.ry[i]) * Tr.hw - Tr.groundY; if (edge < worst) { worst = edge; at = i; } }
      ok(worst > 0.25, 'road edge only ' + worst.toFixed(2) + ' m above the ground at ' + at);
      return 'lowest edge ' + worst.toFixed(2) + ' m above ground';
    });

    test('checkpoints: ' + d.id, function () {
      var Tr = T(d.id), K = Tr.cps.length;
      if (KIT.ids[d.id]) {
        eq(K, d.cps, 'gate count');
        ok(K >= 8 && K <= 12, 'gate count range');
        Tr.cps.forEach(function (ci) { ok(!KIT.gateBad(Tr, ci), 'gate ' + ci + ' near a gap/panel/glide/boost'); });
        ok(!!d.cpAnchors, 'anchors recorded');
      } else {
        Tr.cps.forEach(function (ci) { ok(!(Tr.flag[ci] & 1), 'gate on a gap'); });
      }
      for (var k = 1; k < K; k++) ok(Tr.cps[k] > Tr.cps[k - 1], 'gates in order');
      return K + ' gates';
    });

    test('self-intersections keep 9 m between decks: ' + d.id, function () {
      var Tr = T(d.id), N = Tr.N, hw = Tr.hw, lim = 2 * hw + 2, minDy = 1e9, cross = 0, bad = null;
      var cell = Math.ceil(lim), grid = {};
      for (var i = 0; i < N; i += 2) {
        if (Tr.flag[i] & 1) continue;
        var gx = Math.floor(Tr.px[i] / cell), gz = Math.floor(Tr.pz[i] / cell);
        for (var a = -1; a <= 1 && !bad; a++) for (var b = -1; b <= 1 && !bad; b++) {
          var list = grid[(gx + a) + ',' + (gz + b)]; if (!list) continue;
          for (var q = 0; q < list.length; q++) {
            var j = list[q], sep = Math.min((i - j + N) % N, (j - i + N) % N); if (sep < 120) continue;
            var dh = Math.hypot(Tr.px[i] - Tr.px[j], Tr.pz[i] - Tr.pz[j]); if (dh >= lim) continue;
            var dy = Math.abs(Tr.py[i] - Tr.py[j]); cross++; minDy = Math.min(minDy, dy);
            if (dy < 9) { bad = 'samples ' + j + ' and ' + i + ' are ' + dh.toFixed(1) + ' m apart with only ' + dy.toFixed(1) + ' m vertical'; break; }
          }
        }
        var key = gx + ',' + gz; (grid[key] = grid[key] || []).push(i);
      }
      if (bad && ORIGINAL_IDS.indexOf(d.id) < 0) throw new Error(bad);
      return cross ? 'crossover min clearance ' + minDy.toFixed(1) + ' m' + (bad ? ' (original course, left unchanged: ' + bad + ')' : '') : 'no crossovers';
    });

    test('bot finishes unaided, medals ordered: ' + d.id, function () {
      var Tr = T(d.id), r = botLap(Tr, 240);
      ok(r.t != null, 'bot did not finish (stuck at idx ' + r.car.idx + ' lap ' + r.car.lap + ' cp ' + r.car.nextCp + ')');
      ok(r.car.respawns === 0, 'bot needed ' + r.car.respawns + ' respawns');
      ok(!r.ev.cpmiss, 'bot missed a checkpoint');
      var b = r.t, m = { author: b * 0.975 - 4 + (d.authorAdj || 0), gold: b * 1.03 - 3, silver: b * 1.14 - 3, bronze: b * 1.32 - 3 };
      ok(m.author < m.gold && m.gold < m.silver && m.silver < m.bronze, 'medal order');
      var note = 'bot ' + b.toFixed(2) + ' s';
      if (r.ev.glide) note += ', ' + r.ev.glide + ' glides, ' + (r.ev.ring || 0) + ' rings';
      if (r.ev.wall) note += ', ' + r.ev.wall + ' wall hits';
      return note;
    });
  });

  ORIGINAL_IDS.forEach(function (id) {
    test('original core untouched (geometry, gates, bot lap): ' + id, function () {
      var d = C.ALL_TRACKS.find(function (t) { return t.id === id; }), d0 = O.TRACKS.find(function (t) { return t.id === id; });
      eq(JSON.stringify(d.pts), JSON.stringify(d0.pts), 'control points');
      var A = C.buildTrack(d), B = O.buildTrack(d0);
      eq(A.N, B.N, 'N');
      ['px', 'py', 'pz', 'tx', 'ty', 'tz', 'ux', 'uy', 'uz', 'rx', 'ry', 'rz', 'flag'].forEach(function (k) { for (var i = 0; i < A.N; i++) if (A[k][i] !== B[k][i]) throw new Error(k + '[' + i + '] differs'); });
      eq(A.cps.join(','), B.cps.join(','), 'checkpoints');
      eq(A.rings.length, B.rings.length, 'rings');
      function lap(CC, Tr) { var c = CC.newCar(Tr), inp = {}, s = 0; c.started = true; while (c.lap < 1 && s < 120 * 240) { CC.bot(Tr, c, inp); CC.step(Tr, c, inp); c.events.length = 0; s++; } return c.time; }
      var ta = lap(C, A), tb = lap(O, B);
      eq(ta, tb, 'bot lap time');
      return 'bot ' + ta.toFixed(3) + ' s identical';
    });
  });

  KIT.order.forEach(function (id) {
    var d = KIT.defs[id];
    if (!d.hazard || !C.TRACKS.some(function (t) { return t.id === id; })) return;
    test('hazard sinks then respawns on the road: ' + id, function () {
      var Tr = T(id), H = Tr.hazard, N = Tr.N, checked = 0, worst = 0;
      ok(Tr.groundY === H.y || Math.abs(Tr.groundY - H.y) < 0.01, 'ground sits at hazard level');
      for (var i = 0; i < N; i++) ok(Tr.py[i] > H.y + 1.5, 'road at ' + i + ' too close to the hazard');
      for (var start = 37; start < N; start += Math.floor(N / 23)) {
        if (Tr.flag[start] & 1) continue;
        var c = C.newCar(Tr); c.started = true; C.placeAt(Tr, c, start, 30); c.lastRoad = start;
        // put the car beside and below the deck (past the barrier line) and let it fall
        var off = Tr.hw + 30, fx = Tr.px[start] + Tr.rx[start] * off, fz = Tr.pz[start] + Tr.rz[start] * off, near = false;
        for (var q = 0; q < N; q += 3) if (Math.hypot(Tr.px[q] - fx, Tr.pz[q] - fz) < Tr.hw + 30) { near = true; break; }
        if (Math.abs(Tr.bank[start]) > 0.15) near = true; // steeply banked: the sideways shove is not a clean fall
        if (near) continue; // another stretch of road is underneath that spot
        c.x += Tr.rx[start] * off - Tr.ux[start] * 4; c.y += Tr.ry[start] * off - Tr.uy[start] * 4; c.z += Tr.rz[start] * off - Tr.uz[start] * 4; c.ground = false;
        var touched = null, s = 0, inp = { thr: 0, brk: 0, steer: 0, hb: false };
        while (s++ < 120 * 12) {
          C.step(Tr, c, inp);
          var evs = c.events.slice(); c.events.length = 0;
          if (evs.indexOf(H.kind) >= 0) touched = c.time;
          if (evs.indexOf('respawn') >= 0) {
            ok(touched != null, 'respawned without touching the hazard (start ' + start + ')');
            var dt = c.time - touched; worst = Math.max(worst, dt);
            ok(dt <= H.sink + C.DT + 1e-6, 'respawn took ' + dt.toFixed(3) + ' s');
            var S = C.surf(Tr, c.x, c.y, c.z, c.idx, {});
            ok(!(S.flag & 1), 'respawned inside a gap at ' + c.idx);
            ok(Math.abs(S.l) < 1 && S.h > 0 && S.h < 1, 'respawned off the road (h ' + S.h.toFixed(2) + ' l ' + S.l.toFixed(2) + ')');
            checked++; break;
          }
        }
        ok(s < 120 * 12, 'no respawn after falling from ' + start);
      }
      // drive straight off an open edge at speed
      var edges = 0;
      for (var e0 = 0; e0 < N && edges < 4; e0 += 97) {
        if (!(Tr.flag[e0] & 4) || (Tr.flag[e0] & 1)) continue;
        var run = 0; while (run < 80 && (Tr.flag[(e0 + run) % N] & 4)) run++;
        if (run < 80) continue;
        var sank2 = null, c2 = null;
        [1, -1].forEach(function (dir) {
          if (sank2 != null) return;
          c2 = C.newCar(Tr); c2.started = true; C.placeAt(Tr, c2, e0, 40); c2.lastRoad = e0;
          for (var s2 = 0; s2 < 120 * 10; s2++) {
            C.step(Tr, c2, { thr: 1, brk: 0, steer: s2 < 60 ? dir : 0, hb: false });
            var ev2 = c2.events.slice(); c2.events.length = 0;
            if (ev2.indexOf(H.kind) >= 0) sank2 = c2.time;
            if (ev2.indexOf('respawn') >= 0) break;
          }
        });
        ok(sank2 != null, 'driving off the open edge at ' + e0 + ' never sank');
        var S2 = C.surf(Tr, c2.x, c2.y, c2.z, c2.idx, {}); ok(!(S2.flag & 1) && Math.abs(S2.l) < 1, 'edge respawn off the road');
        edges++;
      }
      // anything in a run-up or gap goes back 40 m before the run-up, and from there the bot clears the gap
      H.unsafe.forEach(function (u) {
        var mid = KIT.inRange(u[0] + 5, u[0], u[1]) ? (u[0] + 5) % N : u[0];
        var got = KIT.safeIndex(Tr, mid); ok(H.unsafe.some(function (z) { return z[2] === got; }), 'run-up respawn index ' + got);
        var c = C.newCar(Tr), inp = {}, s = 0, sank = false; c.started = true; C.placeAt(Tr, c, got, H.speed); c.lastRoad = got;
        var target = (u[1] + 400) % N;
        while (s++ < 120 * 30) { C.bot(Tr, c, inp); C.step(Tr, c, inp); if (c.events.indexOf(H.kind) >= 0) sank = true; c.events.length = 0; if (c.ground && KIT.inRange(c.idx, (u[1] + 1) % N, target)) break; }
        ok(!sank, 'bot sank after a run-up respawn at ' + got);
        ok(s < 120 * 30, 'bot never cleared the gap after the run-up respawn at ' + got);
      });
      return checked + ' falls, ' + edges + ' edge exits, worst ' + worst.toFixed(3) + ' s, ' + H.unsafe.length + ' run-up zones';
    });
  });

  test('lava-gorge glide is dead straight, ~219 m, with no rings', function () {
    var Tr = T('lava-gorge-2'), N = Tr.N, runs = [];
    for (var i = 0; i < N; i++) if ((Tr.flag[i] & 16) && !(Tr.flag[(i - 1 + N) % N] & 16)) { var e = i; while (Tr.flag[(e + 1) % N] & 16) e++; runs.push([i, e]); }
    eq(runs.length, 1, 'glide sections');
    var a = runs[0][0], b = runs[0][1], len = (b - a + 1) * Tr.ds;
    ok(Math.abs(len - 219) < 12, 'glide length ' + len.toFixed(1));
    var dx = Tr.px[b] - Tr.px[a], dz = Tr.pz[b] - Tr.pz[a], l = Math.hypot(dx, dz), worst = 0;
    for (i = a; i <= b; i++) worst = Math.max(worst, Math.abs(((Tr.px[i] - Tr.px[a]) * dz - (Tr.pz[i] - Tr.pz[a]) * dx) / l));
    ok(worst < 1.0, 'glide bends ' + worst.toFixed(2) + ' m');
    eq(Tr.rings.length, 0, 'rings');
    // the landing continues in the same straight line
    var c = b + 30, dev = Math.abs(((Tr.px[c] - Tr.px[a]) * dz - (Tr.pz[c] - Tr.pz[a]) * dx) / l);
    ok(dev < 2, 'landing leaves the glide line by ' + dev.toFixed(2) + ' m');
    return len.toFixed(0) + ' m, max bend ' + worst.toFixed(2) + ' m';
  });

  test('glide sections are reachable at launch speed', function () {
    var notes = [];
    C.TRACKS.forEach(function (d) {
      var Tr = T(d.id), N = Tr.N;
      for (var i = 0; i < N; i++) if ((Tr.flag[i] & 16) && !(Tr.flag[(i - 1 + N) % N] & 16)) {
        // drive the bot from 400 m before the glide and confirm it glides and lands on the far side
        var start = (i - 400 + N) % N; while (Tr.flag[start] & 1) start = (start - 1 + N) % N;
        var c = C.newCar(Tr), inp = {}, s = 0, glided = false, landed = false, log = []; c.started = true; C.placeAt(Tr, c, start, 60);
        while (s++ < 120 * 25) { C.bot(Tr, c, inp); C.step(Tr, c, inp); c.events.forEach(function (e) { if (log.length < 12) log.push(e + '@' + c.idx); }); if (c.events.indexOf('glide') >= 0) glided = true; if (glided && c.events.indexOf('landglide') >= 0) landed = true; if (c.events.indexOf('respawn') >= 0) break; c.events.length = 0; if (landed) break; }
        ok(glided && landed, d.id + ': glide at ' + i + (glided ? ' never landed' : ' never deployed') + ' [' + log.join(' ') + ']');
        notes.push(d.id.split('-')[0]);
      }
    });
    return notes.length + ' glide sections';
  });

  test('bank smoothing and rolling contact stay opt-in', function () {
    var on = KIT.order.filter(function (id) { return KIT.defs[id].smoothBank && C.TRACKS.some(function (t) { return t.id === id; }); });
    ORIGINAL_IDS.forEach(function (id) { var d = C.ALL_TRACKS.find(function (t) { return t.id === id; }); ok(!d.smoothBank && !d.rolling, id + ' opted in'); });
    on.forEach(function (id) { var Tr = T(id); for (var i = 0; i < Tr.N; i++) ok(Math.abs(Tr.bank[i]) <= 0.2 + 1e-6, id + ' bank ' + Tr.bank[i]); });
    return on.length + ' courses smooth their bank';
  });

  test('drift boost: hold through a turn for blue, orange, rainbow; release to boost', function () {
    var Tr = T('red-rock-2'), out = [];
    [[0.5, 0], [0.9, 1], [2.0, 2], [3.4, 3]].forEach(function (cs) {
      var c = C.newCar(Tr); c.started = true; c.ground = true; c.speed = 45; c.steerS = 0.8; c.boostT = 0;
      var tiers = 0, boosted = 0, steps = Math.round(cs[0] / C.DT);
      for (var s = 0; s <= steps; s++) {
        var holding = s < steps; c.events.length = 0;
        KIT.drift(Tr, c, { hb: holding });
        if (c.events.indexOf('dtier') >= 0) tiers = c.driftTier;
        if (c.events.indexOf('dboost') >= 0) boosted = c.dboost;
      }
      eq(tiers, cs[1], 'tier after ' + cs[0] + ' s'); eq(boosted, cs[1], 'boost tier after ' + cs[0] + ' s');
      eq(c.boostT, cs[1] ? KIT.DRIFT.TIER_BOOST[cs[1] - 1] : 0, 'boost length');
      out.push(cs[0] + ' s -> tier ' + tiers);
    });
    // a hard wall hit or a long jump drops the charge
    var c2 = C.newCar(Tr); c2.started = true; c2.ground = true; c2.speed = 45; c2.steerS = 0.8;
    for (var k = 0; k < 150; k++) { c2.events.length = 0; KIT.drift(Tr, c2, { hb: true }); }
    ok(c2.driftTier >= 1, 'charged'); c2.events = ['wall']; c2.wallImpact = 20; KIT.drift(Tr, c2, { hb: true }); eq(c2.driftOn, false, 'wall cancels');
    // and real driving: the full physics step charges a drift on a bend
    var c3 = C.newCar(Tr), inp = {}, got = 0; c3.started = true;
    for (k = 0; k < 120 * 40 && !got; k++) { C.bot(Tr, c3, inp); inp.hb = Math.abs(c3.steerS) > 0.3 || c3.driftOn; C.step(Tr, c3, inp); if (c3.events.indexOf('dtier') >= 0) got = 1; c3.events.length = 0; }
    ok(got, 'a drift charged while driving the course');
    return out.join(', ');
  });

  /* league rules */
  var L = C.LEAGUE;
  test('daily rotation: past days fixed, retired courses gone, no stalls', function () {
    // what Oct 1-15 showed before the course list changed
    var before = ['golden-hour', 'red-rock', 'skyline', 'neon-helix', 'glacier', 'cloud-ridge', 'coral-coast', 'quarry-hollow', 'prism-ribbon', 'lava-gorge'];
    for (var d = 0; d <= 13; d++) eq(L.dailyTrack(L.dayKey(new Date(Date.UTC(2026, 9, 1 + d)))), before[d % 10], 'day ' + (d + 1));
    eq(L.dailyTrack('2026-10-15'), 'neon-helix', 'Oct 15');
    eq(L.CODE_ORDER.slice(0, 20).join(','), before.concat(['meridian-boulevard', 'summit-express', 'orbit-yard', 'starfall-ridge', 'jade-ruins', 'cascade-caverns', 'midnight-matinee', 'mirage-speedway', 'victory-bowl', 'obsidian-keep']).join(','), 'old code order intact');
    var live = C.TRACKS.map(function (t) { return t.id; }), prev = null, seen = {};
    for (d = 0; d < 90; d++) {
      var key = L.dayKey(new Date(Date.UTC(2026, 9, 16 + d))), id = L.dailyTrack(key);
      ok(live.indexOf(id) >= 0, key + ' maps to retired or unknown ' + id);
      ok(id !== prev, key + ' repeats ' + id); prev = id; seen[id] = 1;
    }
    eq(Object.keys(seen).length, live.length, 'every course comes up within 90 days');
    C.TRACKS.forEach(function (t) { if (t.joins) ok(/^\d{4}-\d\d-\d\d$/.test(t.joins), t.id + ' join date'); });
    eq(L.CODE_ORDER.length, 45, 'challenge code order only grows');
    return 'Oct 16 -> ' + L.dailyTrack('2026-10-16') + ', Oct 17 -> ' + L.dailyTrack('2026-10-17');
  });
  test('Elo is zero-sum and DNF loses to finishers', function () {
    var cases = [
      [{ id: 'a', e: 1000, t: 60000 }, { id: 'b', e: 1000, t: 61000 }],
      [{ id: 'a', e: 1400, t: 60000 }, { id: 'b', e: 900, t: 0 }, { id: 'c', e: 1100, t: 70000 }, { id: 'd', e: 1000, t: 0 }],
      [{ id: 'a', e: 1000, t: 0 }, { id: 'b', e: 1000, t: 0 }]
    ];
    cases.forEach(function (cs) { var d = L.elo(cs), sum = 0; Object.keys(d).forEach(function (k) { sum += d[k]; }); eq(sum, 0, 'sum'); });
    var d2 = L.elo(cases[1]); ok(d2.c > 0 || d2.c >= d2.b, 'finisher gains vs DNF'); ok(d2.b < 0 && d2.d < 0, 'DNFs lose');
    eq(L.elo(cases[2]).a, 0, 'two DNFs draw');
    eq(L.tier(899)[0], 'Bronze'); eq(L.tier(900)[0], 'Silver'); eq(L.tier(1100)[0], 'Gold'); eq(L.tier(1300)[0], 'Platinum'); eq(L.tier(1500)[0], 'Diamond'); eq(L.tier(1700)[0], 'Champion');
  });
  test('overall standings: top-50 and top-100 bonuses', function () {
    var p = {}; for (var i = 0; i < 120; i++) p['d' + i] = { best: { x: 1000 + i } };
    var o = L.overall(p, ['x']), by = {}; o.forEach(function (r) { by[r.id] = r.pts; });
    eq(by.d0, 35); eq(by.d2, 20); eq(by.d3, 5); eq(by.d49, 5); eq(by.d50, 3); eq(by.d99, 3); eq(by.d100, 1); eq(by.d119, 1);
  });
  test('overall standings: 35 record, 20 podium, 10 finish', function () {
    var p = { a: { best: { x: 10, y: 30 } }, b: { best: { x: 12, y: 20 } }, c: { best: { x: 11, y: 40 } }, d: { best: { x: 13, y: 50 } } };
    var o = L.overall(p, ['x', 'y']), by = {}; o.forEach(function (r) { by[r.id] = r; });
    eq(by.a.pts, 35 + 20); eq(by.b.pts, 20 + 35); eq(by.c.pts, 20 + 20); eq(by.d.pts, 5 + 5);   // 4th place: top 50 eq(o[3].id, 'd'); eq(by.a.records, 1); eq(by.c.podiums, 2); eq(by.d.podiums, 0);
  });
})();
