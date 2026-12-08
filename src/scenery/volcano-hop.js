/* Volcano Hop scenery: round and up a smoking volcano. The volcano fills the middle of the lap with a glowing
   crater, lava rivers down its flanks and a smoke column; basalt banks carry the road up the flank and
   along the crater rim; a glowing lava channel runs under every jump; charred trees stand in the ash field;
   obsidian shards, steam vents and rising embers line the esses; smaller volcanoes glow on the horizon. */
APEX_SCENERY['volcano-hop'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var lava = K.glow('#ff5a14'), lavaHot = K.glow('#ffb347'), basalt = K.std('#2a2224', { flatShading: true, roughness: 0.9 }), ash = K.std('#5d5456', { roughness: 1 });
  var obsidian = K.std('#120c14', { roughness: 0.08, metalness: 0.5, flatShading: true });
  K.gantry(20, 'DRIFTWING GP', { bg: '#2a0c06', fg: '#ff7a1a', lamp: '#ffb347' });
  K.brand(5, { bg: '#2a0c06' });

  // basalt banks under the raised road (flank climb, crater rim, plunge)
  var banks = 0;
  for (var i = 0; i < N; i += 14) { if (T.flag[i] & 1) continue; if (T.py[i] - gy > 1.5 && K.platform(K.box(), basalt, T.px[i], T.pz[i], 2 * hw + 16, 16, K.heading(i) + Math.PI / 2, { below: 0.2 })) banks++; }
  K.mark('Basalt banks (' + banks + ')');

  // the volcano in the middle of the lap: the biggest cone that fits, a glowing crater, lava rivers and smoke
  var vol = null, cx = K.center.x, cz = K.center.z;
  [170, 140, 115, 95, 75].some(function (vr) {
    for (var t = 0; t < 40 && !vol; t++) { var x = cx + (R() - 0.5) * 160, z = cz + (R() - 0.5) * 160, vh = vr * 1.05;
      if (K.distToRoad(x, z) > vr + hw + 10 && K.mesh(K.cone(14), basalt, x, gy + vh / 2, z, vr, vh, vr, 0, { shadow: true })) vol = { x: x, z: z, r: vr, h: vh }; }
    return !!vol;
  });
  if (vol) {
    var top = gy + vol.h;
    K.mesh(K.cyl(14), lavaHot, vol.x, top - vol.h * 0.1, vol.z, vol.r * 0.16, 1, vol.r * 0.16, 0, { force: true });
    K.sprite(vol.x, top, vol.z, vol.r * 1.1, '#ff6a1a', { force: true });
    // lava rivers: thin glowing ribbons down the flanks
    for (var rv = 0; rv < 5; rv++) { var a = rv / 5 * 6.28 + R() * 0.4, rr = vol.r * 0.55, slope = Math.atan2(vol.h, vol.r);
      var m = new THREE.Mesh(K.box(), lava); m.scale.set(3 + R() * 2, 0.6, Math.hypot(vol.h, vol.r) * 0.82); m.rotation.order = 'YXZ'; m.rotation.y = -a + Math.PI / 2; m.rotation.x = slope;
      m.position.set(vol.x + Math.cos(a) * rr, gy + vol.h * 0.47, vol.z + Math.sin(a) * rr); m.userData.kit = true; m.userData.fx = true; K.world.add(m); }
    var smoke = K.points(K.n(160), function () { return [vol.x + (R() - 0.5) * 24, top + R() * 140, vol.z + (R() - 0.5) * 24]; }, '#3a3436', 16, { opacity: 0.5, round: true }), pa = smoke.geometry.attributes.position;
    var embers = K.points(K.n(120), function () { return [vol.x + (R() - 0.5) * 30, top + R() * 60, vol.z + (R() - 0.5) * 30]; }, '#ff8a3a', 2.2, { opacity: 0.9, additive: true, round: true, fog: false }), ea = embers.geometry.attributes.position;
    K.anim(function (t, dt) {
      for (var q = 0; q < pa.count; q++) { var y = pa.getY(q) + dt * 9; if (y > top + 150) y = top; pa.setY(q, y); pa.setX(q, pa.getX(q) + dt * 1.5); if (y === top) pa.setX(q, vol.x + (R() - 0.5) * 24); }
      for (q = 0; q < ea.count; q++) { var y2 = ea.getY(q) + dt * (14 + (q % 5) * 3); if (y2 > top + 70) y2 = top; ea.setY(q, y2); }
      pa.needsUpdate = true; ea.needsUpdate = true;
    });
    K.mark('The volcano (r ' + vol.r + ')');
    var ri = K.wrap(K.zone('crater-rim')[0] + 20), rp = K.at(ri, 0), sd = ((vol.x - rp.x) * T.rx[ri] + (vol.z - rp.z) * T.rz[ri]) > 0 ? 1 : -1, vd = Math.hypot(vol.x - rp.x, vol.z - rp.z);
    K.view({ i: ri, lat: -sd * 8, up: 7, look: ri, lookLat: sd * vd, lookUp: gy + vol.h * 0.55 - T.py[ri], fov: 66 });
  }

  // a lava channel under every jump, with glowing banks and heat shimmer sprites
  var chans = 0;
  for (var g = 0; g < N; g++) { if (!(T.flag[g] & 1) || (T.flag[(g - 1 + N) % N] & 1)) continue; var e = g; while (T.flag[(e + 1) % N] & 1) e++;
    var mid = K.wrap((g + e) / 2), p = K.at(mid, 0);
    var lv = new THREE.Mesh(K.plane(), lava); lv.rotation.order = 'YXZ'; lv.rotation.y = K.heading(mid); lv.rotation.x = -Math.PI / 2; lv.position.set(p.x, gy + 0.12, p.z); lv.scale.set(2 * hw + 90, 30, 1); lv.userData.kit = true; K.world.add(lv);
    { chans++;
      [-1, 1].forEach(function (s) { var q = K.at(mid, s * (hw + 24)); K.sprite(q.x, gy + 5, q.z, 22, '#ff7a2a', { opacity: 0.55 }); }); } }
  K.mark('Lava channels under the jumps (' + chans + ')');
  var fh = K.zone('first-hop')[0]; K.view({ i: fh - 50, lat: 24, up: 9, look: fh + 20, lookUp: 0, fov: 62 });

  // the crater rim: glowing fissures and lava lamps along the edge
  var fis = [], rimL = [];
  K.zoneEach('crater-rim', 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6)); rimL.push([p.x, T.py[i] - 0.2, p.z, 1, 1.6, 1, 0]); if (R() < 0.5) { var q = K.at(i, s * (hw + 10 + R() * 6)); fis.push([q.x, T.py[i] - 1.2, q.z, 0.8, 0.3, 6 + R() * 6, K.heading(i) + R()]); } }); });
  K.inst(K.cyl(6), lavaHot, rimL, { force: true }); K.inst(K.box(), lava, fis);
  K.mark('Crater-rim fissures');

  // the ash field: grey ash drifts and charred dead trees
  var patches = [], dead = [], branches = [];
  K.zoneEach('ash-field', 16, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 22 + R() * 10)); patches.push([p.x, gy + 0.05, p.z, 30, 0.1, 22, K.heading(i) + R()]);
    var q = K.at(i, s * (hw + 10 + R() * 20)), h = 6 + R() * 6; dead.push([q.x, gy + h / 2, q.z, 0.5, h, 0.5, 0]); branches.push([q.x, gy + h * 0.7, q.z, 3.2, 0.3, 0.3, R() * 6]); }); });
  K.inst(K.box(), ash, patches); K.inst(K.cyl(5), K.std('#1a1414', { roughness: 1 }), dead, { shadow: true }); K.inst(K.box(), K.std('#1a1414'), branches);
  K.mark('Ash field and charred trees');

  // obsidian esses: glossy black shards, steam vents and rising embers
  var shards = [], vents = [];
  K.zoneEach('obsidian-esses', 9, function (i) { [-1, 1].forEach(function (s) { if (R() < 0.3) return; var p = K.at(i, s * (hw + 9 + R() * 16)), h = 4 + R() * 9; shards.push([p.x, gy + h * 0.4, p.z, h * 0.3, h, h * 0.22, R() * 6]); if (R() < 0.15) vents.push(p); }); });
  K.inst(K.cone(4), obsidian, shards, { shadow: true });
  vents.forEach(function (v) { K.sprite(v.x, gy + 6, v.z, 12, '#ffb38a', { opacity: 0.35 }); });
  if (vents.length) { var steam = K.points(K.n(90), function (k) { var v = vents[k % vents.length]; return [v.x, gy + R() * 16, v.z]; }, '#d8ccc8', 4, { opacity: 0.3, round: true }), sa = steam.geometry.attributes.position;
    K.anim(function (t, dt) { for (var q = 0; q < sa.count; q++) { var y = sa.getY(q) + dt * 5; if (y > gy + 16) y = gy; sa.setY(q, y); } sa.needsUpdate = true; }); }
  K.mark('Obsidian shards and steam vents');

  // lava pools out in the plain, basalt boulders and column clusters
  var pools = 0; K.scatter(K.n(10), hw + 40, 260, function (x, z) { if (K.sheet(x, z, 30 + R() * 30, 20 + R() * 20, gy + 0.1, lava, R() * 6)) { pools++; return true; } return false; });
  var rocks = []; K.scatter(K.n(80), hw + 10, 260, function (x, z) { var s = 3 + R() * 7; rocks.push([x, gy + s * 0.35, z, s, s * 0.8, s, R() * 6]); });
  K.inst(K.ico(0), basalt, rocks, { shadow: true });
  var cols6 = []; K.scatter(K.n(20), hw + 14, 240, function (x, z) { var n = 4 + (R() * 5 | 0); for (var c = 0; c < n; c++) { var h = 4 + R() * 12; cols6.push([x + (R() - 0.5) * 8, gy + h / 2, z + (R() - 0.5) * 8, 1.6, h, 1.6, R()]); } });
  K.inst(K.cyl(6), basalt, cols6, { shadow: true });
  K.mark('Lava pools (' + pools + ') and basalt');
  // the horizon: dark volcanoes with glowing tops
  var far = [], tops = [];
  for (var f = 0; f < K.n(16); f++) { var a2 = f / K.n(16) * 6.28 + R() * 0.2, d2 = 750 + R() * 350, h2 = 120 + R() * 140, x2 = K.center.x + Math.cos(a2) * d2, z2 = K.center.z + Math.sin(a2) * d2;
    far.push([x2, gy + h2 / 2, z2, h2 * 0.9, h2, h2 * 0.9, 0]); tops.push([x2, gy + h2 * 0.93, z2, h2 * 0.1, h2 * 0.1, h2 * 0.1, 0]); }
  K.inst(K.cone(8), K.std('#2a1a18', { flatShading: true }), far, { kind: 'far' }); K.inst(K.cone(8), lava, tops, { kind: 'far' });
  K.mark('Glowing far volcanoes');
};
