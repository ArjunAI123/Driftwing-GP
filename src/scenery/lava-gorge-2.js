/* Lava Gorge scenery: the brick hall roofed over its hairpins, the chandelier tunnel, bridge piers, a
   great volcano the road spirals up, twelve volcanoes along the glide, bones, crevice, candles, embers. */
APEX_THEMES.lava = {
  top: '#12040a', hor: '#5a1408', bot: '#1a0503', sun: [0.3, 0.5, -0.4], sunCol: '#ff9a5a', sunI: 1.3,
  hemiSky: '#ff7a3a', hemiGround: '#2a0804', hemiI: 0.6, ground: '#2a0604', groundB: '#3a0a04', fog: [240, 2100], fogCol: '#4a1206', exp: 1.05,
  road: '#2e2a28', line: '#ffb35a', curbA: '#c8321a', curbB: '#e8dccb', wall: '#3a2d2a', stripe: '#ff6a1a', concrete: '#4a3b36',
  scenery: 'none', mountain: '#2a0d08', stars: 0.25, lavaGlow: 1.8, night: true
};
APEX_SCENERY['lava-gorge-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var basalt = K.std('#241a18', { flatShading: true, roughness: 0.95 }), stone = K.std('#4a3a34', { roughness: 0.9 });
  var brickTex = K.tex(256, 256, function (x, w, h) { x.fillStyle = '#5a2a1e'; x.fillRect(0, 0, w, h); for (var r = 0; r < 16; r++) for (var c = 0; c < 8; c++) { x.fillStyle = ['#7a3424', '#6a2c1e', '#8a3c28'][(r * 7 + c * 3) % 3]; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } }, [3, 4]);
  var brick = K.std('#ffffff', { map: brickTex, roughness: 0.9 });
  K.gantry(30, 'DRIFTWING GP', { bg: '#1a0805', fg: '#ff8a2a', lamp: '#ffb060' });
  K.brand(4, { bg: '#1a0805', fg: '#ff8a2a' });

  // brick hall: the hairpins climb inside it, under a roof
  var hc = K.centroid('hall'), hmax = K.maxRoadY(K.zoneMid('hall'), 300);
  K.embank('hall', 12, 2 * hw + 4, brick);
  K.zoneEach('hall', 24, function (i) { var a = K.at(i, 0); K.mesh(K.box(), brick, a.x, K.maxRoadY(i, 60) + 12, a.z, 2 * hw + 24, 2.5, 25, K.heading(i)); });
  var lamps = []; K.zoneEach('hall', 30, function (i) { var a = K.at(i, 0); lamps.push(a); });
  lamps.forEach(function (a, k) { if (k % 2 === 0) K.sprite(a.x, K.maxRoadY(a.i, 60) + 10, a.z, 7, '#ffb347'); });
  K.mark('Brick hall');

  // chandelier tunnel
  K.tunnel('tunnel', 18, stone);
  K.zoneEach('tunnel', 30, function (i) { var a = K.at(i, 0), y = K.maxRoadY(i, 12) + 8.8; if (K.mesh(K.torus(0.12), K.glow('#ffcf6a'), a.x, y + 0.5, a.z, 2.6, 2.6, 2.6, 0, { rx: Math.PI / 2 })) K.sprite(a.x, y + 0.5, a.z, 6, '#ffb347'); });
  K.mark('Chandelier tunnel');
  K.zoneEach('bridges', 24, function (i) { K.under(i, 5, 5, stone); });
  K.mark('Bridge piers');
  K.zoneEach('corridor', 14, function (i) { [-1, 1].forEach(function (s) { var q = K.at(i, s * (hw + 7.3)); K.mesh(K.box(), K.glow('#b45cff'), q.x, T.py[i] + 3, q.z, 0.3, 5, 1.2, K.heading(i)); }); });

  // the great volcano: the road spirals up its flank and leaves over its own entry
  var vc = K.centroid('volcano'), vtop = K.maxRoadY(K.zoneMid('volcano'), 400);
  K.platform(K.cone(14), basalt, vc.x, vc.z, 70, 70, 0, { maxTop: vtop + 30 });
  K.embank('volcano', 10, 2 * hw + 10, basalt);
  K.mesh(K.cyl(14), K.glow('#ff6a1a'), vc.x, vtop + 22, vc.z, 9, 1, 9, 0, { force: true });
  K.sprite(vc.x, vtop + 34, vc.z, 70, '#ff5a10', { opacity: 0.75, force: true });
  K.mark('Great volcano');
  K.view({ i: K.zone('runup')[0] + 10, lat: 0, up: 5, look: K.zone('ramp')[1], lookUp: 10, fov: 66 });

  // twelve volcanoes either side of the dead-straight glide
  var gz = K.zone('ramp'), glen = (gz[1] - gz[0] + N) % N;
  for (var k = 0; k < 12; k++) {
    var side = k % 2 ? 1 : -1, i = K.wrap(gz[0] + 30 + (Math.floor(k / 2) + 0.5) / 6 * (glen - 30)), p = K.at(i, side * (90 + R() * 25)), h = 55 + R() * 35, r = 30 + R() * 10;
    if (K.mesh(K.cone(9), basalt, p.x, gy + h / 2, p.z, r, h, r, R() * 6, { shadow: true })) { K.mesh(K.cyl(9), K.glow('#ff7a1a'), p.x, gy + h * 0.97, p.z, r * 0.16, 1, r * 0.16, 0); K.sprite(p.x, gy + h + 4, p.z, 46, '#ff5a10', { opacity: 0.8 }); }
  }
  K.mark('Twelve volcanoes');

  // painted bones beside the hops, crevice cliffs, planks on piers
  var boneM = [K.std('#f2eadc'), K.std('#ff9ad0'), K.std('#9ad8ff'), K.std('#ffe07a')];
  K.zoneEach('bones', 30, function (i, f) {
    var s = (i / 30 | 0) % 2 ? 1 : -1, p = K.at(i, s * (hw + 16)), len = 18 + R() * 8, rot = K.heading(i) + Math.PI / 2 + 0.3 * s, m = boneM[(i / 30 | 0) % 4];
    if (K.mesh(K.cyl(10), m, p.x, gy + 2.5, p.z, 1.6, len, 1.6, rot, { rz: Math.PI / 2, shadow: true })) [-1, 1].forEach(function (e) { var ex = p.x + Math.cos(rot) * e * len / 2, ez = p.z - Math.sin(rot) * e * len / 2; K.mesh(K.sphere(12), m, ex, gy + 2.5, ez, 2.4, 2.4, 2.4, 0); });
  });
  K.mark('Painted bones');
  K.zoneEach('crevice', 20, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 18 + R() * 6)); K.mesh(K.ico(1), basalt, p.x, gy + 18, p.z, 14, 36, 16, R() * 6, { shadow: true }); }); });
  ['planks', 'cobbles', 'grates'].forEach(function (zn) { K.zoneEach(zn, 22, function (i) { K.under(i, 3, 3, stone); }); });

  // candles along the home stretch
  var wax = [], flames = [];
  ['candles', 'home-turn'].forEach(function (zn) { K.zoneEach(zn, 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6.5)), h = 4 + R() * 5; wax.push([p.x, gy + (T.py[i] + h - gy) / 2, p.z, 0.8, T.py[i] + h - gy, 0.8, 0]); var f = K.sprite(p.x, T.py[i] + h + 0.9, p.z, 3.2, '#ffb347'); if (f) flames.push(f); }); }); });
  K.inst(K.cyl(10), K.std('#efe2c8', { roughness: 0.6 }), wax);
  K.anim(function (t) { flames.forEach(function (f, j) { var k2 = 0.85 + Math.sin(t * 9 + j * 1.7) * 0.12; f.scale.set(3.2 * k2, 3.6 * k2, 1); }); });
  K.mark('Candle straight');

  var em = K.points(K.n(700), function () { return [K.center.x + (R() * 2 - 1) * (K.center.span + 300), gy + R() * 80, K.center.z + (R() * 2 - 1) * (K.center.span + 300)]; }, '#ff9a3a', 1.1, { additive: true, round: true });
  var ep = em.geometry.attributes.position;
  K.anim(function (t, dt) { for (var j = 0; j < ep.count; j++) { var y = ep.getY(j) + dt * (2 + (j % 7)); if (y > gy + 90) y = gy; ep.setY(j, y); } ep.needsUpdate = true; });
};
