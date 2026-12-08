/* Cloud Hop scenery: a road strung between floating islands high above a sea of cloud. Grassy islands with
   rocky undersides and waterfalls carry each stretch of road between the jumps; a rainbow arches right over
   the rainbow climb; the sky garden has trees and flowers; a cloud castle with turrets floats beside the
   last jump; the spiral winds round a floating crystal; hot-air balloons, an airship and clouds drift past. */
APEX_THEMES.skyland = {
  top: '#2f86e8', hor: '#dff1ff', bot: '#f4f8ff', sun: [0.35, 0.6, -0.4], sunCol: '#fff6e6', sunI: 2.7,
  hemiSky: '#e4f2ff', hemiGround: '#cfe0f0', hemiI: 0.95, ground: '#f2f6fc', groundB: '#e6eef8', fog: [500, 3200], fogCol: '#e6f2ff', exp: 1.0,
  road: '#3a3d44', line: '#ffffff', curbA: '#2f7de1', curbB: '#ffffff', wall: '#f3f6fa', stripe: '#2f7de1', concrete: '#a7b0ba',
  scenery: 'none', noMountains: true, mountain: '#cfe0f0', leaf: '#2f5a35', trunk: '#4a3528', clouds: 0.6, cloudCol: '#ffffff'
};
APEX_SCENERY['cloud-hop'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var grass = K.std('#6ccf4a', { flatShading: true, roughness: 0.9 }), rock = K.std('#9a8c7a', { flatShading: true, roughness: 0.95 }), rockD = K.std('#7a6c5c', { flatShading: true, roughness: 1 });
  var cloud = K.std('#ffffff', { roughness: 1, flatShading: true });
  K.gantry(20, 'DRIFTWING GP', { bg: '#2f7de1', fg: '#ffffff' });
  K.brand(5, { bg: '#1d4f9a' });

  // a cloud sea far below
  var puffs = []; K.scatter(K.n(170), 0, 700, function (x, z) { var r = 30 + R() * 60; puffs.push([x, gy + 4, z, r, r * 0.35, r, R() * 6]); });
  K.inst(K.ico(1), cloud, puffs, { force: true, kind: 'far' });
  K.mark('Cloud sea');

  // floating islands: a grassy slab under every stretch of road between the jumps, rock hanging below, some with waterfalls
  var made = 0, falls = [], a0 = 0;
  for (var i = 0; i <= N; i++) {
    var j = i % N, gap = (T.flag[j] & 1) || i === N;
    if (!gap) continue;
    if (i - a0 > 14) for (var s = a0 + 8; s < i - 8; s += 30) {
      var p = K.at(s, 0), r = hw + 10 + R() * 8, top = K.yLo[s] - 1.6, below = false;
      for (var q2 = 0; q2 < N; q2 += 3) { var sep = Math.min((s - q2 + N) % N, (q2 - s + N) % N); if (sep > 60 && T.py[q2] < top && Math.hypot(T.px[q2] - p.x, T.pz[q2] - p.z) < r + hw + 6) { below = true; break; } }
      if (below) continue;
      var slab = K.mesh(K.cyl(10), grass, p.x, top - 1.5, p.z, r, 3, r, R() * 3, { force: true, receive: true });
      if (!slab) continue; made++;
      var depth = 18 + R() * 22; K.mesh(K.cone(8), (made % 2) ? rock : rockD, p.x, top - 3 - depth / 2, p.z, r * 0.92, depth, r * 0.92, R() * 3, { force: true, rx: Math.PI, shadow: true });
      if (R() < 0.3) falls.push([p.x + T.rx[s] * r * 0.9 * (R() < 0.5 ? 1 : -1), top - 3 - 20, p.z + T.rz[s] * r * 0.9, 3, 40, 1, K.heading(s)]);
    }
    while (i + 1 < N && (T.flag[(i + 1) % N] & 1)) i++;
    a0 = i + 1;
  }
  if (falls.length) { var water = K.tex(32, 128, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(220,245,255,0.95)'); g.addColorStop(1, 'rgba(220,245,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.6)'; for (var k = 0; k < 20; k++) x.fillRect((k * 7) % w, (k * 23) % h, 2, 18); });
    K.scroll(water, 0, 0.6); K.inst(K.box(), K.std('#ffffff', { map: water, transparent: true, opacity: 0.9, depthWrite: false, roughness: 0.2 }), falls, { force: true }); }
  K.mark('Floating islands (' + made + '), waterfalls (' + falls.length + ')');
  K.view({ i: K.zone('cloud-gap')[0] - 40, lat: 30, up: 14, look: K.zoneMid('cloud-gap'), lookUp: -4, fov: 64 });

  // the rainbow arches right over the rainbow climb
  var rz = K.zoneMid('rainbow-arc'), rp = K.at(rz, 0), cols = ['#ff4558', '#ff9a2b', '#ffe14a', '#3ddc84', '#3aa6ff', '#7a5cff'], base = hw + 26, ok = true;
  [-1, 1].forEach(function (sd) { var leg = K.at(rz, sd * (base + 15)); if (!K.clearAt(leg.x, leg.z, 16, gy, T.py[rz] + 2)) ok = false; });
  var bow = new THREE.Group(); bow.position.set(rp.x, T.py[rz] - 18, rp.z); bow.rotation.y = K.heading(rz); bow.userData.kit = true;
  cols.forEach(function (c, k) { var m = new THREE.Mesh(new THREE.TorusGeometry(base + 30 - k * 3.2, 1.7, 6, 64, Math.PI), K.glow(c, { transparent: true, opacity: 0.75 })); m.userData.kit = true; m.userData.fx = true; bow.add(m); });
  if (ok) { K.world.add(bow); K.mark('Rainbow over the climb'); }
  K.view({ i: K.zone('rainbow-arc')[0] + 10, lat: 0, up: 5, look: rz, lookUp: 20, fov: 72 });

  // the sky garden: round trees and flower beds on the islands
  var crowns = [], trunks = [], fl = { '#ff6fa8': [], '#ffe14a': [], '#ffffff': [] }, fk = Object.keys(fl);
  ['sky-garden', 'sky-bend', 'start'].forEach(function (zn) { K.zoneEach(zn, 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 7 + R() * 5)), y = K.yLo[i] - 1.6, h = 5 + R() * 4;
    if (R() < 0.5) { trunks.push([p.x, y + h * 0.3, p.z, 0.5, h * 0.6, 0.5, 0]); crowns.push([p.x, y + h * 0.75, p.z, h * 0.42, h * 0.42, h * 0.42, R() * 6]); }
    else for (var f = 0; f < 4; f++) fl[fk[(R() * 3) | 0]].push([p.x + (R() - 0.5) * 3, y + 0.4, p.z + (R() - 0.5) * 3, 0.5, 0.5, 0.5, 0]); }); }); });
  K.inst(K.cyl(6), K.std('#6b4a2e'), trunks, { force: true }); K.inst(K.ico(1), K.std('#3f9a3a', { flatShading: true }), crowns, { force: true, shadow: true });
  fk.forEach(function (c) { K.inst(K.ico(0), K.std(c), fl[c], { force: true }); });
  K.mark('Sky garden');

  // a floating crystal at the heart of the cloud spiral
  var sz = K.zone('cloud-spiral'), sc = { x: 0, z: 0 }, n = 0; K.zoneEach('cloud-spiral', 6, function (i) { sc.x += T.px[i]; sc.z += T.pz[i]; n++; }); sc.x /= n; sc.z /= n;
  var sy = K.minRoadY(K.zoneMid('cloud-spiral'), 200) + 8;
  if (K.clearAt(sc.x, sc.z, 8, sy - 10, sy + 14)) {
    var crys = new THREE.Mesh(K.ico(0), K.std('#9fe8ff', { roughness: 0.05, metalness: 0.3, emissive: '#3aa6ff', emissiveIntensity: 0.6, flatShading: true })); crys.scale.set(5, 9, 5); crys.position.set(sc.x, sy, sc.z); crys.userData.kit = true; crys.userData.fx = true; K.world.add(crys);
    K.sprite(sc.x, sy, sc.z, 30, '#9fe8ff', { force: true, opacity: 0.5 });
    var isl = K.mesh(K.cone(8), rock, sc.x, sy - 14, sc.z, 7, 10, 7, 0, { force: true, rx: Math.PI });
    K.anim(function (t) { crys.rotation.y = t * 0.8; crys.position.y = sy + Math.sin(t * 1.2) * 1.5; });
    K.mark('Spiral crystal');
  }
  K.view({ i: sz[0] - 30, lat: 0, up: 6, look: K.zoneMid('cloud-spiral'), lookUp: -6, fov: 70 });

  // the cloud castle beside the last jump: a keep, four turrets with pointed roofs and flags
  var cz = K.zone('cloud-castle'), ci = K.wrap(cz[0] + 20), cs = K.outside(ci), cp = null;
  [70, 90, 110].some(function (l) { var c = K.at(ci, cs * (hw + l)); if (K.clearAt(c.x, c.z, 30, T.py[ci] - 60, T.py[ci] + 40)) cp = c; return !!cp; });
  if (cp) {
    var wallM = K.std('#f2eee6', { roughness: 0.7 }), roofM = K.std('#3a6fd8', { roughness: 0.5 }), cy = T.py[ci] - 8;
    K.mesh(K.cyl(12), grass, cp.x, cy - 2, cp.z, 34, 4, 34, 0, { force: true }); K.mesh(K.cone(9), rock, cp.x, cy - 24, cp.z, 30, 40, 30, 0, { force: true, rx: Math.PI });
    K.mesh(K.box(), wallM, cp.x, cy + 12, cp.z, 26, 24, 26, 0, { force: true, shadow: true });
    K.mesh(K.cone(4), roofM, cp.x, cy + 32, cp.z, 20, 16, 20, Math.PI / 4, { force: true });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (d) { var tx = cp.x + d[0] * 15, tz = cp.z + d[1] * 15; K.mesh(K.cyl(12), wallM, tx, cy + 16, tz, 4.5, 32, 4.5, 0, { force: true, shadow: true }); K.mesh(K.cone(12), roofM, tx, cy + 37, tz, 5.6, 10, 5.6, 0, { force: true }); K.mesh(K.box(), K.std('#ff4558', { side: THREE.DoubleSide }), tx + 1.6, cy + 45, tz, 3, 1.8, 0.1, 0, { force: true }); });
    K.mesh(K.box(), K.glow('#ffe7a0'), cp.x, cy + 14, cp.z, 26.4, 3, 6, 0, { force: true });
    K.mark('Cloud castle');
    K.view({ i: cz[0] - 30, lat: -cs * 10, up: 8, look: ci, lookLat: cs * (hw + 80), lookUp: 10, fov: 64 });
  }

  // hot-air balloons, an airship and clouds drifting near the road
  var bcol = ['#ff4558', '#ffcf1a', '#3aa6ff', '#3ddc84', '#ff8a3d'], balloons = [];
  K.scatter(K.n(10), hw + 60, 300, function (x, z, k) {
    var y = T.minY + 10 + R() * 50, env = K.mesh(K.sphere(16), K.std(bcol[k % 5], { roughness: 0.5 }), x, y + 9, z, 7, 9, 7, 0, { shadow: true });
    if (!env) return false; var band = K.mesh(K.cyl(16), K.std('#ffffff', { roughness: 0.5 }), x, y + 8, z, 7.1, 1.2, 7.1, 0, { force: true }); var bask = K.mesh(K.box(), K.std('#8a5a2e'), x, y, z, 2.2, 1.6, 2.2, 0, { force: true }); balloons.push([env, bask, band, y, R() * 6]);
  });
  K.anim(function (t) { balloons.forEach(function (b) { var dy = Math.sin(t * 0.6 + b[4]) * 2.5; b[0].position.y = b[3] + 9 + dy; b[1].position.y = b[3] + dy; b[2].position.y = b[3] + 8 + dy; }); });
  if (balloons.length) K.mark('Hot-air balloons');
  var ship = new THREE.Group(), hull = new THREE.Mesh(K.sphere(20), K.std('#f4f1ea', { roughness: 0.5 })); hull.scale.set(8, 8, 30); ship.add(hull);
  var gond = new THREE.Mesh(K.box(), K.std('#2f7de1')); gond.scale.set(3, 2.4, 8); gond.position.y = -8.5; ship.add(gond);
  var fin = new THREE.Mesh(K.box(), K.std('#ff4558')); fin.scale.set(0.4, 10, 6); fin.position.z = -26; ship.add(fin);
  ship.traverse(function (o) { o.userData.kit = true; o.userData.fx = true; }); K.world.add(ship);
  var shR = K.center.span + 260, shY = T.maxY + 60;
  K.anim(function (t) { var a = t * 0.02; ship.position.set(K.center.x + Math.cos(a) * shR, shY, K.center.z + Math.sin(a) * shR); ship.rotation.y = -a; });
  K.mark('Airship');
  var drift = []; for (var d = 0; d < K.n(14); d++) { var a2 = R() * 6.28, d2 = K.center.span * 0.6 + R() * 400, s2 = 14 + R() * 18; var m = new THREE.Mesh(K.ico(1), cloud); m.scale.set(s2, s2 * 0.45, s2 * 1.3); m.position.set(K.center.x + Math.cos(a2) * d2, T.minY - 20 - R() * 30, K.center.z + Math.sin(a2) * d2); m.userData.kit = true; m.userData.fx = true; K.world.add(m); drift.push([m, R() * 6]); }
  K.anim(function (t, dt) { drift.forEach(function (c) { c[0].position.x += dt * 2; c[0].position.y += Math.sin(t * 0.3 + c[1]) * dt * 0.5; }); });
  K.mark('Drifting clouds');
};
