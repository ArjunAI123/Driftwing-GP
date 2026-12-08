/* ===== Retired courses =====
   Courses taken out of the game stay listed in ALL_TRACKS so old daily-challenge days and
   offline challenge codes keep their meaning. Their saved times are never deleted. */
(function (C) {
  'use strict';
  var RETIRED = { 'golden-hour': 1, 'skyline': 1, 'glacier': 1, 'cloud-ridge': 1, 'coral-coast': 1,
    // first layouts, replaced by the redesigned courses
    'red-rock': 1, 'neon-helix': 1, 'quarry-hollow': 1, 'prism-ribbon': 1, 'lava-gorge': 1, 'meridian-boulevard': 1 };
  var RETIRE_DAY = '2026-10-16';
  C.ALL_TRACKS = C.TRACKS.slice();
  C.ALL_TRACKS.forEach(function (t) { if (RETIRED[t.id]) t.retires = RETIRE_DAY; });
  for (var i = C.TRACKS.length - 1; i >= 0; i--) if (RETIRED[C.TRACKS[i].id]) C.TRACKS.splice(i, 1);
  // practice courses live in their own list: never in the daily rotation, the leaderboards or challenge codes
  C.PRACTICE = C.TRACKS.filter(function (t) { return t.practice; });
  for (var j = C.TRACKS.length - 1; j >= 0; j--) if (C.TRACKS[j].practice) C.TRACKS.splice(j, 1);
  C.ALL_TRACKS = C.ALL_TRACKS.filter(function (t) { return !t.practice; });
})(CORE);
