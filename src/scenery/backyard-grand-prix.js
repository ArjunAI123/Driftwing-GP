/* Backyard Grand Prix scenery: toy-sized racing through a giant back garden. The start runs under a
   picnic table, a garden hose snakes beside the slalom, the jump flies over a paddling pool, the spiral
   winds round a trampoline with a bouncing ball, a barbecue smokes inside the hairpin, a sandbox holds a
   bucket and spade, a sprinkler sprays over the last jump, and giant flowers, grass, toys and a wooden
   fence fill the garden. */
APEX_THEMES.backyard = {
  top: '#3f9ae8', hor: '#d8f0ff', bot: '#5fae3a', sun: [0.45, 0.6, 0.3], sunCol: '#fff4d8', sunI: 2.9,
  hemiSky: '#e4f4ff', hemiGround: '#4f8f2f', hemiI: 0.95, ground: '#5fb03a', groundB: '#4f9a30', fog: [500, 2600], fogCol: '#d8ecff', exp: 1.05,
  road: '#4a4a52', line: '#ffffff', curbA: '#e8322b', curbB: '#ffffff', wall: '#f4f1ea', stripe: '#3a8fe8', concrete: '#c9b89a',
  scenery: 'none', noMountains: true, mountain: '#7fbf5a', clouds: 0.45, cloudCol: '#ffffff'
};
APEX_SCENERY['backyard-grand-prix'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var TOY = ['#e8322b', '#ffd21a', '#3a8fe8', '#3ddc84', '#ff7ab8', '#ff8a1a'];
  K.gantry(30, 'DRIFTWING GP', { bg: '#3a8fe8', fg: '#ffd21a' });
  K.brand(4, { bg: '#e8322b', fg: '#ffffff' });

  // the picnic table: legs either side of the start straight, a checked cloth over the top
  var sz = K.zone('start'), ti = K.wrap(sz[0] + 70), cloth = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(232,50,43,0.85)'; for (var k = 0; k < 8; k++) { x.fillRect(k * 16, 0, 8, h); x.fillRect(0, k * 16, w, 8); } }, [6, 3]);
  var table = K.arch(ti, K.std('#a8743f', { roughness: 0.8 }), { thick: 2, pw: 3, depth: 60, pad: 3, lift: 6, lintelMat: K.std('#ffffff', { map: cloth, roughness: 0.9 }) });
  if (table) {
    var top = table[2].position.y, tz = K.at(ti, 0);
    [-1, 1].forEach(function (sd) { var p = K.at(ti, sd * (hw + 30)); K.mesh(K.box(), K.std('#a8743f'), p.x, gy + top * 0.3, p.z, 12, 2, 58, K.heading(ti)); });
    var plate = K.mesh(K.cyl(24), K.std('#ffffff', { roughness: 0.3 }), tz.x, top + 1.5, tz.z, 9, 0.6, 9, 0, { force: true });
    if (plate) { K.mesh(K.sphere(12), K.std('#d8962e'), tz.x, top + 3, tz.z, 4, 2, 4, 0, { force: true }); K.mesh(K.cyl(12), K.std('#e8322b', { roughness: 0.4 }), tz.x + 14, top + 5, tz.z + 8, 3, 8, 3, 0, { force: true }); }
    K.mark('Picnic table');
  }

  // the garden hose snaking beside the slalom, coiled on a reel at the end
  var hz = K.zone('hose'), hp = [];
  for (var i = hz[0] - 30; i <= hz[1] + 20; i += 6) { var s = K.outside(hz[0]), lat = s * (hw + 13 + Math.sin(i * 0.05) * 2), p = K.at(i, lat); hp.push(new THREE.Vector3(p.x, gy + 1.4, p.z)); }
  var hoseM = K.std('#3ddc84', { roughness: 0.45 }), curve = new THREE.CatmullRomCurve3(hp);
  for (var hs = 0; hs < hp.length - 1; hs++) {
    var pts = []; for (var u = 0; u <= 4; u++) pts.push(curve.getPoint((hs + u / 4) / (hp.length - 1)));
    var piece = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 1.3, 10), hoseM);
    piece.castShadow = true; piece.userData.kit = true; K.world.add(piece);
  }
  var last = hp[hp.length - 1], reel = K.mesh(K.cyl(20), K.std('#3a8fe8'), last.x, gy + 9, last.z, 9, 4, 9, 0, { rz: Math.PI / 2, shadow: true });
  if (reel) K.mesh(K.torus(0.35), K.std('#3ddc84', { roughness: 0.45 }), last.x, gy + 9, last.z, 7, 7, 7, 0, { force: true, rz: 0 });
  K.mark('Garden hose');

  // the paddling pool under the jump
  var pz0 = K.zone('pool'), gj = -1, ge = -1;
  for (var j = pz0[0]; j < pz0[1]; j++) if (T.flag[j] & 1) { if (gj < 0) gj = j; ge = j; }
  if (gj > 0) {
    var pm = K.at((gj + ge) / 2, 0), pr = 21, rim = [], water = new THREE.MeshStandardMaterial({ color: K.col('#5fd0ff'), roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 });
    for (var a = 0; a < 36; a++) { var an = a / 36 * Math.PI * 2; rim.push([pm.x + Math.cos(an) * pr, gy + 1.2, pm.z + Math.sin(an) * pr, 2.2, 2.4, 3.6, -an]); }
    K.inst(K.cyl(10), K.std('#3a8fe8', { roughness: 0.4 }), rim);
    var wt = K.scroll(K.tex(128, 128, function (x, w, h) { x.fillStyle = '#5fd0ff'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 3; for (var k = 0; k < 14; k++) { x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 20, 0, 3); x.stroke(); } }, [4, 4]), 0.02, 0.01);
    water.map = wt;
    var wm = new THREE.Mesh(new THREE.CircleGeometry(pr - 1.5, 40), water); wm.rotation.x = -Math.PI / 2; wm.position.set(pm.x, gy + 0.6, pm.z); wm.userData.kit = true; K.world.add(wm);
    var duck = new THREE.Group(); duck.userData.kit = true; duck.userData.fx = true; K.world.add(duck);
    var db = new THREE.Mesh(K.sphere(16), K.std('#ffd21a', { roughness: 0.4 })); db.scale.set(4, 3, 5); duck.add(db);
    var dh = new THREE.Mesh(K.sphere(14), K.std('#ffd21a', { roughness: 0.4 })); dh.scale.setScalar(2.4); dh.position.set(0, 3.6, 2.6); duck.add(dh);
    var bk = new THREE.Mesh(K.cone(8), K.std('#ff8a1a')); bk.scale.set(0.9, 2, 0.9); bk.rotation.x = Math.PI / 2; bk.position.set(0, 3.4, 5); duck.add(bk);
    K.anim(function (t) { duck.position.set(pm.x + Math.cos(t * 0.3) * 16, gy + 2 + Math.sin(t * 2) * 0.3, pm.z + Math.sin(t * 0.3) * 16); duck.rotation.y = -t * 0.3; });
    K.mark('Paddling pool');
  }

  // the trampoline inside the spiral, with a giant beach ball bouncing on it
  var tc = K.centroid('trampoline'), tr = 30, tramH = 8;
  if (K.mesh(K.cyl(32), K.std('#1a1a22', { roughness: 0.9 }), tc.x, gy + tramH, tc.z, tr, 0.5, tr, 0, { shadow: true })) {
    K.mesh(K.torus(0.12), K.std('#3a8fe8', { roughness: 0.5 }), tc.x, gy + tramH + 0.3, tc.z, tr + 1, tr + 1, tr + 1, 0, { force: true, rx: Math.PI / 2 });
    var legs = []; for (var l = 0; l < 8; l++) { var la = l / 8 * Math.PI * 2; legs.push([tc.x + Math.cos(la) * tr, gy + tramH / 2, tc.z + Math.sin(la) * tr, 0.7, tramH, 0.7, 0]); }
    K.inst(K.cyl(8), K.std('#c8c8d0', { metalness: 0.7, roughness: 0.3 }), legs, { force: true });
    var ballTex = K.tex(256, 128, function (x, w, h) { for (var k = 0; k < 6; k++) { x.fillStyle = ['#e8322b', '#ffffff', '#ffd21a', '#ffffff', '#3a8fe8', '#ffffff'][k]; x.fillRect(k * w / 6, 0, w / 6 + 1, h); } });
    var ball = new THREE.Mesh(K.sphere(28), K.std('#ffffff', { map: ballTex, roughness: 0.35 })); ball.scale.setScalar(9); ball.position.set(tc.x, gy + tramH + 9, tc.z); ball.castShadow = true; ball.userData.kit = true; K.world.add(ball);
    K.anim(function (t) { var b = Math.abs(Math.sin(t * 1.4)); ball.position.set(tc.x, gy + tramH + 9 + b * 34, tc.z); ball.rotation.y = t * 0.8; ball.scale.set(9 * (1 + (1 - b) * 0.12), 9 * (1 - (1 - b) * 0.12), 9 * (1 + (1 - b) * 0.12)); });
    K.mark('Trampoline');
  }
  K.view({ i: K.zone('trampoline')[0] - 20, lat: 0, up: 5, look: K.zoneMid('trampoline'), lookUp: 10, fov: 70 });

  // the slide: a ladder tower at the top of the drop, rails along the descent
  var slz = K.zone('slide'), st = K.at(slz[0] + 6, K.outside(slz[0]) * (hw + 14));
  if (K.mesh(K.box(), K.std('#ffd21a', { roughness: 0.5 }), st.x, gy + (T.py[slz[0]] - gy) / 2 + 4, st.z, 10, T.py[slz[0]] - gy + 8, 10, K.heading(slz[0]), { shadow: true })) {
    K.mesh(K.cone(4), K.std('#e8322b'), st.x, T.py[slz[0]] + 14, st.z, 9, 8, 9, K.heading(slz[0]) + Math.PI / 4, { force: true });
    K.mark('Slide tower');
  }

  // the barbecue inside the hairpin, smoking
  var bz = K.zone('barbecue'), hm = bz[0] + 126 + 60 + 66, a1 = K.at(hm - 66, 0), a2 = K.at(hm + 66, 0), bq = { x: (a1.x + a2.x) / 2, z: (a1.z + a2.z) / 2 };
  if (K.mesh(K.sphere(24), K.std('#1a1a1a', { roughness: 0.4, metalness: 0.5 }), bq.x, gy + 16, bq.z, 11, 7, 11, 0, { shadow: true })) {
    var bl = []; for (var k3 = 0; k3 < 3; k3++) { var ba = k3 / 3 * Math.PI * 2; bl.push([bq.x + Math.cos(ba) * 8, gy + 7, bq.z + Math.sin(ba) * 8, 0.8, 14, 0.8, 0]); }
    K.inst(K.cyl(8), K.std('#2a2a2a'), bl, { force: true });
    K.mesh(K.cyl(24), K.std('#555', { metalness: 0.6 }), bq.x, gy + 17.5, bq.z, 10.5, 0.4, 10.5, 0, { force: true });
    [['#8a3a1a', -4], ['#c8302a', 0], ['#8a3a1a', 4]].forEach(function (s2) { K.mesh(K.cyl(10), K.std(s2[0], { roughness: 0.6 }), bq.x + s2[1], gy + 18.4, bq.z, 1.1, 7, 1.1, 0, { force: true, rx: Math.PI / 2 }); });
    K.sprite(bq.x, gy + 18, bq.z, 16, '#ff8a2b', { force: true, opacity: 0.7 });
    var smoke = K.points(K.n(120), function () { return [bq.x + (R() - 0.5) * 6, gy + 18 + R() * 50, bq.z + (R() - 0.5) * 6]; }, '#d8d8d8', 5, { round: true, opacity: 0.45 });
    var sp = smoke.geometry.attributes.position;
    K.anim(function (t, dt) { for (var q = 0; q < sp.count; q++) { var y = sp.getY(q) + dt * 5; if (y > gy + 70) y = gy + 18; sp.setY(q, y); sp.setX(q, sp.getX(q) + dt * 1.2); if (y === gy + 18) sp.setX(q, bq.x + (R() - 0.5) * 6); } sp.needsUpdate = true; });
    K.mark('Barbecue');
  }

  // the sandbox beside the long straight, with a bucket and spade
  var sbi = K.zoneMid('sandbox'), sbs = K.outside(sbi), sb = K.at(sbi, sbs * (hw + 40)), hd = K.heading(sbi);
  if (K.mesh(K.box(), K.std('#f0d890', { roughness: 1 }), sb.x, gy + 0.6, sb.z, 50, 1.2, 90, hd, { receive: true })) {
    [[0, 46, 54, 3], [0, -46, 54, 3], [26, 0, 3, 92], [-26, 0, 3, 92]].forEach(function (e) { var c = Math.cos(hd), s3 = Math.sin(hd); K.mesh(K.box(), K.std('#c8302a'), sb.x + e[0] * c + e[1] * s3, gy + 2, sb.z - e[0] * s3 + e[1] * c, e[2], 4, e[3], hd, { force: true }); });
    K.mesh(K.cyl(20, 1.25), K.std('#3a8fe8', { roughness: 0.4 }), sb.x, gy + 7, sb.z + 10, 6, 12, 6, 0, { force: true });
    K.mesh(K.box(), K.std('#ffd21a'), sb.x + 12, gy + 6, sb.z - 12, 1, 12, 1, 0, { force: true, rz: 0.4 });
    K.mesh(K.box(), K.std('#ffd21a'), sb.x + 14.6, gy + 1.5, sb.z - 12, 5, 0.6, 6, 0, { force: true, rz: 0.4 });
    var castles = []; for (var c2 = 0; c2 < 5; c2++) castles.push([sb.x + (R() - 0.5) * 30, gy + 3, sb.z + (R() - 0.5) * 60, 4, 5, 4, 0]);
    K.inst(K.cyl(6, 0.8), K.std('#e8c87a'), castles, { force: true });
    K.mark('Sandbox');
  }

  // the sprinkler beside the flowerbed jump, spraying water over the gap
  var fz = K.zone('flowerbed'), fj = -1;
  for (var j2 = fz[0]; j2 < fz[1]; j2++) if (T.flag[j2] & 1) { fj = j2; break; }
  if (fj > 0) {
    var spr = K.at(fj + 12, K.outside(fj) * (hw + 12));
    if (K.mesh(K.cyl(12), K.std('#ffd21a', { roughness: 0.4 }), spr.x, gy + 2, spr.z, 2.2, 4, 2.2, 0)) {
      var head = K.mesh(K.box(), K.std('#3a8fe8'), spr.x, gy + 4.5, spr.z, 1.2, 1.2, 8, 0, { force: true });
      var drops = K.points(K.n(260), function () { return [spr.x, gy + 5, spr.z]; }, '#bfeaff', 0.8, { round: true, opacity: 0.8 });
      var dp = drops.geometry.attributes.position, vel = []; for (var v = 0; v < dp.count; v++) vel.push([0, 0, 0, R() * 2]);
      K.anim(function (t, dt) {
        var sw = Math.sin(t * 0.9) * 1.2 + K.heading(fj) + Math.PI / 2 * -K.outside(fj); if (head) head.rotation.y = sw;
        for (var q = 0; q < dp.count; q++) {
          var w = vel[q]; w[3] -= dt;
          if (w[3] < 0) { var ang = sw + (R() - 0.5) * 0.25, spd = 14 + R() * 6; w[0] = Math.sin(ang) * spd; w[1] = 12 + R() * 4; w[2] = Math.cos(ang) * spd; w[3] = 2.2; dp.setXYZ(q, spr.x, gy + 5, spr.z); }
          w[1] -= 9.8 * dt; dp.setXYZ(q, dp.getX(q) + w[0] * dt, Math.max(gy, dp.getY(q) + w[1] * dt), dp.getZ(q) + w[2] * dt);
        }
        dp.needsUpdate = true;
      });
      K.mark('Sprinkler');
    }
  }

  // giant flowers: a stalk, a ring of petals and a centre that nods in the breeze
  var stalks = [], petals = TOY.map(function () { return []; }), centres = [];
  K.scatter(K.n(70), hw + 14, 200, function (x, z, k) {
    var h = 14 + R() * 18; if (!K.clearAt(x, z, 7, gy, gy + h + 3)) return false;
    stalks.push([x, gy + h / 2, z, 0.6, h, 0.6, 0]); centres.push([x, gy + h, z, 2.2, 1.2, 2.2, 0]);
    var c = k % TOY.length; for (var f = 0; f < 6; f++) { var a3 = f / 6 * Math.PI * 2; petals[c].push([x + Math.cos(a3) * 3.4, gy + h, z + Math.sin(a3) * 3.4, 2.6, 0.5, 1.6, -a3]); }
  });
  K.inst(K.cyl(6), K.std('#3f8f2a'), stalks, { force: true });
  petals.forEach(function (list, c) { K.inst(K.sphere(10), K.std(TOY[c], { roughness: 0.6 }), list, { force: true }); });
  K.inst(K.sphere(12), K.std('#f0b02a', { roughness: 0.7 }), centres, { force: true });
  K.mark('Giant flowers (' + stalks.length + ')');

  // giant grass blades, toy blocks and balls
  var blades = [];
  K.scatter(K.n(900), hw + 7, 260, function (x, z) { var h = 4 + R() * 9; blades.push([x, gy + h / 2, z, 0.5, h, 0.12 + R() * 0.2, R() * 6]); });
  var grass = K.inst(K.cone(3), K.std('#4fa82f', { roughness: 0.9 }), blades);
  if (grass) K.anim(function (t) { grass.rotation.z = Math.sin(t * 0.8) * 0.004; });
  var blocks = TOY.map(function () { return []; }), balls = [];
  K.scatter(K.n(40), hw + 16, 220, function (x, z, k) { var s4 = 5 + R() * 5; if (k % 3) blocks[k % TOY.length].push([x, gy + s4 / 2, z, s4, s4, s4, R() * 6]); else balls.push([x, gy + s4, z, s4, s4, s4, 0]); });
  blocks.forEach(function (list, c) { K.inst(K.box(), K.std(TOY[c], { roughness: 0.45 }), list, { shadow: true }); });
  K.inst(K.sphere(18), K.std('#e8322b', { roughness: 0.3 }), balls, { shadow: true });
  K.mark('Grass, toy blocks and balls');

  // the wooden fence round the garden, and the house beyond it
  var fence = [], fr = K.center.span + 260;
  for (var fp = 0; fp < 220; fp++) { var fa = fp / 220 * Math.PI * 2; fence.push([K.center.x + Math.cos(fa) * fr, gy + 14, K.center.z + Math.sin(fa) * fr, 9, 28, 1.5, -fa + Math.PI / 2]); }
  K.inst(K.box(), K.std('#b8865a', { roughness: 0.9 }), fence, { force: true, kind: 'far' });
  var hx = K.center.x + fr + 160, hz2 = K.center.z;
  K.mesh(K.box(), K.std('#f2e6d4'), hx, gy + 60, hz2, 160, 120, 300, 0, { force: true });
  K.mesh(K.cone(4), K.std('#a8402a'), hx, gy + 150, hz2, 130, 60, 230, Math.PI / 4, { force: true });
  var trees = []; for (var tk = 0; tk < 16; tk++) { var ta = tk / 16 * Math.PI * 2 + 0.2, tdist = fr + 80 + R() * 200; trees.push([K.center.x + Math.cos(ta) * tdist, gy + 70, K.center.z + Math.sin(ta) * tdist, 55, 70, 55, R() * 6]); }
  K.inst(K.ico(1), K.std('#3f8f2a', { flatShading: true }), trees, { force: true, kind: 'far' });

  // butterflies
  var flies = [];
  for (var b2 = 0; b2 < 14; b2++) {
    var g = new THREE.Group(), c5 = TOY[b2 % TOY.length];
    [-1, 1].forEach(function (sd) { var w2 = new THREE.Mesh(K.plane(), K.std(c5, { side: THREE.DoubleSide })); w2.scale.set(3, 2.4, 1); w2.position.x = sd * 1.5; w2.rotation.x = -Math.PI / 2; w2.userData.side = sd; g.add(w2); });
    g.userData.kit = true; g.userData.fx = true; K.world.add(g);
    flies.push({ g: g, x: K.center.x + (R() * 2 - 1) * K.center.span, z: K.center.z + (R() * 2 - 1) * K.center.span, ph: R() * 6 });
  }
  K.anim(function (t) { flies.forEach(function (f) { f.g.position.set(f.x + Math.sin(t * 0.3 + f.ph) * 40, gy + 22 + Math.sin(t * 1.3 + f.ph) * 6, f.z + Math.cos(t * 0.25 + f.ph) * 40); f.g.rotation.y = t * 0.3 + f.ph; f.g.children.forEach(function (w3) { w3.rotation.z = w3.userData.side * Math.sin(t * 12 + f.ph) * 0.8; }); }); });
};
