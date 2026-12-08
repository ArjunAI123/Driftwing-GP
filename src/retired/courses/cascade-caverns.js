/* Cascade Caverns: river gorge ledges above white water. Open ledges along the east cliff,
   a cavern behind the falls, the upper river ledge, a climb up the west cliff to the head of
   the main falls and a glide down the cascade to the start. Water swallows anything that
   falls in. Map pixels x 2.4 m. */
CORE.addCourse({
  id: 'cascade-caverns', name: 'Cascade Caverns', tag: 'Cliff ledges, falls cavern, water glide',
  diff: 4, laps: 3, width: 24, bank: 12, theme: 'falls', groundY: 0, nopillars: true, SC: 2.4, cps: 10,
  hazard: { y: 0, kind: 'water', sink: 0.5, runup: 240 },
  cpAnchors: [265, 531, 796, 1062, 1327, 1593, 1858, 2124, 2389, 2782],
  map: [
    [0, 0, 10],           // 0  start
    [80, 0, 10],          // 1
    [150, -10, 10, 'n'],  // 2  east cliff ledge (open)
    [215, -40, 11, 'n'],  // 3
    [260, -95, 13],       // 4
    [270, -165, 16],      // 5
    [240, -225, 19],      // 6  cavern behind the falls
    [180, -255, 21],      // 7
    [110, -265, 22, 'n'], // 8  upper river ledge (open)
    [40, -262, 24, 'n'],  // 9
    [-30, -250, 24],      // 10
    [-95, -225, 26],      // 11 west cliff climb
    [-150, -185, 28],     // 12
    [-190, -130, 29],     // 13
    [-200, -70, 30],      // 14
    [-180, -25, 30],      // 15 head of the falls
    [-150, -12, 31, 'p'], // 16 glider ramp
    [-130, -8, 34, 'G'],  // 17 glide down the cascade
    [-70, -4, 15],        // 18 landing
    [-35, -1, 11]         // 19
  ],
  zones: { east: [0, 5.5], cavern: [5.5, 7.5], river: [7.5, 10], climb: [10, 15], head: [15, 17], glide: [17, 18], pool: [18, 20] },
  joins: '2026-10-20'
});
