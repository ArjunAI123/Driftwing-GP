/* Summit Express scenery: a bright snowfield. A stone railway viaduct with a steam train running
   along it, a village of chalets at the start, ski-lift towers on the switchbacks and the
   summit station with its clock tower. */
APEX_THEMES.summit = {
  top: '#3f7fd8', hor: '#e8f3ff', bot: '#d6e2ee', sun: [-0.4, 0.42, 0.5], sunCol: '#fff4e2', sunI: 2.6,
  hemiSky: '#e4f0ff', hemiGround: '#b8c8da', hemiI: 0.9, ground: '#eef4fa', groundB: '#dbe6f1', fog: [380, 3000], exp: 0.92,
  road: '#3c4048', line: '#ffffff', curbA: '#c8202f', curbB: '#ffffff', wall: '#7a1f2a', stripe: '#ffffff', concrete: '#a9b8c8',
  scenery: 'pines', mountain: '#d4e2f2', leaf: '#22422f', trunk: '#4a3528', clouds: 0.4
};
APEX_SCENERY['summit-express'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var stone = K.std('#9a948a', { roughness: 0.9 }), timber = K.std('#6a3f22', { roughness: 0.85 }), snowM = K.std('#f6f9fd', { roughness: 0.7 });
  var red = K.std('#a3222c', { roughness: 0.6 }), black = K.std('#1c1d22', { metalness: 0.5, roughness: 0.45 }), brass = K.std('#c9a14a', { metalness: 0.8, roughness: 0.3 });
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // railway viaduct beside the climb: arched piers carrying a deck, offset to the outside
  var vz = K.zone('viaduct'), vlen = (vz[1] - vz[0] + N) % N, path = [], side = K.outside(K.zoneMid('viaduct'));
  for (var d = -120; d <= vlen + 60; d += 24) {
    var i = K.wrap(vz[0] + d), p = K.at(i, side * (hw + 46)), deck = Math.max(T.py[i], 0) + 16;
    if (K.mesh(K.box(), stone, p.x, gy + (deck - gy) / 2, p.z, 5, deck - gy, 7, K.heading(i), { shadow: true })) path.push({ x: p.x, y: deck, z: p.z, h: K.heading(i) });
  }
  for (var k = 1; k < path.length; k++) {
    var a = path[k - 1], b = path[k], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, len = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    K.mesh(K.box(), stone, mx, (a.y + b.y) / 2 + 1, mz, 7, 2, len + 0.5, yaw, { shadow: true });
    K.mesh(K.box(), black, mx, (a.y + b.y) / 2 + 2.1, mz, 3, 0.2, len + 0.5, yaw);
  }
  K.mark('Stone railway viaduct');
  // steam train shuttles along the viaduct
  var train = new THREE.Group(); train.userData.kit = true; train.userData.fx = true; K.world.add(train);
  function part(geo, mat, x, y, z, sx, sy, sz, rx) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (rx) m.rotation.x = rx; m.castShadow = true; train.add(m); return m; }
  part(K.cyl(16), black, 0, 3.2, 3, 1.5, 7, 1.5, Math.PI / 2); part(K.box(), red, 0, 3.6, -1.6, 3.2, 3.4, 3); part(K.cyl(10, 1.3), black, 0, 5.4, 5.6, 0.6, 1.8, 0.6);
  part(K.box(), black, 0, 1.4, 1.5, 3, 1, 10); part(K.box(), brass, 0, 3.2, 6.6, 1.2, 1.2, 0.3);
  for (var c = 1; c <= 3; c++) { part(K.box(), c % 2 ? K.std('#2f5a3a') : red, 0, 3, -2 - c * 9, 3.2, 3.6, 8); part(K.box(), snowM, 0, 4.9, -2 - c * 9, 3.3, 0.3, 8.2); }
  if (path.length) train.position.set(path[0].x, path[0].y + 2.2, path[0].z);
  var puff = K.points(60, function () { return [0, -999, 0]; }, '#ffffff', 2.4, { round: true, opacity: 0.7 }); puff.userData.fx = true;
  var pp = puff.geometry.attributes.position, pk = 0;
  K.anim(function (t, dt) {
    if (path.length < 2) return;
    var u = (Math.sin(t * 0.08) * 0.5 + 0.5) * (path.length - 1.001), j = Math.floor(u), f = u - j, a2 = path[j], b2 = path[j + 1];
    train.position.set(a2.x + (b2.x - a2.x) * f, a2.y + (b2.y - a2.y) * f + 2.2, a2.z + (b2.z - a2.z) * f);
    train.rotation.y = Math.atan2(b2.x - a2.x, b2.z - a2.z) + (Math.cos(t * 0.08) < 0 ? Math.PI : 0);
    var cx = train.position.x + Math.sin(train.rotation.y) * 5.6, cz = train.position.z + Math.cos(train.rotation.y) * 5.6;
    pp.setXYZ(pk, cx, train.position.y + 5, cz); pk = (pk + 1) % pp.count;
    for (var q = 0; q < pp.count; q++) pp.setY(q, pp.getY(q) + dt * 3);
    pp.needsUpdate = true;
  });
  K.mark('Steam train');
  K.view({ i: K.zoneMid('viaduct') - 60, lat: -side * 6, up: 7, look: K.zoneMid('viaduct') + 20, lookLat: side * 40, lookUp: 14 });

  // snowy rock ridges carry the high road
  var ridgeM = K.std('#e9eef5', { flatShading: true, roughness: 0.9 });
  for (var ri = 0; ri < N; ri += 22) if (!(T.flag[ri] & 1) && T.py[ri] - gy > 5) K.under(ri, hw + 10, 34, ridgeM, { geo: K.cyl(6, 0.55) });

  // village chalets near the start
  var hut = 0;
  K.zoneEach('village', 30, function (i) {
    [-1, 1].forEach(function (s) {
      var p = K.at(i, s * (hw + 22 + R() * 30)), w = 10 + R() * 4, rot = K.heading(i) + (R() - 0.5) * 0.4;
      if (K.mesh(K.box(), timber, p.x, gy + 3.5, p.z, w, 7, w * 1.3, rot, { shadow: true })) {
        hut++; var roof = K.mesh(K.cone(4), snowM, p.x, gy + 10.5, p.z, w * 0.95, 7, w * 1.15, rot + Math.PI / 4, { shadow: true });
        K.sprite(p.x, gy + 3, p.z + 0.1, 3, '#ffcf7a', { force: true });
      }
    });
  });
  if (hut) K.mark('Alpine village');

  // ski lift towers climbing beside the switchbacks
  var sw = K.zone('switchbacks'), lifts = [], cable = [];
  for (var t2 = 0; t2 < 7; t2++) {
    var li = K.wrap(sw[0] + t2 / 6 * ((sw[1] - sw[0] + N) % N)), lp = K.at(li, -K.outside(li) * (hw + 60)), lh = T.py[li] - gy + 18;
    lifts.push([lp.x, gy + lh / 2, lp.z, 1.2, lh, 1.2, 0], [lp.x, gy + lh, lp.z, 8, 0.6, 0.6, K.heading(li) + Math.PI / 2]);
    cable.push(new THREE.Vector3(lp.x, gy + lh, lp.z));
  }
  K.inst(K.box(), K.std('#5a6270', { metalness: 0.6 }), lifts, { shadow: true });
  if (cable.length > 1) { var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cable), new THREE.LineBasicMaterial({ color: 0x222222 })); line.userData.kit = true; line.userData.fx = true; K.world.add(line); }
  K.mark('Ski lift');

  // summit station: hall, platform canopy and clock tower
  var si = K.zoneMid('station'), ss = K.outside(si), sp = K.at(si, ss * (hw + 34)), rot2 = K.heading(si);
  if (K.mesh(K.box(), K.std('#d9cbb0'), sp.x, gy + 7, sp.z, 22, 14, 48, rot2, { shadow: true })) {
    K.mesh(K.cone(4), red, sp.x, gy + 20, sp.z, 18, 12, 36, rot2 + Math.PI / 4, { shadow: true });
    var tp = K.at(si + 30, ss * (hw + 34));
    K.mesh(K.box(), K.std('#d9cbb0'), tp.x, gy + 16, tp.z, 7, 32, 7, rot2, { shadow: true });
    K.mesh(K.cyl(20), K.std('#ffffff', { emissive: '#fff4d8', emissiveIntensity: 0.5 }), tp.x, gy + 27, tp.z, 2.4, 0.4, 2.4, rot2, { rx: Math.PI / 2 });
    K.mesh(K.cone(4), red, tp.x, gy + 36, tp.z, 5.5, 8, 5.5, rot2 + Math.PI / 4);
    K.mark('Summit station');
  }
};
