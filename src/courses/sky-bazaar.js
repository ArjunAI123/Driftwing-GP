/* A floating desert market: a market-street start, a sagging rope bridge with open edges, jumps from island to island, a corkscrew down round a minaret, and the high road back past the hot-air balloons. */
(function () {
  var P = CORE.KIT.path(0, 0, 60, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(40).boost(50).straight(90); m('rope-bridge');
  P.open().straight(70, -3).straight(70, 3); P.open(false); m('islands');
  P.straight(40, 1).gap(32, -3).straight(50).turn(90, 75, -1).straight(30, 1).gap(32, -3).straight(60, -1); m('minaret');
  P.turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5); m('balloons');
  P.straight(277, 6).turn(-90, 80, 3); m('high-road');
  P.straight(150, 5).turn(-25, 140, 2).turn(50, 140, 4).turn(-25, 140, 2).open().straight(140, 3).straight(120, 4); P.open(false); m('home');
  P.turn(-90, 80, 3).turn(-90, 80, 4);
  P.straight(100, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'sky-bazaar', name: 'Sky Bazaar', tag: 'Rope bridges, island jumps, minaret corkscrew', diff: 4, laps: 3, width: 24, bank: 12, theme: 'bazaar', groundY: -150, nopillars: true, cps: 10, authorAdj: 1, cpAnchors: [237,474,712,949,1186,1423,1660,1897,2135,2372], joins: '2026-10-23',
    map: pts, zones: zones
  });
})();
