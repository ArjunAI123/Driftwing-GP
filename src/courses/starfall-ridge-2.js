/* Night switchback hairpins up the mountain, an open knife-edge ridge, a loop round the summit observatory that crosses the ridge road, a long valley glide, a crevasse jump and a winding pine descent. */
(function () {
  var P = CORE.KIT.path(0, 0, 12, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('start');
  P.straight(50).boost(50).straight(60); m('switchbacks');
  P.turn(90, 60, 3).straight(100, 9).turn(-180, 42, 4).straight(100, 9).turn(180, 42, 4).straight(100, 9); m('ridge');
  P.turn(-90, 110, 2).open().straight(220, 4); P.open(false); m('observatory');
  P.turn(90, 60, 3).turn(90, 66, 3).turn(90, 72, 3).turn(90, 78, 3); m('launch');
  P.straight(50).panel(30, 5).glide(380, -36); m('landing');
  P.straight(40).straight(30, 1).gap(22, -3).straight(40, -1); m('u-turn');
  P.turn(-180, 200, -8); m('pines');
  P.straight(150, -4).turn(-30, 160, -2).turn(60, 160, -3).turn(-30, 160, -2).straight(200, -4).turn(25, 140, -1).turn(-25, 140, -1); m('home');
  P.straight(200, 1).turn(-20, 200).turn(40, 200).turn(-20, 200).straight(334, 1).turn(-90, 90).turn(-90, 90, 1).straight(286);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'starfall-ridge-2', name: 'Starfall Ridge', tag: 'Switchbacks, observatory loop, valley glide', diff: 4, laps: 3, width: 24, bank: 14, theme: 'starpeak', cps: 10, cpAnchors: [460, 919, 1379, 1663, 2298, 2758, 3217, 3677, 4137, 4596], succeeds: 'starfall-ridge', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
