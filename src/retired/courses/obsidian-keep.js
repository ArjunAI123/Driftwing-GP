/* Obsidian Keep: a black fortress in a lava lake. Causeway, a drawbridge jump over the moat,
   the gatehouse and bailey, a spiral up the great tower that crosses its own approach, open
   battlements high above the lava and a glide off the west tower back to the causeway.
   Lava claims anything that falls. Map pixels x 2.0 m. */
CORE.addCourse({
  id: 'obsidian-keep', name: 'Obsidian Keep', tag: 'Drawbridge jump, tower spiral, battlements',
  diff: 5, laps: 3, width: 22, bank: 12, theme: 'keep', groundY: 0, nopillars: true, SC: 2.0, cps: 10,
  hazard: { y: 0, kind: 'lava', sink: 0.5, runup: 240, jumpRunup: 140 },
  cpAnchors: [296, 593, 889, 1186, 1482, 1779, 2075, 2372, 2668, 3036],
  map: [
    [0, 0, 8],            // 0  causeway start
    [80, 0, 8],           // 1
    [150, 0, 9],          // 2  drawbridge ramp
    [190, 0, 11, 'g'],    // 3  drawbridge jump over the moat
    [208, 0, 9],          // 4
    [260, 10, 9],         // 5  gatehouse
    [310, 50, 9],         // 6  bailey
    [320, 120, 10],       // 7
    [295, 185, 12],       // 8  great tower spiral
    [255, 250, 15],       // 9
    [190, 225, 18],       // 10
    [195, 150, 21],       // 11
    [255, 125, 24],       // 12
    [305, 165, 27],       // 13 over the tower approach
    [330, 230, 29],       // 14
    [300, 300, 31],       // 15
    [220, 330, 32, 'n'],  // 16 battlements (open)
    [130, 335, 32, 'n'],  // 17
    [50, 320, 31, 'n'],   // 18
    [-10, 285, 30],       // 19 west tower
    [-38, 235, 30, 'p'],  // 20 glider ramp
    [-48, 210, 33, 'G'],  // 21 glide over the lava
    [-58, 100, 14],       // 22 landing
    [-55, 55, 12],        // 23
    [-35, 18, 9]          // 24
  ],
  zones: { causeway: [0, 3], drawbridge: [3, 4], gatehouse: [4, 6], bailey: [6, 8], tower: [8, 15], battlements: [15, 19], west: [19, 21], glide: [21, 22], approach: [22, 25] },
  joins: '2026-10-24'
});
