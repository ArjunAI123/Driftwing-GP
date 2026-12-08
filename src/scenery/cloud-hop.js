/* Cloud Hop scenery: a road strung between floating islands high above a sea of cloud. Grassy rock islands
   under each stretch of road, trees on the sky garden, a huge rainbow arc and drifting clouds. */
APEX_SCENERY['cloud-hop'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var grass = K.std('#6ccf4a', { flatShading: true }), rock = K.std('#9a8c7a', { flatShading: true, roughness: 0.95 }), cloud = K.std('#ffffff', { roughness: 1, flatShading: true });
  K.gantry(20, 'DRIFTWING GP');
  K.brand(4);
  // a cloud sea far below
  var puffs = []; K.scatter(K.n(160), 0, 600, function (x, z) { var r = 30 + R() * 60; puffs.push([x, gy + 4, z, r, r * 0.35, r, R() * 6]); });
  K.inst(K.sphere(10), cloud, puffs, { force: true, kind: 'far' });
  K.mark('Cloud sea');
  // floating islands: a grassy cap under every stretch of road between the jumps, rock tapering below
  var a = 0, made = 0;
  for (var i = 0; i <= N; i++) {
    var j = i % N, gap = (T.flag[j] & 1) || i === N;
    if (gap) {
      if (i - a > 14) for (var s = a + 6; s < i - 6; s += 34) { var p = K.at(s, 0), r = 2 * hw; if (K.platform(K.cyl(9), grass, p.x, p.z, r, r, R() * 3, { min: 1 })) { made++; var top = T.py[s] - 1.6; K.mesh(K.cone(9), rock, p.x, top - 3 - 18, p.z, r * 0.9, 36, r * 0.9, Math.PI, { force: true, rx: Math.PI }); } }
      while (i + 1 < N && (T.flag[(i + 1) % N] & 1)) i++;
      a = i + 1;
    }
  }
  K.mark('Floating islands (' + made + ')');
  K.view({ i: K.zone('cloud-gap')[0] - 40, lat: 30, up: 14, look: K.zoneMid('cloud-gap'), lookUp: -4, fov: 64 });
  // rainbow arc over the far side of the lap
  var rz = K.zoneMid('rainbow-arc'), rp = K.at(rz, K.outside(rz) * (hw + 120)), cols = ['#ff4558', '#ff9a2b', '#ffe14a', '#3ddc84', '#3aa6ff', '#7a5cff'];
  cols.forEach(function (c, k) { var m = new K.THREE.Mesh(new K.THREE.TorusGeometry(110 - k * 5, 2.4, 6, 48, Math.PI), K.glow(c, { transparent: true, opacity: 0.7 })); m.position.set(rp.x, gy + 20, rp.z); m.rotation.y = K.heading(rz); m.userData.kit = true; m.userData.fx = true; K.world.add(m); });
  K.mark('Rainbow arc');
  // hot-air balloons drifting beside the course
  var cols = ['#ff4558', '#ffcf1a', '#3aa6ff', '#3ddc84'], balloons = [];
  K.scatter(K.n(8), hw + 60, 260, function (x, z, k) {
    var y = T.minY + 10 + K.R() * 40, env = K.mesh(K.sphere(16), K.std(cols[k % 4], { roughness: 0.5 }), x, y + 9, z, 7, 9, 7, 0, { shadow: true });
    if (!env) return false; var bask = K.mesh(K.box(), K.std('#8a5a2e'), x, y, z, 2.2, 1.6, 2.2, 0, { force: true }); balloons.push([env, bask, y, K.R() * 6]);
  });
  K.anim(function (t) { balloons.forEach(function (b) { var dy = Math.sin(t * 0.6 + b[3]) * 2.5; b[0].position.y = b[2] + 9 + dy; b[1].position.y = b[2] + dy; }); });
  if (balloons.length) K.mark('Hot-air balloons');
};
