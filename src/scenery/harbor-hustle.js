/* Harbor Hustle scenery: a working harbour at golden hour. Stone quays and timber piers carry the road
   over the water, warehouses line the quay, sailboats bob between the pier jumps, the container yard has
   ribbed boxes and straddle carriers, giant ship-to-shore cranes with moving trolleys tower over the crane
   row, the flyover rides on steel trestles, rock armour lines the breakwater out to a lighthouse with a
   sweeping beam, the fish market has striped awnings and a ferry waits at the ramp. */
APEX_THEMES.harbor = {
  top: '#3e6fb8', hor: '#ffc78a', bot: '#1d5f80', sun: [-0.6, 0.2, 0.45], sunCol: '#ffd29a', sunI: 2.7,
  hemiSky: '#ffe2c0', hemiGround: '#2b6a80', hemiI: 0.85, ground: '#1f7fa6', groundB: '#2a93b8', fog: [480, 3200], fogCol: '#f4cfa4', exp: 0.98,
  road: '#3d3b39', line: '#ffffff', curbA: '#ff6a3d', curbB: '#ffffff', wall: '#ffffff', stripe: '#13b5c7', concrete: '#d8c7a3',
  scenery: 'none', mountain: '#5f7a72', leaf: '#2f7a3a', trunk: '#7a5a3a', water: true, clouds: 0.5, cloudCol: '#ffd9b8'
};
APEX_SCENERY['harbor-hustle'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var stone = K.std('#b9ab92', { roughness: 0.95 }), wood = K.std('#6b4a2e', { roughness: 0.95 }), steel = K.std('#41505e', { metalness: 0.6, roughness: 0.45 });
  var yellow = K.std('#f2b705', { metalness: 0.4, roughness: 0.5 }), white = K.std('#f4f1ea', { roughness: 0.6 });
  K.gantry(30, 'DRIFTWING GP', { bg: '#0d3b66', fg: '#ffcf1a', lamp: '#ffe2b0' });
  K.brand(5, { bg: '#0d3b66' });

  // what carries the road: stone quay walls on the low stretches, timber piers by the jumps, steel trestles on the flyover
  var quay = 0, piers = 0, tres = 0, pierZ = K.zone('pier-jumps');
  for (var i = 0; i < N; i += 12) {
    if (T.flag[i] & 1) continue;
    var h = T.py[i] - gy;
    if (KinRange(i, pierZ)) { if (i % 24 === 0) [-0.7, 0, 0.7].forEach(function (f) { var p = K.at(i, f * hw); if (K.mesh(K.cyl(8), wood, p.x, (gy + T.py[i] - 1.5) / 2, p.z, 0.9, T.py[i] - 1.5 - gy, 0.9, 0, { force: true })) piers++; }); continue; }
    if (h > 13) { if (i % 36 === 0 && K.under(i, 3, 3, steel)) { tres++; var p2 = K.at(i, 0); K.mesh(K.box(), steel, p2.x, T.py[i] - 2.4, p2.z, 2 * hw + 2, 1.2, 1.6, K.heading(i) + Math.PI / 2, { force: true }); } continue; }
    if (K.platform(K.box(), stone, T.px[i], T.pz[i], 2 * hw + 10, 13, K.heading(i) + Math.PI / 2, { below: 0.2 })) quay++;
  }
  function KinRange(i, z) { return z[0] <= z[1] ? i >= z[0] && i <= z[1] : i >= z[0] || i <= z[1]; }
  K.mark('Quays (' + quay + '), piers (' + piers + '), trestles (' + tres + ')');

  // warehouses along the quay and start: long sheds with corrugated roofs and big doors
  var corr = K.tex(64, 64, function (x, w, h) { for (var k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#8a3a2a' : '#a84a34'; x.fillRect(k * 8, 0, 8, h); } }, [6, 1]);
  var shed = K.std('#ffffff', { map: corr, roughness: 0.7 }), sheds = [], roofs = [], doors = [];
  ['start', 'quay'].forEach(function (zn) { K.zoneEach(zn, 46, function (i) { var s = K.outside(i), p = K.at(i, s * (hw + 30)), a = K.heading(i);
    if (!K.clearAt(p.x, p.z, 22, gy, T.py[i] + 14)) return; sheds.push([p.x, gy + (T.py[i] + 12 - gy) / 2, p.z, 22, T.py[i] + 12 - gy, 40, a]); roofs.push([p.x, T.py[i] + 13, p.z, 24, 2, 42, a]);
    var d = K.at(i, s * (hw + 18.9)); doors.push([d.x, T.py[i] + 3, d.z, 0.3, 7, 9, a]); }); });
  K.inst(K.box(), shed, sheds, { shadow: true }); K.inst(K.box(), K.std('#6f7880', { metalness: 0.4, roughness: 0.5 }), roofs); K.inst(K.box(), K.std('#2a3442'), doors, { force: true });
  // bollards and lamp posts along the quay edge
  var boll = [], lampP = [], lampH = [];
  K.zoneEach('start', 12, function (i) { var s = -K.outside(i), p = K.at(i, s * (hw + 6)); boll.push([p.x, T.py[i] - 0.3, p.z, 0.5, 1, 0.5, 0]); });
  ['start', 'quay', 'breakwater'].forEach(function (zn) { K.zoneEach(zn, 30, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 5)); lampP.push([p.x, T.py[i] + 4, p.z, 0.25, 8, 0.25, 0]); lampH.push([p.x, T.py[i] + 8.2, p.z, 0.7, 0.5, 0.7, 0]); }); }); });
  K.inst(K.cyl(8), K.std('#22262c'), boll); K.inst(K.cyl(6), K.std('#22262c'), lampP); K.inst(K.sphere(8), K.glow('#ffd9a0'), lampH);
  K.mark('Warehouses and quay lamps');

  // sailboats moored between the piers, gently rocking
  var boats = [];
  K.zoneEach('pier-jumps', 40, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 22 + R() * 20)); var g = new THREE.Group(); g.position.set(p.x, gy + 0.6, p.z); g.rotation.y = K.heading(i) + (R() - 0.5) * 0.6;
    if (!K.clearAt(p.x, p.z, 8, gy, gy + 18)) return;
    var hull = new THREE.Mesh(K.box(), K.std(['#ffffff', '#1d3557', '#c0392b'][(R() * 3) | 0], { roughness: 0.5 })); hull.scale.set(3.4, 1.6, 11); g.add(hull);
    var mast = new THREE.Mesh(K.cyl(6), K.std('#d8d2c4')); mast.scale.set(0.15, 14, 0.15); mast.position.y = 7.5; g.add(mast);
    var sail = new THREE.Mesh(K.cone(3), K.std('#fff8ec', { roughness: 0.8, side: THREE.DoubleSide })); sail.scale.set(0.2, 11, 4); sail.position.set(0, 7.5, 1.6); g.add(sail);
    g.traverse(function (o) { o.userData.kit = true; o.userData.fx = true; o.castShadow = true; }); K.world.add(g); boats.push(g); }); });
  K.anim(function (t) { boats.forEach(function (b, k) { b.rotation.z = Math.sin(t * 0.9 + k) * 0.06; b.position.y = gy + 0.6 + Math.sin(t * 1.1 + k * 2) * 0.25; }); });
  if (boats.length) K.mark('Sailboats');
  K.view({ i: pierZ[0] + 10, lat: -24, up: 8, look: K.zoneMid('pier-jumps'), lookUp: 0, fov: 64 });

  // container yard: ribbed boxes in stacks, straddle carriers between the rows
  var cols = ['#c0392b', '#2471a3', '#f1c40f', '#27ae60', '#e67e22', '#7d3c98', '#1abc9c'], boxes = {};
  var rib = K.tex(64, 32, function (x, w, h) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.18)'; for (var k = 0; k < 16; k++) x.fillRect(k * 4, 0, 2, h); }, [3, 1]);
  K.zoneEach('containers', 8, function (i) { [-1, 1].forEach(function (s) { for (var row = 0; row < 2; row++) { var stack = 1 + (R() * 3.4 | 0); for (var k = 0; k < stack; k++) { var p = K.at(i, s * (hw + 9 + row * 7 + R())), c = cols[(R() * cols.length) | 0];
    (boxes[c] = boxes[c] || []).push([p.x, T.py[i] - 1 + k * 2.7 + 1.3, p.z, 2.5, 2.6, 6.2, K.heading(i)]); } } }); });
  Object.keys(boxes).forEach(function (c) { K.inst(K.box(), K.std(c, { map: rib, roughness: 0.6, metalness: 0.2 }), boxes[c], { shadow: true }); });
  var carriers = []; K.zoneEach('containers', 60, function (i) { var p = K.at(i, K.outside(i) * (hw + 30)); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { carriers.push([p.x + a * 3, T.py[i] + 5, p.z + b * 4, 0.6, 12, 0.6, 0]); }); }); carriers.push([p.x, T.py[i] + 11.5, p.z, 7, 1.2, 9, 0]); });
  K.inst(K.box(), yellow, carriers, { shadow: true });
  K.mark('Container yard');

  // ship-to-shore cranes over the crane row: A-frame legs, a long boom out over the water, a trolley that runs along it
  var trolleys = [], craneN = 0;
  K.zoneEach('crane-row', 110, function (i, f) { if (f < 0.05 || f > 0.9) return; var s = K.outside(i), base = K.at(i, s * (hw + 26)), top = T.py[i] + 44, a = K.heading(i);
    if (!K.clearAt(base.x, base.z, 14, gy, top + 6)) return; craneN++;
    var g = new THREE.Group(); g.position.set(base.x, gy, base.z); g.rotation.y = a + Math.PI / 2; g.userData.kit = true; K.world.add(g);
    function part(geo, mat, x, y, z, sx, sy, sz, rz) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (rz) m.rotation.z = rz; m.castShadow = true; m.userData.kit = true; g.add(m); return m; }
    var H = top - gy, red = K.std('#c8321a', { metalness: 0.4, roughness: 0.5 });
    [-8, 8].forEach(function (x) { [-6, 6].forEach(function (z) { part(K.box(), red, x, H / 2, z, 1.4, H, 1.4); }); part(K.box(), red, x, H * 0.55, 0, 1, 1, 12); });
    part(K.box(), red, 0, H, 0, 18, 2.2, 13);
    part(K.box(), steel, -s * 20 * 0 + 30, H + 3, 0, 90, 1.8, 3);
    part(K.box(), white, 2, H + 6, 0, 5, 4, 5);
    var tr = part(K.box(), K.std('#22262c'), 30, H + 1.4, 0, 4, 1.6, 4); tr.userData.fx = true; trolleys.push([tr, R() * 6]);
    var cable = part(K.box(), K.std('#22262c'), 0, 0, 0, 0.15, 1, 0.15); cable.userData.fx = true; tr.userData.cable = cable; tr.userData.H = H;
  });
  K.anim(function (t) { trolleys.forEach(function (q) { var x = 10 + (Math.sin(t * 0.25 + q[1]) * 0.5 + 0.5) * 50, tr = q[0], c = tr.userData.cable, drop = 10 + Math.sin(t * 0.4 + q[1]) * 6; tr.position.x = x; c.position.set(x, tr.userData.H - drop / 2, 0); c.scale.y = drop; }); });
  if (craneN) K.mark('Ship-to-shore cranes (' + craneN + ')');
  K.view({ i: K.zone('crane-row')[0] + 40, lat: 0, up: 4, look: K.zone('crane-row')[0] + 300, lookUp: 12, fov: 70 });

  // the breakwater: rock armour at the waterline on both sides
  var armour = [];
  ['breakwater', 'lighthouse'].forEach(function (zn) { K.zoneEach(zn, 5, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 7 + R() * 6)), r = 2 + R() * 2.5; armour.push([p.x, gy + r * 0.4, p.z, r, r * 0.8, r, R() * 6]); }); }); });
  K.inst(K.ico(0), K.std('#8a8f96', { flatShading: true, roughness: 0.95 }), armour, { shadow: true });
  K.mark('Breakwater rock armour');

  // the lighthouse beyond the hairpin: striped tower, gallery, lamp and a sweeping beam
  var lz = K.zoneMid('lighthouse'), lp = K.at(lz, K.outside(lz) * (hw + 34)), band = K.tex(32, 128, function (x, w, h) { for (var k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#d62828'; x.fillRect(0, k * 16, w, 16); } });
  if (K.mesh(K.cyl(16, 0.7), K.std('#ffffff', { map: band, roughness: 0.5 }), lp.x, gy + 24, lp.z, 5.5, 48, 5.5, 0, { shadow: true })) {
    K.mesh(K.cyl(16), K.std('#22262c'), lp.x, gy + 48.5, lp.z, 5.2, 1, 5.2, 0, { force: true });
    K.mesh(K.cyl(12), K.glow('#fff2b0'), lp.x, gy + 50.5, lp.z, 2.6, 3, 2.6, 0, { force: true });
    K.mesh(K.cone(12), K.std('#d62828'), lp.x, gy + 54, lp.z, 3.4, 4, 3.4, 0, { force: true });
    var beamGeo = new THREE.ConeGeometry(9, 120, 16, 1, true); beamGeo.translate(0, -60, 0); beamGeo.rotateZ(Math.PI / 2);
    var beam = new THREE.Mesh(beamGeo, K.glow('#fff2b0', { additive: true, opacity: 0.22, side: THREE.DoubleSide, fog: false })); beam.position.set(lp.x, gy + 50.5, lp.z); beam.userData.kit = true; beam.userData.fx = true; K.world.add(beam);
    K.sprite(lp.x, gy + 50.5, lp.z, 26, '#fff2b0', { force: true, opacity: 0.8 });
    K.anim(function (t) { beam.rotation.y = t * 0.9; });
    K.mark('Lighthouse with sweeping beam');
    K.view({ i: K.zone('lighthouse')[0] - 40, lat: 0, up: 5, look: lz, lookLat: K.outside(lz) * (hw + 34), lookUp: 30, fov: 62 });
  }

  // the fish market: stalls with striped awnings, crates of fish and lanterns
  var awn = ['#d62828', '#1d7fbf', '#f2b705', '#2a9d8f'], stalls = [], tops = {}, crates = [];
  K.zoneEach('fish-market', 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 10)), a = K.heading(i), y0 = T.py[i] - 0.8; if (!K.clearAt(p.x, p.z, 4, y0, y0 + 5)) return;
    stalls.push([p.x, y0 + 1, p.z, 3, 2, 5, a]); var c = awn[(R() * 4) | 0]; (tops[c] = tops[c] || []).push([p.x, y0 + 4, p.z, 4, 0.3, 6, a]);
    var q = K.at(i + 5, s * (hw + 8)); crates.push([q.x, y0 + 0.5, q.z, 1.2, 1, 1.2, a + R()]); }); });
  K.inst(K.box(), wood, stalls, { shadow: true }); Object.keys(tops).forEach(function (c) { K.inst(K.box(), K.std(c, { roughness: 0.8 }), tops[c], { force: true }); }); K.inst(K.box(), K.std('#9a7a50'), crates);
  if (stalls.length) K.mark('Fish market');

  // the ferry at the ramp: hull, decks, bridge windows and a funnel
  var fz = K.zoneMid('ferry-ramp'), fs = -K.outside(fz), fp = K.at(fz, fs * (hw + 30)), fa = K.heading(fz);
  if (K.mesh(K.box(), K.std('#f4f1ea', { roughness: 0.5 }), fp.x, gy + 4, fp.z, 18, 9, 70, fa, { shadow: true })) {
    K.mesh(K.box(), K.std('#1d3557'), fp.x, gy + 1.5, fp.z, 18.2, 3, 70.2, fa, { force: true });
    K.mesh(K.box(), white, fp.x, gy + 11, fp.z, 15, 5, 40, fa, { force: true, shadow: true });
    K.mesh(K.box(), K.glow('#9fd8ff'), fp.x, gy + 11.5, fp.z, 15.2, 1.4, 38, fa, { force: true });
    K.mesh(K.cyl(12), K.std('#d62828'), fp.x - Math.sin(fa) * 8, gy + 18, fp.z - Math.cos(fa) * 8, 2.6, 7, 2.6, 0, { force: true });
    K.mark('Ferry');
  }

  // buoys that blink, fishing boats out on the water, a cargo ship and the far shore
  var buoys = [], lights = [];
  K.scatter(K.n(16), hw + 24, 200, function (x, z) { buoys.push([x, gy + 1, z, 1.2, 2.4, 1.2, 0]); var sp = K.sprite(x, gy + 3, z, 5, buoys.length % 2 ? '#ff4040' : '#40ff70', { opacity: 0.9 }); if (sp) lights.push(sp); });
  K.inst(K.cyl(8, 0.4), K.std('#d62828', { roughness: 0.5 }), buoys);
  K.anim(function (t) { lights.forEach(function (l, k) { l.material.opacity = (Math.sin(t * 2 + k) > 0.3) ? 0.95 : 0.1; }); });
  var hulls = [], cabins = [];
  K.scatter(K.n(24), hw + 40, 320, function (x, z) { var a = R() * 6; hulls.push([x, gy + 0.6, z, 5, 1.6, 14, a]); cabins.push([x, gy + 2.4, z, 3.6, 2.2, 4.5, a]); });
  K.inst(K.box(), K.std('#f4f1ea'), hulls); K.inst(K.box(), K.std('#1d3557'), cabins);
  var shipA = R() * 6, sx = K.center.x + Math.cos(shipA) * (K.center.span + 300), sz = K.center.z + Math.sin(shipA) * (K.center.span + 300);
  if (K.mesh(K.box(), K.std('#2a4a6a'), sx, gy + 6, sz, 30, 14, 180, shipA, { kind: 'far' })) {
    var stackC = ['#c0392b', '#2471a3', '#f1c40f', '#27ae60'], st = [];
    for (var b = 0; b < 24; b++) st.push([sx + Math.sin(shipA) * (b % 8 - 3.5) * 16 + Math.cos(shipA) * ((b / 8 | 0) - 1) * 8, gy + 15 + (b % 3) * 3, sz + Math.cos(shipA) * (b % 8 - 3.5) * 16 - Math.sin(shipA) * ((b / 8 | 0) - 1) * 8, 7, 3, 14, shipA]);
    stackC.forEach(function (c, k) { K.inst(K.box(), K.std(c, { roughness: 0.6 }), st.filter(function (_, n) { return n % 4 === k; }), { force: true, kind: 'far' }); });
    K.mark('Cargo ship');
  }
  var town = [];
  for (var q = 0; q < K.n(70); q++) { var a2 = q / K.n(70) * 6.28, d2 = 900 + R() * 160, h2 = 20 + R() * 60; town.push([K.center.x + Math.cos(a2) * d2, gy + h2 / 2, K.center.z + Math.sin(a2) * d2, 30 + R() * 30, h2, 30 + R() * 30, a2]); }
  K.inst(K.box(), K.std('#ffffff', { map: K.windows('#ffd28a', '#b9a38a', 11), roughness: 0.7 }), town, { kind: 'far' });
  K.ring(K.cone(6), K.std('#5f7a72', { flatShading: true }), K.n(18), 1150, 1400, 120, 240, 200, 320);
  K.mark('Harbour town');
};
