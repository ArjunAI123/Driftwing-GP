/* A glass ribbon in the sky: a boost, an open sweep under hoops of giant stars, jumps between floating crystal platforms, a widening spiral round the ringed planet that crosses its own entry, a ring glide, and the long drop home. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(50).boost(50).straight(60); m('star-ring');
  P.open().turn(180, 170, 20); P.open(false); m('platforms');
  P.straight(50, 2).gap(30, -3).straight(45).gap(30, -3).straight(50, 1); m('planet');
  P.turn(-90, 120, 8).turn(-90, 130, 8).turn(-90, 140, 8).turn(-90, 150, 8); m('launch');
  P.straight(60).panel(30, 5).glide(340, -30); m('landing');
  P.straight(40, -2).open().turn(180, 150, -8); P.open(false); m('drop');
  P.straight(120, -6).turn(20, 150, -2).turn(-40, 150, -4).turn(20, 150, -2); m('final');
  P.straight(190, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'prism-ribbon-2', name: 'Prism Ribbon', tag: 'Star hoops, crystal hops, planet spiral', diff: 5, laps: 2, width: 26, bank: 16, theme: 'rainbow', groundY: -140, nopillars: true, cps: 10, smoothBank: true, rolling: true, cpAnchors: [292, 584, 880, 1168, 1460, 1751, 2211, 2335, 2627, 2919], succeeds: 'prism-ribbon', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
