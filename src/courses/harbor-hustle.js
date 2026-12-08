/* Harbor Hustle: a working harbour. Along the quay, a jump between piers, a tight run through the container stacks, past the cranes and the lighthouse. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(140);
  m('quay');
  P.turn(90,60).straight(90);
  m('pier-jump');
  P.straight(40,2).gap(34,-2).straight(70);
  m('containers');
  P.turn(90,50).straight(60).turn(-90,50).straight(60).turn(-90,50).straight(60).turn(90,50);
  m('crane-row');
  P.straight(110).boost(40).straight(40);
  m('lighthouse');
  P.turn(90,70).straight(60);
  P.turn(84.15, 65, 0).straight(687.57, 0).turn(95.85, 65, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'harbor-hustle', name: 'Harbor Hustle', tag: 'Quayside sprint and a pier-to-pier jump', diff: 2, laps: 3, width: 24, bank: 12, theme: 'ocean', cps: 8, cpAnchors: [246,491,737,983,1228,1474,1720,1965], groundY: -6, short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
