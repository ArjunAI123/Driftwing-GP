/* Harbor Hustle: a working harbour in a figure of eight. Along the quay, two pier-to-pier jumps, the container maze, up the crane row and over the start on the flyover, out along the breakwater to the lighthouse hairpin and down the ferry ramp home. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(200).boost(40).straight(140);
  m('quay'); P.turn(90,70).straight(90);
  m('pier-jumps'); P.straight(40,2).gap(36,-2).straight(70).straight(30,2).gap(36,-2).straight(70);
  m('containers'); P.turn(90,45).straight(40).turn(-90,45).straight(40).turn(90,45).straight(30).turn(-90,45).straight(30).turn(90,45);
  m('crane-row'); P.turn(90,60,2).straight(560,12).straight(150,2);
  m('breakwater'); P.turn(-90,60,-1).straight(160,-1).turn(25,120,-1).turn(-25,120,-1).straight(60,-1).boost(40);
  m('lighthouse'); P.turn(-180,55,-2);
  m('fish-market'); P.straight(40).turn(-40,55,-2).turn(80,55,-2).turn(-40,55,-2);
  m('ferry-ramp'); P.straight(40,-4);
  m('home');
  P.turn(3.10, 70, 0.33).straight(97.59, 0.33).turn(-3.10, 70, 0.33);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'harbor-hustle', name: 'Harbor Hustle', tag: 'Pier jumps, a container maze and a flyover above the docks', diff: 3, laps: 3, width: 26, bank: 12, theme: 'harbor', cps: 10, groundY: -6, nopillars: true, cpAnchors: [284,568,852,1136,1420,1705,1989,2273,2554,2841], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
