/* Cloud Hop: a road strung between floating islands high above a sea of cloud. Island-to-island jumps, the rainbow climb, the sky-garden esses, the high hop, the cloud spiral that dives under itself, the sky sweep and the cloud-castle jump. */
(function () {
  var P = CORE.KIT.path(0, 0, 60, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(100).boost(40).straight(40);
  m('cloud-gap'); P.gap(42,-3).straight(100);
  m('sky-bend'); P.turn(90,80,2).straight(80);
  m('island-hop'); P.gap(40,-3).straight(70).straight(30,2).gap(40,-3).straight(80);
  m('rainbow-arc'); P.turn(90,110,12).straight(220,10).boost(40);
  m('sky-garden'); P.turn(-50,80,1).turn(100,80).turn(-50,80,-1);
  m('high-hop'); P.straight(40,2).gap(46,-6).straight(80,-2);
  m('cloud-spiral'); P.turn(360,72,-16).straight(40,-1);
  m('sky-sweep'); P.turn(90,100,-2).straight(60);
  m('cloud-castle'); P.straight(30,1).gap(40,-3).straight(70);
  m('home');
  P.turn(69.80, 62, 3.33).straight(487.03, 3.33).turn(20.20, 62, 3.33);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'cloud-hop', name: 'Cloud Hop', tag: 'Five island jumps, a rainbow climb and a corkscrew spiral above the clouds', diff: 3, laps: 3, width: 26, bank: 12, theme: 'skyland', cps: 10, groundY: -60, nopillars: true, cpAnchors: [282,598,845,1127,1409,1691,1973,2255,2536,2818], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
