/* Gus Loop scenery: a junk-food world under a floppy pizza dome. A tunnel of giant doughnuts to drive
   through, the crown road riding on stacked burgers, a checked tablecloth with sauce puddles, fries
   lining the road, and giant spinning, bouncing fried chicken, pizza, doughnuts, ice cream, burgers,
   fries, sodas and hot dogs everywhere. */
APEX_THEMES.diner = {
  top: '#3fa8ff', hor: '#ffe4f2', bot: '#6fbf4f', sun: [0.4, 0.62, 0.35], sunCol: '#fff4dc', sunI: 2.8,
  hemiSky: '#ffe8f4', hemiGround: '#5f9f45', hemiI: 0.95, ground: '#7fcf5a', groundB: '#6cbf4a', fog: [500, 2400], fogCol: '#ffd9a8', exp: 1.05,
  road: '#3a3a44', line: '#ffffff', curbA: '#e8322b', curbB: '#ffd21a', wall: '#ffffff', stripe: '#ff6fae', concrete: '#f2c9a0',
  scenery: 'none', mountain: '#9fd27a', clouds: 0.55, cloudCol: '#fff0f8'
};
APEX_SCENERY['gus-loop'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  K.gantry(30, 'GUS LOOP', { bg: '#ff6fae', fg: '#ffffff' });
  K.brand(3);
  [0.3, 0.62, 0.88].forEach(function (f, k) { K.sign(Math.round(N * f), k % 2 ? 1 : -1, 'GUS LOOP', { bg: '#ffd21a', fg: '#e8322b', w: 16 }); });

  // ---- foods (each built at the origin of a group, then placed if the spot is clear) ----
  function M(c, o) { return K.std(c, o || { roughness: 0.6 }); }
  function geo(k, make) { return K['_' + k] || (K['_' + k] = make()); }
  var crustTex = K.tex(256, 256, function (x, w, h) { x.fillStyle = '#d8962e'; x.fillRect(0, 0, w, h); for (var i = 0; i < 2200; i++) { var l = Math.random(); x.fillStyle = l < 0.45 ? '#f0b85a' : l < 0.8 ? '#c47a1e' : '#9a5612'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 0, 7); x.fill(); } }, [3, 2]);
  var FOODS = {
    chicken: function (g, s) {
      var prof = [[0, -2.05], [0.5, -1.97], [0.82, -1.7], [0.97, -1.2], [1.0, -0.65], [0.93, -0.1], [0.75, 0.45], [0.55, 0.95], [0.42, 1.35], [0.37, 1.7], [0.41, 1.95], [0.36, 2.12], [0, 2.18]];
      var leg = geo('leg', function () { var l = new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 24); l.rotateZ(-Math.PI / 2.6); return l; });
      var m = new THREE.Mesh(leg, K.std('#ffffff', { map: crustTex, bumpMap: crustTex, bumpScale: 0.05, roughness: 0.85 })); m.scale.setScalar(s); m.position.y = s * 1.4; g.add(m);
      var b = new THREE.Mesh(K.sphere(12), M('#f1e6cc')); b.scale.setScalar(s * 0.28); b.position.set(s * 2.0, s * 2.4, 0); g.add(b);
      return s * 2.4;
    },
    pizza: function (g, s) {
      var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-1, 2.6); sh.quadraticCurveTo(0, 2.95, 1, 2.6); sh.closePath();
      var slice = new THREE.Mesh(geo('slice', function () { var e = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: false }); e.rotateX(-Math.PI / 2); return e; }), M('#ffcc4a')); slice.scale.setScalar(s); slice.position.y = 0.3 * s; g.add(slice);
      var crust = new THREE.Mesh(K.cyl(10), M('#c98a44')); crust.scale.set(s * 0.22, s * 2.05, s * 0.22); crust.rotation.z = Math.PI / 2; crust.position.set(0, 0.42 * s, -2.75 * s); g.add(crust);
      for (var i = 0; i < 6; i++) { var pp = new THREE.Mesh(K.cyl(14), M('#c8302a')); pp.scale.set(s * 0.22, s * 0.05, s * 0.22); pp.position.set((R() - 0.5) * s * 0.9, 0.5 * s, -(0.6 + R() * 1.7) * s); g.add(pp); }
      return s;
    },
    donut: function (g, s) {
      var d = new THREE.Mesh(K.torus(0.42), M('#d8a05a')); d.scale.setScalar(s); d.rotation.x = Math.PI / 2; d.position.y = 0.45 * s; g.add(d);
      var icing = new THREE.Mesh(geo('icing', function () { return new THREE.TorusGeometry(1, 0.43, 10, 40, Math.PI * 2); }), M(['#ff7ab8', '#7a4a2a', '#9fe0ff'][Math.floor(R() * 3)], { roughness: 0.3 })); icing.scale.set(s, s, s * 0.6); icing.rotation.x = Math.PI / 2; icing.position.y = 0.62 * s; g.add(icing);
      var cols = ['#ffffff', '#ffd21a', '#3aa6ff', '#3ddc84', '#e8322b'];
      for (var i = 0; i < 26; i++) { var a = R() * 6.283, r = s * (0.75 + R() * 0.5), sp = new THREE.Mesh(K.box(), M(cols[i % 5])); sp.scale.set(s * 0.05, s * 0.05, s * 0.18); sp.position.set(Math.cos(a) * r, (0.9 + (i % 5) * 0.012) * s, Math.sin(a) * r); sp.rotation.y = R() * 3; g.add(sp); }
      return s * 0.9;
    },
    icecream: function (g, s) {
      var cone = new THREE.Mesh(K.cone(16), M('#d9a05b', { roughness: 0.9 })); cone.scale.set(s * 0.7, s * 2.4, s * 0.7); cone.rotation.x = Math.PI; cone.position.y = s * 1.2; g.add(cone);
      ['#fff4e0', '#ff9ac8', '#7a4a2a'].forEach(function (c, k) { var sc = new THREE.Mesh(K.sphere(16), M(c, { roughness: 0.5 })); sc.scale.setScalar(s * (0.78 - k * 0.1)); sc.position.y = s * (2.5 + k * 0.95); g.add(sc); });
      var ch = new THREE.Mesh(K.sphere(12), M('#e8102a', { roughness: 0.2 })); ch.scale.setScalar(s * 0.22); ch.position.y = s * 4.75; g.add(ch);
      return s * 5;
    },
    burger: function (g, s) {
      [['#d9a05b', 0.35, 1.0, 0.2], ['#3ddc84', 0.08, 1.08, 0.48], ['#5a2e1a', 0.32, 1.02, 0.66], ['#ffcc33', 0.07, 1.1, 0.86], ['#5a2e1a', 0.3, 1.0, 1.04], ['#d9a05b', 0.45, 1.0, 1.42]].forEach(function (l, k) {
        var m = new THREE.Mesh(k === 5 ? geo('bunTop', function () { return new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); }) : K.cyl(20), M(l[0])); m.scale.set(s * l[2], k === 5 ? s * 0.6 : s * l[1], s * l[2]); m.position.y = s * l[3]; g.add(m);
      });
      return s * 2;
    },
    fries: function (g, s) {
      var box = new THREE.Mesh(K.cyl(4, 1.25), M('#e8322b')); box.scale.set(s * 0.8, s * 1.4, s * 0.55); box.rotation.y = Math.PI / 4; box.position.y = s * 0.7; g.add(box);
      for (var i = 0; i < 16; i++) { var f = new THREE.Mesh(K.box(), M('#ffd84a')); f.scale.set(s * 0.12, s * (1.3 + R() * 0.6), s * 0.12); f.position.set((R() - 0.5) * s * 0.9, s * 1.7, (R() - 0.5) * s * 0.5); f.rotation.z = (R() - 0.5) * 0.4; g.add(f); }
      return s * 2.5;
    },
    soda: function (g, s) {
      var cup = new THREE.Mesh(K.cyl(18, 1.2), M(['#e8322b', '#3aa6ff', '#ff7ab8'][Math.floor(R() * 3)])); cup.scale.set(s * 0.75, s * 2.6, s * 0.75); cup.position.y = s * 1.3; g.add(cup);
      var lid = new THREE.Mesh(K.cyl(18), M('#ffffff')); lid.scale.set(s * 0.93, s * 0.12, s * 0.93); lid.position.y = s * 2.66; g.add(lid);
      var straw = new THREE.Mesh(K.cyl(8), M('#ffffff')); straw.scale.set(s * 0.08, s * 1.4, s * 0.08); straw.position.set(s * 0.2, s * 3.3, 0); straw.rotation.z = -0.2; g.add(straw);
      return s * 4;
    },
    hotdog: function (g, s) {
      [-1, 1].forEach(function (e) { var b = new THREE.Mesh(K.sphere(14), M('#d9a05b')); b.scale.set(s * 2, s * 0.45, s * 0.5); b.position.set(0, s * 0.45, e * s * 0.42); g.add(b); });
      var dog = new THREE.Mesh(K.cyl(14), M('#b3412b')); dog.scale.set(s * 0.32, s * 4.2, s * 0.32); dog.rotation.z = Math.PI / 2; dog.position.y = s * 0.85; g.add(dog);
      for (var i = 0; i < 8; i++) { var m2 = new THREE.Mesh(K.box(), M('#ffd21a')); m2.scale.set(s * 0.4, s * 0.06, s * 0.07); m2.position.set(-1.6 * s + i * 0.45 * s, s * 1.2, (i % 2 ? 1 : -1) * s * 0.08); m2.rotation.y = i % 2 ? 0.7 : -0.7; g.add(m2); }
      return s * 1.3;
    }
  };
  var kinds = Object.keys(FOODS), placed = { }, bouncers = [];
  function food(kind, x, z, s, ry) {
    var g = new THREE.Group(), top = FOODS[kind](g, s), r = s * (kind === 'hotdog' ? 2.2 : kind === 'chicken' ? 2.6 : kind === 'pizza' ? 1.8 : 1.3);
    if (!K.clearAt(x, z, r, gy, gy + top)) { K.rejected++; return false; }
    g.position.set(x, gy, z); g.rotation.y = ry; g.traverse(function (m) { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.userData.kit = true; K.world.add(g);
    placed[kind] = (placed[kind] || 0) + 1; g.userData.fx = true; bouncers.push({ g: g, y: gy, ph: R() * 6.283, sp: (R() < 0.5 ? -1 : 1) * (0.25 + R() * 0.5), amp: Math.min(3, s * 0.25) }); return true;
  }
  var target = K.n(90), made = 0, tries = 0;
  while (made < target && tries++ < target * 12) {
    var x = K.center.x + (R() * 2 - 1) * (K.center.span + 220), z = K.center.z + (R() * 2 - 1) * (K.center.span + 220), d = K.distToRoad(x, z);
    if (d < hw + 14) continue;
    var s = d < 60 ? 5 + R() * 4 : 9 + R() * 9;
    if (food(kinds[made % kinds.length], x, z, s, R() * 6.283)) made++;
  }
  K.mark('Junk-food feast (' + Object.keys(placed).map(function (k) { return placed[k] + ' ' + k; }).join(', ') + ')');

  // the nose: a giant sundae in the middle of the face
  var head = { x: 0, z: 80 - 345 };
  food('icecream', head.x, head.z + 70, 14, 0) && K.mark('Sundae nose');

  // a tunnel of giant doughnuts: the road runs through their holes all the way round
  var dough = K.std('#d8a05a', { roughness: 0.6 }), glazes = [K.std('#ff7ab8', { roughness: 0.3 }), K.std('#7a4a2a', { roughness: 0.3 }), K.std('#9fe0ff', { roughness: 0.3 }), K.std('#fff4e0', { roughness: 0.3 })];
  var sprCols = ['#ffffff', '#ffd21a', '#3aa6ff', '#3ddc84', '#e8322b'].map(function (c) { return K.std(c); }), hoops = 0, dn = [];
  for (var hi = 60; hi < N - 40; hi += 140) {
    if (T.flag[hi] & 1) continue;
    var h = K.hoop(hi, dough, { tube: 0.32, pad: 8 }); if (!h) continue; hoops++;
    var gl = new THREE.Mesh(K.torus(0.33), glazes[hoops % 4]); gl.position.copy(h.position); gl.rotation.copy(h.rotation); gl.scale.copy(h.scale); gl.scale.z *= 0.55;
    gl.position.x -= Math.sin(h.rotation.y) * 1.2; gl.position.z -= Math.cos(h.rotation.y) * 1.2; gl.userData.kit = true; gl.userData.fx = true; gl.userData.hoop = true; K.world.add(gl);
    for (var sp = 0; sp < 30; sp++) { var a2 = sp / 30 * Math.PI * 2, rr = h.scale.x, m3 = new THREE.Mesh(K.box(), sprCols[sp % 5]); m3.scale.set(0.5, 0.5, 1.6); var off = new THREE.Vector3(Math.cos(a2) * rr, Math.sin(a2) * rr, -rr * 0.33).applyEuler(h.rotation); m3.position.copy(h.position).add(off); m3.rotation.set(R() * 3, R() * 3, R() * 3); m3.userData.kit = true; m3.userData.fx = true; m3.userData.hoop = true; K.world.add(m3); }
    dn.push(h);
  }
  K.mark('Doughnut tunnel (' + hoops + ' doughnuts)');

  // the crown road rides on stacked burgers
  var bun = K.std('#d9a05b', { roughness: 0.7 }), patty = K.std('#5a2e1a', { roughness: 0.8 }), cheese = K.std('#ffcc33', { roughness: 0.5 }), lettuce = K.std('#3ddc84', { roughness: 0.7 }), burgers = 0;
  ['crown', 'left-temple'].forEach(function (zn) { K.zoneEach(zn, 46, function (i) {
    if (T.flag[i] & 1) return; var p = K.at(i, 0), r = hw + 10;
    if (K.platform(K.cyl(24), bun, p.x, p.z, r, r, 0)) { burgers++; K.platform(K.cyl(24), lettuce, p.x, p.z, r + 1.5, r + 1.5, 0, { below: 3 }); K.platform(K.cyl(24), patty, p.x, p.z, r + 1, r + 1, 0, { below: 3.6 }); K.platform(K.cyl(4), cheese, p.x, p.z, r + 3, r + 3, 0.4, { below: 6.5 }); K.platform(K.cyl(24), patty, p.x, p.z, r + 1, r + 1, 0, { below: 7.3 }); K.platform(K.cyl(24), bun, p.x, p.z, r, r, 0, { below: 11 }); }
  }); });
  K.mark('Burger stacks under the crown (' + burgers + ')');

  // fries lining the road like fence posts
  var fry = [];
  for (var fi = 0; fi < N; fi += 9) { if (T.flag[fi] & 1) continue; [-1, 1].forEach(function (sd) { var p = K.at(fi, sd * (hw + 6)), hh = 4 + R() * 3; fry.push([p.x, T.py[fi] - 1 + hh / 2, p.z, 0.9, hh, 0.9, R() * 0.6]); }); }
  K.inst(K.box(), K.std('#ffd84a', { roughness: 0.6 }), fry);
  K.mark('Fries fence');

  // a checked tablecloth for the ground, ketchup and mustard puddles and giant bottles
  var cloth = K.tex(128, 128, function (x, w, h) { for (var a3 = 0; a3 < 8; a3++) for (var b3 = 0; b3 < 8; b3++) { x.fillStyle = (a3 + b3) % 2 ? '#ffffff' : '#e8322b'; x.fillRect(a3 * 16, b3 * 16, 16, 16); } x.fillStyle = 'rgba(255,255,255,0.25)'; for (var l = 0; l < 8; l++) { x.fillRect(l * 16 + 6, 0, 4, h); x.fillRect(0, l * 16 + 6, w, 4); } }, [700, 700]);
  K.world.children.forEach(function (o) { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width >= 10000) { o.material = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.9 }); } });
  var sauces = [['#e8322b', 'ketchup'], ['#ffd21a', 'mustard']];
  for (var sq = 0; sq < 10; sq++) {
    var sx = K.center.x + (R() * 2 - 1) * (K.center.span + 120), sz = K.center.z + (R() * 2 - 1) * (K.center.span + 120), sc = sauces[sq % 2];
    if (K.distToRoad(sx, sz) < hw + 50) continue;
    K.sheet(sx, sz, 50 + R() * 40, 30 + R() * 30, gy + 0.1, K.std(sc[0], { roughness: 0.15, metalness: 0.1 }), R() * 3);
    if (K.mesh(K.cyl(18), K.std(sc[0], { roughness: 0.3 }), sx + 30, gy + 25, sz, 9, 50, 9, 0, { shadow: true })) { K.mesh(K.cone(18), K.std(sc[0]), sx + 30, gy + 56, sz, 9, 12, 9, 0); K.mesh(K.cyl(10), K.std('#ffffff'), sx + 30, gy + 64, sz, 2, 6, 2, 0); }
  }
  K.mark('Tablecloth, sauce puddles and bottles');

  // the floppy pizza dome over everything
  var pizzaTex = K.tex(512, 512, function (x, w, h) {
    x.fillStyle = '#ffcc4a'; x.fillRect(0, 0, w, h);
    for (var k = 0; k < 900; k++) { x.fillStyle = k % 3 ? 'rgba(255,240,170,0.6)' : 'rgba(230,150,40,0.45)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 14, 0, 7); x.fill(); }
    for (k = 0; k < 70; k++) { var px = Math.random() * w, py = Math.random() * h; x.fillStyle = '#d02a1c'; x.beginPath(); x.arc(px, py, 18 + Math.random() * 8, 0, 7); x.fill(); x.fillStyle = 'rgba(90,10,10,0.5)'; for (var d = 0; d < 6; d++) { x.beginPath(); x.arc(px + (Math.random() - 0.5) * 24, py + (Math.random() - 0.5) * 24, 2, 0, 7); x.fill(); } }
    for (k = 0; k < 120; k++) { x.fillStyle = '#3f7a2a'; x.fillRect(Math.random() * w, Math.random() * h, 6, 3); }
  }, [6, 3]);
  var DR = K.center.span + 520, DH = Math.max(260, T.maxY + 200);
  var domeG = new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), dp = domeG.attributes.position;
  for (var v = 0; v < dp.count; v++) {
    var X = dp.getX(v), Y = dp.getY(v), Zz = dp.getZ(v), ang = Math.atan2(Zz, X);
    var flop = 1 + Math.sin(ang * 8) * 0.04 * (1 - Y) + Math.sin(ang * 3 + 1) * 0.03, sag = Math.sin(ang * 8) * 0.12 * Math.max(0, 0.35 - Y);
    dp.setXYZ(v, X * flop, Y - sag, Zz * flop);
  }
  domeG.computeVertexNormals();
  var dome = new THREE.Mesh(domeG, new THREE.MeshBasicMaterial({ map: pizzaTex, side: THREE.BackSide, fog: false, color: new THREE.Color(0.95, 0.88, 0.75) }));
  dome.scale.set(DR, DH, DR); dome.position.set(K.center.x, gy - DH * 0.25, K.center.z); dome.userData.kit = true; dome.userData.fx = true; dome.userData.hoop = true; K.world.add(dome);
  var rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 12, 96), new THREE.MeshStandardMaterial({ color: K.col('#c98a44'), roughness: 0.9 }));
  rim.rotation.x = Math.PI / 2; rim.scale.set(DR * 1.02, DR * 1.02, DR); rim.position.set(K.center.x, gy + 8, K.center.z); rim.userData.kit = true; rim.userData.fx = true; rim.userData.hoop = true; K.world.add(rim);
  // melted cheese strings hanging from the dome, never over the road
  var strings = [];
  for (var cs = 0; cs < K.n(70); cs++) {
    var ca = R() * 6.283, cr = R() * DR * 0.85, cx2 = K.center.x + Math.cos(ca) * cr, cz2 = K.center.z + Math.sin(ca) * cr; if (K.distToRoad(cx2, cz2) < hw + 30) continue;
    var len = 30 + R() * 110, top = gy + DH * 0.75 * Math.sqrt(Math.max(0, 1 - (cr / DR) * (cr / DR)));
    strings.push([cx2, top - len / 2, cz2, 1 + R() * 1.5, len, 1 + R() * 1.5, R() * 3]);
  }
  K.inst(K.cyl(8, 0.4), K.std('#ffe07a', { roughness: 0.4, emissive: '#ffb020', emissiveIntensity: 0.25 }), strings, { force: true });
  K.mark('Floppy pizza dome');

  // everything bounces and spins
  K.anim(function (t) {
    for (var k = 0; k < bouncers.length; k++) { var b = bouncers[k]; b.g.rotation.y += b.sp * 0.016; b.g.position.y = b.y + Math.abs(Math.sin(t * 2.2 + b.ph)) * b.amp; }
    dn.forEach(function (h, k) { h.scale.z = h.scale.x * (1 + Math.sin(t * 3 + k) * 0.04); });
  });

  K.view({ i: K.zone('grin')[0], lat: 0, up: 12, look: K.zoneMid('grin') + 60, lookUp: 6, fov: 72 });

  // confetti in the air
  var cf = K.points(K.n(600), function () { return [K.center.x + (R() * 2 - 1) * (K.center.span + 100), gy + 5 + R() * 60, K.center.z + (R() * 2 - 1) * (K.center.span + 100)]; }, '#ffffff', 0.9, { round: true });
  var cc = new Float32Array(cf.geometry.attributes.position.count * 3); for (var q = 0; q < cc.length; q += 3) { var co = new THREE.Color().setHSL(R(), 0.9, 0.6); cc[q] = co.r; cc[q + 1] = co.g; cc[q + 2] = co.b; }
  cf.geometry.setAttribute('color', new THREE.BufferAttribute(cc, 3)); cf.material.vertexColors = true;
  K.anim(function (t) { cf.position.y = Math.sin(t * 0.5) * 3; cf.rotation.y = t * 0.02; });
};
