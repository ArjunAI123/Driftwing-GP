/* Neon Alley: downtown at night. A boosted start, a three-corner chicane between towers, the boulevard, a jump off the overpass and back past the arcades. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(110).boost(40).straight(40);
  m('chicane');
  P.turn(90,40).straight(70).turn(-90,40).straight(70).turn(90,40);
  m('boulevard');
  P.straight(150);
  m('overpass');
  P.straight(90,8).gap(30,-8).straight(60);
  m('arcade-row');
  P.turn(90,45).straight(120).boost(40);
  m('zigzag');
  P.turn(-60,50).turn(120,50).turn(-60,50).straight(60);
  m('plaza');
  P.turn(45,60);
  P.turn(53.05, 50, 0.000).straight(466.66, 0.000).turn(81.95, 50, 0.000);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'neon-alley', name: 'Neon Alley', tag: 'Night-city chicanes and an overpass jump', diff: 3, laps: 3, width: 22, bank: 10, theme: 'neon', cps: 8, cpAnchors: [220,440,659,879,1105,1319,1538,1758], short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
