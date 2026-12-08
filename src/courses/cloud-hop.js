/* Cloud Hop: a road strung between floating islands high above the clouds, with two island-to-island jumps and a long arc past a rainbow. */
(function () {
  var P = CORE.KIT.path(0, 0, 60, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(100).boost(40).straight(40);
  m('cloud-gap');
  P.gap(40,-3).straight(70);
  m('sky-bend');
  P.turn(90,80,2).straight(80);
  m('island-hop');
  P.gap(40,-3).straight(70);
  m('rainbow-arc');
  P.turn(110,90,3).straight(100).boost(40);
  m('sky-garden');
  P.turn(-70,80).straight(60).gap(36,-2).straight(60).turn(70,80);
  P.turn(92.95, 85, 1.000).straight(335.39, 1.000).turn(67.05, 85, 1.000);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'cloud-hop', name: 'Cloud Hop', tag: 'Island-to-island jumps above the clouds', diff: 3, laps: 3, width: 24, bank: 12, theme: 'alpine', cps: 8, cpAnchors: [251,409,614,819,1023,1228,1433,1637], groundY: -60, nopillars: true, short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
