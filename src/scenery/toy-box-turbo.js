/* Toy Box Turbo scenery: racing across a giant playroom. Wallpapered walls with a window, a door and
   skirting boards ring the floor; a patterned rug lies under the middle; lettered building blocks stack into
   a tower; the block jump flies off a yellow ramp; giant books carry the road up the book stack and along
   the toy-track flyover; a toy train runs its own oval; giant crayons, a teddy bear, a rubber duck,
   spinning tops, marbles, a beach ball and plastic bricks with studs fill the floor. */
APEX_THEMES.playroom = {
  top: '#ffe9c7', hor: '#fff5e6', bot: '#d9a066', sun: [0.35, 0.75, 0.3], sunCol: '#fff1d6', sunI: 2.4,
  hemiSky: '#fff3e0', hemiGround: '#a08060', hemiI: 0.95, ground: '#b3aa9c', groundB: '#a89f92', fog: [800, 3000], fogCol: '#f6e2c6', exp: 0.92,
  road: '#4a4a52', line: '#ffffff', curbA: '#e63946', curbB: '#ffffff', wall: '#f4f1ea', stripe: '#457b9d', concrete: '#c9b89a',
  scenery: 'none', noMountains: true, mountain: '#d8a468', clouds: 0, cloudCol: '#ffffff'
};
APEX_SCENERY['toy-box-turbo'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var toy = ['#e63946', '#f4a261', '#2a9d8f', '#ffd166', '#457b9d', '#9b5de5'];
  K.gantry(22, 'DRIFTWING GP', { bg: '#e63946', fg: '#ffffff' });
  K.brand(5);

  // the room: four wallpapered walls with skirting, a window and a door, far beyond the floor
  var bx = K.center, half = bx.span + 560, wallH = 420;
  var paper = K.tex(256, 256, function (x, w, h) { x.fillStyle = '#8cc4e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#6fb0d4'; for (var k = 0; k < 8; k++) x.fillRect(k * 32, 0, 14, h); x.fillStyle = '#ffffff'; for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) { x.beginPath(); x.arc(a * 64 + 32, b * 64 + 32, 6, 0, 7); x.fill(); } }, [24, 6]);
  var wallM = K.std('#ffffff', { map: paper, roughness: 0.9 }), skirt = K.std('#ffffff', { roughness: 0.5 });
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d, k) {
    var x = bx.x + d[0] * half, z = bx.z + d[1] * half, ry = d[0] ? Math.PI / 2 : 0;
    K.mesh(K.box(), wallM, x, gy + wallH / 2, z, 2 * half + 20, wallH, 6, ry, { force: true, kind: 'far' });
    K.mesh(K.box(), skirt, x - d[0] * 4, gy + 9, z - d[1] * 4, 2 * half, 18, 4, ry, { force: true, kind: 'far' });
    if (k === 0) { var win = K.mesh(K.box(), K.glow('#dff4ff'), x + 300, gy + 230, z + 4, 360, 200, 1, ry, { force: true, kind: 'far' }); K.mesh(K.box(), skirt, x + 300, gy + 230, z + 5, 12, 210, 2, ry, { force: true, kind: 'far' }); K.mesh(K.box(), skirt, x + 300, gy + 230, z + 5, 370, 12, 2, ry, { force: true, kind: 'far' }); }
    if (k === 2) K.mesh(K.box(), K.std('#b07a4a', { roughness: 0.7 }), x + 4, gy + 170, z - 200, 2, 340, 160, ry, { force: true, kind: 'far' });
  });
  K.sprite(bx.x, gy + 400, bx.z, 260, '#fff4dc', { force: true, opacity: 0.55, fog: false });
  K.mark('Playroom walls');

  // floorboards are the ground; a big patterned rug in the middle of the course
  var rugT = K.tex(256, 256, function (x, w, h) { x.fillStyle = '#c8463a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd166'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28); x.strokeStyle = '#2a4a7a'; x.lineWidth = 6; x.strokeRect(34, 34, w - 68, h - 68); x.fillStyle = '#ffd166'; x.beginPath(); x.moveTo(w / 2, 60); x.lineTo(w - 60, h / 2); x.lineTo(w / 2, h - 60); x.lineTo(60, h / 2); x.fill(); x.fillStyle = '#2a4a7a'; x.beginPath(); x.arc(w / 2, h / 2, 30, 0, 7); x.fill(); });
  var rugM = K.std('#ffffff', { map: rugT, roughness: 1 });
  var rugMesh = new THREE.Mesh(K.plane(), rugM); rugMesh.rotation.x = -Math.PI / 2; rugMesh.position.set(bx.x, gy + 0.06, bx.z); rugMesh.scale.set(bx.span * 1.4, bx.span * 0.9, 1); rugMesh.receiveShadow = true; rugMesh.userData.kit = true; K.world.add(rugMesh);
  K.mark('Rug');

  // what carries the raised road: stacks of giant books (spines out), toy blocks elsewhere
  var bookC = ['#c0392b', '#2471a3', '#27ae60', '#f39c12', '#8e44ad', '#16a085', '#d35400'], books = {}, pages = [], stacks = 0;
  for (var i = 0; i < N; i += 20) { if (T.flag[i] & 1) continue; var h = K.yLo[i] - gy - 1.45; if (h < 2.5) continue;
    var n = Math.max(1, Math.round(h / 3)), th = h / n, ok = true, a = K.heading(i) + Math.PI / 2;
    for (var j = 0; j < N; j += 3) { var sep = Math.min((i - j + N) % N, (j - i + N) % N); if (sep > 60 && T.py[j] < T.py[i] - 2 && Math.hypot(T.px[j] - T.px[i], T.pz[j] - T.pz[i]) < 2 * hw + 6) { ok = false; break; } }
    if (!ok) continue; stacks++;
    for (var b = 0; b < n; b++) { var c = bookC[(i * 7 + b * 3) % bookC.length], w = 2 * hw + 2 - (b % 2) * 3, d = 15 + (b % 3) * 2, rot = a + (b % 2 ? 0.06 : -0.05);
      (books[c] = books[c] || []).push([T.px[i], gy + th * (b + 0.5), T.pz[i], w, th * 0.92, d, rot]); pages.push([T.px[i], gy + th * (b + 0.5), T.pz[i], w - 1, th * 0.7, d + 0.4, rot]); } }
  Object.keys(books).forEach(function (c) { K.inst(K.box(), K.std(c, { roughness: 0.6 }), books[c], { force: true, shadow: true }); });
  K.inst(K.box(), K.std('#fbf6ea', { roughness: 0.9 }), pages, { force: true });
  K.mark('Book stacks (' + stacks + ')');
  K.view({ i: K.zone('book-stack')[0] - 30, lat: 30, up: 6, look: K.zoneMid('book-stack'), lookUp: 0, fov: 64 });

  // the building-block tower, each block lettered
  var letters = 'ABCDEFGH', letterMats = letters.split('').map(function (ch, k) { return K.std('#ffffff', { map: K.tex(64, 64, function (x, w, h) { x.fillStyle = toy[k % toy.length]; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#ffffff'; x.font = '900 44px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, w / 2, h / 2 + 2); }), roughness: 0.45 }); });
  var bt = K.zoneMid('block-tower'), side = K.outside(bt), base = K.at(bt, side * (hw + 26)), blk = letters.split('').map(function () { return []; });
  for (var lvl = 0; lvl < 8; lvl++) for (var q = 0; q < 2; q++) { var k2 = (lvl * 2 + q) % 8; blk[k2].push([base.x + (q - 0.5) * 8 + (R() - 0.5), gy + 3.5 + lvl * 7, base.z + (R() - 0.5) * 2, 7, 7, 7, R() * 0.5]); }
  blk.forEach(function (l, k) { K.inst(K.box(), letterMats[k], l, { shadow: true }); });
  var loose = letters.split('').map(function () { return []; });
  K.scatter(K.n(40), hw + 12, 220, function (x, z) { var s = 3 + R() * 3; loose[(R() * 8) | 0].push([x, gy + s / 2, z, s, s, s, R() * 6]); });
  loose.forEach(function (l, k) { K.inst(K.box(), letterMats[k], l, { shadow: true }); });
  K.mark('Letter blocks');
  K.embank('block-jump', 10, 2 * hw + 6, K.std('#ffd166', { roughness: 0.45 }), K.box());
  K.view({ i: K.zone('block-jump')[0] - 30, lat: 24, up: 9, look: K.zoneMid('block-jump'), lookUp: 0, fov: 62 });

  // toy train on its own oval inside the train loop
  var tc = K.centroid('train-loop'), rr = 24, rails = [];
  for (var an0 = 0; an0 < 48; an0++) { var an = an0 / 48 * Math.PI * 2; rails.push([tc.x + Math.cos(an) * rr, gy + 0.2, tc.z + Math.sin(an) * rr * 0.6, 1.2, 0.3, 4, -an]); }
  if (K.inst(K.box(), K.std('#6b4a2e'), rails)) {
    var cars = []; for (var wgn = 0; wgn < 5; wgn++) { var m = new THREE.Mesh(K.box(), K.std(wgn ? toy[wgn] : '#1d3557', { roughness: 0.4 })); m.scale.set(3, wgn ? 2.6 : 3.4, 5); m.castShadow = true; m.userData.kit = true; m.userData.fx = true; K.world.add(m); cars.push(m); }
    var chimney = new THREE.Mesh(K.cyl(8), K.std('#e63946')); chimney.scale.set(0.7, 2, 0.7); chimney.position.y = 2.4; chimney.userData.kit = true; cars[0].add(chimney);
    K.anim(function (t) { cars.forEach(function (m, k) { var a2 = t * 0.5 - k * 0.24; m.position.set(tc.x + Math.cos(a2) * rr, gy + 1.6, tc.z + Math.sin(a2) * rr * 0.6); m.rotation.y = -a2; }); });
    K.mark('Toy train');
  }

  // giant crayons standing along the crayon row, with cone tips
  var bodies = {}, tips = {};
  K.zoneEach('crayon-row', 18, function (i) { var s = (i / 18 | 0) % 2 ? 1 : -1, p = K.at(i, s * (hw + 10)), c = toy[(R() * toy.length) | 0], h = 12 + R() * 6;
    (bodies[c] = bodies[c] || []).push([p.x, gy + h / 2, p.z, 1.8, h, 1.8, 0]); (tips[c] = tips[c] || []).push([p.x, gy + h + 1.6, p.z, 1.8, 3.2, 1.8, 0]); });
  Object.keys(bodies).forEach(function (c) { K.inst(K.cyl(8), K.std(c, { roughness: 0.5 }), bodies[c], { shadow: true }); K.inst(K.cone(8), K.std(c, { roughness: 0.5 }), tips[c]); });
  K.mark('Crayons');

  // plastic bricks with studs round the lego chicane
  var bricks = {}, studs = [];
  K.zoneEach('lego-chicane', 10, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 9 + R() * 8)), c = toy[(R() * toy.length) | 0], a = K.heading(i) + R(); (bricks[c] = bricks[c] || []).push([p.x, gy + 1.6, p.z, 8, 3.2, 4, a]);
    for (var u = -1.5; u <= 1.5; u++) for (var v = -0.5; v <= 0.5; v++) studs.push([p.x + Math.sin(a) * v * 2 + Math.cos(a) * u * 2, gy + 3.5, p.z + Math.cos(a) * v * 2 - Math.sin(a) * u * 2, 0.7, 0.6, 0.7, 0]); }); });
  Object.keys(bricks).forEach(function (c) { K.inst(K.box(), K.std(c, { roughness: 0.35 }), bricks[c], { shadow: true }); });
  K.inst(K.cyl(10), K.std('#ffffff', { roughness: 0.35, transparent: true, opacity: 0.35 }), studs);
  K.mark('Plastic bricks');

  // the marble run: glass marbles everywhere and a beach ball
  var marbles = { '#7fd3ff': [], '#ff9ad5': [], '#9dffb0': [] }, mk = Object.keys(marbles);
  K.zoneEach('marble-run', 8, function (i) { [-1, 1].forEach(function (s) { var r = 1.4 + R() * 1.6, p = K.at(i, s * (hw + 8 + R() * 20)); marbles[mk[(R() * 3) | 0]].push([p.x, gy + r, p.z, r, r, r, 0]); }); });
  K.scatter(K.n(30), hw + 10, 200, function (x, z) { var r = 1.5 + R() * 2; marbles[mk[(R() * 3) | 0]].push([x, gy + r, z, r, r, r, 0]); });
  mk.forEach(function (c) { K.inst(K.sphere(14), K.std(c, { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 }), marbles[c]); });
  var ballTex = K.tex(128, 64, function (x, w, h) { var c = ['#ffffff', '#e63946', '#ffd166', '#2a9d8f', '#457b9d', '#ffffff']; for (var k = 0; k < 6; k++) { x.fillStyle = c[k]; x.fillRect(k * w / 6, 0, w / 6 + 1, h); } });
  K.scatter(1, hw + 30, 120, function (x, z) { return !!K.mesh(K.sphere(24), K.std('#ffffff', { map: ballTex, roughness: 0.35 }), x, gy + 9, z, 9, 9, 9, 0, { shadow: true }); });
  K.mark('Marbles and beach ball');

  // a teddy bear and a rubber duck watching from the floor
  function teddy(x, z, s, ry) { var fur = K.std('#b5793f', { roughness: 1 }), parts = [[0, 4, 0, 4.2, 5, 3.6], [0, 9.6, 0, 3.2, 3.2, 3.2], [-2.2, 12.2, 0, 1.2, 1.2, 0.8], [2.2, 12.2, 0, 1.2, 1.2, 0.8], [-3.8, 5, 0.8, 1.4, 2.6, 1.4], [3.8, 5, 0.8, 1.4, 2.6, 1.4], [-2, 1, 2, 1.6, 1.4, 2.2], [2, 1, 2, 1.6, 1.4, 2.2]];
    if (!K.clearAt(x, z, 6 * s, gy, gy + 14 * s)) return false; var c = Math.cos(ry), sn = Math.sin(ry);
    parts.forEach(function (p) { K.mesh(K.sphere(14), fur, x + (p[0] * c + p[2] * sn) * s, gy + p[1] * s, z + (-p[0] * sn + p[2] * c) * s, p[3] * s, p[4] * s, p[5] * s, ry, { force: true, shadow: true }); });
    K.mesh(K.sphere(10), K.std('#1a1a1a'), x + (2.9 * sn) * s, gy + 9.8 * s, z + (2.9 * c) * s, 0.6 * s, 0.6 * s, 0.6 * s, 0, { force: true }); return true; }
  var placedT = false; K.scatter(3, hw + 24, 160, function (x, z) { if (placedT) return true; placedT = teddy(x, z, 1.6, R() * 6); return placedT; });
  if (placedT) K.mark('Teddy bear');
  var duck = false; K.scatter(3, hw + 20, 160, function (x, z) { if (duck) return true; if (!K.mesh(K.sphere(16), K.std('#ffd21a', { roughness: 0.3 }), x, gy + 4, z, 6, 4.5, 7, 0, { shadow: true })) return false;
    K.mesh(K.sphere(16), K.std('#ffd21a', { roughness: 0.3 }), x, gy + 9, z + 3, 3.4, 3.4, 3.4, 0, { force: true }); K.mesh(K.cone(8), K.std('#ff7a1a'), x, gy + 9, z + 6.5, 1, 2.4, 1, 0, { force: true, rx: Math.PI / 2 }); duck = true; return true; });
  if (duck) K.mark('Rubber duck');

  // spinning tops
  var topsM = []; K.scatter(K.n(6), hw + 16, 200, function (x, z, k) { var m = K.mesh(K.cone(16), K.std(toy[k % toy.length], { roughness: 0.35 }), x, gy + 3.2, z, 3.2, 4, 3.2, 0, { rx: Math.PI }); if (!m) return false; m.userData.fx = true; topsM.push([m, x, z, k]); });
  K.anim(function (t, dt) { topsM.forEach(function (q) { var m = q[0]; m.rotation.y += dt * 6; m.position.x = q[1] + Math.sin(t * 0.7 + q[3]) * 2; m.position.z = q[2] + Math.cos(t * 0.5 + q[3]) * 2; }); });
  if (topsM.length) K.mark('Spinning tops');
};
