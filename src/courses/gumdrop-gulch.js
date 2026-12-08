/* Gumdrop Gulch: a sweet-shop valley. Down the lollipop lane, over the chocolate river, round the gumdrop hills and home past the candy-stripe posts. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(60).boost(40).straight(90);
  m('lollipop-lane');
  P.turn(85,70,2).straight(110,4);
  m('choc-river');
  P.straight(50).gap(36,-3).straight(80);
  m('gumdrop-hills');
  P.turn(-70,80,3).turn(130,60,-2).straight(120,-4);
  m('candy-canes');
  P.turn(-45,90).turn(90,80).turn(-45,90).straight(80);
  m('caramel-curve');
  P.turn(60,75).straight(90).boost(40).straight(60);
  m('home');
  P.turn(86.05, 70, 0.000).straight(601.92, 0.000).turn(68.95, 70, 0.000);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'gumdrop-gulch', name: 'Gumdrop Gulch', tag: 'Lollipop lanes and a chocolate-river jump', diff: 2, laps: 3, width: 24, bank: 14, theme: 'candy', cps: 8, cpAnchors: [259,520,776,1035,1294,1553,1811,2070], short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
