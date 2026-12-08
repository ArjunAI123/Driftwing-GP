/* Meridian Boulevard: a daytime downtown street circuit. Grand Avenue, a right-hander onto
   Market Street, the harbour esplanade, an on-ramp up to the Skyway with a jump over a
   construction gap, a looping off-ramp, the underpass tunnel and a plaza hairpin home.
   Map pixels x 2.0 m. */
CORE.addCourse({
  id: 'meridian-boulevard', name: 'Meridian Boulevard', tag: 'Downtown streets and the Skyway jump',
  diff: 2, laps: 3, width: 26, bank: 10, theme: 'metro', SC: 2.0, cps: 10,
  smoothBank: true, rolling: true,
  cpAnchors: [357, 714, 1072, 1429, 1786, 2143, 2500, 2857, 3215, 3572],
  map: [
    [0, 0, 0],            // 0  Grand Avenue start
    [80, 0, 0, 'b'],      // 1  avenue boost
    [160, 0, 0],          // 2
    [212, 22, 0],         // 3  right onto Market Street
    [228, 80, 0],         // 4
    [226, 150, 0],        // 5
    [200, 198, 0],        // 6  harbour corner
    [140, 214, 0],        // 7  Harbour Esplanade
    [60, 216, 0],         // 8
    [-10, 206, 0],        // 9
    [-65, 175, 2],        // 10 on-ramp
    [-100, 120, 5],       // 11
    [-112, 55, 9],        // 12
    [-110, 0, 12],        // 13 Skyway
    [-100, -50, 13],      // 14
    [-75, -95, 14],       // 15
    [-20, -120, 15],      // 16
    [60, -125, 15],       // 17
    [130, -125, 16, 'g'], // 18 construction gap jump
    [146, -125, 13],      // 19 landing
    [220, -120, 13],      // 20
    [275, -100, 12],      // 21
    [305, -55, 10],       // 22 looping off-ramp
    [310, 10, 7],         // 23
    [262, 40, 4],         // 24
    [232, -15, 1],        // 25
    [170, -48, 0],        // 26 underpass tunnel
    [90, -52, 0],         // 27
    [10, -50, 0],         // 28
    [-48, -40, 0],        // 29 plaza hairpin
    [-62, -15, 0],        // 30
    [-35, -2, 0]          // 31
  ],
  zones: { avenue: [0, 3], market: [3, 6], harbour: [6, 10], onramp: [10, 13], skyway: [13, 21], offramp: [21, 26], tunnel: [26, 29], plaza: [29, 32] },
  joins: '2026-10-15'
});
