/* Island-hopping jumps over the river, an open cliff ledge, a tunnel through the cliff, the run behind the falls, the climb to the head of the cascade and a glide down it, then the rapids and riverbank home. Water swallows anything that falls in. */
(function () {
  var P = CORE.KIT.path(0, 0, 10, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('start');
  P.straight(50).boost(50).straight(30, -3); m('islands');
  P.straight(40, 1).gap(25, -1.5).straight(45).gap(25, -1.5).straight(45).gap(25, -1).straight(50); m('ledge');
  P.turn(90, 80, 2).open().straight(200, 14); P.open(false); m('cave');
  P.turn(-90, 70, 2).straight(150, 2); m('falls');
  P.turn(90, 80, 1).straight(120, 1); m('climb');
  P.turn(90, 70, 6).straight(150, 8); m('head');
  P.panel(30, 4).glide(260, -30); m('pool');
  P.straight(40, -1).turn(-20, 150, -1).turn(20, 150, -1).straight(200, -1); m('rapids'); P.turn(90, 80, -1).open().straight(140, -1).turn(15, 160).turn(-30, 160).turn(15, 160); P.open(false); P.straight(172, 1); m('bank'); P.turn(90, 80, 0).straight(88, 1);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'cascade-caverns-2', name: 'Cascade Caverns', tag: 'Island hops, cliff tunnel, cascade glide', diff: 4, laps: 3, width: 24, bank: 12, theme: 'falls', groundY: 0, nopillars: true, cps: 10, hazard: { y: 0, kind: 'water', sink: 0.5, runup: 240, jumpRunup: 120 }, cpAnchors: [366, 533, 800, 1066, 1333, 1446, 1866, 2132, 2399, 2665], succeeds: 'cascade-caverns', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
