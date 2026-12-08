/* The temple court, then a climbing spiral on the terraces of the stepped pyramid, through the summit shrine, a glide off the top over the jungle, the stone-head run, a broken-wall jump and rhythm hops home. */
(function () {
  var P = CORE.KIT.path(0, 0, 2, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('court');
  P.straight(60).boost(50).straight(90); m('court-end');
  P.turn(90, 80, 0); P.straight(120, 1); P.turn(-90, 80, 1); P.straight(140, 1); m('spiral-in');
  P.turn(-90, 140, 8).turn(-90, 125, 9).turn(-90, 110, 9).turn(-90, 95, 9).turn(-90, 80, 8); m('spiral-top');
  P.straight(40); m('shrine'); P.panel(30, 4).glide(260, -26); m('landed');
  P.straight(40, -1).turn(-90, 70, -5); m('canopy');
  P.straight(220, -5).turn(25, 120, -1).turn(-50, 120, -2).turn(25, 120, -1); m('heads');
  P.straight(60).straight(30, 2).gap(35, -3).straight(40, -1); m('wall-jump');
  P.gap(16, -1).straight(30).gap(16, -1).straight(40, -2); m('hops');
  P.straight(40, -1); m('west-end');
  P.turn(-90, 80, -1).straight(140, -1).turn(-90, 80, 0); m('final');
  P.straight(220, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'jade-ruins-2', name: 'Jade Ruins', tag: 'Pyramid spiral, summit glide, jungle hops', diff: 4, laps: 3, width: 24, bank: 12, theme: 'jungle', cps: 10, cpAnchors: [310, 619, 929, 1238, 1548, 1938, 2167, 2476, 2786, 3095], succeeds: 'jade-ruins', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
