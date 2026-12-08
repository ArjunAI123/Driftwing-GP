/* Cascade Caverns scenery: islands under the hops, cliffs along the ledge, the tunnel through the
   cliff, the falls curtain the road runs behind, the main cascade beside the glide and the rapids. */
APEX_THEMES.falls = {
  top: '#4a8ad0', hor: '#dff2f0', bot: '#2a5a4a', sun: [0.35, 0.55, -0.5], sunCol: '#fff4dc', sunI: 2.5,
  hemiSky: '#e0f4ff', hemiGround: '#2f5a3a', hemiI: 0.85, ground: '#2f8fb0', groundB: '#2a7a98', fog: [300, 2600], fogCol: '#d8ecec', exp: 1.0,
  road: '#3e3a36', line: '#ffffff', curbA: '#2a8f6a', curbB: '#ffffff', wall: '#e8e2d2', stripe: '#2a8f6a', concrete: '#8a8a7a',
  scenery: 'none', leaf: '#2f6a35', trunk: '#4a3528', mountain: '#4a7a5a', clouds: 0.45, water: '#2f8fb0'
};
APEX_SCENERY['cascade-caverns-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var cliff = K.std('#6a6a5c', { flatShading: true, roughness: 0.95 }), sand = K.std('#d9c79a', { roughness: 1 }), grass = K.std('#4f8f3a', { flatShading: true, roughness: 1 });
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // islands: one under each landing between the hops
  var iz = K.zone('islands'), a = iz[0], isl = 0;
  for (var i = iz[0]; i <= iz[1]; i++) {
    var j = K.wrap(i), edge = (T.flag[j] & 1) || i === iz[1];
    if (edge) { if (i - a > 8) { var m = K.wrap((a + i) / 2), p = K.at(m, 0), r = (i - a) / 2 + 10; if (K.platform(K.cyl(14), sand, p.x, p.z, r, r, 0)) { isl++; K.platform(K.cyl(14), grass, p.x, p.z, r * 0.8, r * 0.8, 0, { below: 0.3 }); var palm = K.at(m, (R() < 0.5 ? 1 : -1) * (hw + 6)); K.mesh(K.cyl(6), K.std('#7a5a3a'), palm.x, T.py[m] - 3 + 5, palm.z, 0.45, 10, 0.45, 0); } }
      while (i < iz[1] && (T.flag[K.wrap(i + 1)] & 1)) i++; a = i + 1; }
  }
  K.mark('Hop islands (' + isl + ')');
  K.view({ i: iz[0] - 40, lat: 0, up: 5, look: K.zoneMid('islands') + 40, lookUp: -2, fov: 66 });

  // cliffs: the ledge is cut into them; the cave tunnels through them
  K.zoneEach('ledge', 20, function (i) { var s = -K.outside(i), p = K.at(i, s * (hw + 22)), h = T.py[i] - gy + 30; K.mesh(K.box(), cliff, p.x, gy + h / 2, p.z, 24, h, 22, K.heading(i) + (R() - 0.5) * 0.2, { shadow: true }); });
  K.embank('ledge', 10, 2 * hw + 4, cliff);
  K.tunnel('cave', 14, cliff);
  K.mark('Cliff tunnel');

  // the falls curtain the road runs behind
  var fallTex = K.scroll(K.tex(64, 256, function (x, w, h) { x.fillStyle = 'rgba(220,240,255,0.55)'; x.fillRect(0, 0, w, h); for (var k = 0; k < 120; k++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + (k % 5) * 0.1) + ')'; x.fillRect((k * 29) % w, (k * 53) % h, 1 + k % 2, 20 + (k % 7) * 9); } }, [3, 1]), 0, 1.6);
  var fallMat = new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  K.zoneEach('falls', 16, function (i) {
    var so = K.outside(i), top = K.maxRoadY(i, 20), fp = K.at(i, so * (hw + 6.5));
    K.mesh(K.plane(), fallMat, fp.x, gy + (top + 30 - gy) / 2, fp.z, 17, top + 30 - gy, 1, K.heading(i) + Math.PI / 2);
    var roof = K.at(i, -so * 4); K.mesh(K.ico(1), cliff, roof.x, top + 18, roof.z, 34, 7, 26, R() * 6);
    var back = K.at(i, -so * (hw + 12)); K.mesh(K.box(), cliff, back.x, gy + (top + 22 - gy) / 2, back.z, 6, top + 22 - gy, 18, K.heading(i));
  });
  K.mark('Falls curtain');

  // the main cascade beside the glide
  var gz = K.zone('head'), gm = K.wrap(gz[0] + ((gz[1] - gz[0] + N) % N) * 0.6), gs = K.outside(gm), mp = K.at(gm, gs * (hw + 55)), headY = K.maxRoadY(gz[0], 30) + 22;
  K.mesh(K.plane(), fallMat, mp.x, gy + (headY - gy) / 2, mp.z, 40, headY - gy, 1, K.heading(gm) + Math.PI / 2);
  var bk = K.at(gm, gs * (hw + 68)); K.mesh(K.box(), cliff, bk.x, gy + (headY + 6 - gy) / 2, bk.z, 20, headY + 6 - gy, 60, K.heading(gm));
  K.embank('climb', 12, 2 * hw + 10, cliff);
  var spray = K.points(K.n(400), function () { return [mp.x + (R() - 0.5) * 50, gy + R() * 12, mp.z + (R() - 0.5) * 50]; }, '#ffffff', 2.2, { round: true, opacity: 0.5 });
  var sp = spray.geometry.attributes.position;
  K.anim(function (t, dt) { for (var q = 0; q < sp.count; q++) { var y = sp.getY(q) + dt * (2 + (q % 4)); if (y > gy + 16) y = gy; sp.setY(q, y); } sp.needsUpdate = true; });
  K.mark('Main cascade');

  // gorge cliffs, rapids rocks and lily pads
  var rocks = [];
  for (i = 0; i < N; i += 30) { if (T.flag[i] & 16) continue; [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 34 + R() * 25)), h = T.py[i] - gy + 10 + R() * 30; rocks.push([p.x, gy + h / 2 - 4, p.z, 14 + R() * 10, h, 14 + R() * 10, R() * 6]); }); }
  K.inst(K.ico(1), cliff, rocks, { shadow: true });
  var stones = [], pads = [];
  K.scatter(K.n(160), hw + 12, 200, function (x, z) { if (R() < 0.5) stones.push([x, gy + 0.6, z, 2 + R() * 5, 1.5 + R() * 3, 2 + R() * 5, R() * 6]); else pads.push([x, gy + 0.08, z, 1.4 + R(), 0.08, 1.4 + R(), R() * 6]); });
  K.inst(K.ico(0), K.std('#7a7a6c', { flatShading: true }), stones); K.inst(K.cyl(10), K.std('#3f8a3a'), pads);
  K.trees(110, { min: hw + 40, spread: 200, leaf: '#2f6a35', h: 14, hv: 10, w: 0.36 });
  K.mark('Gorge, rapids and lily pads');
};
