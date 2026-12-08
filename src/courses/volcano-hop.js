/* Volcano Hop: round a smoking volcano. Two jumps across lava channels, the crater rim and the ash fields. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(80).boost(40).straight(60,6);
  m('first-hop');
  P.gap(40,-6).straight(60);
  m('crater-rim');
  P.turn(100,70,4).straight(60,4);
  m('second-hop');
  P.gap(36,-4).straight(80);
  m('ash-field');
  P.turn(-60,80).turn(140,70,-4).straight(80);
  m('lava-falls');
  P.turn(-80,70).straight(70).turn(100,70).straight(90).boost(40);
  P.turn(76.45, 70, -0.000).straight(457.35, -0.000).turn(83.55, 70, -0.000);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'volcano-hop', name: 'Volcano Hop', tag: 'Two jumps across the lava', diff: 3, laps: 3, width: 24, bank: 14, theme: 'lava', cps: 8, cpAnchors: [251,433,662,883,1103,1359,1545,1765], short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
