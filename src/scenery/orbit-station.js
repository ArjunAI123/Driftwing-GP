/* Orbit Station scenery: a racing circuit bolted onto a space station in high orbit. The whole road rides on
   a lattice truss in open space; the Earth fills the sky below with drifting clouds and a blue rim of
   atmosphere, the Moon hangs beyond the zero-g glide, and Mars, Venus, Jupiter and ringed Saturn sit further
   out. The hangar bay launches you along the solar arrays, the habitat wheel turns above the climbing spiral,
   two modules carry the jump, asteroids tumble round the slalom, and the elevator tether drops toward Earth. */
APEX_THEMES.space = {
  top: '#000006', hor: '#04060f', bot: '#000003', sun: [0.55, 0.32, -0.45], sunCol: '#ffffff', sunI: 3.1,
  hemiSky: '#9fb4ff', hemiGround: '#2a4a8a', hemiI: 0.55, ground: '#000000', groundB: '#000000', fog: [4000, 12000], fogCol: '#000006', exp: 1.08,
  road: '#262a34', line: '#9fe0ff', curbA: '#2f7bff', curbB: '#e8eef8', wall: '#dfe4ec', stripe: '#2f7bff', concrete: '#596273',
  scenery: 'none', noMountains: true, noGround: true, night: true, skySun: 0.12, bloom: 0.55, bloomTh: 0.8
};
APEX_SCENERY['orbit-station'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, N = K.N, hw = K.hw, C = K.center;
  var midY = (T.minY + T.maxY) / 2;
  function add(o, fx) { o.userData.kit = true; if (fx) o.userData.fx = true; K.world.add(o); return o; }
  function basic(c, o2) { var p = { color: K.col(c), toneMapped: false, fog: false }; for (var k in o2 || {}) p[k] = o2[k]; return new THREE.MeshBasicMaterial(p); }
  // seeded value noise for planet surfaces
  function vnoise(seed) {
    var P = []; for (var i = 0; i < 512; i++) P.push(((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1);
    function at(x, y) { return P[((x & 255) + (y & 255) * 7 + seed) & 511]; }
    function n(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; }
    return function (x, y) { var s = 0, a = 0.5, f = 1; for (var o = 0; o < 5; o++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
  }
  function planetTex(w, h, paint) { return K.tex(w, h, function (x, W, H) { var img = x.createImageData(W, H); for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) { var c = paint(i / W, j / H), o = (j * W + i) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; } x.putImageData(img, 0, 0); }); }
  function planet(map, r, x, y, z, opts) {
    opts = opts || {};
    var m = add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ map: map, roughness: opts.rough || 0.9, metalness: 0, fog: false, emissive: K.col(opts.glow || '#000000'), emissiveIntensity: opts.glow ? 0.35 : 0 })), true);
    m.scale.setScalar(r); m.position.set(x, y, z); if (opts.tilt) m.rotation.z = opts.tilt; return m;
  }
  function halo(x, y, z, size, color, op) { return K.sprite(x, y, z, size, color, { force: true, opacity: op, fog: false }); }
  K.gantry(30, 'DRIFTWING GP', { bg: '#0a1020', fg: '#9fe0ff', lamp: '#bfe8ff' });
  K.brand(4, { bg: '#0a1020', fg: '#9fe0ff' });

  /* ---- stars in every direction, and the Milky Way band ---- */
  var starR = 7600;
  var st = K.points(K.n(5000), function () { var u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u); return [C.x + s * Math.cos(a) * starR, midY + u * starR, C.z + s * Math.sin(a) * starR]; }, '#ffffff', 2.4, { atten: false, fog: false, opacity: 0.95 });
  st.material.sizeAttenuation = false; st.material.size = 1.6;
  var band = K.points(K.n(4000), function () { var a = R() * 6.283, off = (R() + R() + R() - 1.5) * 0.18, d = new THREE.Vector3(Math.cos(a), off, Math.sin(a)).normalize().applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.9); return [C.x + d.x * starR, midY + d.y * starR, C.z + d.z * starR]; }, '#c9d4ff', 1, { atten: false, fog: false, opacity: 0.55 });
  band.material.sizeAttenuation = false; band.material.size = 1.1;
  K.mark('Star field');

  /* ---- Earth below, with clouds, city lights on the night side and a glowing atmosphere ---- */
  var nE = vnoise(3), nC = vnoise(9);
  // hires=1 is only for store art; the game keeps the small texture so the course loads fast
  var hi = /[?&]hires=1/.test(location.search) ? 4 : 1;
  function mix(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; }
  function step(a, b, v) { var t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
  // every boundary is blended over a texel or two, so the coasts don't look like blocks up close
  var earthMap = planetTex(1024 * hi, 512 * hi, function (u, v) {
    var lat = Math.abs(v - 0.5) * 2, land = nE(u * 7, v * 4) * 0.75 + nE(u * 28, v * 14) * 0.25, g = nE(u * 60, v * 30);
    var shallow = Math.max(0, Math.min(0.06, land - 0.47)) * 8, d = 0.75 + g * 0.25, col = [(14 + shallow * 30) * d, (60 + shallow * 60) * d, (140 + shallow * 40) * d + 30];
    if (land > 0.515) {
      var dry = lat < 0.52 ? step(0.48, 0.54, nE(u * 11 + 5, v * 6)) * (1 - step(0.4, 0.52, lat)) : 0;
      var ground = mix([40 + g * 50, 110 + g * 50, 45], mix([150 + g * 40, 140 + g * 40, 80], [196 + g * 30, 160 + g * 30, 100], step(0.59, 0.65, land)), dry);
      col = mix(col, ground, step(0.515, 0.54, land));
    }
    return mix(col, [236, 242, 250], step(0.86, 0.93, lat));
  });
  // out to the side and low, so the planet's curve rises over the horizon from most of the lap
  var eR = 2600, eAz = 1.75, eD = 4300, eX = C.x + Math.cos(eAz) * eD, eY = midY - 1350, eZ = C.z + Math.sin(eAz) * eD;   // ahead of the solar-truss straight, sun behind the driver
  var earth = planet(earthMap, eR, eX, eY, eZ, { rough: 0.7 });
  if (hi > 1) { earth.geometry.dispose(); earth.geometry = new THREE.SphereGeometry(1, 192, 96); }
  var cloudMap = planetTex(1024 * hi, 512 * hi, function (u, v) { var c = nC(u * 12, v * 6); var a = Math.max(0, c - 0.5) * 3; return [255 * Math.min(1, a), 255 * Math.min(1, a), 255 * Math.min(1, a)]; });
  var clouds = add(new THREE.Mesh(new THREE.SphereGeometry(1, 64 * (hi > 1 ? 3 : 1), 32 * (hi > 1 ? 3 : 1)), new THREE.MeshStandardMaterial({ alphaMap: cloudMap, color: K.col('#ffffff'), transparent: true, depthWrite: false, fog: false, roughness: 1 })), true);
  clouds.scale.setScalar(eR * 1.012); clouds.position.copy(earth.position);
  var atm = add(new THREE.Mesh(new THREE.SphereGeometry(1, 64 * (hi > 1 ? 3 : 1), 32 * (hi > 1 ? 3 : 1)), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { c: { value: K.col('#4aa8ff') } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = linearToOutputTexel(vec4(c * f * 1.6, f)); }'
  })), true);
  atm.scale.setScalar(eR * 1.08); atm.position.copy(earth.position);
  K.anim(function (t) { earth.rotation.y = t * 0.004; clouds.rotation.y = t * 0.006; });
  K.mark('Earth below');

  /* ---- the Moon beyond the zero-g glide, then the planets further out ---- */
  var nM = vnoise(21);
  var moonMap = planetTex(512, 256, function (u, v) { var g = 120 + nM(u * 10, v * 5) * 80, cr = nM(u * 40, v * 20); if (cr > 0.68) g -= 50; if (nM(u * 3, v * 1.5) > 0.62) g -= 35; return [g, g, g * 1.02]; });
  var gz = K.zoneMid('zero-g'), gp = K.at(gz, 0), gd = new THREE.Vector3(T.tx[gz], 0, T.tz[gz]).normalize();
  planet(moonMap, 520, gp.x + gd.x * 3600, T.maxY + 380, gp.z + gd.z * 3600, { rough: 1 });
  K.mark('The Moon');
  var nP = vnoise(33);
  var marsMap = planetTex(512, 256, function (u, v) { var a = nP(u * 8, v * 4); return [170 + a * 60, 80 + a * 40, 50 + a * 20]; });
  var venusMap = planetTex(256, 128, function (u, v) { var a = nP(u * 4 + v * 6, v * 3); return [235, 205 + a * 30, 150 + a * 30]; });
  var jupMap = planetTex(512, 256, function (u, v) { var b = Math.sin(v * 40 + nP(u * 6, v * 8) * 3), base = b > 0 ? [222, 196, 160] : [176, 120, 82]; var sx = (u - 0.6) * 4, sy = (v - 0.62) * 9; if (sx * sx + sy * sy < 1) base = [200, 90, 60]; return base; });
  var satMap = planetTex(512, 256, function (u, v) { var b = Math.sin(v * 30 + nP(u * 3, v * 6) * 2); return b > 0 ? [234, 214, 168] : [200, 176, 128]; });
  function dirPos(az, el, dist) { return [C.x + Math.cos(az) * Math.cos(el) * dist, midY + Math.sin(el) * dist, C.z + Math.sin(az) * Math.cos(el) * dist]; }
  var mp = dirPos(1.2, 0.22, 5200); planet(marsMap, 260, mp[0], mp[1], mp[2]);
  var vp = dirPos(2.6, 0.08, 5600); planet(venusMap, 300, vp[0], vp[1], vp[2]); halo(vp[0], vp[1], vp[2], 760, '#fff2c8', 0.12);
  var jp = dirPos(-0.4, 0.35, 6400); var jup = planet(jupMap, 900, jp[0], jp[1], jp[2], { tilt: 0.05 });
  var sp = dirPos(-1.9, 0.18, 6200); var sat = planet(satMap, 620, sp[0], sp[1], sp[2], { tilt: 0.3 });
  var ringTex = K.tex(512, 8, function (x, W, H) { for (var i = 0; i < W; i++) { var r = i / W, a = (r < 0.08 || (r > 0.55 && r < 0.6)) ? 0 : 0.35 + 0.6 * Math.abs(Math.sin(r * 40)); x.fillStyle = 'rgba(230,210,170,' + a + ')'; x.fillRect(i, 0, 1, H); } });
  var ringG = new THREE.RingGeometry(1.25, 2.3, 128, 1), rp = ringG.attributes.position, ruv = ringG.attributes.uv;
  for (var q = 0; q < rp.count; q++) { var rr = Math.hypot(rp.getX(q), rp.getY(q)); ruv.setXY(q, (rr - 1.25) / 1.05, 0.5); }
  var ring = add(new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })), true);
  ring.scale.setScalar(620); ring.position.copy(sat.position); ring.rotation.x = -Math.PI / 2 + 0.45; ring.rotation.y = 0.3;
  K.anim(function (t) { jup.rotation.y = t * 0.02; sat.rotation.y = t * 0.015; });
  // the Sun: a blazing disc in the light direction
  var sd = new THREE.Vector3(0.55, 0.32, -0.45).normalize(), sunP = [C.x + sd.x * 7000, midY + sd.y * 7000, C.z + sd.z * 7000];
  halo(sunP[0], sunP[1], sunP[2], 700, '#ffffff', 1); halo(sunP[0], sunP[1], sunP[2], 1800, '#ffd9a0', 0.3);
  K.mark('Mars, Venus, Jupiter and Saturn');

  /* ---- the lattice truss carrying the whole road ---- */
  var steel = K.std('#9aa4b4', { metalness: 0.75, roughness: 0.35 }), dark = K.std('#3a4252', { metalness: 0.6, roughness: 0.5 });
  var beams = [], cross = [];
  for (var i = 0; i < N; i += 6) {
    if (T.flag[i] & 1) continue;
    var a = K.at(i, 0), top = K.yLo[i] - 1.7, h = K.heading(i);
    var m = new THREE.Mesh(K.box(), dark); m.position.set(a.x, top - 1.4, a.z); m.rotation.y = h; m.scale.set(2 * hw * 0.7, 2.8, 5.4);
    m.userData.kit = true; m.userData.support = true; K.world.add(m);
    if (i % 24 === 0) [-1, 1].forEach(function (sd2) { var p = K.at(i, sd2 * hw * 0.35); cross.push([p.x, top - 6, p.z, 0.8, 9, 0.8, h]); });
  }
  var crossI = K.inst(K.box(), steel, cross, { force: true }); if (crossI) crossI.userData.support = true;   // hangs under the deck like the beams
  var lights = [];
  for (var j2 = 0; j2 < N; j2 += 20) { if (T.flag[j2] & 1) continue; [-1, 1].forEach(function (sd3) { var p = K.at(j2, sd3 * (hw + 1.5)); lights.push([p.x, K.yLo[j2] - 2.6, p.z, 0.7, 0.7, 0.7, 0]); }); }
  var navMat = new THREE.MeshBasicMaterial({ color: K.col('#ff3a3a'), toneMapped: false });
  var nav = K.inst(K.box(), navMat, lights, { force: true });
  if (nav) { nav.userData.support = true; K.anim(function (t) { navMat.color.set(Math.floor(t * 1.5) % 2 ? '#ff3a3a' : '#3aff8a'); }); }
  K.mark('Lattice truss');

  /* ---- the hangar bay: a lit tunnel with pulsing landing lights ---- */
  K.tunnel('hangar', 14, K.std('#c8ced8', { metalness: 0.6, roughness: 0.4 }), { roofMat: K.std('#2a303c', { metalness: 0.5 }) });
  var bay = 0, bayLights = [];
  K.zoneEach('hangar', 14, function (i) { var ar = K.arch(i, K.glow('#9fe0ff'), { thick: 0.8, pw: 0.8, depth: 0.8, pad: 0.4 }); if (ar) { bay++; bayLights.push(ar); } });
  K.anim(function (t) { bayLights.forEach(function (ar, k) { var on = (Math.floor(t * 6) - k) % 8 === 0; ar.forEach(function (m) { m.visible = on || k % 2 === 0; }); }); });
  K.sign(K.zoneMid('hangar') + 40, 1, 'LAUNCH BAY', { bg: '#0a1020', fg: '#9fe0ff', w: 16 });
  K.mark('Hangar bay');

  /* ---- solar arrays along the truss ---- */
  var cellTex = K.tex(128, 128, function (x, W, H) { x.fillStyle = '#0c2a6a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#7fb0ff'; x.lineWidth = 2; for (var k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16, H); x.stroke(); x.beginPath(); x.moveTo(0, k * 16); x.lineTo(W, k * 16); x.stroke(); } }, [6, 2]);
  var panelMat = new THREE.MeshStandardMaterial({ map: cellTex, metalness: 0.7, roughness: 0.25, emissive: K.col('#0a2a70'), emissiveIntensity: 0.4, side: THREE.DoubleSide });
  var panels = 0;
  K.zoneEach('solar-truss', 34, function (i) {
    [-1, 1].forEach(function (sd4) {
      var p = K.at(i, sd4 * (hw + 46)), y = T.py[i] - 4;
      if (!K.clearAt(p.x, p.z, 34, y - 2, y + 2)) return;
      var pm = add(new THREE.Mesh(K.box(), panelMat)); pm.position.set(p.x, y, p.z); pm.rotation.y = K.heading(i); pm.rotation.z = sd4 * 0.25; pm.scale.set(62, 0.4, 28); panels++;
      var arm = K.at(i, sd4 * (hw + 8)); var am = add(new THREE.Mesh(K.box(), steel)); am.position.set((arm.x + p.x) / 2, y, (arm.z + p.z) / 2); am.rotation.y = K.heading(i) + Math.PI / 2; am.scale.set(1, 1, Math.hypot(arm.x - p.x, arm.z - p.z)); am.userData.support = true;
    });
  });
  K.mark('Solar arrays (' + panels + ')');

  /* ---- the habitat wheel turning above the climbing spiral ---- */
  var hc = K.centroid('habitat-ring'), hz = K.zone('habitat-ring'), spTop = K.maxRoadY(K.zoneMid('habitat-ring'), 200);
  var hub = K.mesh(K.cyl(24), K.std('#d8dde6', { metalness: 0.5, roughness: 0.4 }), hc.x, spTop + 40, hc.z, 16, 240, 16, 0, { force: true });
  if (hub) {
    var wheel = add(new THREE.Group()); wheel.position.set(hc.x, spTop + 70, hc.z);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(150, 11, 16, 96), K.std('#e4e8ef', { metalness: 0.4, roughness: 0.5 })); rim.rotation.x = Math.PI / 2; wheel.add(rim);
    var win = new THREE.Mesh(new THREE.TorusGeometry(150, 11.3, 4, 96, Math.PI * 2), new THREE.MeshBasicMaterial({ color: K.col('#ffd98a'), wireframe: true, toneMapped: false })); win.rotation.x = Math.PI / 2; win.scale.set(1, 1, 0.25); wheel.add(win);
    for (var s = 0; s < 6; s++) { var spk = new THREE.Mesh(K.box(), K.std('#9aa4b4', { metalness: 0.7 })); spk.scale.set(150, 4, 4); spk.position.set(Math.cos(s / 6 * Math.PI * 2) * 75, 0, Math.sin(s / 6 * Math.PI * 2) * 75); spk.rotation.y = -s / 6 * Math.PI * 2; wheel.add(spk); }
    K.anim(function (t) { wheel.rotation.y = t * 0.08; });
    K.mark('Habitat wheel');
  }
  K.view({ i: hz[0] - 30, lat: 0, up: 6, look: K.zoneMid('habitat-ring'), lookUp: 40, fov: 72 });

  /* ---- the two modules carrying the jump ---- */
  var mz = K.zone('module-jump'), gj = -1, ge = -1;
  for (var k2 = mz[0]; k2 < mz[1]; k2++) if (T.flag[k2] & 1) { if (gj < 0) gj = k2; ge = k2; }
  if (gj > 0) {
    [gj - 30, ge + 30].forEach(function (i, k) {
      var a = K.at(i, 0), lo = 1e9;   // under the lowest deck anywhere above the module's 80 m length, not just its own stretch
      for (var j3 = 0; j3 < N; j3 += 2) { if (T.flag[j3] & 1) continue; if (Math.hypot(T.px[j3] - a.x, T.pz[j3] - a.z) < 50) lo = Math.min(lo, K.yLo[j3]); }
      var top = lo - 3.2;
      var mod = add(new THREE.Mesh(K.cyl(24), K.std(k ? '#e8d7b0' : '#dfe4ec', { metalness: 0.4, roughness: 0.5 }))); mod.userData.support = true;
      mod.position.set(a.x, top - 18, a.z); mod.rotation.order = 'YXZ'; mod.rotation.y = K.heading(i); mod.rotation.x = Math.PI / 2; mod.scale.set(16, 70, 16);
      var cap = add(new THREE.Mesh(K.sphere(16), K.std('#9fe0ff', { emissive: '#3aa0ff', emissiveIntensity: 0.6, metalness: 0.3 }))); cap.userData.support = true; cap.scale.setScalar(10); cap.position.set(a.x + T.tx[i] * 36 * (k ? 1 : -1), top - 18, a.z + T.tz[i] * 36 * (k ? 1 : -1));
    });
    var jp2 = K.at((gj + ge) / 2, 0); K.sprite(jp2.x, jp2.y - 12, jp2.z, 18, '#9fe0ff', { opacity: 0.5 });
    K.mark('Module jump');
  }

  /* ---- asteroid field round the slalom ---- */
  var rocks = [], rockMat = K.std('#7a6e64', { flatShading: true, roughness: 1 });
  K.zoneEach('asteroids', 10, function (i) {
    for (var n = 0; n < 3; n++) { var sd5 = R() < 0.5 ? -1 : 1, p = K.at(i, sd5 * (hw + 14 + R() * 70)), s2 = 3 + R() * 12, y = T.py[i] + (R() - 0.5) * 60; rocks.push([p.x, y, p.z, s2, s2 * (0.6 + R() * 0.5), s2 * (0.7 + R() * 0.6), R() * 6]); }
  });
  var rk = K.inst(K.ico(1), rockMat, rocks);
  if (rk) K.anim(function (t) { rk.rotation.y = Math.sin(t * 0.05) * 0.01; });
  var far = []; for (var f = 0; f < K.n(160); f++) { var az = R() * 6.283, d = C.span + 400 + R() * 900, s3 = 8 + R() * 40; far.push([C.x + Math.cos(az) * d, midY + (R() - 0.5) * 600, C.z + Math.sin(az) * d, s3, s3 * 0.8, s3, R() * 6]); }
  K.inst(K.ico(1), rockMat, far, { force: true, kind: 'far' });
  K.mark('Asteroid field');

  /* ---- the elevator tether dropping toward Earth, with climbers ---- */
  var tz = K.zoneMid('tether'), ts = K.outside(tz), tp = K.at(tz, ts * (hw + 60));
  if (K.clearAt(tp.x, tp.z, 6, T.minY - 3000, T.maxY + 3000)) {
    var cable = add(new THREE.Mesh(K.cyl(8), K.std('#cfd6e0', { metalness: 0.8, roughness: 0.3 })), true); cable.scale.set(1.6, 6000, 1.6); cable.position.set(tp.x, T.py[tz] - 1800, tp.z);
    var climbers = [];
    for (var c3 = 0; c3 < 4; c3++) { var cl = add(new THREE.Mesh(K.box(), K.std('#ffcf1a', { emissive: '#ff9a00', emissiveIntensity: 0.4, metalness: 0.4 })), true); cl.scale.set(10, 14, 10); cl.position.set(tp.x, 0, tp.z); climbers.push(cl); }
    K.anim(function (t) { climbers.forEach(function (cl, k) { cl.position.y = T.py[tz] - 1400 + (((t * 25 + k * 700) % 2800)); }); });
    K.mark('Elevator tether');
  }

  /* ---- docking rings over the home stretch, and satellites drifting by ---- */
  var ringsD = [], ringM = [basic('#2f7bff'), basic('#9fe0ff')];
  K.zoneEach('docking', 60, function (i) { var h2 = K.hoop(i, ringM[ringsD.length % 2], { tube: 0.05, pad: 3 }); if (h2) ringsD.push(h2); });
  K.anim(function (t) { ringsD.forEach(function (r, k) { r.material = ringM[(Math.floor(t * 4) + k) % 2]; }); });
  K.sign(K.zoneMid('docking'), -1, 'DOCKING', { bg: '#0a1020', fg: '#2f7bff', w: 16 });
  var sats = [];
  for (var sN = 0; sN < 5; sN++) {
    var g = add(new THREE.Group(), true), body = new THREE.Mesh(K.box(), K.std('#d8b04a', { metalness: 0.7, roughness: 0.3 })); body.scale.set(6, 6, 9); g.add(body);
    [-1, 1].forEach(function (sd6) { var w = new THREE.Mesh(K.box(), panelMat); w.scale.set(18, 0.3, 7); w.position.x = sd6 * 13; g.add(w); });
    var ang = sN / 5 * 6.283; sats.push({ g: g, r: C.span + 200 + sN * 60, y: T.maxY + 60 + sN * 25, a: ang, sp: 0.012 + sN * 0.004 });
  }
  K.anim(function (t) { sats.forEach(function (s4) { var a4 = s4.a + t * s4.sp; s4.g.position.set(C.x + Math.cos(a4) * s4.r, s4.y, C.z + Math.sin(a4) * s4.r); s4.g.rotation.y = -a4; s4.g.rotation.x = t * 0.2; }); });
  K.mark('Docking rings and satellites');
};
