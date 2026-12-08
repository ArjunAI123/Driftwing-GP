/* Snowball Sprint: a quick downhill run. Off the summit, a slalom between snowmen, a ski-jump onto the frozen lake and the lift road back up. */
(function () {
  var P = CORE.KIT.path(0, 0, 34, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start');
  P.straight(70).boost(40).straight(110,-10);
  m('slalom');
  P.turn(-40,70,-3).turn(80,70,-3).turn(-80,70,-3).turn(80,70,-3).turn(-40,70,-3);
  m('ski-jump');
  P.straight(60,2).gap(40,-6).straight(90,-2);
  m('frozen-lake');
  P.turn(150,90).straight(130);
  m('lift');
  P.turn(37.20, 80, 10.333).straight(667.64, 10.333).turn(172.80, 80, 10.333);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'snowball-sprint', name: 'Snowball Sprint', tag: 'A downhill slalom and a ski-jump', diff: 2, laps: 3, width: 24, bank: 14, theme: 'snow', cps: 8, cpAnchors: [237,473,742,946,1183,1419,1656,1892], short: true, joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
