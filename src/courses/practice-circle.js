/* Practice: Skid Circle. A perfectly round, flat loop of constant radius for holding a drift and
   learning the spark colours. Never ranked. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0);
  P.turn(360, 160, 0, 24);
  var pts = P.done();
  CORE.addCourse({
    id: 'practice-circle', name: 'Skid Circle', tag: 'Practice: a perfect circle, drift all day',
    diff: 1, laps: 3, width: 28, bank: 0, theme: 'sunset', cps: 6, groundY: 3.4, noRings: true, nopillars: true,
    practice: true, joins: '2026-10-29', map: pts, zones: {}
  });
})();
