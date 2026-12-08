/* Neon Alley scenery: downtown at night. Towers with lit windows and rooftop beacons on every street,
   animated video billboards, neon gates over the arcade row, the elevated freeway on steel bents with
   sodium lamps and an exit gantry, the overpass jump, steam vents and fire escapes in the back street, a
   glass skybridge tube with glowing ribs, a hologram globe over the plaza and a far skyline of blinking towers. */
APEX_SCENERY['neon-alley'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var neon = ['#ff2bd6', '#25e6ff', '#ffe600', '#7dff4a', '#ff6a00', '#a35bff'];
  K.gantry(20, 'DRIFTWING GP', { bg: '#14002a', fg: '#ff2bd6', lamp: '#25e6ff' });
  K.brand(5, { bg: '#14002a', fg: '#25e6ff' });
  var dark = K.std('#1a1d2a', { metalness: 0.5, roughness: 0.5 });

  // steel bents under every raised stretch: two columns and a cross beam (no plain round pillars here)
  var bents = 0;
  for (var i = 0; i < N; i += 30) { if (T.flag[i] & 1) continue; if (T.py[i] - gy > 3.5 && K.under(i, 2.4, 2.4, dark)) { bents++; var p0 = K.at(i, 0); K.mesh(K.box(), dark, p0.x, T.py[i] - 2.2, p0.z, 2 * hw + 1, 1.4, 2, K.heading(i) + Math.PI / 2, { force: true }); } }
  K.mark('Steel bents (' + bents + ')');

  // towers along every street, lit windows, some with glowing roof crowns and blinking beacons
  var mats = [K.std('#ffffff', { map: K.windows('#ffd28a', '#141826', 3), roughness: 0.6, emissive: '#2a2010' }), K.std('#ffffff', { map: K.windows('#9fd8ff', '#101422', 7), roughness: 0.6, emissive: '#10202a' }), K.std('#ffffff', { map: K.windows('#ff9ae6', '#140f22', 9), roughness: 0.6, emissive: '#221022' })];
  var tw = [[], [], []], crowns = {}, beacons = [];
  for (var j = 0; j < N; j += 24) [-1, 1].forEach(function (s) {
    var p = K.at(j, s * (hw + 18 + R() * 16)), h = 34 + R() * 90, w = 12 + R() * 12, k = (R() * 3) | 0, base = Math.min(gy, T.py[j] - 20);
    if (!K.clearAt(p.x, p.z, w * 0.75, base, gy + h)) return;
    tw[k].push([p.x, gy + h / 2, p.z, w, h, w, K.heading(j)]);
    if (R() < 0.45) { var c = neon[(R() * neon.length) | 0]; (crowns[c] = crowns[c] || []).push([p.x, gy + h + 0.6, p.z, w + 0.6, 1.2, w + 0.6, K.heading(j)]); }
    if (h > 90) beacons.push([p.x, gy + h + 3, p.z]);
  });
  tw.forEach(function (l, k) { K.inst(K.box(), mats[k], l, { shadow: true }); });
  Object.keys(crowns).forEach(function (c) { K.inst(K.box(), K.glow(c), crowns[c], { force: true }); });
  var bsp = beacons.map(function (b) { return K.sprite(b[0], b[1], b[2], 6, '#ff3040', { force: true }); }).filter(Boolean);
  K.anim(function (t) { var on = Math.sin(t * 3) > 0; bsp.forEach(function (s, k) { s.material.opacity = (on ^ (k % 2)) ? 0.95 : 0.15; }); });
  K.mark('City towers');

  // animated video billboards on posts at the corners
  var words = ['DRIFT', 'TURBO', 'NITRO', 'NEON', 'BOOST', 'APEX'], boards = [];
  for (var b = 40; b < N; b += 210) {
    var s2 = (b / 210 | 0) % 2 ? 1 : -1, w2 = 18, p2 = K.at(b, s2 * (hw + 17)), y2 = T.py[b] + 9;
    if (!K.clearAt(p2.x, p2.z, w2 / 2 + 1, Math.min(gy, T.py[b] - 3), y2 + 6)) continue;
    var word = words[boards.length % words.length], c1 = neon[boards.length % neon.length], c2 = neon[(boards.length + 2) % neon.length];
    var tex = K.tex(512, 128, (function (wd, a, bb) { return function (x, w, h) { var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#120326'); g.addColorStop(1, '#03122a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.font = '900 italic 96px "Saira Condensed", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = a; x.shadowColor = a; x.shadowBlur = 18; x.fillText(wd, w / 2, h / 2 + 4); x.fillStyle = bb; x.fillRect(0, h - 10, w, 10); x.fillRect(0, 0, w, 10); }; })(word, c1, c2));
    tex.wrapS = THREE.RepeatWrapping;
    var scr = K.mesh(K.box(), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), p2.x, y2, p2.z, w2, w2 / 4, 0.6, K.heading(b) + Math.PI / 2 * 0 + (s2 > 0 ? -0.35 : 0.35) + Math.PI, { force: true });
    if (scr) { scr.userData.fx = true; boards.push(tex); K.mesh(K.box(), dark, p2.x, (gy + y2) / 2, p2.z, 1, y2 - gy, 1, 0, { force: true }); }
  }
  K.anim(function (t, dt) { boards.forEach(function (tx, k) { tx.offset.x = Math.floor(t * 0.7 + k) % 2 ? 0 : (t * 0.15) % 1; }); });
  if (boards.length) K.mark('Video billboards (' + boards.length + ')');

  // the chicane: corner shops with glowing awnings tight to the barriers
  var awn = {}, shops = [];
  K.zoneEach('chicane', 18, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 9)), c = neon[(R() * neon.length) | 0]; shops.push([p.x, T.py[i] + 3, p.z, 6, 6, 9, K.heading(i)]); (awn[c] = awn[c] || []).push([K.at(i, s * (hw + 6.2)).x, T.py[i] + 4.2, K.at(i, s * (hw + 6.2)).z, 0.3, 0.6, 8, K.heading(i)]); }); });
  K.inst(K.box(), K.std('#2a2440', { roughness: 0.7, emissive: '#120a20' }), shops, { shadow: true }); Object.keys(awn).forEach(function (c) { K.inst(K.box(), K.glow(c), awn[c]); });
  K.mark('Corner shops');

  // the arcade row: arcade cabinets and neon gates over the road
  var cab = []; K.zoneEach('arcade-row', 9, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 7)); cab.push([p.x, T.py[i] + 1.4, p.z, 2, 2.8, 1.6, K.heading(i)]); }); });
  K.inst(K.box(), K.glow('#ff2bd6'), cab);
  var gates = 0; K.zoneEach('arcade-row', 40, function (i, f) { if (K.arch(i, K.glow(neon[gates % neon.length]), { thick: 1, pw: 1, depth: 1.2, pad: 1.5 })) gates++; });
  if (gates) K.mark('Neon gates (' + gates + ')');
  K.view({ i: K.zone('arcade-row')[0] - 10, lat: 0, up: 3.5, look: K.zone('arcade-row')[0] + 120, lookUp: 3, fov: 70 });

  // the freeway: sodium lamps along both sides and an exit gantry
  var lp = [], lh = [];
  ['on-ramp', 'freeway'].forEach(function (zn) { K.zoneEach(zn, 28, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 1.6)); lp.push([p.x, T.py[i] + 5, p.z, 0.25, 10, 0.25, 0]); var q = K.at(i, s * (hw - 1)); lh.push([q.x, T.py[i] + 10, q.z, 3, 0.4, 0.9, K.heading(i)]); }); }); });
  K.inst(K.cyl(6), dark, lp, { force: true }); K.inst(K.box(), K.glow('#ffb347'), lh, { force: true });
  var fz = K.zoneMid('freeway'); K.gantry(fz, 'EXIT 88  >', { bg: '#0b5d2a', fg: '#ffffff', lamp: '#ffb347' });
  K.mark('Freeway lamps and exit gantry');
  K.view({ i: K.zone('freeway')[0] + 20, lat: 0, up: 4, look: K.zone('freeway')[0] + 160, lookUp: 0, fov: 70 });

  // the overpass jump: a glowing hoop of light in front of the lip
  var oz = K.zone('overpass'), lip = oz[0]; for (var g = oz[0]; g < oz[1]; g++) if (T.flag[g] & 1) { lip = g; break; }
  K.sprite(K.at(lip, 0).x, T.py[lip] + 16, K.at(lip, 0).z, 22, '#ff2bd6', { opacity: 0.5, force: true });
  K.view({ i: lip - 60, lat: 18, up: 8, look: lip + 10, lookUp: 0, fov: 64 });

  // the back street: steam vents, dumpsters and fire escapes
  var dump = [], vents = [], fire = [];
  K.zoneEach('back-street', 16, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 7)); if (R() < 0.5) dump.push([p.x, T.py[i] + 0.8, p.z, 2, 1.6, 3.4, K.heading(i)]); var q = K.at(i, s * (hw + 12)); for (var f = 1; f < 5; f++) fire.push([q.x, T.py[i] + f * 4, q.z, 1.2, 0.3, 6, K.heading(i)]);
    if (R() < 0.3) vents.push(K.at(i, s * (hw + 5))); }); });
  K.inst(K.box(), K.std('#2a6a4a', { roughness: 0.7 }), dump); K.inst(K.box(), dark, fire);
  var steam = vents.length ? K.points(K.n(140), function (k) { var v = vents[k % vents.length]; return [v.x, v.y + R() * 10, v.z]; }, '#c8c0e0', 3.2, { opacity: 0.3, round: true }) : null;
  if (steam) { var sa = steam.geometry.attributes.position; K.anim(function (t, dt) { for (var q = 0; q < sa.count; q++) { var v = vents[q % vents.length], y = sa.getY(q) + dt * 4; if (y > v.y + 10) y = v.y; sa.setY(q, y); } sa.needsUpdate = true; }); }
  K.mark('Back street');

  // the skybridge: a glass tube with glowing ribs
  var glass = K.std('#9fe8ff', { roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.18, emissive: '#1a4a6a', emissiveIntensity: 0.4, side: THREE.DoubleSide }), ribs = 0;
  K.zoneEach('skybridge', 12, function (i) { if (K.arch(i, ribs % 2 ? K.glow('#25e6ff') : K.glow('#ff2bd6'), { thick: 0.7, pw: 0.7, depth: 0.7, pad: 1 })) ribs++; });
  var tube = 0; K.zoneEach('skybridge', 24, function (i) { var a = K.at(i, 0), top = K.maxRoadY(i, 12) + 9.6; if (K.mesh(K.box(), glass, a.x, top, a.z, 2 * hw + 12, 0.4, 24.5, K.heading(i))) tube++; });
  if (ribs) K.mark('Glass skybridge (' + ribs + ' ribs)');

  // hologram globe over the plaza inside the home loop
  var hz = K.zone('home'), hc = null;
  [60, 140, 220, 300].some(function (d) { return [-1, 1].some(function (s) { [90, 130].some(function (l) { var c = K.at(hz[0] + d, s * l); if (K.clearAt(c.x, c.z, 24, gy, gy + 60) && K.free(c.x, c.z, 20)) hc = c; return !!hc; }); return !!hc; }); });
  if (hc) {
    var globe = new THREE.Mesh(K.ico(2), K.glow('#25e6ff', { wireframe: true, transparent: true, opacity: 0.8 })); globe.position.set(hc.x, gy + 34, hc.z); globe.scale.setScalar(16); globe.userData.kit = true; globe.userData.fx = true; K.world.add(globe);
    var ringH = new THREE.Mesh(K.torus(0.03), K.glow('#ff2bd6')); ringH.position.copy(globe.position); ringH.scale.setScalar(22); ringH.rotation.x = Math.PI / 2; ringH.userData.kit = true; ringH.userData.fx = true; K.world.add(ringH);
    K.mesh(K.cyl(16), K.std('#20243a', { metalness: 0.6 }), hc.x, gy + 2, hc.z, 10, 4, 10, 0);
    K.sprite(hc.x, gy + 34, hc.z, 50, '#25e6ff', { force: true, opacity: 0.35 });
    K.anim(function (t) { globe.rotation.y = t * 0.4; ringH.rotation.z = t * 0.7; ringH.position.y = gy + 34 + Math.sin(t) * 3; });
    K.mark('Hologram globe');
  }
  // street lamps through the plaza, a far skyline of blinking towers
  var lamps = [], heads = [];
  K.zoneEach('home', 18, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6)); lamps.push([p.x, T.py[i] + 3.5, p.z, 0.3, 7, 0.3, 0]); heads.push([p.x, T.py[i] + 7.2, p.z, 0.9, 0.9, 0.9, 0]); }); });
  K.inst(K.cyl(6), K.std('#2a2f3a'), lamps); K.inst(K.sphere(8), K.glow('#ffe9b0'), heads);
  var far = [];
  for (var q = 0; q < K.n(90); q++) { var a2 = q / K.n(90) * 6.28 + R() * 0.05, d2 = 700 + R() * 400, h2 = 80 + R() * 220, w3 = 30 + R() * 40; far.push([K.center.x + Math.cos(a2) * d2, gy + h2 / 2, K.center.z + Math.sin(a2) * d2, w3, h2, w3, R() * 6]); }
  K.inst(K.box(), K.std('#ffffff', { map: K.windows('#9fd8ff', '#0a0c18', 13), roughness: 0.7, emissive: '#0a1424' }), far, { kind: 'far' });
  K.mark('Far skyline');
};
