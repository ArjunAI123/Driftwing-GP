/* Prism Ribbon: a stained-glass ribbon in the night sky. A star ring loops left and climbs,
   the ribbon dives back over its own approach, sweeps south and winds up a climbing spiral
   that crosses its own entry before the long drop home. Authored on map pixels x 3.4 m. */
CORE.addCourse({
  id: 'prism-ribbon', name: 'Prism Ribbon', tag: 'Glass ribbon, star ring, sky spiral',
  diff: 5, laps: 2, width: 26, bank: 16, theme: 'rainbow', groundY: -140, nopillars: true, SC: 3.4, cps: 12,
  smoothBank: true, rolling: true,
  cpAnchors: [427, 853, 1280, 1707, 2133, 2560, 2987, 3414, 3840, 4267, 4694, 5120],
  map: [
    [0, 0, 0],             // 0  start, high above the clouds
    [70, 0, 0, 'b'],       // 1  launch boost
    [150, 0, 1],           // 2  approach
    [215, -10, 3],         // 3  star ring entry
    [265, -50, 5],         // 4
    [275, -110, 8],        // 5
    [235, -160, 11],       // 6
    [170, -172, 14],       // 7
    [120, -135, 17],       // 8  star ring exit
    [108, -70, 19],        // 9
    [104, 0, 20],          // 10 crossover above the approach
    [100, 70, 20, 'n'],    // 11 open ribbon
    [60, 120, 18, 'n'],    // 12
    [-10, 135, 15],        // 13 southern sweep
    [-80, 115, 12],        // 14
    [-120, 70, 10],        // 15 spiral entry
    [-115, 0, 12],         // 16
    [-140, -60, 15],       // 17 climbing spiral
    [-200, -75, 18, 'n'],  // 18
    [-245, -30, 21, 'n'],  // 19
    [-235, 40, 24],        // 20
    [-180, 70, 27],        // 21
    [-125, 40, 30],        // 22 crossover above the spiral entry
    [-70, -8, 20, 'n'],    // 23 the long drop home
    [-30, -4, 9]           // 24
  ],
  zones: { approach: [0, 3], ring: [3, 9], crossover: [9, 11], sweep: [11, 15], spiral: [15, 22], drop: [22, 25] },
  joins: null
});
