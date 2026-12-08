/* Jade Ruins scenery: the stepped pyramid the road spirals up, the summit shrine, a stone head the road
   drives through, broken walls under the jumps, fallen blocks, canopy giants and fireflies. */
APEX_THEMES.jungle = {
  top: '#3a86c8', hor: '#f2e2b0', bot: '#3a5a2a', sun: [0.5, 0.5, 0.35], sunCol: '#ffe8b0', sunI: 2.6,
  hemiSky: '#e8f5d0', hemiGround: '#3a5a28', hemiI: 0.85, ground: '#4f7a32', groundB: '#3f6628', fog: [280, 2500], fogCol: '#d9e6c0', exp: 1.0,
  road: '#4a4438', line: '#f2e8cf', curbA: '#2f9a5a', curbB: '#f2e8cf', wall: '#d8cfb4', stripe: '#2f9a5a', concrete: '#9a9278',
  scenery: 'trees', leaf: '#2f6a2a', trunk: '#5a3b26', mountain: '#4a7a5a', clouds: 0.5
};
APEX_SCENERY['jade-ruins-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var mossTex = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#8f8a72'; x.fillRect(0, 0, w, h); for (var k = 0; k < 400; k++) { x.fillStyle = k % 2 ? 'rgba(60,110,40,0.45)' : 'rgba(40,40,30,0.25)'; x.fillRect((k * 37) % w, (k * 61) % h, 3 + k % 8, 2 + k % 4); } x.strokeStyle = 'rgba(40,35,25,0.6)'; x.lineWidth = 2; for (var r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(w, r * 32); x.stroke(); } }, [2, 1]);
  var stone = K.std('#ffffff', { map: mossTex, roughness: 0.95 }), jade = K.std('#3fae7a', { emissive: '#145a3a', emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.2 }), dark = K.std('#5a5646');
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // the stepped pyramid: square terraces sized so the spiral road climbs on their ledges
  var c = K.centroid('spiral-in'), tiers = 0;
  K.zoneEach('spiral-in', 10, function (i) {
    // fill from the outer edge of this lap inward toward the next lap: terraces that step up with the road
    var vx = c.x - T.px[i], vz = c.z - T.pz[i], side = (vx * T.rx[i] + vz * T.rz[i]) >= 0 ? 1 : -1, p = K.at(i, side * 16);
    if (K.platform(K.box(), stone, p.x, p.z, 58, 12, K.heading(i), { min: 1 })) tiers++;
  });
  // the stepped peak rises out of the summit inside the top lap
  // the stepped peak rises from the most open point inside the spiral, sized to stay clear of every lap
  var pk = { x: c.x, z: c.z, d: 0 };
  for (var gx = -70; gx <= 70; gx += 7) for (var gz = -70; gz <= 70; gz += 7) { var dd = K.distToRoad(c.x + gx, c.z + gz); if (dd > pk.d) pk = { x: c.x + gx, z: c.z + gz, d: dd }; }
  var room = (pk.d - hw - 4.75 - 3) / Math.SQRT2, steps = 0;
  [1, 0.8, 0.6, 0.42, 0.25].forEach(function (f, k) { if (K.mesh(K.box(), k % 2 ? stone : K.std('#a9a184', { roughness: 0.95 }), pk.x, (gy + T.maxY + 6 + k * 10) / 2, pk.z, 2 * room * f, T.maxY + 6 + k * 10 - gy, 2 * room * f, 0, { shadow: true })) steps++; });
  c = pk;
  K.mesh(K.box(), jade, c.x, T.maxY + 49, c.z, 8, 6, 8, 0);
  K.sprite(c.x, T.maxY + 56, c.z, 26, '#7affb8', { opacity: 0.7, force: true });
  if (steps < 4) throw new Error('Driftwing GP: Jade pyramid peak lost ' + (5 - steps) + ' steps to clearance');
  K.mark('Stepped pyramid');
  // shrine at the summit: the road runs through it
  var sh = K.zoneMid('spiral-top'); K.arch(sh, stone, { lintelMat: jade, depth: 16, thick: 5 });
  var sp = K.at(sh, 0); K.sprite(sp.x, K.maxRoadY(sh, 10) + 22, sp.z, 22, '#7affb8', { opacity: 0.7 });
  K.mark('Summit shrine');
  var vi = K.wrap(K.zone('spiral-in')[0] + 60), vin = ((c.x - T.px[vi]) * T.rx[vi] + (c.z - T.pz[vi]) * T.rz[vi]) >= 0 ? 1 : -1;
  K.view({ i: vi, lat: -vin * 190, up: 70, look: vi, lookLat: vin * 120, lookUp: 0, fov: 60 });

  // giant stone head: the road runs through its open mouth
  var hi = K.wrap(K.zone('canopy')[1] - 70), made = K.arch(hi, stone, { depth: 22, thick: 18, pw: 8 });
  if (made) {
    var hp = K.at(hi, 0), top = K.maxRoadY(hi, 12) + 9, ry = K.heading(hi);
    [-1, 1].forEach(function (e) { var ep = K.at(hi, e * 9); K.mesh(K.box(), jade, ep.x, top + 12, ep.z, 4, 3, 23, ry); });
    K.mesh(K.box(), dark, hp.x, top + 3.5, hp.z, 2 * hw + 6, 2, 23, ry);
    K.mark('Stone head gate');
  }

  // broken temple wall under the jump, and rubble under the hops
  var rub = [];
  for (var i = 0; i < N; i++) if ((T.flag[i] & 1) && !(T.flag[i] & 16) && !(T.flag[(i - 1 + N) % N] & 1)) {
    var e = i; while (T.flag[(e + 1) % N] & 1) e++;
    var m = K.wrap((i + e) / 2), top2 = Math.min(T.py[i], T.py[e]) - 4, len = e - i + 1;
    for (var b = 0; b < 4; b++) { var p = K.at(m + (b - 1.5) * len / 4, (R() - 0.5) * hw * 1.6); rub.push([p.x, gy + (top2 - gy) * (0.4 + R() * 0.35) / 2, p.z, 4 + R() * 4, (top2 - gy) * (0.4 + R() * 0.35), 4 + R() * 4, R() * 3]); }
  }
  K.inst(K.box(), stone, rub, { shadow: true });
  K.mark('Broken walls under the jumps');

  // toppled blocks and columns through the court and canopy
  var blocks = [], cols = [];
  ['court', 'canopy', 'west-end'].forEach(function (zn) {
    K.zoneEach(zn, 30, function (i) {
      var s2 = R() < 0.5 ? 1 : -1, p = K.at(i, s2 * (hw + 14 + R() * 30)), sz = 5 + R() * 6;
      blocks.push([p.x, gy + sz / 2, p.z, sz * (1 + R() * 0.6), sz, sz, R() * 6]);
      var q = K.at(i + 12, -s2 * (hw + 12 + R() * 10)), ch = 8 + R() * 14; cols.push([q.x, gy + ch / 2, q.z, 2, ch, 2, 0]);
    });
  });
  K.inst(K.box(), stone, blocks, { shadow: true }); K.inst(K.cyl(10), stone, cols, { shadow: true });
  K.mark('Fallen blocks and columns');

  // canopy giants (the glide flies over them) and the jungle floor
  K.trees(110, { min: hw + 20, spread: 160, leaf: '#2a6a2a', round: true, h: 24, hv: 16, w: 0.55 });
  K.trees(170, { min: hw + 12, spread: 220, leaf: '#3f8a34', h: 10, hv: 6, w: 0.45 });
  var ff = K.points(K.n(500), function () { return [K.center.x + (R() * 2 - 1) * (K.center.span + 150), gy + 1 + R() * 10, K.center.z + (R() * 2 - 1) * (K.center.span + 150)]; }, '#d8ff7a', 0.6, { additive: true, round: true });
  K.anim(function (t) { ff.material.opacity = 0.55 + 0.35 * Math.sin(t * 2.3); });
  K.mark('Canopy giants');
};
