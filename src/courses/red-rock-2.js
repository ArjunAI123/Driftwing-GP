/* Banked canyon switchbacks, a ramp onto the mesas, two mesa-to-mesa jumps, a turn on the last mesa top, under the stone arch, down a slot canyon and back along the canyon floor. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('start');
  P.straight(50).boost(50).straight(80); m('switchbacks');
  P.turn(70, 70, 1).turn(-140, 60, 1).turn(70, 70, 1); m('mesa-ramp');
  P.straight(220, 30); m('mesa-tops');
  P.straight(80).gap(40, -4).straight(60).gap(40, -4).straight(40); m('mesa-turn');
  P.turn(120, 70); m('arch');
  P.straight(100, -8); m('slot');
  P.turn(-60, 90, -6).straight(150, -6); m('after-slot');
  P.turn(120, 90, -2); m('canyon-floor'); P.straight(150, -1).turn(-30, 180).turn(60, 180).turn(-30, 180).straight(200, -1).turn(25, 150).turn(-25, 150); m('west-end');
  P.straight(195).turn(90, 80).straight(100).turn(-20, 150).turn(40, 150).turn(-20, 150).straight(53).turn(90, 80, -1).straight(120);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'red-rock-2', name: 'Red Rock Canyon', tag: 'Canyon switchbacks, mesa jumps, slot canyon', diff: 3, laps: 3, width: 22, bank: 16, theme: 'canyon', cps: 10, cpAnchors: [313, 626, 970, 1253, 1566, 1879, 2192, 2505, 2819, 3132], succeeds: 'red-rock', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
