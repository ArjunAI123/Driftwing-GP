/* Jade Ruins: jungle temple ruins. Sweep round the temple court, climb the terraces and cross the
   stone bridge over the start straight, leap a broken wall, run the canopy path past the
   pyramid, hop a fallen block and drop back to the court. Map pixels x 2.2 m. */
CORE.addCourse({
  id: 'jade-ruins', name: 'Jade Ruins', tag: 'Temple terraces, stone bridge, two leaps',
  diff: 3, laps: 3, width: 24, bank: 12, theme: 'jungle', SC: 2.2, cps: 10,
  cpAnchors: [317, 634, 951, 1268, 1585, 1903, 2220, 2537, 2854, 3171],
  map: [
    [0, 0, 2],            // 0  temple court start
    [80, 0, 2],           // 1
    [150, 10, 3],         // 2
    [200, 50, 4],         // 3  court sweep
    [215, 110, 5],        // 4
    [190, 165, 6],        // 5
    [130, 185, 8],        // 6  terraces
    [70, 170, 10],        // 7
    [32, 120, 13],        // 8
    [24, 60, 16],         // 9
    [28, -8, 18],         // 10 stone bridge over the start straight
    [50, -70, 17],        // 11
    [100, -105, 17, 'g'], // 12 broken wall leap
    [116, -110, 15],      // 13
    [180, -122, 13],      // 14 canopy path
    [232, -165, 12],      // 15
    [190, -218, 10],      // 16 pyramid
    [112, -236, 8],       // 17
    [20, -232, 7],        // 18
    [-60, -202, 6],       // 19
    [-108, -145, 5, 'g'], // 20 fallen block hop
    [-114, -130, 4],      // 21
    [-124, -62, 3],       // 22
    [-100, -16, 2],       // 23
    [-50, -1, 2]          // 24
  ],
  zones: { court: [0, 6], terraces: [6, 10], bridge: [10, 11], wall: [12, 13], canopy: [13, 16], pyramid: [16, 19], block: [20, 21], gate: [21, 25] },
  joins: '2026-10-19'
});
