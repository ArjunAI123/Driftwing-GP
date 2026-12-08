/* Overclock scenery: inside a giant gaming PC lying on its side. The motherboard is the floor (black PCB, gold
   traces, chips and capacitors), the graphics card is a roof over the tunnel with its three fans spinning overhead,
   RGB memory sticks tower over the slalom, the CPU cooler's pump glows in the middle of the spiral with its tubes
   rising to the radiator, braided cables run under the jump, intake fans line the side wall, the front glass
   carries a live stats screen, and VRM heatsinks stand along the home straight. All under a tempered-glass lid. */
APEX_THEMES.pc = {
  top: '#060a1a', hor: '#14245a', bot: '#04060f', sun: [0.35, 0.8, 0.3], sunCol: '#cfe0ff', sunI: 1.7,
  hemiSky: '#8fb0ff', hemiGround: '#1a2a5a', hemiI: 1.15, ground: '#0a0f1a', groundB: '#0c1222', fog: [500, 3000], fogCol: '#0c1a40', exp: 1.3,
  road: '#1a1f2b', line: '#3fb6ff', curbA: '#2f9bff', curbB: '#e8eef8', wall: '#151a26', stripe: '#2f9bff', concrete: '#1a2030',
  scenery: 'none', noMountains: true, neon: true, glowA: '#3fb6ff', glowB: '#9f6bff', night: true
};
APEX_SCENERY['overclock'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw, C = K.center;
  function add(o, fx) { o.userData.kit = true; if (fx) o.userData.fx = true; K.world.add(o); return o; }
  function basic(c, o2) { var p = { color: K.col(c), toneMapped: false }; for (var k in o2 || {}) p[k] = o2[k]; return new THREE.MeshBasicMaterial(p); }
  var metal = K.std('#3a4252', { metalness: 0.7, roughness: 0.35 }), black = K.std('#1a1e28', { roughness: 0.5, metalness: 0.3 });
  var silver = K.std('#b8bec8', { metalness: 1, roughness: 0.25 }), gold = K.std('#d9a640', { metalness: 1, roughness: 0.3 });
  K.gantry(30, 'OVERCLOCK', { bg: '#0b0d14', fg: '#3fb6ff', lamp: '#9fd8ff' });
  K.brand(4, { bg: '#0b0d14', fg: '#3fb6ff' });

  // the Apex "A" badge, drawn into a canvas (used on the pump, the chipset and the screen)
  function drawA(x, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s / 64, s / 64); x.translate(-32, -32);
    x.save(); x.transform(1, 0, -0.25, 1, 0, 0); x.fillStyle = '#ffffff'; x.fillRect(10, 20, 14, 3.4); x.fillStyle = '#3fb6ff'; x.fillRect(6, 28, 16, 3.4); x.restore();
    x.fillStyle = '#3fb6ff'; x.beginPath(); x.moveTo(31, 8); x.lineTo(45, 8); x.lineTo(56, 50); x.lineTo(44.5, 50); x.lineTo(42.4, 42); x.lineTo(30.6, 42); x.lineTo(26.4, 50); x.lineTo(15, 50); x.closePath();
    x.moveTo(33.6, 33.5); x.lineTo(40.2, 33.5); x.lineTo(38.2, 20.5); x.closePath(); x.fill('evenodd'); x.restore();
  }

  /* ---- the motherboard floor: black PCB with gold traces and pads ---- */
  var pcb = K.tex(512, 512, function (x, w, h) {
    x.fillStyle = '#0d141c'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(232,180,80,0.8)'; x.lineWidth = 2.5; x.lineCap = 'round';
    for (var k = 0; k < 70; k++) { var px = Math.floor(Math.random() * 16) * 32 + 16, py = Math.floor(Math.random() * 16) * 32 + 16; x.beginPath(); x.moveTo(px, py);
      for (var s = 0; s < 4; s++) { if (Math.random() < 0.5) px += (Math.random() < 0.5 ? -1 : 1) * 32 * (1 + Math.floor(Math.random() * 3)); else py += (Math.random() < 0.5 ? -1 : 1) * 32 * (1 + Math.floor(Math.random() * 3)); x.lineTo(px, py); }
      x.stroke(); x.fillStyle = '#d9a640'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.05)'; for (var t = 0; t < 400; t++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }, [70, 70]);
  var floor = add(new THREE.Mesh(K.plane(), new THREE.MeshStandardMaterial({ map: pcb, roughness: 0.55, metalness: 0.3, emissive: K.col('#ffffff'), emissiveMap: pcb, emissiveIntensity: 0.55 })), true);
  floor.rotation.x = -Math.PI / 2; floor.position.set(C.x, gy + 0.12, C.z); floor.scale.set(C.span * 2 + 900, C.span * 2 + 900, 1); floor.receiveShadow = true;
  // chips, capacitors and SMD parts scattered over the board
  var chips = [], caps = [], capTops = [], smd = [];
  K.scatter(K.n(140), hw + 14, 260, function (x, z, k) {
    var r = R();
    if (r < 0.3) { var s = 10 + R() * 18; if (!K.clearAt(x, z, s, gy, gy + 3)) return false; chips.push([x, gy + 1.2, z, s, 2.4, s, Math.floor(R() * 4) * Math.PI / 2]); }
    else if (r < 0.75) { var cr = 2.5 + R() * 2.5, ch = 6 + R() * 8; if (!K.clearAt(x, z, cr + 1, gy, gy + ch + 1)) return false; caps.push([x, gy + ch / 2, z, cr, ch, cr, 0]); capTops.push([x, gy + ch + 0.05, z, cr * 0.9, 0.2, cr * 0.9, 0]); }
    else { if (!K.clearAt(x, z, 4, gy, gy + 2)) return false; smd.push([x, gy + 0.6, z, 4 + R() * 3, 1.2, 2 + R() * 2, R() * 6]); }
  });
  K.inst(K.box(), K.std('#2a2f3a', { roughness: 0.35, metalness: 0.5 }), chips, { force: true, shadow: true });
  K.inst(K.cyl(14), K.std('#3a3f52', { roughness: 0.35, metalness: 0.7 }), caps, { force: true, shadow: true });
  K.inst(K.cyl(14), silver, capTops, { force: true });
  K.inst(K.box(), K.std('#2a2418', { roughness: 0.5 }), smd, { force: true });
  K.mark('Motherboard floor');

  /* ---- the case: dark steel walls, a glass lid, RGB strips along every edge ---- */
  var b = T.bounds, m = 170, x0 = b[0] - m, x1 = b[1] + m, z0 = b[2] - m, z1 = b[3] + m, H = Math.max(T.maxY + 260, 320), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  var grill = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#2a3142'; x.fillRect(0, 0, w, h); x.fillStyle = '#06080e'; for (var gx = 0; gx < 8; gx++) for (var g2 = 0; g2 < 8; g2++) x.fillRect(gx * 16 + 3, g2 * 16 + 3, 10, 10); }, [40, 14]);
  var wallM = new THREE.MeshStandardMaterial({ map: grill, metalness: 0.5, roughness: 0.5, color: K.col('#8a9ab8'), emissive: K.col('#0e2a6a'), emissiveIntensity: 0.6 });
  [[cx, z0, x1 - x0, 0], [cx, z1, x1 - x0, 0], [x0, cz, z1 - z0, Math.PI / 2], [x1, cz, z1 - z0, Math.PI / 2]].forEach(function (w) {
    K.mesh(K.box(), wallM, w[0], gy + H / 2, w[1], w[2], H, 8, w[3], { force: true, kind: 'far' });
  });
  var lid = add(new THREE.Mesh(K.plane(), new THREE.MeshStandardMaterial({ color: K.col('#9fc4ff'), transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.9, side: THREE.DoubleSide, depthWrite: false })), true);
  lid.rotation.x = Math.PI / 2; lid.position.set(cx, gy + H, cz); lid.scale.set(x1 - x0, z1 - z0, 1);
  var strips = [], stripMats = [];
  [[cx, gy + H, z0, x1 - x0, 0], [cx, gy + H, z1, x1 - x0, 0], [x0, gy + H, cz, z1 - z0, Math.PI / 2], [x1, gy + H, cz, z1 - z0, Math.PI / 2],
   [cx, gy + 3, z0 + 6, x1 - x0, 0], [cx, gy + 3, z1 - 6, x1 - x0, 0], [x0 + 6, gy + 3, cz, z1 - z0, Math.PI / 2], [x1 - 6, gy + 3, cz, z1 - z0, Math.PI / 2]].forEach(function (s, k) {
    var mt = basic('#3fb6ff'); stripMats.push(mt); var st = add(new THREE.Mesh(K.box(), mt), true); st.position.set(s[0], s[1], s[2]); st.rotation.y = s[4]; st.scale.set(s[3], 3, 3); strips.push(st);
  });
  K.anim(function (t) { stripMats.forEach(function (mt, k) { mt.color.setHSL((t * 0.05 + k * 0.08) % 1, 1, 0.55); }); });
  K.mark('Case and RGB strips');

  /* ---- spinning fan (blades + glowing ring), axis along local y ---- */
  var bladeG = new THREE.BoxGeometry(1, 0.06, 0.32); bladeG.translate(0.55, 0, 0);
  var bladeM = new THREE.MeshStandardMaterial({ color: K.col('#141925'), roughness: 0.55, metalness: 0.2 });   // dark smoked blades
  function fan(r, ringCol) {
    var g = new THREE.Group(), rot = new THREE.Group(); g.add(rot);
    var frame = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.06, 8, 48), K.std('#0e1016', { roughness: 0.5 })); frame.rotation.x = Math.PI / 2; g.add(frame);
    var back = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), K.std('#0a0d14', { roughness: 0.6, side: THREE.DoubleSide })); back.rotation.x = -Math.PI / 2; back.position.y = 0.12; g.add(back);   // the housing behind the blades
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.04, 6, 48), basic(ringCol || '#3fb6ff')); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (var k = 0; k < 9; k++) { var bl = new THREE.Mesh(bladeG, bladeM); bl.rotation.order = 'YXZ'; bl.rotation.y = k / 9 * Math.PI * 2; bl.rotation.x = 0.35; rot.add(bl); }
    var hub = new THREE.Mesh(K.cyl(20), basic(ringCol || '#3fb6ff')); hub.scale.set(0.22, 0.14, 0.22); rot.add(hub);
    g.scale.setScalar(r); g.userData.rot = rot; return g;
  }
  var fans = [];
  K.anim(function (t, dt) { fans.forEach(function (f, k) { f.userData.rot.rotation.y += dt * (7 + (k % 3)); }); });

  /* ---- the graphics card: a roof over the tunnel, three fans spinning overhead ---- */
  var gz = K.zone('gpu-tunnel'), gm = K.zoneMid('gpu-tunnel'), gl = (gz[1] - gz[0]) + 60, gh = K.heading(gm), gTop = K.maxRoadY(gm, gl / 2 + 10);
  var side = K.outside(gm), gc = K.at(gm, side * 30), gBot = gTop + 13, gThick = 34, gWide = 2 * hw + 100;
  var shroud = K.mesh(K.box(), K.std('#2c313e', { metalness: 0.7, roughness: 0.3 }), gc.x, gBot + gThick / 2, gc.z, gWide, gThick, gl, gh, { shadow: true });
  if (shroud) {
    K.mesh(K.box(), K.std('#2a2e38', { metalness: 0.9, roughness: 0.25 }), gc.x, gBot + gThick + 1, gc.z, gWide - 6, 2, gl - 6, gh, { force: true });   // backplate
    var tx = Math.sin(gh), tz = Math.cos(gh);
    [-1, 0, 1].forEach(function (k) {
      var f = add(fan(Math.min(gWide * 0.3, gl / 7), k ? '#3fb6ff' : '#9f6bff'), true); f.position.set(gc.x + tx * k * gl / 3.1, gBot - 0.6, gc.z + tz * k * gl / 3.1); fans.push(f);
    });
    // glowing accent bar and the card's name along its side, facing the road
    var nameTex = K.tex(1024, 128, function (x, w, h) { x.fillStyle = '#0b0d12'; x.fillRect(0, 0, w, h); x.font = '900 italic 92px "Saira Condensed", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText('APEX', 30, 66); x.fillStyle = '#3fb6ff'; x.fillText('9090 OC', 260, 66); x.fillStyle = '#3fb6ff'; x.fillRect(0, h - 10, w, 10); });
    [-1, 1].forEach(function (fs2) {   // the name on both long sides of the card, each readable from outside
      var e = K.at(gm, side * 30 + fs2 * (gWide / 2 + 0.6)), nm = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: nameTex })));
      nm.position.set(e.x, gBot + gThick / 2, e.z); nm.rotation.y = gh - Math.PI / 2 * fs2; nm.scale.set(gl * 0.6, gl * 0.075, 1);
    });
    // the PCIe slot it plugs into, and its bracket
    var slotP = K.at(gm, side * (hw + 70)); K.mesh(K.box(), K.std('#0b0d12', { roughness: 0.5 }), slotP.x, gy + 6, slotP.z, 10, 12, gl, gh, {});
    K.mark('Graphics card tunnel');
  }

  /* ---- RGB memory sticks standing over the slalom ---- */
  var rz = K.zone('ram-slalom'), rLen = (rz[1] - rz[0] + N) % N, sticks = 0, rgbMats = [];
  for (var s = 0; s < 6; s++) {
    var ri = K.wrap(rz[0] + (s + 0.5) * rLen / 6);
    [1, -1].forEach(function (sd) {
      if (sticks >= 8) return;
      for (var off = 20; off <= 60; off += 10) {
        var p = K.at(ri, sd * (hw + off)), h2 = K.heading(ri), rgb = basic('#ff2bd6'), body;
        body = K.mesh(K.box(), K.std('#b9c0cc', { metalness: 0.9, roughness: 0.25 }), p.x, gy + 42, p.z, 8, 84, 110, h2, { shadow: true });
        if (!body) continue;
        K.mesh(K.box(), K.std('#1a1e28', { roughness: 0.4, metalness: 0.6 }), p.x, gy + 38, p.z, 8.6, 30, 100, h2, { force: true });
        var top = add(new THREE.Mesh(K.box(), rgb)); top.position.set(p.x, gy + 87, p.z); top.rotation.y = h2; top.scale.set(7, 6, 104); rgbMats.push(rgb); sticks++; break;
      }
    });
  }
  K.anim(function (t) { rgbMats.forEach(function (mt, k) { mt.color.setHSL((t * 0.18 + k * 0.13) % 1, 1, 0.55); }); });
  K.mark('RGB memory (' + sticks + ' sticks)');

  /* ---- the CPU cooler in the middle of the spiral: pump, glowing ring, tubes to the radiator ---- */
  var cc = K.centroid('cpu-spiral');
  if (K.mesh(K.cyl(40), K.std('#5a6478', { metalness: 0.35, roughness: 0.3 }), cc.x, gy + 14, cc.z, 26, 28, 26, 0, { shadow: true })) {
    K.mesh(K.box(), K.std('#2a2e38', { metalness: 0.9, roughness: 0.3 }), cc.x, gy + 1.5, cc.z, 44, 3, 44, 0, {});   // socket plate
    var capTex = K.tex(256, 256, function (x, w, h) { x.fillStyle = '#05070b'; x.fillRect(0, 0, w, h); drawA(x, 128, 128, 170); });
    var cap = add(new THREE.Mesh(new THREE.CircleGeometry(1, 48), basic('#ffffff', { map: capTex }))); cap.rotation.x = -Math.PI / 2; cap.position.set(cc.x, gy + 28.1, cc.z); cap.scale.setScalar(22);
    var ringM = basic('#3fb6ff'), ring1 = add(new THREE.Mesh(new THREE.TorusGeometry(24, 1.6, 10, 64), ringM)); ring1.rotation.x = Math.PI / 2; ring1.position.set(cc.x, gy + 28.2, cc.z);
    K.sprite(cc.x, gy + 30, cc.z, 44, '#3fb6ff', { opacity: 0.45 });
    [8, 16].forEach(function (yy) { var bnd = add(new THREE.Mesh(new THREE.TorusGeometry(26.2, 0.7, 6, 64), ringM)); bnd.rotation.x = Math.PI / 2; bnd.position.set(cc.x, gy + yy, cc.z); });   // glowing bands round the pump body
    K.anim(function (t) { ringM.color.setHSL((0.55 + t * 0.06) % 1, 1, 0.55); cap.rotation.z = t * 0.4; });
    [-1, 1].forEach(function (sd) {
      var tube = add(new THREE.Mesh(K.cyl(16), K.std('#2a3040', { roughness: 0.6 }))); tube.position.set(cc.x + sd * 12, gy + 28 + (H - 40) / 2, cc.z); tube.scale.set(5, H - 40, 5);
    });
    // radiator up on the glass lid with three fans blowing down
    var rad = K.mesh(K.box(), K.std('#2c313e', { metalness: 0.7, roughness: 0.35 }), cc.x, gy + H - 18, cc.z, 90, 22, 260, 0, { force: true });
    if (rad) [-1, 0, 1].forEach(function (k) { var f = add(fan(40, '#3fb6ff'), true); f.position.set(cc.x, gy + H - 30, cc.z + k * 86); fans.push(f); });
    K.mark('CPU cooler and radiator');
  }
  K.view({ i: K.zone('cpu-spiral')[0] - 30, lat: 0, up: 8, look: K.zoneMid('cpu-spiral'), lookUp: 10, fov: 72 });

  /* ---- braided cables under the jump ---- */
  var cj = K.zone('cable-jump'), jg = -1; for (var j = cj[0]; j < cj[1]; j++) if (T.flag[j] & 1) { jg = j; break; }
  if (jg > 0) {
    var jp = K.at(jg + 17, 0), jh = K.heading(jg) + Math.PI / 2, cable = 0;
    ['#2f9bff', '#0e1016', '#9f6bff', '#0e1016', '#2f9bff', '#0e1016'].forEach(function (c, k) {
      var o = (k - 2.5) * 6.5, m2 = K.mesh(K.cyl(12), K.std(c, { roughness: 0.75 }), jp.x + Math.sin(K.heading(jg)) * o, gy + 3.2, jp.z + Math.cos(K.heading(jg)) * o, 3, 90, 3, jh, { rz: Math.PI / 2 });
      if (m2) cable++;
    });
    K.mark('Cable bundle (' + cable + ')');
  }

  /* ---- intake fans on the side wall ---- */
  var fw = K.zone('fan-wall'), fwN = 0;
  for (var q = 0; q < 4; q++) {
    var fi = K.wrap(fw[0] + 40 + q * 120); if (fi > fw[1] && fw[1] > fw[0]) break;
    var fs = K.outside(fi), fp = K.at(fi, fs * (hw + 72));
    if (!K.clearAt(fp.x, fp.z, 10, gy, gy + 110)) continue;
    var f = add(fan(52, q % 2 ? '#9f6bff' : '#3fb6ff'), true); f.position.set(fp.x, gy + 58, fp.z); f.rotation.order = 'YXZ'; f.rotation.y = K.heading(fi) + Math.PI / 2; f.rotation.x = Math.PI / 2; fans.push(f); fwN++;
    K.mesh(K.box(), K.std('#0c0f16', { metalness: 0.6 }), fp.x + Math.sin(K.heading(fi) + Math.PI / 2) * fs * 6, gy + 58, fp.z + Math.cos(K.heading(fi) + Math.PI / 2) * fs * 6, 4, 118, 118, K.heading(fi), {});
    K.sprite(fp.x + Math.sin(K.heading(fi) + Math.PI / 2) * fs * 10, gy + 58, fp.z + Math.cos(K.heading(fi) + Math.PI / 2) * fs * 10, 90, '#3fb6ff', { opacity: 0.18 });
  }
  K.mark('Intake fan wall (' + fwN + ')');

  /* ---- the front glass with its live stats screen ---- */
  var sz = K.zone('screen'), sm = K.zoneMid('screen'), ss = K.outside(sm), sp = K.at(sm, ss * (hw + 45)), sLen = Math.min(420, ((sz[1] - sz[0] + N) % N) * 0.9);
  if (K.clearAt(sp.x, sp.z, 12, gy, gy + 130)) {
    var cvs = document.createElement('canvas'); cvs.width = 1024; cvs.height = 256; var cx2 = cvs.getContext('2d'), stTex = new THREE.CanvasTexture(cvs); stTex.encoding = THREE.sRGBEncoding;
    var fps = 240, temp = 54, clockT = 0;
    function card(x, y, w, h, title) { cx2.fillStyle = 'rgba(18,40,110,0.85)'; cx2.fillRect(x, y, w, h); cx2.fillStyle = '#9fd8ff'; cx2.font = '700 16px Arial'; cx2.fillText(title, x + 12, y + 24); }
    function paint(t) {
      var g = cx2.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#061030'); g.addColorStop(1, '#0a2a6a'); cx2.fillStyle = g; cx2.fillRect(0, 0, 1024, 256);
      for (var k = 0; k < 6; k++) { cx2.strokeStyle = 'rgba(63,182,255,' + (0.15 + 0.1 * Math.sin(t + k)) + ')'; cx2.lineWidth = 3; cx2.beginPath(); for (var xx = 0; xx <= 1024; xx += 16) cx2.lineTo(xx, 200 + Math.sin(xx * 0.01 + t * 1.5 + k) * 18 + k * 6); cx2.stroke(); }
      card(20, 20, 220, 150, 'CPU  ·  APEX CORE'); cx2.fillStyle = '#ffffff'; cx2.font = '900 54px Arial'; cx2.fillText((4.8 + 0.3 * Math.sin(t)).toFixed(1) + ' GHz', 34, 100); cx2.fillStyle = '#3fb6ff'; cx2.fillRect(34, 128, 180 * (0.6 + 0.35 * Math.abs(Math.sin(t * 0.7))), 14);
      card(260, 20, 220, 150, 'GPU  ·  APEX 9090'); cx2.fillStyle = '#ffffff'; cx2.font = '900 54px Arial'; cx2.fillText(Math.round(temp) + '°C', 274, 100); cx2.fillStyle = '#9f6bff'; cx2.fillRect(274, 128, 180 * (temp - 30) / 60, 14);
      card(500, 20, 220, 150, 'FPS'); cx2.fillStyle = '#3dff7a'; cx2.font = '900 64px Arial'; cx2.fillText(Math.round(fps), 514, 110);
      card(740, 20, 264, 150, 'DRIFTWING GP'); cx2.save(); drawA(cx2, 872, 100, 90); cx2.restore();
    }
    paint(0);
    var scr = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: stTex, side: THREE.DoubleSide }))), sh2 = K.heading(sm);
    scr.position.set(sp.x, gy + 66, sp.z); scr.rotation.y = sh2 + (ss > 0 ? -Math.PI / 2 : Math.PI / 2); scr.scale.set(sLen, sLen / 4, 1);
    K.mesh(K.box(), black, sp.x + Math.sin(sh2 + Math.PI / 2) * ss * 2, gy + 66, sp.z + Math.cos(sh2 + Math.PI / 2) * ss * 2, sLen + 8, sLen / 4 + 8, 2, sh2 + Math.PI / 2, { force: true });
    K.anim(function (t) { if (t - clockT < 0.25) return; clockT = t; fps = 230 + Math.random() * 30; temp += (Math.random() - 0.5) * 2; temp = Math.max(48, Math.min(72, temp)); paint(t); stTex.needsUpdate = true; });
    K.mark('Stats screen');
  }

  /* ---- VRM heatsinks: rows of fins along the home stretch ---- */
  var fins = [];
  K.zoneEach('heatsink', 5, function (i) {
    [-1, 1].forEach(function (sd) { var p = K.at(i, sd * (hw + 18)); fins.push([p.x, gy + 15, p.z, 1.4, 30, 22, K.heading(i) + Math.PI / 2]); });
  });
  K.inst(K.box(), K.std('#8a93a6', { metalness: 0.9, roughness: 0.3 }), fins, { shadow: true });
  K.mark('VRM heatsinks');

  /* ---- chipset cover with the glowing badge, and the board's name printed on the PCB ---- */
  var hm = K.zoneMid('home'), hs = K.outside(hm), hp = K.at(hm, hs * (hw + 70));
  if (K.mesh(K.box(), K.std('#15171e', { metalness: 0.7, roughness: 0.3 }), hp.x, gy + 5, hp.z, 70, 10, 70, K.heading(hm), { shadow: true })) {
    var bt = K.tex(256, 256, function (x, w, h) { x.fillStyle = '#05070b'; x.fillRect(0, 0, w, h); x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fillStyle = '#0a1a3a'; x.fill(); drawA(x, 128, 128, 170); });
    var badge = add(new THREE.Mesh(new THREE.CircleGeometry(1, 48), basic('#ffffff', { map: bt }))); badge.rotation.x = -Math.PI / 2; badge.position.set(hp.x, gy + 10.1, hp.z); badge.scale.setScalar(28);
    K.sprite(hp.x, gy + 14, hp.z, 80, '#3fb6ff', { force: true, opacity: 0.3 });
  }
  var nameT = K.tex(1024, 128, function (x, w, h) { x.clearRect(0, 0, w, h); x.font = '900 italic 96px "Saira Condensed", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(232,238,248,0.85)'; x.fillText('DRIFTWING GP  Z990  OVERCLOCK', 20, 66); });
  var pi = K.zoneMid('pcie'), ps = K.outside(pi), pp = K.at(pi, ps * (hw + 60)), print = add(new THREE.Mesh(K.plane(), basic('#ffffff', { map: nameT, transparent: true, depthWrite: false })), true);
  print.rotation.order = 'YXZ'; print.rotation.y = K.heading(pi) + Math.PI / 2 * ps; print.rotation.x = -Math.PI / 2; print.position.set(pp.x, gy + 0.3, pp.z); print.scale.set(220, 27, 1);
  K.mark('Chipset badge');

  // dust caught in the light
  var dust = K.points(K.n(700), function () { return [C.x + (R() * 2 - 1) * (C.span + 120), gy + R() * (H - 10), C.z + (R() * 2 - 1) * (C.span + 120)]; }, '#9fd8ff', 0.9, { round: true, opacity: 0.5, additive: true });
  K.anim(function (t) { dust.rotation.y = t * 0.004; });
};
