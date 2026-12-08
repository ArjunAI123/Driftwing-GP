/* Volcano Hop: round and up a smoking volcano. The first lava hop, the climb up the flank, round the crater rim, the plunge, the second and third hops, the ash field and the lava falls. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(80).boost(40).straight(60,4);
  m('first-hop'); P.gap(42,-4).straight(140);
  m('flank-climb'); P.turn(90,110,10).straight(200,12).turn(45,110,6);
  m('crater-rim'); P.turn(45,160,3).straight(80,1).turn(-25,150).turn(25,150).straight(80);
  m('plunge'); P.straight(200,-22).turn(-30,120,-4);
  m('second-hop'); P.straight(40,2).gap(40,-5).straight(90);
  m('ash-field'); P.turn(-50,55).turn(100,55).turn(-50,55).straight(30).turn(100,90);
  m('third-hop'); P.straight(60,4).gap(42,-6).straight(140);
  m('lava-falls'); P.turn(40,90).turn(-40,90).straight(80).boost(40);
  m('obsidian-esses'); P.turn(90,80,2).straight(60,2).turn(-40,80,-1).turn(80,80,-1).turn(-40,80,-1);
  m('home');
  P.turn(25.55, 70, -0.67).straight(459.86, -0.67).turn(-5.55, 70, -0.67);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'volcano-hop', name: 'Volcano Hop', tag: 'Up the volcano, round the crater rim and three jumps across the lava', diff: 3, laps: 3, width: 26, bank: 14, theme: 'lava', cps: 10, nopillars: true, cpAnchors: [313,627,940,1253,1614,1880,2193,2480,2819,3133], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
