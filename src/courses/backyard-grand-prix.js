/* Toy-sized in a giant back garden: under the picnic table, a slalom along the garden hose, a jump over the paddling pool, a spiral up round the trampoline, a hairpin round the barbecue and a sprinkler jump past the flowerbed. */
(function () {
  var P = CORE.KIT.path(0, 0, 3, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(40).boost(50).straight(60); m('hose');
  P.turn(30, 90, 1).turn(-60, 90, 1).turn(60, 90, 1).turn(-30, 90, 1); m('pool');
  P.straight(40, 3).gap(36, -3).straight(60, -1); m('trampoline');
  P.turn(90, 70, 4).turn(90, 76, 4).turn(90, 82, 4).turn(90, 88, 4); m('slide');
  P.straight(80, -8).straight(60, -6); m('barbecue');
  P.turn(90, 80, -1).straight(60).turn(-180, 42, 0).straight(60); m('sandbox');
  P.straight(160, -1).turn(-90, 80, -1); m('flowerbed');
  P.straight(120).turn(30, 100).turn(-60, 100).turn(30, 100).straight(80, 2).gap(26, -2).straight(100).turn(-20, 140).turn(40, 140).turn(-20, 140).straight(140, -1); m('home');
  P.turn(-90, 80, -1).turn(-90, 80, 0);
  P.straight(78, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'backyard-grand-prix', name: 'Backyard Grand Prix', tag: 'Hose slalom, pool jump, trampoline spiral', diff: 2, laps: 3, width: 26, bank: 12, theme: 'backyard', cps: 10, cpAnchors: [279,558,836,1115,1394,1673,1952,2231,2509,2788], joins: '2026-10-24',
    map: pts, zones: zones
  });
})();
