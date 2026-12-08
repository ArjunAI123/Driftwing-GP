/* Desert Drift: wide sand-dune sweepers built for long drifts, a mesa hairpin, the oasis and the dust bowl. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(110);
  m('dune-sweep');
  P.turn(120,110).straight(70);
  m('mesa-hairpin');
  P.turn(-150,85).straight(120).boost(40);
  m('oasis');
  P.turn(110,120,3).straight(90,-3);
  m('dust-bowl');
  P.turn(-60,140).turn(90,110);
  P.turn(108.80, 100, 0.000).straight(873.40, 0.000).turn(141.20, 100, 0.000);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'desert-drift', name: 'Desert Drift', tag: 'Huge sweeping drift corners in the dunes', diff: 2, laps: 3, width: 26, bank: 14, theme: 'canyon', cps: 8, cpAnchors: [305,609,914,1219,1523,1828,2133,2437], short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
