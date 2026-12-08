/* Gumdrop Gulch: a sweet-shop valley. Up the lollipop lane, round the taffy hairpin, the sugar-rush dive, over the chocolate river, through the gumdrop hills and the candy-cane chicane, round the caramel carousel and home over the wafer bridge. */
(function () {
  var P = CORE.KIT.path(0, 0, 0, 0), Z = [], m = function (k) { Z.push([k, P.at().i]); };
  m('start'); P.straight(70).boost(40).straight(90);
  m('lollipop-lane'); P.turn(55,110,5).straight(90,5).turn(-55,110,5).straight(80,3);
  m('taffy-twist'); P.turn(175,46,1);
  m('sugar-rush'); P.straight(170,-18).turn(-30,150,-6);
  m('choc-river'); P.straight(50,1).gap(46,-3).straight(90,-1);
  m('gumdrop-hills'); P.turn(-80,85,3).straight(70,-4).turn(80,85,3).straight(70,-4);
  m('candy-canes'); P.turn(45,55).turn(-90,55).turn(45,55).straight(70);
  m('caramel-carousel'); P.turn(-200,80,16).straight(40,2);
  m('wafer-bridge'); P.straight(120,1).boost(40);
  m('marshmallow-esses'); P.turn(35,130,-1).turn(-70,130,-1).turn(35,130);
  m('home');
  P.turn(-76.65, 75, -2.33).straight(451.18, -2.33).turn(131.65, 75, -2.33);
  var pts = P.done(), zones = {};
  Z.forEach(function (z, k) { zones[z[0]] = [z[1], k + 1 < Z.length ? Z[k + 1][1] : pts.length]; });
  CORE.addCourse({
    id: 'gumdrop-gulch', name: 'Gumdrop Gulch', tag: 'Lollipop climbs, a taffy hairpin and a chocolate-river jump', diff: 2, laps: 3, width: 28, bank: 14, theme: 'candy', cps: 10, nopillars: true, cpAnchors: [300,599,899,1199,1499,1798,2098,2398,2698,2997], joins: '2026-11-11',
    map: pts, zones: zones
  });
})();
