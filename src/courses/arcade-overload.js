/* Inside a retro arcade cabinet: in through the coin slot, a zig-zag down the pinball table with a jump between the flippers, a drift loop round the giant joystick that crosses over itself, then out along the arcade row and through a pixel city. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(50).boost(50).straight(40); m('coin-slot');
  P.straight(120); m('pinball');
  P.turn(90, 70, 1).turn(-35, 70, 2).turn(70, 70, 3).turn(-70, 70, 3).turn(35, 70, 2).straight(40, 2).gap(28, -3).straight(50, -1); m('joystick');
  P.turn(-90, 58, 5).turn(-90, 62, 5).turn(-90, 67, 5).turn(-90, 72, 5); m('pixel-city');
  P.straight(60, -2).turn(90, 80, -2); m('west');
  P.straight(80, -2).turn(-20, 120, -1).turn(40, 120, -3).turn(-20, 120, -1).straight(80, -4); m('arcade-row');
  P.turn(90, 80, -2).straight(100, -3).turn(25, 110, -2).turn(-50, 110, -2).turn(25, 110, -1).straight(124, -4); m('home');
  P.turn(90, 80, 0).straight(68, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'arcade-overload', name: 'Arcade Overload', tag: 'Pinball jump, joystick loop, pixel city', diff: 3, laps: 3, width: 24, bank: 14, theme: 'arcade', cps: 10, authorAdj: 1, cpAnchors: [218,436,635,872,1090,1309,1527,1745,1963,2181], joins: '2026-10-22',
    map: pts, zones: zones
  });
})();
