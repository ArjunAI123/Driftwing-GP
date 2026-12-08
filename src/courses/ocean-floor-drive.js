/* Under the sea: a reef boost, S-bends through coral, a widening loop around a sunken ship that crosses over its own entry, a climb spiralling up inside a lighthouse foundation, a jump off the top and a long run down a kelp trench. */
(function () {
  var P = CORE.KIT.path(0, 0, 6, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(50).boost(50).straight(60); m('reef');
  P.turn(30, 120, 1).turn(-60, 110, 1).turn(30, 120, 1); m('wreck');
  P.turn(90, 110, 2).turn(90, 115, 3).turn(90, 120, 4).turn(90, 128, 5); m('clam');
  P.straight(120, 2); m('lighthouse');
  P.turn(-90, 70, 8).turn(-90, 66, 8).turn(-90, 62, 8).turn(-90, 58, 8).turn(-90, 55, 8); m('top');
  P.straight(40, 1).gap(30, -3).straight(60, -6).straight(120, -12); m('trench');
  P.turn(-90, 90, -2); m('kelp');
  P.straight(120, -6).turn(20, 160, -2).turn(-40, 160, -3).turn(20, 160, -2).straight(150, -5).gap(26, -2).straight(160, -14); m('seabed');
  P.turn(-90, 80, -1).straight(274, -2).turn(-90, 80, 0); m('home');
  P.straight(197, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'ocean-floor-drive', name: 'Ocean Floor Drive', tag: 'Reef run, shipwreck loop, lighthouse climb', diff: 3, laps: 3, width: 24, bank: 12, theme: 'reef', cps: 10, cpAnchors: [323,645,968,1290,1613,1935,2258,2580,2903,3225], joins: '2026-10-21',
    map: pts, zones: zones
  });
})();
