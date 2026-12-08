/* Orbit Station: out of the hangar bay, along the solar truss, a climbing spiral round the habitat ring, a jump
   between modules, an asteroid slalom, a zero-g glide past the Moon, down the elevator tether and home to dock.
   All of it in open space, with the Earth, the Moon and the planets in view. */
(function () {
  var P = CORE.KIT.path(0, 0, 40, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('hangar');
  P.straight(60).boost(50).straight(70); m('solar-truss');
  P.turn(90, 90, 2).straight(170, 4).turn(90, 90, 2); m('habitat-ring');
  P.turn(-90, 70, 5).turn(-90, 74, 5).turn(-90, 78, 5).turn(-90, 82, 5); m('module-jump');
  P.straight(50, 2).gap(34, -3).straight(60, -1); m('asteroids');
  P.turn(40, 100, 1).turn(-80, 100, 1).turn(80, 100, 1).turn(-40, 100, 1).straight(40, 2); m('zero-g');
  P.panel(30, 4).glide(240, -22); m('tether');
  P.straight(60, -2).turn(90, 90, -4).straight(160, -10); m('docking');
  P.turn(90, 90, -2).straight(200, 1).turn(30, 200, 1).turn(-30, 200, 1).straight(320, 1);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'orbit-station', name: 'Orbit Station', tag: 'Habitat-ring spiral, module jump, zero-g glide', diff: 4, laps: 3, width: 24, bank: 12, theme: 'space', groundY: -400, nopillars: true, cps: 10, cpAnchors: [292,585,877,1130,1462,1682,2047,2339,2631,2924], joins: '2026-10-21',
    map: pts, zones: zones
  });
})();
