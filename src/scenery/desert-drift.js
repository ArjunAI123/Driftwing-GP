/* Desert Drift scenery: wide dune country built for long drifts. Rippled dunes and saguaro cacti, a sand
   ramp under the dune-crest jump, banded mesas round the hairpin, slot-canyon walls and a natural stone
   arch over the canyon run, a palm oasis with Bedouin tents, a grandstand bowl with flags and tyre walls
   round the dust bowl, rusting wrecks, spinning windpumps and circling vultures on the mirage esses. */
APEX_SCENERY['desert-drift'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var sand = K.std('#e8c07a', { roughness: 1 }), sandD = K.std('#d9a75e', { roughness: 1 }), rock = K.std('#b4562e', { flatShading: true, roughness: 0.95 });
  var band = K.std('#d9824f', { flatShading: true, roughness: 0.95 }), cream = K.std('#efd7a8', { flatShading: true, roughness: 0.95 }), cactus = K.std('#4f7a3a', { roughness: 0.8 });
  K.gantry(25, 'DRIFTWING GP', { bg: '#7a2a12', fg: '#ffcf1a', lamp: '#ffe2b0' });
  K.brand(6, { bg: '#7a2a12' });

  // sand banks under every raised stretch, so the road rides on dunes instead of pillars
  var banks = 0;
  for (var i = 0; i < N; i += 14) { if (T.flag[i] & 1) continue; if (T.py[i] - gy > 1.2 && K.platform(K.box(), sand, T.px[i], T.pz[i], 2 * hw + 18, 16, K.heading(i) + Math.PI / 2, { below: 0.15 })) banks++; }
  K.mark('Sand banks (' + banks + ')');

  // dunes: big rounded humps with darker ripple crests
  var dunes = [], crests = [];
  K.scatter(K.n(80), hw + 22, 340, function (x, z) { var r = Math.max(8, Math.min(18 + R() * 44, (K.distToRoad(x, z) - hw - 10) * 0.8)), a = R() * 6; dunes.push([x, gy - r * 0.55, z, r, r * 0.7, r * 1.7, a]); crests.push([x, gy + r * 0.12, z, r * 0.25, r * 0.06, r * 1.5, a]); });
  K.inst(K.sphere(16), sand, dunes, { shadow: true }); K.inst(K.sphere(10), sandD, crests);
  K.mark('Dunes');

  // saguaro cacti with two arms
  var trunks = [], arms = [], up = [];
  K.scatter(K.n(130), hw + 10, 260, function (x, z) { var h = 6 + R() * 7, a = R() * 6, ca = Math.cos(a), sa = Math.sin(a);
    trunks.push([x, gy + h / 2, z, 0.9, h, 0.9, 0]);
    [1, -1].forEach(function (s) { if (R() < 0.25) return; var hy = gy + h * (0.4 + R() * 0.2); arms.push([x + ca * s * 1.4, hy, z + sa * s * 1.4, 2.8, 0.55, 0.55, -a]); up.push([x + ca * s * 2.6, hy + 1.6, z + sa * s * 2.6, 0.55, 3.2, 0.55, 0]); }); });
  K.inst(K.cyl(8), cactus, trunks, { shadow: true }); K.inst(K.box(), cactus, arms); K.inst(K.cyl(8), cactus, up);
  K.mark('Saguaro cacti');

  // the dune-crest jump: a sand ramp under the lip and a landing dune
  var dz = K.zone('dune-crest'), lip = dz[0]; for (var g = dz[0]; g < dz[1]; g++) if (T.flag[g] & 1) { lip = g; break; }
  var flags = []; [-1, 1].forEach(function (s) { var p = K.at(lip, s * (hw + 6)); flags.push([p.x, T.py[lip] + 3, p.z, 0.2, 6, 0.2, 0]); });
  K.inst(K.cyl(6), K.std('#ffffff'), flags); [-1, 1].forEach(function (s) { var p = K.at(lip, s * (hw + 6)); K.mesh(K.box(), K.std('#ff5a1a', { side: THREE.DoubleSide }), p.x, T.py[lip] + 5.3, p.z, 0.1, 1.4, 2.4, K.heading(lip), { force: true }); });
  K.view({ i: lip - 60, lat: -22, up: 6, look: lip + 15, lookUp: 2, fov: 64 });

  // banded mesas round the hairpin
  var mc = K.centroid('mesa-hairpin'), mesas = 0;
  for (var k = 0; k < 7; k++) { var a = k * 0.9 + R() * 0.4, d = 120 + R() * 110, x = mc.x + Math.cos(a) * d, z = mc.z + Math.sin(a) * d, h = 30 + R() * 40, r = 22 + R() * 16;
    if (K.mesh(K.cyl(9, 0.85), rock, x, gy + h / 2, z, r, h, r, R() * 3, { shadow: true })) { mesas++; K.mesh(K.cyl(9, 0.95), band, x, gy + h * 0.32, z, r * 1.01, h * 0.12, r * 1.01, 0, { force: true }); K.mesh(K.cyl(9, 0.95), cream, x, gy + h * 0.62, z, r * 0.94, h * 0.07, r * 0.94, 0, { force: true }); } }
  K.mark('Mesas (' + mesas + ')');

  // the canyon run: slot-canyon walls either side and a natural stone arch over the road
  var walls = [], bands = [];
  K.zoneEach('canyon-run', 12, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 12 + R() * 4)), h = 24 + R() * 14, a = K.heading(i);
    walls.push([p.x, gy + h / 2, p.z, 7 + R() * 4, h, 14, a]); bands.push([p.x, gy + h * 0.45, p.z, 8 + R() * 4, h * 0.1, 14.5, a]); }); });
  K.inst(K.box(), rock, walls, { shadow: true }); K.inst(K.box(), band, bands);
  var am = K.zoneMid('canyon-run'), arch = K.arch(am, rock, { thick: 7, pw: 9, depth: 14, pad: 2, lift: 3 });
  if (arch) K.mark('Canyon walls and stone arch'); else K.mark('Canyon walls');
  K.view({ i: K.zone('canyon-run')[0] + 20, lat: 0, up: 4, look: am, lookUp: 8, fov: 68 });

  // the oasis: palm-ringed pool, Bedouin tents and a well
  var oz = K.zoneMid('oasis'), op = null;
  [60, 80, 100].some(function (l) { [-1, 1].some(function (s) { var c = K.at(oz, s * (hw + l)); if (K.clearAt(c.x, c.z, 45, gy, gy + 1)) op = c; return !!op; }); return !!op; });
  if (op && K.sheet(op.x, op.z, 64, 44, gy + 0.08, K.std('#2fb4c9', { roughness: 0.06, metalness: 0.2 }), K.heading(oz))) {
    var palms = [], fronds = [], tents = [], cols = ['#c8463a', '#f2e6c8', '#3a6fa8'];
    for (var q = 0; q < 12; q++) { var pa = q / 12 * 6.28, px = op.x + Math.cos(pa) * (38 + R() * 6), pz = op.z + Math.sin(pa) * (28 + R() * 6), ph = 10 + R() * 5; palms.push([px, gy + ph / 2, pz, 0.6, ph, 0.6, 0]); for (var f = 0; f < 5; f++) fronds.push([px, gy + ph, pz, 5.5, 0.4, 1.4, f * 1.25 + R()]); }
    for (var t = 0; t < 4; t++) { var ta = t / 4 * 6.28 + 0.4, tx = op.x + Math.cos(ta) * 56, tz = op.z + Math.sin(ta) * 44; if (K.clearAt(tx, tz, 6, gy, gy + 6)) tents.push([tx, gy + 2.5, tz, 6, 5, 6, ta]); }
    K.inst(K.cyl(6), K.std('#7a5a3a'), palms, { shadow: true }); K.inst(K.box(), K.std('#3f8f3a', { roughness: 0.7 }), fronds, { force: true });
    cols.forEach(function (c, n) { K.inst(K.cone(4), K.std(c, { roughness: 0.9 }), tents.filter(function (_, m) { return m % 3 === n; })); });
    K.mark('Oasis and tents');
  }

  // the dust bowl: a grandstand on the outside, flags and tyre walls on the inside of the carousel
  var bz = K.zone('dust-bowl'), stands = 0, tyres = [], fl = { '#ff3a2a': [], '#ffcf1a': [], '#1f6fd1': [] }, fk = Object.keys(fl);
  K.zoneEach('dust-bowl', 30, function (i, f) { var s = K.outside(i), p = K.at(i, s * (hw + 22)), a = K.heading(i);
    if (K.mesh(K.box(), K.std('#d8d2c4', { roughness: 0.8 }), p.x, gy + 4, p.z, 12, 8, 26, a, { shadow: true })) { stands++; K.mesh(K.box(), K.std(['#ff3a2a', '#1f6fd1'][stands % 2], { roughness: 0.6 }), p.x, gy + 9, p.z, 12.5, 0.6, 26.5, a, { force: true }); }
    var q = K.at(i, -s * (hw + 6)); for (var n = 0; n < 3; n++) tyres.push([q.x, gy + 0.5 + n * 0.9, q.z, 1.4, 0.9, 1.4, 0]);
    var fpos = K.at(i + 15, s * (hw + 8)); fl[fk[(R() * 3) | 0]].push([fpos.x, gy + 8.5, fpos.z, 0.1, 2, 3, a]); });
  K.inst(K.cyl(10), K.std('#1c1d22', { roughness: 0.9 }), tyres); fk.forEach(function (c) { K.inst(K.box(), K.std(c, { side: THREE.DoubleSide }), fl[c]); });
  if (stands) K.mark('Dust-bowl grandstands (' + stands + ')');
  K.view({ i: bz[0] - 20, lat: 0, up: 5, look: K.zoneMid('dust-bowl'), lookUp: 4, fov: 70 });

  // mirage esses: rusting wrecks, windpumps that spin, cattle skulls
  var wrecks = []; K.zoneEach('mirage-esses', 70, function (i) { var s = (i / 70 | 0) % 2 ? 1 : -1, p = K.at(i, s * (hw + 20)); wrecks.push([p.x, gy + 1, p.z, 2.4, 1.6, 5, R() * 6]); });
  K.inst(K.box(), K.std('#8a4a2a', { roughness: 0.9, metalness: 0.3 }), wrecks, { shadow: true });
  var rotors = [];
  K.zoneEach('mirage-esses', 120, function (i) { var p = K.at(i, -K.outside(i) * (hw + 36)); if (!K.mesh(K.cyl(4, 0.3), K.std('#6a6058', { metalness: 0.5 }), p.x, gy + 8, p.z, 1.6, 16, 1.6, 0, { shadow: true })) return;
    var r = new THREE.Group(); r.position.set(p.x, gy + 16, p.z); r.rotation.y = K.heading(i); r.userData.kit = true; K.world.add(r);
    for (var bl = 0; bl < 12; bl++) { var m = new THREE.Mesh(K.box(), K.std('#c8c0b4', { metalness: 0.4 })); m.scale.set(0.8, 3.4, 0.1); m.position.y = 1.7; var arm = new THREE.Group(); arm.rotation.z = bl / 12 * 6.28; arm.add(m); r.add(arm); m.userData.kit = true; m.userData.fx = true; }
    rotors.push(r); });
  K.anim(function (t, dt) { rotors.forEach(function (r, k) { r.children.forEach(function (a) { a.rotation.z += dt * (1.6 + k * 0.2); }); }); });
  if (rotors.length) K.mark('Windpumps');
  // vultures circling high over the course
  var birds = []; for (var v = 0; v < 6; v++) { var bm = new THREE.Mesh(K.box(), K.std('#2a2420')); bm.scale.set(4, 0.2, 1.2); bm.userData.kit = true; bm.userData.fx = true; K.world.add(bm); birds.push(bm); }
  var bc = K.centroid('mirage-esses');
  K.anim(function (t) { birds.forEach(function (b, k) { var a = t * 0.25 + k * 1.05; b.position.set(bc.x + Math.cos(a) * (60 + k * 6), gy + 70 + k * 4 + Math.sin(t + k) * 3, bc.z + Math.sin(a) * (60 + k * 6)); b.rotation.y = -a; b.rotation.z = 0.25; }); });
  // tumbleweeds rocking, boulders, and far mesas
  var weeds = [], wm = K.std('#a07a46', { wireframe: true });
  K.scatter(K.n(18), hw + 14, 180, function (x, z) { var m = K.mesh(K.ico(1), wm, x, gy + 1.4, z, 1.4, 1.4, 1.4, 0); if (!m) return false; weeds.push(m); });
  K.anim(function (t) { weeds.forEach(function (m, k) { m.rotation.x = Math.sin(t * 1.3 + k) * 0.6; m.position.y = gy + 1.4 + Math.abs(Math.sin(t * 1.3 + k)) * 0.5; }); });
  var rocks = []; K.scatter(K.n(60), hw + 12, 260, function (x, z) { var s = 2 + R() * 5; rocks.push([x, gy + s * 0.3, z, s, s * 0.7, s, R() * 6]); });
  K.inst(K.ico(0), rock, rocks);
  K.ring(K.cyl(8, 0.8), K.std('#a14a28', { flatShading: true }), K.n(26), 750, 1150, 60, 140, 80, 180);
  K.mark('Wrecks, vultures and far mesas');
};
