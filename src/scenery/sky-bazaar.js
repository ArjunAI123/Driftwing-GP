/* Sky Bazaar scenery: a desert market floating above a sea of clouds. The start runs down a market
   street on its own floating island under striped canopies, the rope bridge sags between carved posts,
   rock islands carry each piece of road between the jumps, a tiled minaret rises through the middle of
   the corkscrew, and hot-air balloons and kites drift around the high road. */
APEX_THEMES.bazaar = {
  top: '#3f8fe0', hor: '#ffd9a0', bot: '#f3e6d0', sun: [0.55, 0.45, 0.3], sunCol: '#ffe2b0', sunI: 2.8,
  hemiSky: '#ffe9c8', hemiGround: '#c8a878', hemiI: 0.95, ground: '#f6efe4', groundB: '#ece0cf', fog: [450, 2600], fogCol: '#ffe2bc', exp: 1.05,
  road: '#6a4f3a', line: '#fff1d0', curbA: '#d8442b', curbB: '#f6d36a', wall: '#e8d2a8', stripe: '#1f8f8a', concrete: '#c9a477',
  scenery: 'none', noMountains: true, mountain: '#e8c89a', clouds: 0.6, cloudCol: '#fff4e4'
};
APEX_SCENERY['sky-bazaar'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var CLOTH = ['#d8442b', '#f6b13a', '#1f8f8a', '#7a3fa8', '#e86aa0'];
  K.gantry(30, 'DRIFTWING GP', { bg: '#1f8f8a', fg: '#f6d36a', lamp: '#ffe2b0' });
  K.brand(4, { bg: '#7a3fa8', fg: '#f6d36a' });

  var rock = K.std('#c98a58', { roughness: 0.95, flatShading: true }), rockDark = K.std('#9a6440', { roughness: 1, flatShading: true });
  var sand = K.std('#e8c48a', { roughness: 1 }), wood = K.std('#7a5232', { roughness: 0.9 }), rope = K.std('#d9c08a', { roughness: 1 });
  // a floating island: a slab under the road with a rocky cone hanging beneath it
  function island(x, z, w, d, ry, top) {
    var slab = K.platform(K.box(), sand, x, z, w, d, ry, { below: 0.4 });
    var y = top != null ? top : slab ? slab.position.y + slab.scale.y / 2 : null;
    if (slab) { slab.scale.y = Math.min(slab.scale.y, 8); slab.position.y = y - slab.scale.y / 2; }
    if (y == null) return null;
    var r = Math.max(w, d) * 0.55, depth = r * (1.2 + R() * 0.8);
    var cone = new THREE.Mesh(K.cone(7), R() < 0.5 ? rock : rockDark); cone.scale.set(r, depth, r); cone.rotation.x = Math.PI; cone.rotation.y = ry || 0;
    cone.position.set(x, y - 8 - depth / 2, z); cone.castShadow = true; cone.userData.kit = true; cone.userData.support = true; K.world.add(cone);
    return { y: y, cone: cone };
  }

  // the market street: a long island under the start straight, canopies over the road, stalls either side
  var isl = 0;
  K.zoneEach('start', 40, function (i) { if (island(T.px[i], T.pz[i], 2 * hw + 50, 44, K.heading(i))) isl++; });
  var can = 0;
  K.zoneEach('start', 26, function (i) { if (K.arch(i, K.std(CLOTH[can % 5], { roughness: 0.9 }), { thick: 1.2, pw: 1.4, depth: 10, pad: 1, lintelMat: K.std(CLOTH[(can + 2) % 5], { roughness: 0.9, side: THREE.DoubleSide }) })) can++; });
  var stalls = [];
  K.zoneEach('start', 16, function (i) {
    [-1, 1].forEach(function (sd) {
      var p = K.at(i, sd * (hw + 12)), y0 = T.py[i] - 1, c = CLOTH[stalls.length % 5];
      if (K.mesh(K.box(), wood, p.x, y0 + 1.5, p.z, 6, 3, 5, K.heading(i), { shadow: true })) {
        K.mesh(K.cone(4), K.std(c, { roughness: 0.9 }), p.x, y0 + 6, p.z, 5, 3, 5, K.heading(i) + Math.PI / 4, { force: true });
        stalls.push(p);
        for (var k = 0; k < 3; k++) K.mesh(K.sphere(8), K.std(['#f6b13a', '#d8442b', '#3f8f3a'][k], { roughness: 0.7 }), p.x + (k - 1) * 1.6, y0 + 3.6, p.z, 0.8, 0.8, 0.8, 0, { force: true });
      }
    });
  });
  K.sign(K.zoneMid('start'), 1, 'SKY BAZAAR', { bg: '#d8442b', fg: '#f6d36a', w: 16 });
  K.mark('Market street (' + can + ' canopies, ' + stalls.length + ' stalls)');

  // the rope bridge: carved posts beside the open deck, ropes slung between them, planks under it
  var posts = [], rz = K.zone('rope-bridge');
  K.zoneEach('rope-bridge', 14, function (i) {
    [-1, 1].forEach(function (sd) {
      var p = K.at(i, sd * (hw + 5.6)), y0 = T.py[i];
      if (K.mesh(K.box(), wood, p.x, y0 + 2, p.z, 1, 8, 1, K.heading(i))) posts.push([p.x, y0 + 5.5, p.z, sd]);
    });
  });
  for (var q = 2; q < posts.length; q++) {
    var a = posts[q - 2], b = posts[q]; if (a[3] !== b[3]) continue;
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    var r1 = new THREE.Mesh(K.cyl(5), rope); r1.scale.set(0.18, L, 0.18); r1.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.6, (a[2] + b[2]) / 2);
    r1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); r1.userData.kit = true; K.world.add(r1);
  }
  K.zoneEach('rope-bridge', 3, function (i) { var a = K.at(i, 0), pl = K.mesh(K.box(), wood, a.x, T.py[i] - 2.2, a.z, 2 * hw + 3, 0.8, 2.2, K.heading(i), { force: true }); if (pl) pl.userData.support = true; });
  var bridgeEnd = K.at(rz[1], 0), bridgeStart = K.at(rz[0], 0);
  island(bridgeEnd.x, bridgeEnd.z, 60, 60, K.heading(rz[1]));
  K.mark('Rope bridge');

  // the island hops: every stretch of road between the jumps rides on its own rock island
  var iz = K.zone('islands'), run = [];
  for (var j = iz[0]; j <= iz[1]; j++) {
    var gap = T.flag[j] & 1;
    if (!gap) run.push(j);
    if ((gap || j === iz[1]) && run.length > 8) {
      for (var s = 0; s < run.length; s += 30) { var i0 = run[s]; if (island(T.px[i0], T.pz[i0], 2 * hw + 26, 40, K.heading(i0))) isl++; }
      run = [];
    } else if (gap) run = [];
  }
  K.mark('Floating islands (' + isl + ')');
  K.view({ i: iz[0] + 10, lat: 0, up: 5, look: iz[0] + 120, lookUp: 0, fov: 72 });

  // the minaret in the middle of the corkscrew
  var mc = K.centroid('minaret'), mTop = T.maxY + 50, mBot = gy + 60, mh = mTop - mBot;
  var tower = K.mesh(K.cyl(12, 0.85), K.std('#f2e2c4', { roughness: 0.8 }), mc.x, mBot + mh / 2, mc.z, 13, mh, 13, 0, { shadow: true });
  if (tower) {
    var tiles = K.tex(128, 64, function (x, w, h) { x.fillStyle = '#1f6f8a'; x.fillRect(0, 0, w, h); for (var u = 0; u < 8; u++) for (var v = 0; v < 4; v++) { x.fillStyle = (u + v) % 2 ? '#f6d36a' : '#2fb5b0'; x.beginPath(); x.moveTo(u * 16 + 8, v * 16); x.lineTo(u * 16 + 16, v * 16 + 8); x.lineTo(u * 16 + 8, v * 16 + 16); x.lineTo(u * 16, v * 16 + 8); x.fill(); } }, [6, 1]);
    var tm = K.std('#ffffff', { map: tiles, roughness: 0.5 });
    for (var by = mBot + 30; by < mTop - 10; by += 36) K.mesh(K.cyl(12), tm, mc.x, by, mc.z, 13.2 - (by - mBot) / mh * 1.9, 6, 13.2 - (by - mBot) / mh * 1.9, 0, { force: true });
    K.mesh(K.cyl(12), K.std('#e8d2a8'), mc.x, mTop, mc.z, 15, 3, 15, 0, { force: true });
    K.mesh(K.sphere(16), K.std('#f6b13a', { metalness: 0.7, roughness: 0.25 }), mc.x, mTop + 12, mc.z, 11, 15, 11, 0, { force: true });
    K.mesh(K.cone(8), K.std('#f6b13a', { metalness: 0.8, roughness: 0.2 }), mc.x, mTop + 30, mc.z, 2, 14, 2, 0, { force: true });
    var cone2 = new THREE.Mesh(K.cone(12), rockDark); cone2.scale.set(40, 90, 40); cone2.rotation.x = Math.PI; cone2.position.set(mc.x, mBot - 45, mc.z); cone2.userData.kit = true; K.world.add(cone2);
    K.mesh(K.cyl(16), sand, mc.x, mBot, mc.z, 40, 4, 40, 0, { force: true });
    K.mark('Minaret');
  }
  K.view({ i: K.zone('minaret')[0] - 30, lat: 0, up: 8, look: K.zoneMid('minaret'), lookUp: 10, fov: 70 });

  // islands under the bends of the high road and home stretch, with palm trees on them
  var palms = [], fronds = [];
  ['balloons', 'high-road', 'home'].forEach(function (zn) {
    K.zoneEach(zn, 70, function (i) {
      if (T.flag[i] & 16 || T.flag[(i + 20) % N] & 16) return;
      var it = island(T.px[i], T.pz[i], 2 * hw + 40, 50, K.heading(i)); if (!it) return; isl++;
      [-1, 1].forEach(function (sd) { var p = K.at(i, sd * (hw + 13)); if (K.clearAt(p.x, p.z, 4, it.y, it.y + 16)) { palms.push([p.x, it.y + 6, p.z, 0.7, 12, 0.7, 0]); for (var f = 0; f < 5; f++) fronds.push([p.x + Math.cos(f * 1.26) * 2.5, it.y + 12, p.z + Math.sin(f * 1.26) * 2.5, 4, 0.5, 1.4, f * 1.26]); } });
    });
  });
  K.inst(K.cyl(6, 0.7), K.std('#8a6a44'), palms, { force: true });
  K.inst(K.box(), K.std('#3f8f3a', { roughness: 0.8 }), fronds, { force: true });

  // the cloud sea below and far floating islands
  var puffs = [];
  for (var c = 0; c < K.n(260); c++) { var a2 = R() * 6.283, rr = R() * (K.center.span + 900), s2 = 30 + R() * 60; puffs.push([K.center.x + Math.cos(a2) * rr, gy + 10 + R() * 20, K.center.z + Math.sin(a2) * rr, s2, s2 * 0.45, s2, R() * 6]); }
  var cloudInst = K.inst(K.ico(1), K.std('#fff8ee', { roughness: 1, flatShading: true, emissive: '#fff0dc', emissiveIntensity: 0.25 }), puffs, { force: true });
  if (cloudInst) K.anim(function (t) { cloudInst.position.x = Math.sin(t * 0.03) * 30; });
  var far = [];
  for (var fi = 0; fi < 14; fi++) { var fa = fi / 14 * 6.283 + R() * 0.3, fr = K.center.span + 400 + R() * 500, fs = 40 + R() * 70; far.push({ x: K.center.x + Math.cos(fa) * fr, z: K.center.z + Math.sin(fa) * fr, s: fs, y: T.minY - 40 + R() * 160 }); }
  far.forEach(function (f) {
    K.mesh(K.cyl(8), sand, f.x, f.y, f.z, f.s, 5, f.s, R() * 6, { force: true });
    K.mesh(K.cone(7), rock, f.x, f.y - f.s * 0.8, f.z, f.s * 0.95, f.s * 1.6, f.s * 0.95, R() * 6, { force: true, rx: Math.PI });
    K.mesh(K.box(), K.std(CLOTH[Math.floor(R() * 5)]), f.x, f.y + 8, f.z, f.s * 0.3, 12, f.s * 0.3, R() * 6, { force: true });
    K.mesh(K.sphere(10), K.std('#f2e2c4'), f.x, f.y + 16, f.z, f.s * 0.17, f.s * 0.17, f.s * 0.17, 0, { force: true });
  });
  K.mark('Cloud sea and far islands');

  // hot-air balloons drifting round the high road
  var balloons = [];
  for (var bi = 0; bi < 9; bi++) {
    var g = new THREE.Group(), cA = CLOTH[bi % 5], cB = CLOTH[(bi + 2) % 5];
    var env = new THREE.Mesh(K.sphere(16), K.std(cA, { roughness: 0.7 })); env.scale.set(12, 14, 12); env.position.y = 18; g.add(env);
    var band = new THREE.Mesh(K.cyl(16), K.std(cB, { roughness: 0.7 })); band.scale.set(12.3, 4, 12.3); band.position.y = 18; g.add(band);
    var neck = new THREE.Mesh(K.cone(12), K.std(cA)); neck.scale.set(6, 8, 6); neck.rotation.x = Math.PI; neck.position.y = 5; g.add(neck);
    var bask = new THREE.Mesh(K.box(), wood); bask.scale.set(3.5, 2.5, 3.5); bask.position.y = -1; g.add(bask);
    var ang = bi / 9 * 6.283, rad = K.center.span * (0.6 + R() * 0.7), y = T.maxY + 30 + R() * 70;
    g.position.set(K.center.x + Math.cos(ang) * rad, y, K.center.z + Math.sin(ang) * rad); g.userData.kit = true; g.userData.fx = true; K.world.add(g);
    balloons.push({ g: g, a: ang, r: rad, y: y, sp: 0.01 + R() * 0.015 });
  }
  K.anim(function (t) { balloons.forEach(function (b, k) { var a = b.a + t * b.sp; b.g.position.set(K.center.x + Math.cos(a) * b.r, b.y + Math.sin(t * 0.4 + k) * 5, K.center.z + Math.sin(a) * b.r); }); });
  K.mark('Hot-air balloons (' + balloons.length + ')');

  // kites and drifting sand motes
  var dust = K.points(K.n(400), function () { return [K.center.x + (R() * 2 - 1) * (K.center.span + 200), T.minY - 20 + R() * 140, K.center.z + (R() * 2 - 1) * (K.center.span + 200)]; }, '#ffe2b0', 1.1, { round: true, opacity: 0.6 });
  K.anim(function (t) { dust.rotation.y = t * 0.006; });
};
