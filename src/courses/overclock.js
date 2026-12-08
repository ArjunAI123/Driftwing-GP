/* Overclock: racing through a giant gaming PC lying on its side, the motherboard for a floor. Down the PCIe
   slot and through the tunnel under the graphics card, a slalom between towering RGB memory sticks, a climbing
   spiral round the CPU cooler's pump, a jump over the braided cable bundle, past the fan wall, along the front
   glass and its stats screen, and home past the VRM heatsinks. */
(function () {
  var P = CORE.KIT.path(0, 0, 4, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('pcie');
  P.straight(60).boost(50).straight(60); m('gpu-tunnel');
  P.straight(220); m('ram-slalom');
  P.turn(-30, 90).turn(60, 90).turn(-60, 90).turn(30, 90); m('cpu-turn');
  P.turn(90, 90); m('cpu-spiral');
  P.turn(90, 62, 6).turn(90, 66, 6).turn(90, 70, 6).turn(90, 74, 6); m('cable-jump');
  P.straight(60, 2).gap(34, -4).straight(60, -6); m('fan-wall');
  P.straight(40, -6).turn(90, 90, -4).straight(300, -1); m('screen');
  P.straight(376, -1).turn(90, 90, -2); m('heatsink');
  P.straight(170, -2); m('home');
  P.turn(90, 90, 0);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'overclock', name: 'Overclock', tag: 'GPU tunnel, RAM slalom, CPU cooler spiral', diff: 3, laps: 3, width: 24, bank: 12, theme: 'pc', cps: 10, cpAnchors: [246,492,738,984,1230,1476,1722,1968,2214,2460], joins: '2026-10-23',
    map: pts, zones: zones
  });
})();
