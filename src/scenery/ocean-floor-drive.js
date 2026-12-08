/* Ocean Floor Drive scenery: a glass tube road on the sea floor. Glass rings arch round the road,
   coral and swaying kelp, fish schools and bubbles, a sunken ship inside its loop, a giant clam with a
   glowing pearl, the lighthouse foundation inside the climbing spiral, and the surface shimmering above. */
APEX_THEMES.reef = {
  top: '#0b3a66', hor: '#1f8fb0', bot: '#0a2a44', sun: [0.2, 0.9, 0.2], sunCol: '#bff6ff', sunI: 1.6,
  hemiSky: '#7fe0ff', hemiGround: '#1a4a5a', hemiI: 0.9, ground: '#d9c79a', groundB: '#c2ad7e', fog: [120, 900], fogCol: '#1b7fa3', exp: 1.1,
  road: '#2f3a44', line: '#bff6ff', curbA: '#ff7a5a', curbB: '#f4f1ea', wall: '#e8f6ff', stripe: '#1fb5c9', concrete: '#7fa8b0',
  scenery: 'none', noMountains: true, mountain: '#1a5a70'
};
APEX_SCENERY['ocean-floor-drive'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  K.gantry(30, 'DRIFTWING GP', { bg: '#0b2a44', fg: '#7fe0ff', lamp: '#bff6ff' });
  K.brand(4, { bg: '#0b2a44', fg: '#7fe0ff' });

  // the glass tube: rings every 18 m round the road
  var glass = new THREE.MeshStandardMaterial({ color: K.col('#bff6ff'), transparent: true, opacity: 0.35, metalness: 0.6, roughness: 0.05, depthWrite: false });
  var rib = K.std('#7fa8b0', { metalness: 0.7, roughness: 0.3 }), rings = 0;
  for (var i = 0; i < N; i += 18) { if (T.flag[i] & 1) continue; var h = K.hoop(i, (i / 18 | 0) % 6 ? glass : rib, { tube: (i / 18 | 0) % 6 ? 0.07 : 0.04, pad: 3 }); if (h) rings++; }
  K.mark('Glass tube (' + rings + ' rings)');

  // coral and kelp
  var coralCols = ['#ff6f91', '#ffb347', '#b46bff', '#3ddc84', '#ff4558'], coral = coralCols.map(function () { return []; }), kelp = [];
  K.scatter(K.n(260), hw + 10, 160, function (x, z, k) { var s = 2 + R() * 6; if (R() < 0.6) coral[k % 5].push([x, gy + s * 0.5, z, s, s * (0.6 + R()), s, R() * 6]); else kelp.push([x, gy + 10, z, 0.8, 20 + R() * 25, 0.8, R() * 6]); });
  coral.forEach(function (list, k) { K.inst(k % 2 ? K.ico(1) : K.cone(6), K.std(coralCols[k], { roughness: 0.6, flatShading: true, emissive: coralCols[k], emissiveIntensity: 0.15 }), list); });
  var kl = K.inst(K.cyl(5, 0.3), K.std('#2f7a3a', { roughness: 0.8 }), kelp);
  if (kl) K.anim(function (t) { kl.rotation.z = Math.sin(t * 0.6) * 0.012; });
  K.mark('Coral and kelp forest');

  // the sunken ship inside its loop
  var wc = K.centroid('wreck'), hull = K.std('#5a3a22', { roughness: 0.9 }), sail = K.std('#d9cfb4', { roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  if (K.mesh(K.box(), hull, wc.x, gy + 8, wc.z, 26, 16, 90, 0.4, { shadow: true, rz: 0.18 })) {
    K.mesh(K.box(), hull, wc.x, gy + 18, wc.z, 22, 4, 70, 0.4, { rz: 0.18 });
    [-25, 5, 30].forEach(function (o, k) { var mx = wc.x + Math.sin(0.4) * o, mz = wc.z + Math.cos(0.4) * o; K.mesh(K.cyl(8), hull, mx, gy + 40, mz, 1.2, 50, 1.2, 0, { rz: 0.15 }); K.mesh(K.plane(), sail, mx, gy + 42, mz, 22, 18, 1, 0.4 + k * 0.3); });
    K.mark('Sunken ship');
  }

  // the giant clam beside the reef straight, opening and closing
  var ci = K.zoneMid('clam'), cs = K.outside(ci), cp = K.at(ci, cs * (hw + 44)), shellG = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  if (!K.clearAt(cp.x, cp.z, 22, gy, gy + 30)) cp = K.at(ci, -cs * (hw + 44));
  if (K.clearAt(cp.x, cp.z, 22, gy, gy + 30)) {
    var clam = new THREE.Group(); clam.position.set(cp.x, gy, cp.z); clam.userData.kit = true; K.world.add(clam);
    var shellM = K.std('#e8c0d8', { roughness: 0.4 }), lower = new THREE.Mesh(shellG, shellM); lower.scale.set(18, 7, 18); lower.rotation.x = Math.PI; lower.position.y = 7; clam.add(lower);
    var upper = new THREE.Group(); upper.position.set(0, 7, -18); clam.add(upper); var um = new THREE.Mesh(shellG, shellM); um.scale.set(18, 7, 18); um.position.z = 18; upper.add(um);
    var pearl = new THREE.Mesh(K.sphere(24), K.std('#ffffff', { emissive: '#bff6ff', emissiveIntensity: 1.2, roughness: 0.1, metalness: 0.4 })); pearl.scale.setScalar(5); pearl.position.y = 9; clam.add(pearl);
    K.sprite(cp.x, gy + 10, cp.z, 30, '#bff6ff', { opacity: 0.6, force: true });
    K.anim(function (t) { upper.rotation.x = -0.15 - Math.max(0, Math.sin(t * 0.5)) * 0.6; });
    K.mark('Giant clam');
  }

  // the lighthouse foundation inside the climbing spiral, rising out of the sea
  var lc = K.centroid('lighthouse'), lt = T.maxY + 70;
  if (K.mesh(K.cyl(20, 0.8), K.std('#e8e4dc', { roughness: 0.7 }), lc.x, gy + lt / 2, lc.z, 16, lt, 16, 0, { shadow: true })) {
    var bands = []; for (var y = 12; y < lt; y += 22) bands.push([lc.x, gy + y, lc.z, 15.6 - y * 0.04, 6, 15.6 - y * 0.04, 0]);
    K.inst(K.cyl(20), K.std('#d8262b'), bands, { force: true });
    var beam = K.sprite(lc.x, gy + lt + 6, lc.z, 50, '#fff6c8', { force: true });
    K.anim(function (t) { if (beam) beam.material.opacity = 0.5 + 0.5 * Math.max(0, Math.sin(t * 1.6)); });
    K.mark('Lighthouse foundation');
  }
  K.view({ i: K.zone('wreck')[0] - 30, lat: 0, up: 5, look: K.zoneMid('wreck'), lookUp: 8, fov: 70 });

  // the sea surface far above, light shafts, bubbles and fish
  var surfTex = K.scroll(K.tex(256, 256, function (x, w, h) { x.fillStyle = '#4fd0f0'; x.fillRect(0, 0, w, h); for (var k = 0; k < 90; k++) { x.strokeStyle = 'rgba(255,255,255,' + (0.2 + Math.random() * 0.4) + ')'; x.lineWidth = 2 + Math.random() * 3; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 4 + Math.random() * 10, Math.random() * 3, 0, 7); x.stroke(); } }, [30, 30]), 0.01, 0.006);
  var surf = new THREE.Mesh(K.plane(), new THREE.MeshBasicMaterial({ map: surfTex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false, depthWrite: false }));
  surf.rotation.x = Math.PI / 2; surf.position.set(K.center.x, T.maxY + 90, K.center.z); surf.scale.set(6000, 6000, 1); surf.userData.kit = true; surf.userData.fx = true; K.world.add(surf);
  var shafts = [];
  for (var s2 = 0, tries = 0; s2 < 14 && tries < 200; tries++) {
    var sx = K.center.x + (R() * 2 - 1) * K.center.span, sz = K.center.z + (R() * 2 - 1) * K.center.span;
    if (!K.clearAt(sx, sz, 18, gy, T.maxY + 90)) continue; s2++;
    var sh = new THREE.Mesh(new THREE.ConeGeometry(18, T.maxY + 90 - gy, 16, 1, true), new THREE.MeshBasicMaterial({ color: K.col('#bff6ff'), transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    sh.position.set(sx, (T.maxY + 90 + gy) / 2, sz); sh.rotation.x = Math.PI; sh.userData.kit = true; sh.userData.fx = true; K.world.add(sh); shafts.push(sh);
  }
  K.anim(function (t) { shafts.forEach(function (m, k) { m.material.opacity = 0.04 + 0.03 * Math.sin(t * 0.7 + k); }); });
  var bub = K.points(K.n(700), function () { return [K.center.x + (R() * 2 - 1) * (K.center.span + 100), gy + R() * (T.maxY + 80 - gy), K.center.z + (R() * 2 - 1) * (K.center.span + 100)]; }, '#e8fbff', 0.7, { round: true, opacity: 0.7 });
  var bp = bub.geometry.attributes.position, top = T.maxY + 85;
  K.anim(function (t, dt) { for (var q = 0; q < bp.count; q++) { var y2 = bp.getY(q) + dt * (2 + (q % 5)); if (y2 > top) y2 = gy; bp.setY(q, y2); } bp.needsUpdate = true; });
  var fishG = new THREE.ConeGeometry(0.6, 2.2, 6); fishG.rotateZ(-Math.PI / 2);
  var schools = [];
  ['#ffcf1a', '#ff7a5a', '#7fe0ff'].forEach(function (c, k) {
    var g = new THREE.Group(); g.userData.kit = true; g.userData.fx = true; K.world.add(g);
    for (var f = 0; f < K.n(40); f++) { var m = new THREE.Mesh(fishG, K.std(c, { emissive: c, emissiveIntensity: 0.2 })); m.position.set((R() - 0.5) * 30, (R() - 0.5) * 10, (R() - 0.5) * 30); g.add(m); }
    schools.push({ g: g, r: K.center.span * (0.4 + k * 0.25), h: gy + 30 + k * 15, sp: 0.05 + k * 0.02, ph: k * 2 });
  });
  K.anim(function (t) { schools.forEach(function (s) { var a = t * s.sp + s.ph; s.g.position.set(K.center.x + Math.cos(a) * s.r, s.h + Math.sin(t * 0.7) * 4, K.center.z + Math.sin(a) * s.r); s.g.rotation.y = -a; }); });
  K.mark('Fish schools, bubbles and light shafts');
};
