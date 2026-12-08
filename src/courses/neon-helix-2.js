/* A double boost, a two-turn helix climbing round the glowing tower, jumps between neon platforms at the top, a descending corkscrew and the neon chicane home. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('boosts');
  P.straight(40).boost(50).straight(30).boost(50).straight(60); m('helix');
  P.turn(90, 70).turn(720, 85, 40); m('platforms');
  P.straight(60).gap(30, -3).straight(40).gap(30, -3).straight(50); m('corkscrew');
  P.turn(-90, 70, -3).straight(80, -2).turn(-540, 60, -28); m('after');
  P.straight(150, -1).turn(-25, 120).turn(50, 120).turn(-25, 120).straight(195).turn(90, 80).straight(70).turn(90, 80).straight(100);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'neon-helix-2', name: 'Neon Helix', tag: 'Tower helix, neon hops, corkscrew', diff: 4, laps: 2, width: 22, bank: 18, theme: 'neon', nopillars: true, cps: 10, cpAnchors: [304, 609, 913, 1217, 1599, 1826, 2130, 2434, 2738, 3043], succeeds: 'neon-helix', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
