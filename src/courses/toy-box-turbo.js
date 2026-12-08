/* Toy Box Turbo: racing across a giant playroom floor. Past the block tower, a jump off a toy-block ramp, round the train set and along the crayon row. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(90);
  m('block-tower');
  P.turn(-90,50).straight(60,6);
  m('block-jump');
  P.gap(30,-6).straight(60);
  m('train-loop');
  P.turn(180,55).straight(140).boost(40);
  m('crayon-row');
  P.turn(-60,70).turn(120,60).straight(80);
  m('marble-run');
  P.turn(-90,50).straight(90).turn(90,50).straight(60,5).gap(28,-5).straight(70);
  P.turn(110.95, 55, 0.000).straight(380.19, 0.000).turn(99.05, 55, 0.000);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'toy-box-turbo', name: 'Toy Box Turbo', tag: 'Giant toys, a block jump and a train loop', diff: 2, laps: 3, width: 24, bank: 12, theme: 'backyard', cps: 8, cpAnchors: [198,430,612,860,1075,1314,1505,1720], short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
