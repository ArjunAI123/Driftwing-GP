/* Out of the lobby, a slalom down the aisle, hops over the seat rows, across the stage, through the screen and backstage, a helix up to the balcony that crosses its own entry, along the balcony and a jump off its end. */
(function () {
  var P = CORE.KIT.path(0, 0, 2, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('lobby');
  P.straight(50).boost(50).straight(50); m('aisle');
  P.turn(90, 50).straight(30).turn(25, 60).turn(-50, 60).turn(25, 60).straight(40); m('seat-hops');
  P.straight(30, 1).gap(14, -1).straight(25).gap(14, -1).straight(30); m('stage');
  P.turn(-90, 60).straight(140); m('screen');
  P.turn(90, 50).straight(70); m('backstage');
  P.turn(90, 50).straight(220); m('helix');
  P.turn(90, 45, 4).turn(90, 50, 4).turn(90, 55, 4).turn(90, 60, 4); m('balcony');
  P.straight(200, 1); m('balcony-end'); P.turn(90, 60).straight(200).straight(40, 1).gap(35, -6).straight(60, -6).straight(129, -3); m('lobby-turn'); P.turn(90, 60, -2).straight(20);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'midnight-matinee-2', name: 'Midnight Matinee', tag: 'Aisle slalom, seat hops, balcony jump', diff: 3, laps: 3, width: 22, bank: 10, theme: 'cinema', groundY: -1.6, cps: 9, cpAnchors: [240, 516, 719, 959, 1199, 1438, 1678, 1918, 2157], succeeds: 'midnight-matinee', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
