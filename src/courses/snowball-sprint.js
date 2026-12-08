/* Snowball Sprint: a mountain run. Off the summit, a banked slalom between snowmen, the big ski-jump, the mogul field, round the frozen lake, through the ice cave and up the switchbacks back to the summit. */
(function () {
  var P = CORE.KIT.path(0, 0, 40, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(70).boost(40).straight(110,-8);
  m('slalom'); P.turn(-45,75,-4).turn(90,75,-5).turn(-90,75,-5).turn(90,75,-5).turn(-45,75,-4);
  m('ski-jump'); P.straight(80,2).gap(52,-8).straight(110,-5);
  m('moguls'); P.straight(60,2).straight(60,-3).straight(60,2).straight(60,-3);
  m('frozen-lake'); P.turn(180,95).straight(100);
  m('ice-cave'); P.turn(-40,110).turn(40,110).straight(40);
  m('switchbacks'); P.turn(-90,55,3).straight(90,8).turn(180,40,4).straight(90,8).turn(-180,40,4).straight(90,8).turn(90,55,3);
  m('summit-road'); P.straight(60,2).turn(-35,150,1).turn(35,150,1).boost(40);
  m('home');
  P.turn(47.95, 80, 0.67).straight(452.09, 0.67).turn(132.05, 80, 0.67);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'snowball-sprint', name: 'Snowball Sprint', tag: 'A downhill slalom, a big ski-jump and switchbacks back to the summit', diff: 3, laps: 3, width: 28, bank: 14, theme: 'alpenglow', cps: 10, nopillars: true, cpAnchors: [313,626,940,1253,1566,1879,2192,2505,2819,3132], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
