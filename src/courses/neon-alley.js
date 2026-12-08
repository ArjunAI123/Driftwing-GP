/* Neon Alley: downtown at night. A boosted start, the three-block chicane, the arcade row, up the on-ramp to the elevated freeway, the overpass jump, the zigzag, the back street, over the glass skybridge and down the boulevard home. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(110).boost(40).straight(50);
  m('chicane'); P.turn(90,40).straight(70).turn(-90,40).straight(70).turn(90,40).straight(60);
  m('arcade-row'); P.straight(130).boost(40);
  m('on-ramp'); P.turn(90,60,4).straight(140,8);
  m('freeway'); P.turn(-180,95,2).straight(120);
  m('overpass'); P.straight(40,1).gap(34,-5).straight(80,-6);
  m('zigzag'); P.turn(-60,50,-1).turn(120,50,-1).turn(-60,50).straight(40);
  m('back-street'); P.turn(-90,60).straight(200,8);
  m('skybridge'); P.turn(-90,60,4).straight(150,5).turn(-90,60,4);
  m('home');
  P.turn(130.70, 60, -7.67).straight(536.95, -7.67).turn(139.30, 60, -7.67);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'neon-alley', name: 'Neon Alley', tag: 'City-block chicanes, an elevated freeway, an overpass jump and a glass skybridge', diff: 3, laps: 3, width: 26, bank: 12, theme: 'neon', cps: 10, nopillars: true, cpAnchors: [297,593,890,1187,1515,1780,2077,2374,2671,2967], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
