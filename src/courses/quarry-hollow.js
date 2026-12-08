/* Quarry Hollow: a quarry spiral that climbs over its own lead-in, drops into a cavern lake,
   hairpins, climbs the scaffolds back to the rim road and comes home through a lower hairpin.
   Authored on map pixels x 1.8 m, heights x 3. */
CORE.addCourse({
  id: 'quarry-hollow', name: 'Quarry Hollow', tag: 'Quarry spiral, cavern lake, scaffold climb',
  diff: 3, laps: 3, width: 30, bank: 14, theme: 'depths', groundY: -2, SC: 1.8, HS: 3, cps: 11,
  smoothBank: true, rolling: true,
  cpAnchors: [407, 814, 1221, 1628, 2035, 2442, 2848, 3255, 3662, 4069, 4476],
  map: [
    [0, 0, 2],          // 0  rim road start
    [110, 0, 2],        // 1  lead-in (passes under the spiral)
    [210, 2, 2.2],      // 2
    [290, 14, 2.6],     // 3  quarry spiral begins
    [350, 60, 3],       // 4
    [365, 130, 3.5],    // 5
    [325, 190, 4.1],    // 6  spiral floor
    [250, 205, 4.7],    // 7
    [195, 165, 5.3],    // 8
    [182, 90, 6.1],     // 9  climbing the spiral wall
    [190, 0, 7],        // 10 crossover above the lead-in
    [205, -75, 7],      // 11
    [175, -140, 6.2],   // 12 descent towards the cavern
    [95, -170, 4.8],    // 13
    [5, -168, 3.4],     // 14
    [-85, -148, 2.2],   // 15 cavern mouth
    [-155, -112, 1.2],  // 16 cavern lake causeway
    [-225, -88, 0.8],   // 17
    [-272, -72, 0.8],   // 18 cavern hairpin
    [-290, -32, 1],     // 19
    [-272, 25, 1.6],    // 20 scaffold climb
    [-262, 105, 2.6],   // 21
    [-245, 185, 3.8],   // 22
    [-195, 240, 4.8],   // 23 rim road
    [-110, 258, 5, 'b'],// 24 rim boost
    [-10, 255, 5],      // 25
    [70, 232, 4.6],     // 26
    [108, 180, 4],      // 27 lower descent
    [112, 115, 3.2],    // 28
    [92, 72, 2.6],      // 29
    [30, 58, 2.2],      // 30
    [-55, 58, 2],       // 31
    [-125, 52, 2],      // 32 lower hairpin home
    [-168, 28, 2],      // 33
    [-160, -4, 2],      // 34
    [-100, -6, 2]       // 35
  ],
  zones: { rim: [0, 3], spiral: [3, 11], descent: [11, 15], cavern: [15, 20], scaffold: [20, 23], rimroad: [23, 27], hairpin: [30, 35] },
  joins: null
});
