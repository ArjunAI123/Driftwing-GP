/* Grand Avenue, a chicane down Market Street, an on-ramp onto the rooftops with two roof-to-roof jumps, a parking-garage helix down to the street, a tunnel through a tower lobby, the harbour front and back round to the avenue. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
    m('avenue');
  P.straight(50).boost(50).straight(100); m('market');
  P.turn(90, 70).straight(40).turn(-25, 90).turn(50, 90).turn(-25, 90); m('on-ramp');
  P.straight(180, 28); m('rooftops');
  P.straight(70).gap(32, -3).straight(70, -1).gap(32, -3).straight(60, -1); m('roof-corner');
  P.turn(90, 60); m('garage');
  P.straight(40).turn(-540, 55, -19); m('lobby');
  P.straight(140); m('harbour');
  P.turn(-90, 90).straight(500).turn(-20, 200).turn(20, 200).straight(200); m('north-turn');
  P.turn(-90, 75).straight(150).turn(15, 120).turn(-30, 120).turn(15, 120).straight(226).turn(-90, 63).turn(-90, 63).straight(200, -1);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'meridian-boulevard-2', name: 'Meridian Boulevard', tag: 'Rooftop jumps, garage helix, lobby tunnel', diff: 3, laps: 3, width: 26, bank: 10, theme: 'metro', cps: 10, smoothBank: true, rolling: true, cpAnchors: [340, 680, 1021, 1361, 1701, 2041, 2381, 2721, 3062, 3402], succeeds: 'meridian-boulevard', joins: '2026-10-16',
    map: pts, zones: zones
  });
})();
