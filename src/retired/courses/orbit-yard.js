/* Orbit Yard: a spaceport. Boost down the runway, sweep round the assembly hall, spiral up the
   launch gantry around the tower, then fire off the top and glide over the launch pad.
   Map pixels x 2.2 m. */
CORE.addCourse({
  id: 'orbit-yard', name: 'Orbit Yard', tag: 'Runway boost, gantry spiral, pad glide',
  diff: 3, laps: 3, width: 26, bank: 14, theme: 'launch', SC: 2.2, cps: 10,
  smoothBank: true, rolling: true,
  cpAnchors: [372, 745, 1117, 1489, 1862, 2234, 2383, 2989, 3351, 3724],
  map: [
    [0, 0, 0],            // 0  runway start
    [100, 0, 0, 'b'],     // 1  runway boost
    [200, 0, 0],          // 2
    [270, 20, 1],         // 3  assembly hall sweep
    [310, 70, 2],         // 4
    [300, 140, 3],        // 5
    [250, 180, 4],        // 6
    [180, 192, 5],        // 7
    [125, 202, 7],        // 8  gantry spiral entry
    [70, 235, 11],        // 9
    [62, 292, 15],        // 10
    [108, 330, 19],       // 11
    [168, 315, 23],       // 12
    [178, 255, 27],       // 13
    [138, 206, 31],       // 14 over the spiral entry
    [82, 214, 34],        // 15
    [25, 228, 36, 'p'],   // 16 launch ramp
    [-10, 236, 40, 'G'],  // 17 glide over the pad
    [-220, 250, 8],       // 18 landing
    [-275, 222, 6],       // 19
    [-298, 160, 4],       // 20 fuel farm
    [-282, 90, 3],        // 21
    [-235, 35, 2],        // 22
    [-160, 6, 1],         // 23
    [-75, 0, 0]           // 24
  ],
  zones: { runway: [0, 3], hall: [3, 8], gantry: [8, 16], launch: [16, 17], glide: [17, 18], fuel: [18, 25] },
  joins: '2026-10-17'
});
