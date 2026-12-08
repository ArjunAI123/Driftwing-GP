/* Victory Bowl scenery: an evening stadium. Tiered grandstands packed with a crowd around the bowl,
   floodlight towers, a big scoreboard, flag poles and an arch over the parade boulevard, the
   tunnel mouth, and fireworks bursting over the roof. */
APEX_THEMES.stadium = {
  top: '#101a3a', hor: '#ff8a5a', bot: '#2a1a2a', sun: [-0.7, 0.09, 0.3], sunCol: '#ffb070', sunI: 1.7,
  hemiSky: '#ffc2a0', hemiGround: '#2a2a40', hemiI: 0.72, ground: '#2f5a2a', groundB: '#3a6a32', fog: [420, 3200], exp: 1.05,
  road: '#2f3138', line: '#ffffff', curbA: '#2a6dff', curbB: '#ffffff', wall: '#ffffff', stripe: '#2a6dff', concrete: '#8a8ea0',
  scenery: 'none', mountain: '#3a3550', clouds: 0.4, cloudCol: '#ffb59a', night: true
};
APEX_SCENERY['victory-bowl'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var conc = K.std('#9a9ea8', { roughness: 0.85 }), seatM = K.std('#2a4a9a', { roughness: 0.7 }), steel = K.std('#3a3e48', { metalness: 0.6, roughness: 0.4 });
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // tiered stands ring the bowl on the outside
  var bc = K.centroid('bowl'), stands = [], crowd = [], cols = ['#ff3b30', '#2a6dff', '#ffcf1a', '#ffffff', '#3ddc84', '#ff7ab8'];
  K.zoneEach('bowl', 8, function (i) {
    var s = 0, dx = T.px[i] - bc.x, dz = T.pz[i] - bc.z; s = (dx * T.rx[i] + dz * T.rz[i]) >= 0 ? 1 : -1;
    for (var row = 0; row < 10; row++) {
      var p = K.at(i, s * (hw + 9 + row * 3.4)), y = gy + 1 + row * 2.2;
      stands.push([p.x, (y + gy) / 2, p.z, 3.4, y - gy + 0.6, 8.6, K.heading(i)]);
      if (R() < 0.85) for (var c = 0; c < 3; c++) { var q = K.at(i - 3 + c * 3, s * (hw + 9 + row * 3.4)); crowd.push([q.x, y + 1.2, q.z, 0.8, 1.3, 0.8, 0]); }
    }
    var rp = K.at(i, s * (hw + 26)); stands.push([rp.x, gy + 30, rp.z, 22, 0.8, 8.6, K.heading(i)]);
  });
  K.inst(K.box(), seatM, stands, { shadow: true });
  var cm = K.inst(K.box(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), crowd);
  if (cm) { for (var k = 0; k < cm.count; k++) cm.setColorAt(k, K.col(cols[(k * 7) % cols.length])); cm.instanceColor.needsUpdate = true; K.anim(function (t) { cm.position.y = Math.max(0, Math.sin(t * 4)) * 0.25; }); }
  K.mark('Bowl grandstands and crowd');
  K.view({ i: K.zone('bowl')[0] + 40, lat: 0, up: 7, look: K.zoneMid('bowl'), lookUp: 12, fov: 72 });

  // floodlight towers
  var fl = 0;
  for (k = 0; k < 4; k++) {
    var a = k / 4 * Math.PI * 2 + 0.6, x = bc.x + Math.cos(a) * 190, z = bc.z + Math.sin(a) * 190;
    if (!K.mesh(K.box(), steel, x, gy + 35, z, 2.4, 70, 2.4, a, { shadow: true })) continue;
    fl++; K.mesh(K.box(), K.glow('#fff8e8'), x, gy + 72, z, 14, 6, 1, -a + Math.PI / 2);
    K.sprite(x, gy + 72, z, 50, '#fff2d8', { opacity: 0.55 });
  }
  if (fl) K.mark('Floodlight towers');

  // scoreboard with the Driftwing GP crest
  var sbI = K.zoneMid('stands'), sbp = K.at(sbI, K.outside(sbI) * (hw + 60)), sbry = Math.atan2(T.px[sbI] - sbp.x, T.pz[sbI] - sbp.z);
  var sb = K.mesh(K.plane(), new THREE.MeshBasicMaterial({ map: K.brandTex('DRIFTWING GP', '#0a0e19', '#ffcf1a'), toneMapped: false }), sbp.x, gy + 34, sbp.z, 48, 9, 1, sbry);
  if (sb) { K.mesh(K.box(), steel, sbp.x - Math.sin(sbry) * 0.8, gy + 34, sbp.z - Math.cos(sbry) * 0.8, 52, 13, 1, sbry); K.mesh(K.box(), steel, sbp.x - Math.sin(sbry) * 0.8, gy + 14, sbp.z - Math.cos(sbry) * 0.8, 2, 28, 2, sbry); K.mark('Scoreboard'); }

  // parade boulevard: flag poles and a triumphal arch over the road
  var flags = [], cloth = [], fcol = ['#ff3b30', '#ffcf1a', '#2a6dff'];
  K.zoneEach('parade', 24, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6)); flags.push([p.x, gy + 9, p.z, 0.25, 18, 0.25, 0]); cloth.push({ p: p, i: i }); }); });
  K.inst(K.cyl(6), K.std('#e8e8ea', { metalness: 0.7 }), flags);
  var banners = [[], [], []]; cloth.forEach(function (c, j) { banners[j % 3].push([c.p.x, gy + 15.5, c.p.z, 0.15, 5, 3.4, K.heading(c.i)]); });
  var bm = banners.map(function (list, j) { return K.inst(K.box(), K.std(fcol[j], { roughness: 0.7 }), list); });
  K.anim(function (t) { bm.forEach(function (m, j) { if (m) m.rotation.y = Math.sin(t * 2 + j) * 0.004; }); });
  var ai = K.zoneMid('parade'), arch = K.at(ai, 0), aH = T.py[ai] + 12;
  [-1, 1].forEach(function (s) { var p = K.at(ai, s * (hw + 7)); K.mesh(K.box(), conc, p.x, gy + aH / 2 + 2, p.z, 5, aH + 4, 6, K.heading(ai), { shadow: true }); });
  K.mesh(K.box(), conc, arch.x, aH + 3, arch.z, 2 * hw + 19, 6, 6, K.heading(ai) + Math.PI / 2 * 0, { shadow: true });
  K.mark('Parade arch and flags');

  // fireworks over the stadium
  var MAXP = K.n(900), fw = K.points(MAXP, function () { return [bc.x, -999, bc.z]; }, '#ffffff', 2.4, { additive: true, round: true, fog: false });
  fw.material.vertexColors = true; var fcolA = new Float32Array(MAXP * 3); fw.geometry.setAttribute('color', new THREE.BufferAttribute(fcolA, 3));
  var fpos = fw.geometry.attributes.position, vel = new Float32Array(MAXP * 3), life = new Float32Array(MAXP), next = 0, timer = 0, palette = [[1, 0.3, 0.2], [1, 0.85, 0.2], [0.3, 0.6, 1], [0.4, 1, 0.5], [1, 0.5, 0.9]];
  K.anim(function (t, dt) {
    timer -= dt;
    if (timer <= 0) {
      timer = 0.7 + Math.random() * 0.9;
      var cx = bc.x + (Math.random() - 0.5) * 300, cy = gy + 120 + Math.random() * 80, cz = bc.z + (Math.random() - 0.5) * 300, pc = palette[Math.floor(Math.random() * palette.length)];
      for (var q = 0; q < 90; q++) { var j = next; next = (next + 1) % MAXP; var th = Math.random() * 6.283, ph = Math.acos(Math.random() * 2 - 1), sp = 26 + Math.random() * 8; fpos.setXYZ(j, cx, cy, cz); vel[j * 3] = Math.sin(ph) * Math.cos(th) * sp; vel[j * 3 + 1] = Math.cos(ph) * sp; vel[j * 3 + 2] = Math.sin(ph) * Math.sin(th) * sp; life[j] = 1.6; fcolA[j * 3] = pc[0]; fcolA[j * 3 + 1] = pc[1]; fcolA[j * 3 + 2] = pc[2]; }
      fw.geometry.attributes.color.needsUpdate = true;
    }
    for (var q2 = 0; q2 < MAXP; q2++) {
      if (life[q2] <= 0) continue; life[q2] -= dt;
      if (life[q2] <= 0) { fpos.setY(q2, -999); continue; }
      vel[q2 * 3 + 1] -= 14 * dt; vel[q2 * 3] *= 0.985; vel[q2 * 3 + 2] *= 0.985;
      fpos.setXYZ(q2, fpos.getX(q2) + vel[q2 * 3] * dt, fpos.getY(q2) + vel[q2 * 3 + 1] * dt, fpos.getZ(q2) + vel[q2 * 3 + 2] * dt);
    }
    fpos.needsUpdate = true;
  });
  K.mark('Fireworks');
};
