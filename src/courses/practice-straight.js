/* Practice: Drag Strip. A dead-straight 1.7 km sprint for top-speed and launch practice. The race
   ends at the final gate at the end of the straight; past the run-off the road dips underground and
   loops back to the start out of sight (every course is a loop under the hood). Never ranked. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0);
  P.straight(1700, 0, 85);
  var finish = P.at().i;
  P.straight(300).straight(400, -80, 50).turn(180, 150).straight(2400, 0, 100).straight(400, 80, 50).turn(180, 150).straight(400, 0, 80);
  var pts = P.done();
  CORE.addCourse({
    id: 'practice-straight', name: 'Drag Strip', tag: 'Practice: one straight line, flat out',
    diff: 1, laps: 1, width: 26, bank: 0, theme: 'canyon', cps: 5, groundY: 3.4, noRings: true, nopillars: true,
    practice: true, sprintAt: finish, joins: '2026-10-29', map: pts, zones: {}
  });
})();
