/* Obsidian Keep scenery: a black fortress in a lava lake at night. Curtain walls with corner
   towers, the great tower inside the spiral, a gatehouse over the road, braziers along the
   causeway, rune obelisks in the bailey, lava falls pouring from the walls and drifting embers. */
APEX_THEMES.keep = {
  top: '#06030a', hor: '#3a0a0a', bot: '#0a0202', sun: [0.3, 0.4, 0.6], sunCol: '#ff7040', sunI: 1.1,
  hemiSky: '#ff6a3a', hemiGround: '#1a0404', hemiI: 0.55, ground: '#2a0604', groundB: '#3a0a04', fog: [260, 2300], fogCol: '#2a0606', exp: 1.1,
  road: '#262326', line: '#ff9a4a', curbA: '#a01818', curbB: '#d8d0c8', wall: '#2a2428', stripe: '#ff5a1a', concrete: '#3a3234',
  scenery: 'none', mountain: '#1a0606', stars: 0.35, night: true, lavaGlow: 1.6
};
APEX_SCENERY['obsidian-keep'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var obs = K.std('#1c181c', { roughness: 0.6, metalness: 0.25 }), stoneT = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#2a2428'; x.fillRect(0, 0, w, h); x.strokeStyle = '#141014'; x.lineWidth = 3; for (var r = 0; r < 8; r++) { x.beginPath(); x.moveTo(0, r * 16); x.lineTo(w, r * 16); x.stroke(); for (var c = 0; c < 4; c++) { x.beginPath(); x.moveTo(c * 32 + (r % 2) * 16, r * 16); x.lineTo(c * 32 + (r % 2) * 16, r * 16 + 16); x.stroke(); } } }, [3, 3]);
  var stone = K.std('#ffffff', { map: stoneT, roughness: 0.9 }), ember = K.glow('#ff6a1a');
  K.gantry(30, 'DRIFTWING GP', { bg: '#140606', fg: '#ff7a2a', lamp: '#ff9a50' });
  K.brand(4, { bg: '#140606', fg: '#ff7a2a' });

  // curtain walls and corner towers round the keep
  var b = T.bounds, x0 = b[0] + 120, x1 = b[1] - 20, z0 = b[2] + 40, z1 = b[3] + 60;
  var segs = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]], walls = [], crens = [], towers = 0;
  segs.forEach(function (sg) {
    var len = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]), n = Math.ceil(len / 20), ry = Math.atan2(sg[2] - sg[0], sg[3] - sg[1]);
    for (var k = 0; k < n; k++) { var f = (k + 0.5) / n, x = sg[0] + (sg[2] - sg[0]) * f, z = sg[1] + (sg[3] - sg[1]) * f; walls.push([x, gy + 14, z, 6, 28, len / n + 0.2, ry]); crens.push([x, gy + 29.5, z, 6.4, 3, 3, ry]); }
    if (K.mesh(K.cyl(14), stone, sg[0], gy + 22, sg[1], 12, 44, 12, 0, { shadow: true })) { towers++; K.mesh(K.cone(14), obs, sg[0], gy + 52, sg[1], 14, 16, 14, 0); }
  });
  K.inst(K.box(), stone, walls, { shadow: true }); K.inst(K.box(), stone, crens);
  K.mark('Curtain walls and towers');

  // the great tower inside the spiral
  var tc = K.centroid('tower'), tH = T.maxY + 70;
  if (K.mesh(K.cyl(20), stone, tc.x, gy + tH / 2, tc.z, 16, tH, 16, 0, { shadow: true })) {
    K.mesh(K.cone(20), obs, tc.x, gy + tH + 16, tc.z, 20, 32, 20, 0, { shadow: true });
    var win = []; for (var y = 10; y < tH - 8; y += 9) for (var a = 0; a < 6; a++) { var aa = a / 6 * Math.PI * 2 + y; win.push([tc.x + Math.cos(aa) * 16.1, gy + y, tc.z + Math.sin(aa) * 16.1, 1.6, 3.2, 0.4, -aa + Math.PI / 2]); }
    K.inst(K.box(), K.glow('#ffb04a'), win);
    K.sprite(tc.x, gy + tH + 36, tc.z, 30, '#ff4a1a', { opacity: 0.7 });
    K.mark('Great tower');
  }
  K.view({ i: K.zone('tower')[0] - 40, lat: 0, up: 6, look: K.zoneMid('tower'), lookUp: 30, fov: 68 });

  // gatehouse over the road after the drawbridge
  var gi = K.zoneMid('gatehouse'), gp = K.at(gi, 0), gH = T.py[gi] + 12;
  [-1, 1].forEach(function (s) { var p = K.at(gi, s * (hw + 9)); if (K.mesh(K.box(), stone, p.x, gy + (gH + 10) / 2, p.z, 9, gH + 10, 14, K.heading(gi), { shadow: true })) K.mesh(K.cone(4), obs, p.x, gy + gH + 16, p.z, 7, 12, 7, K.heading(gi) + Math.PI / 4); });
  K.mesh(K.box(), stone, gp.x, gH + 5, gp.z, 2 * hw + 27, 10, 14, K.heading(gi), { shadow: true });
  K.mesh(K.box(), ember, gp.x, gH + 1.2, gp.z, 2 * hw + 4, 0.5, 0.5, K.heading(gi));
  K.mark('Gatehouse');

  // braziers along the causeway and approach
  var bowls = [], fires = [];
  ['causeway', 'approach'].forEach(function (zn) {
    K.zoneEach(zn, 26, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6)); bowls.push([p.x, (p.y + gy) / 2, p.z, 0.6, p.y - gy + 2, 0.6, 0], [p.x, p.y + 2.2, p.z, 1.6, 0.8, 1.6, 0]); var f = K.sprite(p.x, p.y + 3.6, p.z, 4.5, '#ff7a1a'); if (f) fires.push(f); }); });
  });
  K.inst(K.cyl(8), obs, bowls);
  K.anim(function (t) { fires.forEach(function (f, j) { var k2 = 0.85 + Math.sin(t * 11 + j * 1.3) * 0.12 + Math.sin(t * 27 + j) * 0.06; f.scale.set(4.5 * k2, 5.4 * k2, 1); }); });
  K.mark('Causeway braziers');

  // rune obelisks in the bailey
  var ob = 0;
  K.zoneEach('bailey', 40, function (i) {
    var s = -K.outside(i), p = K.at(i, s * (hw + 16));
    if (K.mesh(K.cyl(4, 0.4), obs, p.x, gy + 13, p.z, 3, 26, 3, K.heading(i) + Math.PI / 4, { shadow: true })) { ob++; K.mesh(K.box(), ember, p.x, gy + 18, p.z, 0.4, 8, 4.4, K.heading(i)); }
  });
  if (ob) K.mark('Rune obelisks');

  // lava falls pouring from the wall
  var lf = K.scroll(K.tex(64, 256, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#ff3a00'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (var j = 0; j < 50; j++) { x.fillStyle = 'rgba(90,10,0,0.55)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 26); } }, [2, 1]), 0, 0.8);
  [[x0, (z0 + z1) / 2, Math.PI / 2], [(x0 + x1) / 2, z1, 0]].forEach(function (f) { var m = K.mesh(K.plane(), new THREE.MeshBasicMaterial({ map: lf, toneMapped: false, side: THREE.DoubleSide }), f[0] + (f[2] ? 3.5 : 0), gy + 14, f[1] - (f[2] ? 0 : 3.5), 16, 28, 1, f[2]); });
  K.mark('Lava falls');

  // embers
  var em = K.points(K.n(800), function () { return [K.center.x + (R() * 2 - 1) * (K.center.span + 250), gy + R() * 90, K.center.z + (R() * 2 - 1) * (K.center.span + 250)]; }, '#ff8a3a', 1.1, { additive: true, round: true });
  var ep = em.geometry.attributes.position;
  K.anim(function (t, dt) { for (var j = 0; j < ep.count; j++) { var y2 = ep.getY(j) + dt * (2 + (j % 6)); if (y2 > gy + 100) y2 = gy; ep.setY(j, y2); } ep.needsUpdate = true; });
};
