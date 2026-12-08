/* Snowball Sprint scenery: a mountain run in late-afternoon alpenglow. A summit lodge at the start, snowy
   banks under every raised stretch, slalom gates and snowmen, the ski-jump tower and its crowd, the mogul
   field, the frozen lake with its skating rink, the blue ice cave, a working chairlift beside the switchbacks,
   log cabins with smoking chimneys and pink-lit peaks all round. */
APEX_THEMES.alpenglow = {
  top: '#3d63b8', hor: '#ffc9a8', bot: '#e6eaf4', sun: [-0.55, 0.22, 0.5], sunCol: '#ffd9b0', sunI: 2.6,
  hemiSky: '#ffe4d6', hemiGround: '#b6c4dc', hemiI: 0.9, ground: '#f2f5fb', groundB: '#e2e8f3', fog: [420, 2900], fogCol: '#f6d6cc', exp: 0.95,
  road: '#3c4048', line: '#ffffff', curbA: '#d22b3a', curbB: '#ffffff', wall: '#24477a', stripe: '#ffffff', concrete: '#9fb0c4',
  scenery: 'pines', mountain: '#e9d2dc', leaf: '#21402f', trunk: '#4a3528', clouds: 0.35, cloudCol: '#ffe2d6'
};
APEX_SCENERY['snowball-sprint'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var snow = K.std('#f4f8fc', { roughness: 0.9 }), coal = K.std('#20232a'), carrot = K.std('#ff7a1a'), rock = K.std('#8f9caf', { flatShading: true, roughness: 0.95 });
  var wood = K.std('#6b4426', { roughness: 0.85 }), red = K.std('#d22b3a', { roughness: 0.5 }), blue = K.std('#2a5cc8', { roughness: 0.5 });
  K.gantry(20, 'DRIFTWING GP', { bg: '#24477a', fg: '#ffffff', lamp: '#ffe2b8' });
  K.brand(5, { bg: '#24477a' });

  // snow banks: the mountainside under every raised stretch (the course has no concrete pillars)
  var banks = 0;
  for (var i = 0; i < N; i += 14) { if (T.flag[i] & 1) continue; if (T.py[i] - gy > 1.5 && K.platform(K.box(), snow, T.px[i], T.pz[i], 2 * hw + 14, 16, K.heading(i) + Math.PI / 2, { below: 0.2 })) banks++; }
  // rock outcrops poking out of the banks
  var outc = []; for (var j = 7; j < N; j += 40) { var h0 = T.py[j] - gy; if (h0 < 8) continue; [-1, 1].forEach(function (s) { var p = K.at(j, s * (hw + 16 + R() * 6)), sz = 5 + R() * 5; outc.push([p.x, gy + h0 * 0.3, p.z, sz, h0 * 0.55, sz, R() * 6]); }); }
  K.inst(K.ico(0), rock, outc, { shadow: true });
  K.mark('Snow banks (' + banks + ')');

  // the summit lodge beside the start: timber chalet, glowing windows, flags
  var li = 60, lp = K.at(li, -(hw + 34)), lh = T.py[li] - 1, ly = K.heading(li);
  var lodge = K.mesh(K.box(), wood, lp.x, (gy + lh + 10) / 2, lp.z, 30, lh + 10 - gy, 16, ly, { shadow: true });
  if (lodge) {
    var roof = new THREE.CylinderGeometry(1, 1, 1, 3); roof.rotateZ(Math.PI / 2);
    K.mesh(roof, K.std('#f4f8fc', { roughness: 0.8 }), lp.x, lh + 13.5, lp.z, 34, 7, 11, ly, { force: true, shadow: true });
    var wl = K.glow('#ffcf7a'); [-10, -3, 4, 11].forEach(function (dx) { K.mesh(K.box(), wl, lp.x + Math.cos(ly) * dx + Math.sin(ly) * 8.1, lh + 5, lp.z - Math.sin(ly) * dx + Math.cos(ly) * 8.1, 3.2, 2.6, 0.3, ly, { force: true }); });
    var fl = ['#d22b3a', '#ffffff', '#2a5cc8', '#ffcf1a'];
    fl.forEach(function (c, k) { var q = K.at(li - 30 + k * 18, -(hw + 12)); if (K.mesh(K.cyl(6), K.std('#c8ccd4', { metalness: 0.6 }), q.x, lh + 5, q.z, 0.25, 12, 0.25, 0)) K.mesh(K.box(), K.std(c, { side: THREE.DoubleSide }), q.x, lh + 9.5, q.z, 0.1, 2, 3.2, ly, { force: true }); });
    K.mark('Summit lodge');
  }

  // slalom gates (red and blue poles with banners) and snowmen beside the slalom
  var pr = [], pb = [], ban = { r: [], b: [] };
  K.zoneEach('slalom', 16, function (i, f) { var s = (i / 16 | 0) % 2 ? 1 : -1, c = s > 0 ? 'r' : 'b', y0 = T.py[i];
    [hw + 6, hw + 10].forEach(function (d) { var p = K.at(i, s * d); (c === 'r' ? pr : pb).push([p.x, (gy + y0 + 3) / 2, p.z, 0.22, y0 + 3 - gy, 0.22, 0]); });
    var m = K.at(i, s * (hw + 8)); ban[c].push([m.x, y0 + 2.3, m.z, 4, 1.2, 0.08, K.heading(i) + Math.PI / 2]); });
  K.inst(K.cyl(6), red, pr); K.inst(K.cyl(6), blue, pb);
  K.inst(K.box(), K.std('#d22b3a', { side: THREE.DoubleSide }), ban.r); K.inst(K.box(), K.std('#2a5cc8', { side: THREE.DoubleSide }), ban.b);
  var b1 = [], b2 = [], b3 = [], noses = [], hats = [];
  K.zoneEach('slalom', 26, function (i) { var s = (i / 26 | 0) % 2 ? -1 : 1, p = K.at(i, s * (hw + 15)), y = Math.max(gy, T.py[i] - 1.5);
    b1.push([p.x, y + 1.6, p.z, 2.2, 2.0, 2.2, 0]); b2.push([p.x, y + 4.2, p.z, 1.6, 1.5, 1.6, 0]); b3.push([p.x, y + 6.1, p.z, 1.1, 1.1, 1.1, 0]);
    noses.push([p.x, y + 6.1, p.z, 0.25, 1.0, 0.25, K.heading(i)]); hats.push([p.x, y + 7.4, p.z, 0.8, 1.2, 0.8, 0]); });
  K.inst(K.sphere(12), snow, b1, { shadow: true }); K.inst(K.sphere(12), snow, b2); K.inst(K.sphere(12), snow, b3); K.inst(K.cone(6), carrot, noses); K.inst(K.cyl(10), coal, hats);
  K.mark('Slalom gates and snowmen');

  // the ski-jump: an in-run tower beside the jump, judges' box and a crowd on the out-run
  var jz = K.zone('ski-jump'), gap = jz[0]; for (var g = jz[0]; g < jz[1]; g++) if (T.flag[g] & 1) { gap = g; break; }
  var side = K.outside(gap), tp = K.at(gap - 40, side * (hw + 40)), ty = T.py[gap];
  var ramp = K.mesh(K.box(), K.std('#e9eef6', { roughness: 0.6 }), tp.x, ty + 18, tp.z, 8, 2, 70, K.heading(gap), { shadow: true, rx: -0.5 });
  if (ramp) {
    [-25, 0, 22].forEach(function (d, k) { var q = K.at(gap - 40 + d, side * (hw + 40)); K.mesh(K.box(), red, q.x, (gy + ty + 30 - k * 12) / 2, q.z, 2, ty + 30 - k * 12 - gy, 2, K.heading(gap), { force: true }); });
    var jb = K.at(gap + 30, side * (hw + 22)); K.mesh(K.box(), K.std('#f4f1ea'), jb.x, ty + 6, jb.z, 6, 5, 6, K.heading(gap), { shadow: true });
    K.mesh(K.box(), K.glow('#9fd8ff'), jb.x, ty + 6.5, jb.z, 6.2, 1.4, 6.2, K.heading(gap), { force: true });
    K.mark('Ski-jump tower');
  }
  var fans = { '#d22b3a': [], '#2a5cc8': [], '#ffcf1a': [], '#3ddc84': [] }, fk = Object.keys(fans);
  for (var d = 30; d < 160; d += 2.5) [-1, 1].forEach(function (s) { var k = gap + d, p = K.at(k, s * (hw + 9 + R() * 6)); fans[fk[(R() * 4) | 0]].push([p.x, T.py[K.wrap(k)] + 0.2, p.z, 0.7, 1.8, 0.7, 0]); });
  fk.forEach(function (c) { K.inst(K.cyl(6), K.std(c, { roughness: 0.7 }), fans[c]); });
  K.view({ i: gap - 60, lat: -side * 10, up: 6, look: gap + 30, lookUp: 0, fov: 66 });

  // the mogul field
  var mog = []; K.zoneEach('moguls', 7, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 10 + R() * 40)), r = 2.5 + R() * 2; mog.push([p.x, Math.max(gy, T.py[i] - 3) , p.z, r, r * 0.55, r, 0]); }); });
  K.inst(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), snow, mog, { shadow: true });
  K.mark('Mogul field');

  // the frozen lake inside the lake hairpin, with a skating rink and skaters
  var lz = K.zoneMid('frozen-lake'), lc = K.at(K.zone('frozen-lake')[0] + 2, 95);
  var ice = K.std('#bfe6ff', { roughness: 0.06, metalness: 0.25 });
  if (K.sheet(lc.x, lc.z, 80, 80, gy + 0.08, ice, K.heading(lz))) {
    var rinkTex = K.tex(256, 128, function (x, w, h) { x.fillStyle = '#eaf6ff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d22b3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.strokeStyle = '#2a5cc8'; x.beginPath(); x.moveTo(w * 0.3, 0); x.lineTo(w * 0.3, h); x.moveTo(w * 0.7, 0); x.lineTo(w * 0.7, h); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 22, 0, 7); x.stroke(); });
    K.sheet(lc.x, lc.z, 24, 48, gy + 0.12, K.std('#ffffff', { map: rinkTex, roughness: 0.15 }), K.heading(lz) + Math.PI / 2);
    var sk = []; for (var q = 0; q < 6; q++) { var m = new THREE.Mesh(K.cyl(6), K.std(['#d22b3a', '#2a5cc8', '#ffcf1a'][q % 3])); m.scale.set(0.5, 1.8, 0.5); m.userData.kit = true; m.userData.fx = true; K.world.add(m); sk.push(m); }
    K.anim(function (t) { sk.forEach(function (m, k) { var a = t * 0.5 + k * 1.05; m.position.set(lc.x + Math.cos(a) * 18, gy + 1.1, lc.z + Math.sin(a) * 9); }); });
    K.mark('Frozen lake and rink');
  }

  // the ice cave: a blue translucent tunnel with icicles and cold light
  var iceMat = K.std('#9fd8ff', { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.55, emissive: '#2a6fb0', emissiveIntensity: 0.35 });
  var cave = 0, roofMat = K.std('#cfeaff', { roughness: 0.2, emissive: '#3a7fc0', emissiveIntensity: 0.3 }), icl = [];
  K.zoneEach('ice-cave', 9, function (i) { var a = K.arch(i, iceMat, { thick: 3, pw: 4, depth: 9.5, pad: 1, lift: 1.5, lintelMat: roofMat }); if (!a) return; cave++;
    var top = a[2].position.y - 1.5; [-0.6, 0, 0.6].forEach(function (f) { var p = K.at(i, f * hw); icl.push([p.x, top - 1.6, p.z, 0.5, 2.6 + R() * 2, 0.5, 0]); }); });
  if (cave) {
    var down = new THREE.ConeGeometry(1, 1, 6); down.rotateX(Math.PI); K.inst(down, K.std('#e8f6ff', { roughness: 0.1, transparent: true, opacity: 0.85 }), icl, { force: true });
    K.zoneEach('ice-cave', 30, function (i) { var p = K.at(i, 0); K.sprite(p.x, K.maxRoadY(i, 14) + 9, p.z, 14, '#7fd0ff', { force: true, opacity: 0.4 }); });
    K.mark('Ice cave (' + cave + ' arches)');
    K.view({ i: K.zone('ice-cave')[0] - 30, lat: 0, up: 4, look: K.zoneMid('ice-cave'), lookUp: 2, fov: 66 });
  }

  // a working chairlift up the side of the switchbacks: pylons, cable and chairs that move
  var sz = K.zone('switchbacks'), a0 = K.at(sz[0], 0), a1 = K.at(sz[1], 0), cx = (a0.x + a1.x) / 2, cz = (a0.z + a1.z) / 2;
  var dx = a1.x - a0.x, dz = a1.z - a0.z, dl = Math.hypot(dx, dz) || 1, nx = -dz / dl, nz = dx / dl, line = null;
  [140, -140, 190, -190].some(function (off) {
    var p0 = { x: a0.x + nx * off, z: a0.z + nz * off }, p1 = { x: a1.x + nx * off, z: a1.z + nz * off }, ok = true, pts = [];
    for (var k = 0; k <= 6; k++) { var f = k / 6, x = p0.x + (p1.x - p0.x) * f, z = p0.z + (p1.z - p0.z) * f, y = gy + 12 + f * 40; if (!K.clearAt(x, z, 3, gy, y + 3)) { ok = false; break; } pts.push([x, y, z]); }
    if (ok) line = pts; return ok;
  });
  if (line) {
    var steel = K.std('#5a6372', { metalness: 0.6, roughness: 0.4 });
    line.forEach(function (p) { K.mesh(K.box(), steel, p[0], (gy + p[1]) / 2, p[2], 1.2, p[1] - gy, 1.2, 0, { force: true, shadow: true }); K.mesh(K.box(), steel, p[0], p[1], p[2], 7, 0.5, 0.5, Math.atan2(dx, dz) + Math.PI / 2, { force: true }); });
    var chairs = []; for (var c = 0; c < 18; c++) { var ch = new THREE.Mesh(K.box(), K.std(c % 2 ? '#d22b3a' : '#ffcf1a', { roughness: 0.5 })); ch.scale.set(2.4, 1.4, 1.2); ch.userData.kit = true; ch.userData.fx = true; K.world.add(ch); chairs.push(ch); }
    var L0 = line[0], L1 = line[line.length - 1];
    K.anim(function (t) { chairs.forEach(function (m, k) { var f = ((t * 0.03 + k / 18) % 1), back = k % 2, ff = back ? 1 - f : f, o = back ? -3 : 3;
      m.position.set(L0[0] + (L1[0] - L0[0]) * ff + Math.cos(Math.atan2(dz, dx) + Math.PI / 2) * o, L0[1] + (L1[1] - L0[1]) * ff - 2.2, L0[2] + (L1[2] - L0[2]) * ff + Math.sin(Math.atan2(dz, dx) + Math.PI / 2) * o); m.rotation.y = Math.atan2(dx, dz); }); });
    K.mark('Chairlift');
  }

  // log cabins with glowing windows and chimney smoke in the valley
  var cabins = [], cr = [], wins = [], smoke = [];
  K.scatter(K.n(14), hw + 40, 260, function (x, z) { var a = R() * 6; if (!K.clearAt(x, z, 9, gy, gy + 10)) return false; cabins.push([x, gy + 3, z, 9, 6, 7, a]); cr.push([x, gy + 7.5, z, 10, 3, 8.4, a]); wins.push([x, gy + 3, z, 9.2, 1.4, 2.2, a]); smoke.push([x, gy + 12, z]); });
  K.inst(K.box(), wood, cabins, { shadow: true }); K.inst(K.box(), snow, cr); K.inst(K.box(), K.glow('#ffc66a'), wins, { force: true });
  if (smoke.length) {
    var pts = K.points(K.n(160), function (k) { var s = smoke[k % smoke.length]; return [s[0], s[1] + R() * 30, s[2]]; }, '#e6e2ea', 6, { opacity: 0.45, round: true }), pa = pts.geometry.attributes.position;
    K.anim(function (t, dt) { for (var q = 0; q < pa.count; q++) { var s = smoke[q % smoke.length], y = pa.getY(q) + dt * 3; if (y > s[1] + 30) y = s[1]; pa.setY(q, y); pa.setX(q, s[0] + Math.sin(y * 0.2 + q) * 1.5); } pa.needsUpdate = true; });
    K.mark('Log cabins');
  }
  // boulders, and alpenglow peaks all round
  var rocks = []; K.scatter(K.n(60), hw + 12, 220, function (x, z) { var s = 2 + R() * 4; rocks.push([x, gy + s * 0.3, z, s, s * 0.7, s, R() * 6]); });
  K.inst(K.ico(0), rock, rocks);
  K.ring(K.cone(7), K.std('#e9d2dc', { flatShading: true }), K.n(30), 700, 1200, 200, 380, 160, 280);
  K.ring(K.cone(6), K.std('#7d8aa6', { flatShading: true }), K.n(20), 600, 900, 120, 220, 140, 220);
  K.mark('Alpenglow peaks');
};
