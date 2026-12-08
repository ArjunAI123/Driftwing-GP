/* Starfall Ridge: a night run under the stars. Climb the eastern ridge past the observatory,
   glide across the valley from the summit, hop the crevasse on the western ridge and wind
   back down through the pines. Map pixels x 2.4 m. */
CORE.addCourse({
  id: 'starfall-ridge', name: 'Starfall Ridge', tag: 'Night ridge, valley glide, crevasse hop',
  diff: 4, laps: 3, width: 24, bank: 14, theme: 'starpeak', SC: 2.4, cps: 10,
  cpAnchors: [286, 572, 858, 1144, 1381, 1852, 2001, 2287, 2573, 2859],
  map: [
    [0, 0, 12],           // 0  start
    [90, 0, 12, 'b'],     // 1  boost
    [170, -10, 15],       // 2  eastern ridge climb
    [240, -50, 20],       // 3
    [270, -120, 26],      // 4
    [255, -190, 32],      // 5
    [205, -235, 38],      // 6  observatory
    [140, -250, 43],      // 7  summit ridge
    [90, -250, 45, 'p'],  // 8  glider ramp
    [60, -250, 49, 'G'],  // 9  valley glide
    [-80, -240, 22],      // 10 landing on the western ridge
    [-150, -210, 22],     // 11
    [-205, -160, 23],     // 12
    [-222, -95, 24],      // 13
    [-212, -40, 26, 'g'], // 14 crevasse hop
    [-209, -24, 24],      // 15
    [-180, 25, 20],       // 16 pine descent
    [-125, 52, 16],       // 17
    [-62, 42, 13],        // 18
    [-25, 14, 12]         // 19
  ],
  zones: { start: [0, 2], ridge: [2, 6], observatory: [6, 8], glide: [9, 10], west: [10, 14], crevasse: [14, 15], pines: [15, 20] },
  joins: '2026-10-18'
});
