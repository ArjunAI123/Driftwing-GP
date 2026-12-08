/* Grates over the lava, hairpins climbing inside the brick hall, the chandelier tunnel, slatted bridges, a spiral up the great volcano whose exit crosses its own entry, the boost and a dead-straight 219 m glide between twelve volcanoes, bone-ramp hops, the crevice, the plank run and the candle straight. Lava claims anything that falls. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(60); m('grates');
  P.open().straight(90).turn(25, 200).straight(60); P.open(false); m('hall');
  P.turn(65, 60, 2).straight(90, 7).turn(-180, 42, 6).straight(90, 7).turn(180, 42, 5); m('tunnel');
  P.straight(150); m('bridges');
  P.turn(-90, 110, -4).straight(150, -2); m('corridor');
  P.turn(30, 100, -1).turn(-30, 100, -1); m('volcano');
  P.turn(-90, 115, 5).turn(-90, 105, 5).turn(-90, 98, 6).turn(-90, 92, 6); m('runup');
  P.boost(50).straight(60, 1).straight(40, 1); m('ramp');
  P.panel(30, 5).glide(219, -14); m('landing');
  P.straight(60, -1); m('bones');
  P.straight(30, 1).gap(18, -2).straight(30).gap(18, -2).straight(40, -2); m('u-turn');
  P.turn(-180, 70, -4).turn(90, 70, -2).straight(230, -4).turn(-90, 70, -2); m('crevice');
  P.straight(60, -3).turn(-35, 140, -3).turn(70, 140, -4).turn(-35, 140, -3).straight(120, -2); m('planks');
  P.open().straight(150, -1).turn(20, 150).turn(-20, 150); P.open(false); m('cobbles');
  P.straight(120).turn(-25, 120).turn(25, 120); m('candles');
  P.straight(335); m('home-turn');
  P.turn(-90, 60, 0).straight(30).turn(-90, 60, 0); m('final');
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'lava-gorge-2', name: 'Lava Gorge', tag: 'Hall hairpins, volcano spiral, lava glide', diff: 4, laps: 3, width: 24, bank: 12, theme: 'lava', groundY: 0, nopillars: true, cps: 11, noRings: true, hazard: { y: 0, kind: 'lava', sink: 0.5, runup: 240, jumpRunup: 120 }, cpAnchors: [404, 808, 1212, 1616, 2009, 2460, 2829, 3233, 3637, 4041, 4445], succeeds: 'lava-gorge', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
