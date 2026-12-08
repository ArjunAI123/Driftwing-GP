/* Lava Gorge: grates over lava, banked wooden ramps up a brick hall, a chandelier tunnel,
   slatted bridges, a purple corridor, then a boost and glider ramp into a 219 m dead-straight
   glide between twelve volcanoes, landing in the same line. Bone ramps, a lava crevice,
   a plank run over the cobbles and the candle straight home. 43 points on map pixels x 2.0 m. */
CORE.addCourse({
  id: 'lava-gorge', name: 'Lava Gorge', tag: 'Grates, bridges and a glide over lava',
  diff: 4, laps: 3, width: 24, bank: 12, theme: 'lava', groundY: 0, nopillars: true, SC: 2.0, cps: 11,
  noRings: true, hazard: { y: 0, kind: 'lava', sink: 0.5, runup: 240 },
  cpAnchors: [383, 766, 1149, 1531, 1914, 2297, 2710, 3118, 3446, 3828, 4211],
  map: [
    [0, 0, 4],            // 0  candle straight / start
    [60, 0, 4, 'n'],      // 1  grates over lava (open edges)
    [125, 4, 4, 'n'],     // 2
    [185, 28, 4, 'n'],    // 3
    [222, 72, 4],         // 4  grates end
    [240, 132, 7],        // 5  brick hall: banked wooden ramps
    [268, 185, 11],       // 6
    [252, 240, 15],       // 7
    [208, 270, 19],       // 8
    [195, 322, 23],       // 9
    [222, 362, 27],       // 10 top of the hall, 27 m
    [288, 382, 27],       // 11 chandelier tunnel
    [362, 388, 27],       // 12
    [428, 368, 26],       // 13 slatted bridges
    [478, 320, 24],       // 14
    [503, 255, 22],       // 15
    [508, 185, 21],       // 16 purple corridor
    [498, 118, 20],       // 17
    [470, 58, 19],        // 18
    [432, 0, 19],         // 19
    [400, -55, 19],       // 20
    [372, -88, 19, 'b'],  // 21 boost
    [330, -92, 19],       // 22 run-up
    [295, -92, 20, 'p'],  // 23 glider ramp
    [262, -92, 25, 'G'],  // 24 the glide: 219 m, dead straight, no rings
    [152, -92, 11],       // 25 landing, same line
    [112, -92, 11],       // 26
    [62, -96, 14],        // 27 painted-bone ramps
    [22, -110, 18],       // 28
    [-20, -130, 14],      // 29
    [-62, -142, 17],      // 30
    [-105, -140, 13],     // 31
    [-145, -118, 9],      // 32 lava crevice
    [-178, -82, 6],       // 33
    [-198, -35, 4],       // 34
    [-205, 15, 3, 'n'],   // 35 plank run
    [-190, 58, 3, 'n'],   // 36
    [-155, 85, 3, 'n'],   // 37 cobblestones
    [-110, 92, 3, 'n'],   // 38
    [-72, 72, 3],         // 39
    [-55, 40, 4],         // 40 candle straight
    [-40, 15, 4],         // 41
    [-20, 3, 4]           // 42
  ],
  zones: { grates: [0, 4], hall: [4, 10], tunnel: [10, 12.9], bridges: [12.9, 15.5], corridor: [15.5, 20.5], boost: [20.5, 23], glide: [24, 25], landing: [25, 27], bones: [27, 31.5], crevice: [31.5, 34.5], planks: [34.5, 36.5], cobbles: [36.5, 39], candles: [39, 43] },
  joins: null
});
