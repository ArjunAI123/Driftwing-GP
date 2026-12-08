/* Victory Bowl: an evening stadium. Parade boulevard, the tunnel under the stands, a lap of the
   steeply banked bowl, the exit ramp over the tunnel, a jump through a gap in the stands and the
   long sweep back round the outside. Map pixels x 2.2 m. */
CORE.addCourse({
  id: 'victory-bowl', name: 'Victory Bowl', tag: 'Stadium tunnel, banked bowl, stand jump',
  diff: 3, laps: 3, width: 26, bank: 30, theme: 'stadium', SC: 2.2, cps: 10,
  rolling: true,
  cpAnchors: [345, 690, 1035, 1380, 1725, 2071, 2416, 2761, 3106, 3451],
  map: [
    [0, 0, 3],            // 0  parade boulevard start
    [90, 0, 3, 'b'],      // 1  boost
    [170, -10, 3],        // 2
    [220, -50, 2],        // 3
    [215, -110, 1],       // 4  tunnel under the stands
    [200, -170, 1],       // 5  banked bowl
    [195, -230, 1],       // 6
    [150, -282, 1],       // 7
    [70, -292, 1],        // 8
    [0, -260, 1],         // 9
    [-22, -205, 1],       // 10
    [10, -150, 1],        // 11
    [80, -128, 2],        // 12 bowl exit
    [150, -128, 5],       // 13 exit ramp
    [205, -108, 12],      // 14 over the tunnel
    [245, -78, 13, 'g'],  // 15 gap in the stands
    [258, -68, 12],       // 16
    [295, -20, 12],       // 17
    [305, 40, 11],        // 18 outer sweep
    [270, 85, 9],         // 19
    [190, 95, 7],         // 20
    [100, 92, 5],         // 21
    [10, 82, 4],          // 22
    [-70, 55, 3],         // 23
    [-95, 10, 3],         // 24
    [-50, -3, 3]          // 25
  ],
  zones: { parade: [0, 3], tunnel: [3, 5], bowl: [5, 12], ramp: [12, 15], stands: [15, 17], sweep: [17, 26] },
  joins: '2026-10-23'
});
