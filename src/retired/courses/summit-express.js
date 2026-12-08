/* Summit Express: climb beside the mountain railway viaduct, switchback up the snowfield to the
   summit station, launch off the ridge and glide through the rings, then descend through the
   pines to the village. Map pixels x 2.2 m. */
CORE.addCourse({
  id: 'summit-express', name: 'Summit Express', tag: 'Railway climb, summit glide',
  diff: 3, laps: 3, width: 24, bank: 12, theme: 'summit', SC: 2.2, cps: 10,
  cpAnchors: [332, 663, 995, 1327, 1659, 1990, 2202, 2709, 2986, 3317],
  map: [
    [0, 0, 0],            // 0  village start
    [90, 0, 0],           // 1
    [160, -20, 3],        // 2  viaduct climb
    [200, -62, 6],        // 3
    [220, -120, 12],      // 4
    [200, -172, 17],      // 5
    [140, -188, 21],      // 6  snowfield switchbacks
    [70, -182, 25],       // 7
    [28, -208, 28],       // 8  hairpin
    [42, -250, 31],       // 9
    [110, -262, 35],      // 10
    [190, -272, 40],      // 11
    [250, -298, 44],      // 12
    [270, -348, 49],      // 13
    [240, -395, 54],      // 14 summit station
    [180, -412, 57],      // 15
    [130, -408, 58, 'p'], // 16 glider ramp
    [100, -402, 62, 'G'], // 17 summit glide
    [-60, -342, 33],      // 18 landing
    [-100, -300, 31],     // 19 pine descent
    [-130, -240, 26],     // 20
    [-142, -170, 21],     // 21
    [-124, -100, 15],     // 22
    [-92, -48, 9],        // 23
    [-58, -12, 4],        // 24
    [-25, -1, 1]          // 25
  ],
  zones: { village: [0, 2], viaduct: [2, 6], switchbacks: [6, 13], station: [13, 16], glide: [17, 18], pines: [18, 26] },
  joins: '2026-10-16'
});
