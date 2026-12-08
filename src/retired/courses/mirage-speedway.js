/* Mirage Speedway: a salt-flat speedway in the heat haze. Main straight past the pit buildings
   with a chicane, two wide banked turns, a back straight with a dune ramp jump, and a tighter
   final turn. Map pixels x 3.0 m. */
CORE.addCourse({
  id: 'mirage-speedway', name: 'Mirage Speedway', tag: 'Salt-flat banking, dune ramp',
  diff: 1, laps: 3, width: 28, bank: 16, theme: 'salt', SC: 3.0, cps: 9,
  smoothBank: true, rolling: true,
  cpAnchors: [388, 775, 1163, 1550, 1938, 2326, 2713, 3101, 3488],
  map: [
    [0, 0, 0],            // 0  main straight start
    [100, 0, 0, 'b'],     // 1  boost strip
    [190, 0, 0],          // 2
    [240, 15, 0],         // 3  pit chicane
    [290, 0, 0],          // 4
    [350, -25, 0],        // 5  turn one
    [390, -85, 0],        // 6
    [380, -160, 0],       // 7  turn two
    [330, -210, 0],       // 8
    [250, -225, 0],       // 9  back straight
    [170, -225, 0, 'b'],  // 10 boost strip
    [112, -225, 3],       // 11 dune ramp
    [82, -225, 6, 'g'],   // 12 jump
    [68, -225, 4],        // 13 landing
    [30, -225, 1],        // 14
    [-30, -215, 0],       // 15 turn three
    [-90, -185, 0],       // 16
    [-125, -130, 0],      // 17 turn four
    [-120, -65, 0],       // 18
    [-85, -20, 0],        // 19
    [-40, -2, 0]          // 20
  ],
  zones: { pits: [0, 5], turn12: [5, 9], back: [9, 11], dune: [11, 14], turn34: [14, 20] },
  joins: '2026-10-22'
});
