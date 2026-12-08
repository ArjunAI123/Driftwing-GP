/* Red Rock Canyon scenery: mesas the road jumps between, the rock ramp up to them, a natural stone
   arch over the road, the walls of the slot canyon, hoodoo spires and a dry wash. */
APEX_SCENERY['red-rock-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var rock = K.std('#b4562e', { flatShading: true, roughness: 0.95 }), band = K.std('#d9824f', { flatShading: true, roughness: 0.95 }), dark = K.std('#8a3a1e', { flatShading: true, roughness: 1 });
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // mesas: one under each stretch of road between the jumps, and a broad one for the turn on top
  var mz = K.zone('mesa-tops'), a = mz[0], made = 0;
  for (var i = a; i <= K.zone('mesa-turn')[0]; i++) {
    var j = K.wrap(i), gap = (T.flag[j] & 1) || i === K.zone('mesa-turn')[0];
    if (gap) {
      if (i - a > 10) { var m = K.wrap((a + i) / 2), p = K.at(m, 0), r = (i - a) / 2 + 8; if (K.platform(K.cyl(9), rock, p.x, p.z, r, r, R() * 3)) { made++; K.platform(K.cyl(9), band, p.x, p.z, r + 3, r + 3, R() * 3, { below: 14 }); } }
      while (K.wrap(i + 1) !== mz[1] && (T.flag[K.wrap(i + 1)] & 1)) i++;
      a = i + 1;
    }
  }
  var tc = K.centroid('mesa-turn');
  if (K.platform(K.cyl(10), rock, tc.x, tc.z, 95, 95, 0)) made++;
  K.platform(K.cyl(10), band, tc.x, tc.z, 100, 100, 0, { below: 16 });
  K.embank('mesa-ramp', 14, 2 * hw + 10, rock, K.box());
  K.mark('Mesa tops (' + made + ')');
  K.view({ i: K.zone('mesa-tops')[0] - 60, lat: 40, up: 22, look: K.zoneMid('mesa-tops'), lookUp: 0, fov: 66 });

  // the natural stone arch the road passes under
  var ai = K.zoneMid('arch');
  if (K.arch(ai, rock, { depth: 14, thick: 9, pw: 10, lintelMat: band })) K.mark('Stone arch');

  // slot canyon: sheer walls right beside the barriers
  K.zoneEach('slot', 12, function (i) {
    [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 9 + R() * 3)), h = T.py[i] - gy + 34 + R() * 14; K.mesh(K.box(), (i / 12 | 0) % 3 ? rock : band, p.x, gy + h / 2, p.z, 7, h, 13, K.heading(i) + (R() - 0.5) * 0.2, { shadow: true }); });
  });
  K.mark('Slot canyon');

  // hoodoo spires around the switchbacks and canyon floor
  var hoo = [], caps = [];
  ['switchbacks', 'canyon-floor', 'west-end'].forEach(function (zn) {
    K.zoneEach(zn, 26, function (i) { var s = R() < 0.5 ? 1 : -1, p = K.at(i, s * (hw + 16 + R() * 40)), h = 14 + R() * 26; hoo.push([p.x, gy + h / 2, p.z, 2 + R() * 2, h, 2 + R() * 2, R() * 6]); caps.push([p.x, gy + h + 1, p.z, 4, 2.2, 4, R() * 6]); });
  });
  K.inst(K.cyl(7, 0.7), band, hoo, { shadow: true }); K.inst(K.ico(0), dark, caps);
  K.mark('Hoodoos');

  // dry wash along the canyon floor
  var wash = [];
  K.zoneEach('canyon-floor', 18, function (i) { var p = K.at(i, -K.outside(i) * (hw + 22)); wash.push([p.x, gy + 0.06, p.z, 14, 0.1, 20, K.heading(i)]); });
  K.inst(K.box(), K.std('#e0b48a', { roughness: 1 }), wash);
  var cact = []; K.scatter(K.n(120), hw + 10, 200, function (x, z) { var h = 3 + R() * 4; cact.push([x, gy + h / 2, z, 0.6, h, 0.6, 0]); });
  K.inst(K.cyl(8), K.std('#4f7a3a'), cact);
  K.mark('Dry wash and cacti');
};
