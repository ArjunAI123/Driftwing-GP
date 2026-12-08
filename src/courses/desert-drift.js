/* Desert Drift: wide sand-dune sweepers built for long drifts, a dune-crest jump, the mesa hairpin, the canyon run, the oasis and the dust-bowl carousel. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(120).boost(40).straight(60);
  m('dune-sweep'); P.turn(100,120,4).straight(60,2);
  m('dune-crest'); P.straight(60,4).gap(40,-6).straight(100,-4);
  m('mesa-hairpin'); P.turn(-170,65).straight(100).boost(40);
  m('canyon-run'); P.turn(180,90,-3).straight(150,-3).turn(-40,140).turn(40,140).straight(80);
  m('oasis'); P.turn(70,130,2).straight(200,-2).turn(30,150,2).turn(-30,150,-2);
  m('dust-bowl'); P.turn(-70,110,3).straight(40,2).turn(175,92,-3).straight(60,-2);
  m('mirage-esses'); P.turn(-35,180,2).turn(70,180,3).turn(-35,180,-2);
  m('home');
  P.turn(-18.65, 100, 1.00).straight(273.19, 1.00).turn(93.65, 100, 1.00);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'desert-drift', name: 'Desert Drift', tag: 'Huge drift sweepers, a dune-crest jump and the dust bowl carousel', diff: 2, laps: 3, width: 30, bank: 14, theme: 'canyon', cps: 10, nopillars: true, cpAnchors: [334,667,963,1335,1669,2002,2336,2670,3004,3337], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
