/* Toy Box Turbo: racing across a giant playroom. Past the block tower, a jump off the block ramp, up the book stack onto the toy-track flyover, round the train set, the crayon slalom and down the marble-run spiral. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(90).boost(40).straight(40);
  m('block-tower'); P.turn(-90,55).straight(60,6);
  m('block-jump'); P.gap(34,-6).straight(70);
  m('book-stack'); P.turn(90,60,4).straight(110,10).turn(100,70,2);
  m('flyover'); P.straight(160,0).turn(80,70,-4);
  m('train-loop'); P.turn(160,55,-4).straight(120,-6).boost(40);
  m('crayon-row'); P.turn(-45,60).turn(90,60).turn(-90,60).turn(45,60).straight(60);
  m('marble-run'); P.turn(110,50,-2).straight(240).turn(-40,70).turn(40,70);
  m('rug-run'); P.turn(90,70).straight(150).boost(40).straight(60);
  m('lego-chicane'); P.turn(-35,60).turn(70,60).turn(-35,60).straight(40);
  m('home');
  P.turn(6.45, 60, 0.00).straight(386.98, 0.00).turn(173.55, 60, 0.00);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'toy-box-turbo', name: 'Toy Box Turbo', tag: 'A book-stack climb, a toy-track flyover and the marble-run spiral', diff: 2, laps: 3, width: 26, bank: 12, theme: 'playroom', cps: 10, nopillars: true, cpAnchors: [286,585,877,1169,1461,1754,2046,2334,2630,2923], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
