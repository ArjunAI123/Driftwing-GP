/* Arcade Overload scenery: racing inside a giant retro arcade game. A striped synthwave sun sets behind
   wireframe mountains over a pulsing neon grid. Spinning coins hang over the whole lap and colour-cycling
   rings arch over the road. The start runs through a coin slot under an INSERT COIN sign, the pinball
   table has bumpers, flippers and a bouncing steel ball, a giant joystick and buttons sit inside the loop,
   and the arcade row is lined with flickering cabinets, a claw machine and a live HI-SCORE board. A pixel
   city of lit towers with screens stands all around, block pieces tumble through the sky, original
   pixel-art icons float overhead and lasers sweep the night. */
APEX_THEMES.arcade = {
  top: '#05020f', hor: '#4a0c7a', bot: '#07030f', sun: [0.25, 0.5, 0.35], sunCol: '#b09cff', sunI: 0.7,
  hemiSky: '#7a4ad8', hemiGround: '#1a0a36', hemiI: 0.6, ground: '#0a0718', groundB: '#120a26', fog: [300, 2600], fogCol: '#1e0840', exp: 1.15,
  road: '#140f26', line: '#ffe14a', curbA: '#ff2bd6', curbB: '#25e6ff', wall: '#160f2c', stripe: '#ffe14a', concrete: '#221a3a',
  scenery: 'none', noMountains: true, mountain: '#140a26', neon: true, glowA: '#25e6ff', glowB: '#ff2bd6', stars: 0.8
};
APEX_SCENERY['arcade-overload'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw, C = K.center;
  var NEON = ['#25e6ff', '#ff2bd6', '#ffe14a', '#3dff7a', '#ff6a2b', '#9f6bff'];
  function add(o, fx) { o.userData.kit = true; if (fx) o.userData.fx = true; K.world.add(o); return o; }
  function basic(c, o2) { var p = { color: K.col(c), toneMapped: false }; for (var k in o2 || {}) p[k] = o2[k]; return new THREE.MeshBasicMaterial(p); }
  K.gantry(30, 'DRIFTWING GP', { bg: '#140f26', fg: '#ffe14a', lamp: '#25e6ff' });
  K.brand(5, { bg: '#140f26', fg: '#25e6ff' });

  /* ---- the world: pulsing grid floor, synthwave sun, wireframe mountains ---- */
  var gridTex = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#07040f'; x.fillRect(0, 0, w, h); x.shadowColor = '#c04aff'; x.shadowBlur = 8; x.strokeStyle = '#a03aff'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3); }, [200, 200]);
  var floorMat = basic('#ffffff', { map: gridTex });
  var floor = add(new THREE.Mesh(K.plane(), floorMat), true); floor.rotation.x = -Math.PI / 2; floor.position.set(C.x, gy + 0.15, C.z); floor.scale.set(5000, 5000, 1);
  K.anim(function (t) { var p = 0.75 + 0.25 * Math.sin(t * 1.5); floorMat.color.setRGB(p, p * 0.9, p); });
  var sunTex = K.tex(256, 256, function (x, w, h) {
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe14a'); g.addColorStop(0.5, '#ff6a2b'); g.addColorStop(1, '#ff2bd6');
    x.fillStyle = g; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 2, 0, 7); x.fill();
    x.globalCompositeOperation = 'destination-out'; for (var k = 0; k < 7; k++) { var y = h * 0.55 + k * k * 2.2 + k * 8; x.fillRect(0, y, w, 3 + k * 1.6); }
  });
  var sunDir = Math.atan2(-(T.pz[0] - C.z), -(T.px[0] - C.x)) + 0.3, sunR = C.span + 1500;
  var sun = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: sunTex, transparent: true, fog: false, depthWrite: false })), true);
  sun.position.set(C.x + Math.cos(sunDir) * sunR, gy + 260, C.z + Math.sin(sunDir) * sunR); sun.scale.set(900, 900, 1); sun.lookAt(C.x, gy + 260, C.z);
  K.sprite(sun.position.x, sun.position.y, sun.position.z, 1700, '#ff2bd6', { force: true, opacity: 0.35, fog: false });
  var wire = basic('#ff2bd6', { wireframe: true, fog: false }), solid = basic('#0a0418', { fog: false }), peaks = [];
  for (var mk = 0; mk < 34; mk++) {
    var ma = mk / 34 * Math.PI * 2 + R() * 0.1, mr = C.span + 1150 + R() * 200, mh = 120 + R() * 260, mw = 160 + R() * 160;
    peaks.push([C.x + Math.cos(ma) * mr, gy + mh / 2, C.z + Math.sin(ma) * mr, mw, mh, mw, R() * 6]);
  }
  K.inst(K.cone(4), solid, peaks, { force: true, kind: 'far' });
  K.inst(K.cone(4), wire, peaks.map(function (p) { return [p[0], p[1] + 0.5, p[2], p[3] * 1.01, p[4] * 1.01, p[5] * 1.01, p[6]]; }), { force: true, kind: 'far' });
  K.mark('Synthwave sun and grid');

  /* ---- spinning coins over the whole lap ---- */
  var coinTex = K.tex(64, 64, function (x, w, h) { x.fillStyle = '#ffcf1a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff2a0'; x.lineWidth = 5; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#c98a10'; x.font = '900 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', w / 2, h / 2 + 2); });
  var coinG = new THREE.CylinderGeometry(1, 1, 0.35, 20); coinG.rotateX(Math.PI / 2);
  var coins = [], coinMat = new THREE.MeshStandardMaterial({ color: K.col('#ffd21a'), metalness: 0.9, roughness: 0.25, emissive: K.col('#ff9a00'), emissiveIntensity: 0.45, map: coinTex });
  for (var ci = 12; ci < N; ci += 32) {
    var jump = false; for (var d = -14; d <= 50; d++) if (T.flag[K.wrap(ci + d)] & 9) jump = true;
    var cy = K.maxRoadY(ci, 12) + (jump ? 16 : 11), a0 = K.at(ci, 0), blocked = false;
    for (var dj = 0; dj < N; dj += 2) if (Math.abs(T.py[dj] - cy) < 6 && Math.hypot(T.px[dj] - a0.x, T.pz[dj] - a0.z) < hw + 12) { blocked = true; break; }
    if (blocked) continue;
    for (var cc = -1; cc <= 1; cc++) {
      var p0 = K.at(ci + cc * 5, 0), c = add(new THREE.Mesh(coinG, coinMat), true); c.scale.setScalar(2.2); c.position.set(p0.x, cy, p0.z); c.userData.y = cy; coins.push(c);
    }
  }
  K.anim(function (t) { coins.forEach(function (c, k) { c.rotation.y = t * 3 + k * 0.4; c.position.y = c.userData.y + Math.sin(t * 3 + k) * 0.6; }); });
  K.mark('Spinning coins (' + coins.length + ')');

  /* ---- colour-cycling rings over the road ---- */
  var ringMats = NEON.map(function (c) { return basic(c); }), rings = [];
  for (var ri = 60; ri < N; ri += 110) { var h = K.hoop(ri, ringMats[rings.length % NEON.length], { tube: 0.05, pad: 3 }); if (h) rings.push(h); }
  K.anim(function (t) { var f = Math.floor(t * 3); rings.forEach(function (r, k) { r.material = ringMats[(f + k) % NEON.length]; }); });
  K.mark('Neon rings (' + rings.length + ')');

  /* ---- the coin slot ---- */
  var slot = 0; K.zoneEach('coin-slot', 12, function (i, f) { if (K.arch(i, K.glow(f < 0.5 ? '#ffe14a' : '#ff6a2b'), { thick: 1.4, pw: 1.4, depth: 1.4, pad: 1 })) slot++; });
  var cz0 = K.zoneMid('coin-slot');
  K.gantry(K.zone('coin-slot')[0] - 6, 'INSERT COIN', { bg: '#140f26', fg: '#ffe14a', lamp: '#ff2bd6' });
  K.sign(cz0, 1, 'PRESS START', { bg: '#140f26', fg: '#3dff7a', w: 16 });
  K.sign(cz0 - 40, -1, 'PLAYER 1', { bg: '#140f26', fg: '#25e6ff', w: 16 });
  K.mark('Coin-slot tunnel (' + slot + ' frames)');

  /* ---- the pinball table ---- */
  var bump = 0, bumpers = [];
  K.zoneEach('pinball', 24, function (i) {
    [-1, 1].forEach(function (sd) {
      var p = K.at(i, sd * (hw + 14 + R() * 18)), c = NEON[(bump + (sd > 0 ? 1 : 0)) % NEON.length];
      var bh = 5 + (bump % 4) * 0.6, b = K.mesh(K.cyl(24), K.std('#ffffff', { emissive: c, emissiveIntensity: 1.1, roughness: 0.3 }), p.x, gy + bh / 2, p.z, 5, bh, 5, 0, { shadow: true });   // staggered heights, so neighbouring tops never flicker
      if (b) { bump++; b.userData.h = bh; bumpers.push(b); K.mesh(K.torus(0.2), K.glow(c), p.x, gy + bh + 0.4, p.z, 6.5, 6.5, 6.5, 0, { force: true, rx: Math.PI / 2 }); }
    });
  });
  K.anim(function (t) { bumpers.forEach(function (b, k) { var s = 1 + 0.1 * Math.max(0, Math.sin(t * 5 + k * 1.7)); b.scale.set(5 * s, b.userData.h, 5 * s); }); });
  // lane arrows lit on the floor either side of the zig-zag
  var arrowTex = K.tex(64, 128, function (x, w, h) { x.fillStyle = '#ffffff'; for (var k = 0; k < 3; k++) { x.beginPath(); x.moveTo(8, 40 + k * 34); x.lineTo(w / 2, 10 + k * 34); x.lineTo(w - 8, 40 + k * 34); x.lineTo(w - 8, 52 + k * 34); x.lineTo(w / 2, 22 + k * 34); x.lineTo(8, 52 + k * 34); x.fill(); } });
  var arrows = [];
  K.zoneEach('pinball', 30, function (i) { [-1, 1].forEach(function (sd) { var p = K.at(i, sd * (hw + 9)); if (T.py[i] - gy < 2) return; var m = add(new THREE.Mesh(K.plane(), basic(NEON[arrows.length % 3], { map: arrowTex, transparent: true, depthWrite: false })), true); m.rotation.order = 'YXZ'; m.rotation.y = K.heading(i) + Math.PI; m.rotation.x = -Math.PI / 2; m.position.set(p.x, gy + 0.3, p.z); m.scale.set(6, 12, 1); arrows.push(m); }); });
  K.anim(function (t) { arrows.forEach(function (a, k) { a.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 6 - k * 0.5)); }); });
  var gj = -1; for (var j = K.zone('pinball')[0]; j < K.zone('joystick')[0]; j++) if (T.flag[j] & 1) { gj = j; break; }
  if (gj > 0) {
    var flips = [];
    [-1, 1].forEach(function (sd) {
      var p = K.at(gj - 20, sd * (hw + 12)); if (!K.clearAt(p.x, p.z, 22, gy, gy + 4)) return;
      var g = add(new THREE.Group()); g.position.set(p.x, gy + 1.5, p.z); g.rotation.y = K.heading(gj) + Math.PI / 2 * sd;
      var arm = new THREE.Mesh(K.box(), K.std('#ffffff', { emissive: NEON[sd > 0 ? 1 : 0], emissiveIntensity: 0.9 })); arm.scale.set(3, 2.5, 20); arm.position.z = 10; g.add(arm);
      flips.push({ g: g, sd: sd, base: g.rotation.y });
    });
    K.anim(function (t) { flips.forEach(function (f) { f.g.rotation.y = f.base + f.sd * 0.5 * Math.max(0, Math.sin(t * 2.4)); }); });
    var bs = K.outside(gj - 60), bp = K.at(gj - 60, bs * (hw + 30));
    if (K.clearAt(bp.x, bp.z, 6, gy, gy + 44)) {
      var ball = add(new THREE.Mesh(K.sphere(24), K.std('#e8eef8', { metalness: 1, roughness: 0.1 }))); ball.scale.setScalar(5); ball.position.set(bp.x, gy + 5, bp.z);
      K.anim(function (t) { ball.position.y = gy + 5 + Math.abs(Math.sin(t * 2)) * 36; });
    }
    var jp = K.at(gj, 0); K.sprite(jp.x, jp.y + 18, jp.z, 22, '#ffe14a', { opacity: 0.5 });
  }
  K.mark('Pinball table (' + bump + ' bumpers)');

  /* ---- the giant joystick and buttons inside the loop ---- */
  var jc = K.centroid('joystick');
  if (K.mesh(K.box(), K.std('#1a1430', { roughness: 0.5, emissive: '#3a1a6a', emissiveIntensity: 0.3 }), jc.x, gy + 3, jc.z, 34, 6, 34, 0.3, { shadow: true })) {
    var stick = add(new THREE.Group()); stick.position.set(jc.x, gy + 6, jc.z);
    var shaft = new THREE.Mesh(K.cyl(16), K.std('#c8c8d8', { metalness: 0.8, roughness: 0.3 })); shaft.scale.set(2.2, 40, 2.2); shaft.position.y = 20; stick.add(shaft);
    var knob = new THREE.Mesh(K.sphere(24), K.std('#ff2b4a', { roughness: 0.25, emissive: '#ff2b4a', emissiveIntensity: 0.4 })); knob.scale.setScalar(9); knob.position.y = 44; stick.add(knob);
    K.anim(function (t) { stick.rotation.x = Math.sin(t * 0.9) * 0.25; stick.rotation.z = Math.cos(t * 0.7) * 0.25; });
    var btns = [];
    [[-24, 14, '#25e6ff'], [-12, 24, '#3dff7a'], [14, 24, '#ffe14a'], [24, 12, '#ff2bd6']].forEach(function (b) {
      var m = K.mesh(K.cyl(24), new THREE.MeshStandardMaterial({ color: K.col('#ffffff'), emissive: K.col(b[2]), emissiveIntensity: 1 }), jc.x + b[0], gy + 4, jc.z + b[1], 6, 4, 6, 0, { shadow: true });
      if (m) { btns.push(m); K.mesh(K.cyl(24), K.std('#1a1430'), jc.x + b[0], gy + 1, jc.z + b[1], 7.5, 2, 7.5, 0, { force: true }); }
    });
    K.anim(function (t) { btns.forEach(function (b, k) { var on = Math.floor(t * 2.5) % btns.length === k; b.position.y = gy + (on ? 3.2 : 4); b.material.emissiveIntensity = on ? 2 : 0.8; }); });
    K.mark('Giant joystick and buttons');
  }
  K.view({ i: K.zone('joystick')[0] - 20, lat: 0, up: 6, look: K.zoneMid('joystick'), lookUp: 20, fov: 70 });

  /* ---- the arcade row: cabinets with flickering screens ---- */
  var screenTex = [0, 1, 2, 3].map(function (s) {
    return K.tex(64, 64, function (x, w, h) { x.fillStyle = '#05020f'; x.fillRect(0, 0, w, h); for (var k = 0; k < 40; k++) { x.fillStyle = NEON[(k + s) % NEON.length]; x.fillRect((k * 13 + s * 7) % 60, (k * 23 + s * 11) % 56, 4, 4); } x.fillStyle = '#ffe14a'; x.fillRect(4, 56, 56, 4); });
  });
  var cabs = 0, screens = [], marquees = [];
  ['arcade-row', 'west'].forEach(function (zn) {
    K.zoneEach(zn, 20, function (i) {
      [-1, 1].forEach(function (sd) {
        var p = K.at(i, sd * (hw + 16)), yaw = K.heading(i) + (sd > 0 ? -Math.PI / 2 : Math.PI / 2), c = NEON[cabs % NEON.length];
        var body = K.mesh(K.box(), K.std('#1a1430', { roughness: 0.5, emissive: c, emissiveIntensity: 0.25 }), p.x, gy + 7, p.z, 8, 14, 6, yaw, { shadow: true });
        if (!body) return; cabs++;
        var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        var scr = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: screenTex[cabs % 4] }))); scr.position.set(p.x + fx * 3.05, gy + 9.5, p.z + fz * 3.05); scr.rotation.y = yaw + Math.PI; scr.scale.set(6, 5, 1); screens.push(scr);
        var mq = add(new THREE.Mesh(K.box(), K.glow(c))); mq.position.set(p.x + fx * 2.6, gy + 13.2, p.z + fz * 2.6); mq.rotation.y = yaw; mq.scale.set(7.6, 1.6, 1); marquees.push(mq);
        var panel = add(new THREE.Mesh(K.box(), K.std('#2a2048'))); panel.position.set(p.x + fx * 3.6, gy + 6.2, p.z + fz * 3.6); panel.rotation.y = yaw; panel.scale.set(7.6, 0.8, 2);
      });
    });
  });
  K.anim(function (t) { var f = Math.floor(t * 4); screens.forEach(function (s, k) { s.material.map = screenTex[(f + k) % 4]; }); marquees.forEach(function (m, k) { m.visible = (Math.floor(t * 2) + k) % 5 !== 0; }); });
  K.mark('Arcade cabinets (' + cabs + ')');

  /* ---- the claw machine beside the arcade row ---- */
  var cmI = K.zoneMid('arcade-row'), cmS = K.outside(cmI), cm = K.at(cmI, cmS * (hw + 48));
  if (!K.clearAt(cm.x, cm.z, 24, gy, gy + 60)) cm = K.at(cmI, -cmS * (hw + 48));
  if (K.clearAt(cm.x, cm.z, 24, gy, gy + 60)) {
    var frame = K.std('#ff2bd6', { emissive: '#ff2bd6', emissiveIntensity: 0.6, roughness: 0.4 });
    K.mesh(K.box(), frame, cm.x, gy + 6, cm.z, 30, 12, 30, 0, { force: true, shadow: true });
    K.mesh(K.box(), frame, cm.x, gy + 52, cm.z, 30, 4, 30, 0, { force: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { K.mesh(K.box(), frame, cm.x + q[0] * 14.5, gy + 31, cm.z + q[1] * 14.5, 1.2, 40, 1.2, 0, { force: true }); });
    var glass = new THREE.MeshStandardMaterial({ color: K.col('#bff6ff'), transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.4, depthWrite: false });
    K.mesh(K.box(), glass, cm.x, gy + 31, cm.z, 29, 38, 29, 0, { force: true });
    for (var pk = 0; pk < 26; pk++) K.mesh(K.sphere(12), K.std(NEON[pk % NEON.length], { roughness: 0.9 }), cm.x + (R() - 0.5) * 24, gy + 14 + R() * 4, cm.z + (R() - 0.5) * 24, 2.4, 2.4, 2.4, 0, { force: true });
    var claw = add(new THREE.Group()), steel = K.std('#c8c8d8', { metalness: 0.9, roughness: 0.2 }), cord = new THREE.Mesh(K.cyl(6), steel); cord.scale.set(0.25, 1, 0.25); claw.add(cord); claw.position.set(cm.x, gy + 49, cm.z);
    var hub = new THREE.Mesh(K.sphere(12), steel); hub.scale.setScalar(1.6); claw.add(hub);
    var fingers = [0, 1, 2].map(function (k) { var g = new THREE.Group(), f = new THREE.Mesh(K.box(), steel); f.scale.set(0.5, 4, 0.5); f.position.set(0, -2, 0); g.rotation.y = k * 2.09; var pivot = new THREE.Group(); pivot.position.z = 1.2; pivot.add(f); g.add(pivot); claw.add(g); return pivot; });
    K.anim(function (t) {
      var ph = (t * 0.25) % 1, x = Math.sin(t * 0.25 * 6.28) * 9, z = Math.cos(t * 0.17 * 6.28) * 9, drop = ph > 0.5 && ph < 0.8 ? Math.sin((ph - 0.5) / 0.3 * Math.PI) : 0, top = gy + 49, y = top - drop * 26;
      claw.position.set(cm.x + x, y, cm.z + z); cord.scale.y = top + 2 - y; cord.position.y = (top + 2 - y) / 2;
      fingers.forEach(function (f) { f.rotation.x = drop > 0.9 ? 0.05 : 0.5; });
    });
    K.sign(cmI + 30, cmS, 'PRIZE ZONE', { bg: '#140f26', fg: '#ff2bd6', w: 16 });
    K.mark('Claw machine');
  }

  /* ---- the HI-SCORE board ---- */
  var hsI = K.zoneMid('home'), hsS = K.outside(hsI), hs = K.at(hsI, hsS * (hw + 70));
  if (!K.clearAt(hs.x, hs.z, 36, gy, gy + 80)) hs = K.at(hsI, -hsS * (hw + 70));
  if (K.clearAt(hs.x, hs.z, 36, gy, gy + 80)) {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; var hx = cv.getContext('2d'), hTex = new THREE.CanvasTexture(cv);
    var draw = function (n) {
      hx.fillStyle = '#05020f'; hx.fillRect(0, 0, 512, 256); hx.strokeStyle = '#ff2bd6'; hx.lineWidth = 10; hx.strokeRect(5, 5, 502, 246);
      hx.font = '900 54px "Courier New", monospace'; hx.textAlign = 'center'; hx.fillStyle = '#25e6ff'; hx.fillText('HI-SCORE', 256, 82);
      hx.fillStyle = '#ffe14a'; hx.font = '900 76px "Courier New", monospace'; hx.fillText(('0000000' + n).slice(-7), 256, 170);
      hx.fillStyle = '#3dff7a'; hx.font = '700 30px "Courier New", monospace'; hx.fillText('DRIFTWING GP', 256, 224); hTex.needsUpdate = true;
    };
    draw(0);
    var yaw = Math.atan2(T.px[hsI] - hs.x, T.pz[hsI] - hs.z);
    K.mesh(K.box(), K.std('#1a1430'), hs.x, gy + 30, hs.z, 4, 60, 4, yaw, { force: true });
    var board = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: hTex, side: THREE.DoubleSide }))); board.position.set(hs.x, gy + 62, hs.z); board.rotation.y = yaw; board.scale.set(64, 32, 1);
    var score = 0, lastT = 0;
    K.anim(function (t) { if (t - lastT > 0.12) { lastT = t; score = (score + 1250 + Math.floor(Math.random() * 900)) % 9999999; draw(score); } });
    K.mark('HI-SCORE board');
  }

  /* ---- the pixel city: lit towers, some with big screens ---- */
  var winTex = [0, 1, 2].map(function (s) {
    return K.tex(64, 64, function (x, w, h) { x.fillStyle = '#000000'; x.fillRect(0, 0, w, h); for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) { var on = ((a * 7 + b * 13 + s * 5) % 9) / 9; x.fillStyle = on > 0.45 ? '#ffffff' : on > 0.25 ? '#555555' : '#111111'; x.fillRect(a * 16 + 4, b * 16 + 4, 8, 8); } });
  });
  var CLS = [[14, 42], [16, 70], [18, 98], [20, 126]], groups = {}, caps = [], towers = 0, tall = [];
  CLS.forEach(function (cl, k) { var tx = winTex[k % 3].clone(); tx.needsUpdate = true; tx.repeat.set(cl[0] / 5, cl[1] / 5); cl.tex = tx; });
  K.scatter(K.n(170), hw + 34, 320, function (x, z) {
    var k = Math.floor(R() * 4), cl = CLS[k], c = Math.floor(R() * NEON.length), ry = Math.floor(R() * 4) * Math.PI / 2;
    if (!K.clearAt(x, z, cl[0] * 0.75, gy, gy + cl[1] + 2)) return false;
    var key = k + '_' + c; (groups[key] = groups[key] || []).push([x, gy + cl[1] / 2, z, cl[0], cl[1], cl[0], ry]);
    caps.push([x, gy + cl[1] + 0.6, z, cl[0] + 1, 1.2, cl[0] + 1, ry]); towers++;
    if (k >= 2) tall.push({ x: x, z: z, w: cl[0], h: cl[1] });
  });
  Object.keys(groups).forEach(function (key) {
    var k = +key.split('_')[0], c = NEON[+key.split('_')[1]];
    K.inst(K.box(), new THREE.MeshStandardMaterial({ color: K.col('#140c26'), roughness: 0.6, emissive: K.col(c), emissiveMap: CLS[k].tex, emissiveIntensity: 0.9 }), groups[key], { force: true });
  });
  var capInst = K.inst(K.box(), basic('#ffffff'), caps, { force: true });
  if (capInst) { var cc0 = new THREE.Color(); for (var q = 0; q < capInst.count; q++) capInst.setColorAt(q, cc0.set(NEON[q % NEON.length])); capInst.instanceColor.needsUpdate = true; }
  var bigScreens = [];
  tall.slice(0, 10).forEach(function (tw, k) {
    var face = Math.atan2(C.x - tw.x, C.z - tw.z), snap = Math.round(face / (Math.PI / 2)) * Math.PI / 2, off = tw.w / 2 + 0.3;
    var m = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: screenTex[k % 4] }))); m.position.set(tw.x + Math.sin(snap) * off, gy + tw.h * 0.72, tw.z + Math.cos(snap) * off); m.rotation.y = snap; m.scale.set(tw.w * 0.9, tw.w * 0.7, 1); bigScreens.push(m);
  });
  K.anim(function (t) { var f = Math.floor(t * 3); bigScreens.forEach(function (s, k) { s.material.map = screenTex[(f + k) % 4]; }); });
  K.mark('Pixel city (' + towers + ' towers)');

  /* ---- block pieces tumbling through the sky ---- */
  var SHAPES = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 0], [2, 0]]];
  var pieces = [], skyTop = T.maxY + 240;
  for (var pi = 0; pi < 14; pi++) {
    var g = add(new THREE.Group(), true), mat = K.std('#111111', { emissive: NEON[pi % NEON.length], emissiveIntensity: 1.1, roughness: 0.4 });
    SHAPES[pi % SHAPES.length].forEach(function (cl) { var b = new THREE.Mesh(K.box(), mat); b.scale.setScalar(5.6); b.position.set(cl[0] * 6 - 6, cl[1] * 6, 0); g.add(b); });
    var ang = pi / 14 * Math.PI * 2, rad = C.span * 0.5 + R() * C.span * 0.8;
    g.position.set(C.x + Math.cos(ang) * rad, skyTop, C.z + Math.sin(ang) * rad);
    pieces.push({ g: g, x: C.x + Math.cos(ang) * rad, z: C.z + Math.sin(ang) * rad, ph: R(), sp: 0.03 + R() * 0.03, rot: Math.floor(R() * 4) });
  }
  K.anim(function (t) { pieces.forEach(function (p) { var f = (t * p.sp + p.ph) % 1; p.g.position.set(p.x, skyTop - f * 160, p.z); p.g.rotation.z = Math.floor(t * 0.8 + p.rot) * Math.PI / 2; p.g.rotation.y = p.ph * 6; }); });
  K.mark('Falling block pieces');

  /* ---- original pixel-art icons floating overhead: heart, star, bolt, smiley, rocket, crown ---- */
  var ARTS = [
    ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '.XX.XX.', 'X.....X'],
    ['...XXX', '..XXX.', '.XXXX.', 'XXXXX.', '..XX..', '.XX...', 'XX....'],
    ['.XXXXX.', 'XX.X.XX', 'XXXXXXX', 'X.XXX.X', 'XX...XX', '.XXXXX.'],
    ['...X...', '..XXX..', '..X.X..', '..XXX..', '.XXXXX.', 'XX.X.XX', '..X.X..'],
    ['X..X..X', 'XX.X.XX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.']
  ];
  var floats = [];
  ARTS.forEach(function (art, a) {
    var cells = []; art.forEach(function (row, r) { for (var q2 = 0; q2 < row.length; q2++) if (row[q2] === 'X') cells.push([q2 - row.length / 2, art.length - r]); });
    for (var n = 0; n < 2; n++) {
      var g = add(new THREE.Group(), true), mat = K.std('#000000', { emissive: NEON[(a + n * 2) % NEON.length], emissiveIntensity: 1.4 });
      cells.forEach(function (cl) { var m = new THREE.Mesh(K.box(), mat); m.position.set(cl[0] * 3, cl[1] * 3, 0); m.scale.setScalar(2.9); g.add(m); });
      var ang = (a * 2 + n) / 12 * Math.PI * 2, r0 = C.span * (0.45 + R() * 0.55), y0 = T.maxY + 45 + R() * 50;
      g.position.set(C.x + Math.cos(ang) * r0, y0, C.z + Math.sin(ang) * r0); floats.push({ g: g, y: y0, ph: R() * 6 });
    }
  });
  K.anim(function (t) { floats.forEach(function (f) { f.g.position.y = f.y + Math.sin(t * 1.2 + f.ph) * 6; f.g.rotation.y = t * 0.4 + f.ph; }); });
  K.mark('Floating pixel icons');

  /* ---- sweeping lasers and drifting neon motes ---- */
  var lasers = [];
  for (var lz = 0; lz < 10; lz++) {
    var la = lz / 10 * Math.PI * 2, lr = C.span + 120;
    while (K.distToRoad(C.x + Math.cos(la) * lr, C.z + Math.sin(la) * lr) < 70) lr += 30;
    var beamG = new THREE.CylinderGeometry(0.3, 1.4, 700, 8, 1, true); beamG.translate(0, 350, 0);
    var beam = add(new THREE.Mesh(beamG, basic(NEON[lz % NEON.length], { transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), true);
    beam.position.set(C.x + Math.cos(la) * lr, gy, C.z + Math.sin(la) * lr); lasers.push({ m: beam, ph: lz * 0.7 });
  }
  K.anim(function (t) { lasers.forEach(function (l) { l.m.rotation.z = Math.sin(t * 0.5 + l.ph) * 0.4; l.m.rotation.x = Math.cos(t * 0.37 + l.ph) * 0.3; }); });
  var motes = K.points(K.n(600), function () { return [C.x + (R() * 2 - 1) * (C.span + 150), gy + 10 + R() * 140, C.z + (R() * 2 - 1) * (C.span + 150)]; }, '#ff2bd6', 1.5, { additive: true, round: true });
  K.anim(function (t) { motes.rotation.y = t * 0.01; });
};
