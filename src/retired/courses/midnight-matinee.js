/* Midnight Matinee: inside a grand picture palace after hours. Out of the lobby, down the aisle,
   across the front of the giant screen, up the balcony ramp, along the balcony, jump the
   orchestra pit and hairpin back under the balcony to the lobby. Map pixels x 1.8 m. */
CORE.addCourse({
  id: 'midnight-matinee', name: 'Midnight Matinee', tag: 'Theatre aisles, balcony, pit jump',
  diff: 2, laps: 3, width: 22, bank: 10, theme: 'cinema', groundY: 0, SC: 1.8, cps: 9,
  cpAnchors: [298, 595, 893, 1191, 1489, 1786, 2084, 2382, 2679],
  map: [
    [0, 0, 2],            // 0  lobby start
    [80, 0, 2, 'b'],      // 1  lobby boost
    [150, 0, 2],          // 2
    [200, 30, 2],         // 3  down the aisle
    [215, 90, 2],         // 4
    [205, 160, 2],        // 5
    [160, 205, 2],        // 6  in front of the screen
    [80, 215, 2],         // 7
    [0, 215, 2],          // 8
    [-70, 200, 3],        // 9
    [-115, 155, 5],       // 10 balcony ramp
    [-125, 90, 8],        // 11
    [-115, 30, 11],       // 12
    [-110, -30, 14],      // 13
    [-80, -80, 15],       // 14 balcony
    [-20, -105, 15],      // 15
    [60, -110, 15, 'g'],  // 16 orchestra pit jump
    [75, -110, 12],       // 17
    [140, -105, 10],      // 18
    [192, -82, 7],        // 19 projection hairpin
    [212, -55, 5],        // 20
    [190, -30, 4],        // 21
    [120, -45, 3],        // 22 under the balcony
    [40, -50, 2],         // 23
    [-35, -45, 2],        // 24
    [-70, -22, 2],        // 25
    [-40, -3, 2]          // 26
  ],
  zones: { lobby: [0, 3], aisle: [3, 6], screen: [6, 9.5], ramp: [9.5, 14], balcony: [14, 16], pit: [16, 17], hairpin: [18, 22], under: [22, 27] },
  joins: '2026-10-21'
});
