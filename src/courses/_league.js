/* ===== DRIFTWING GP league rules (pure, no THREE): daily rotation, Elo, standings ===== */
(function (C) {
  'use strict';
  var L = C.LEAGUE = {};
  L.EPOCH = '2026-10-01';           // day 0 of the daily rotation
  var DAY = 86400000;
  function ms(key) { var p = key.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  L.dayKey = function (d) { d = d || new Date(); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); };
  L.daysSince = function (key) { return Math.round((ms(key) - ms(L.EPOCH)) / DAY); };
  // A course enters the rotation on its join date and leaves on its retire date, so changing
  // the course list never changes a day that has already happened.
  L.EPOCH2 = '2026-10-16';           // from this day the pick is hashed, so courses joining on consecutive days cannot stall it
  function all() { return C.ALL_TRACKS || C.TRACKS; }
  L.rotation = function (key) { return all().filter(function (t) { return (t.joins || L.EPOCH) <= key && (!t.retires || key < t.retires); }).map(function (t) { return t.id; }); };
  function hashKey(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prevDay(key) { return L.dayKey(new Date(ms(key) - DAY)); }
  var memo = {};
  L.dailyTrack = function (key) {
    if (memo[key]) return memo[key];
    var rot = L.rotation(key), n = L.daysSince(key), pick;
    if (!rot.length) throw new Error('Driftwing GP: empty daily rotation');
    if (key < L.EPOCH2) pick = rot[((n % rot.length) + rot.length) % rot.length];
    else {
      var h = hashKey('apex-daily:' + key); pick = rot[h % rot.length];
      if (rot.length > 1 && pick === L.dailyTrack(prevDay(key))) pick = rot[(h + 1) % rot.length];
    }
    return (memo[key] = pick);
  };
  // Offline challenge codes number courses by this frozen list; never reorder it, only append.
  L.CODE_ORDER = ['golden-hour', 'red-rock', 'skyline', 'neon-helix', 'glacier', 'cloud-ridge', 'coral-coast', 'quarry-hollow', 'prism-ribbon', 'lava-gorge',
    'meridian-boulevard', 'summit-express', 'orbit-yard', 'starfall-ridge', 'jade-ruins', 'cascade-caverns', 'midnight-matinee', 'mirage-speedway', 'victory-bowl', 'obsidian-keep',
    'red-rock-2', 'jade-ruins-2', 'meridian-boulevard-2', 'quarry-hollow-2', 'midnight-matinee-2', 'cascade-caverns-2', 'starfall-ridge-2', 'neon-helix-2', 'lava-gorge-2', 'prism-ribbon-2', 'gus-loop',
    'backyard-grand-prix', 'ocean-floor-drive', 'arcade-overload', 'sky-bazaar', 'orbit-station', 'overclock',
    'gumdrop-gulch', 'snowball-sprint', 'harbor-hustle', 'neon-alley', 'desert-drift', 'volcano-hop', 'toy-box-turbo', 'cloud-hop'];

  /* Multiplayer Elo: pairwise, zero-sum. A DNF loses to any finisher. */
  L.elo = function (list) {
    var n = list.length, out = {};
    list.forEach(function (a) { out[a.id] = 0; });
    if (n < 2) return out;
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
      var a = list[i], b = list[j], aD = !(a.t > 0), bD = !(b.t > 0), res, margin;
      if (aD && bD) res = 0.5; else if (aD) res = 0; else if (bD) res = 1; else res = a.t < b.t ? 1 : a.t > b.t ? 0 : 0.5;
      margin = aD || bD ? 1 : Math.abs(a.t - b.t) / Math.min(a.t, b.t);
      var exp = 1 / (1 + Math.pow(10, ((b.e || 1000) - (a.e || 1000)) / 400));
      var d = Math.round((32 / (n - 1)) * (1 + Math.min(1, 10 * margin)) * (res - exp));
      out[a.id] += d; out[b.id] -= d;
    }
    return out;
  };
  L.tier = function (e) {
    return e >= 1700 ? ['Champion', '#ff5fae'] : e >= 1500 ? ['Diamond', '#7fe3ff'] : e >= 1300 ? ['Platinum', '#9fe2c9'] :
      e >= 1100 ? ['Gold', '#f6c443'] : e >= 900 ? ['Silver', '#c8d1df'] : ['Bronze', '#c98149'];
  };
  /* Overall standings, per course (best tier only): 35 record, 20 podium, 5 top 50, 3 top 100, 1 any other finish */
  L.PTS_FINISH = 1; L.PTS_PODIUM = 20; L.PTS_RECORD = 35;   // per course: the best tier reached counts
  L.PTS_TOP50 = 5; L.PTS_TOP100 = 3;   // top 50, top 100; any other finish earns PTS_FINISH (tiers never stack)
  L.overall = function (players, trackIds) {
    var pts = {}, pod = {}, rec = {};
    trackIds.forEach(function (id) {
      Object.keys(players).filter(function (k) { return players[k].best && players[k].best[id] > 0; })
        .sort(function (a, b) { return players[a].best[id] - players[b].best[id]; })
        .forEach(function (k, r) { pts[k] = (pts[k] || 0) + (r === 0 ? L.PTS_RECORD : r < 3 ? L.PTS_PODIUM : r < 50 ? L.PTS_TOP50 : r < 100 ? L.PTS_TOP100 : L.PTS_FINISH); if (r < 3) pod[k] = (pod[k] || 0) + 1; if (r === 0) rec[k] = (rec[k] || 0) + 1; });
    });
    return Object.keys(pts).map(function (k) { return { id: k, pts: pts[k], podiums: pod[k] || 0, records: rec[k] || 0 }; })
      .sort(function (a, b) { return b.pts - a.pts || b.records - a.records || b.podiums - a.podiums; });
  };
})(CORE);
