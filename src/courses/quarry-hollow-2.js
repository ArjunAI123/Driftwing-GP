/* The rim road, down into the quarry, a widening spiral up the spoil heap that crosses its own lead-in, a jump across the pit over the spiral below, the cavern lake and hairpin, and a zig-zag climb on the scaffolds. */
(function () {
  var P = CORE.KIT.path(0, 0, 14, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(60).boost(50).straight(60); m('rim');
  P.turn(90, 100, -5).straight(150, -7); m('heap');
  P.turn(90, 120, 7).turn(90, 130, 7).turn(90, 140, 7).turn(90, 150, 7); m('heap-top');
  P.straight(40).turn(90, 90, 0); m('pit');
  P.straight(70, 3).gap(45, -4).straight(60, -1); m('cavern');
  P.turn(40, 120, -8).straight(120, -12).turn(50, 80, -6); m('scaffold');
  P.turn(30, 70, 3).turn(-60, 70, 4).turn(30, 70, 3); m('scaffold-top');
  P.turn(90, 74, 2).straight(79, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'quarry-hollow-2', name: 'Quarry Hollow', tag: 'Heap spiral, pit jump, scaffold zig-zag', diff: 3, laps: 3, width: 30, bank: 14, theme: 'depths', groundY: -2, cps: 10, smoothBank: true, rolling: true, cpAnchors: [209, 418, 627, 836, 1045, 1253, 1462, 1671, 1880, 2089], succeeds: 'quarry-hollow', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
