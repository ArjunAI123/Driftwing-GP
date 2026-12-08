/* Gumdrop Gulch scenery: a sweet-shop valley. Lollipop trees up the lane, giant twisted taffy round the
   hairpin, rock-candy crystals down the sugar rush, a chocolate river through the gulch under the jump and
   the wafer bridge, glossy gumdrop hills, candy canes on the chicane, a giant cupcake inside the caramel
   carousel, marshmallow fields, candy-stripe columns under every raised stretch, cotton-candy clouds and
   ice-cream mountains on the horizon. */
APEX_THEMES.candy = {
  top: '#2f9cff', hor: '#ffe2f2', bot: '#8ee8c2', sun: [0.4, 0.55, 0.42], sunCol: '#fff4fa', sunI: 2.8,
  hemiSky: '#d9efff', hemiGround: '#7fd8b0', hemiI: 0.95, ground: '#7fe6b8', groundB: '#6cdcab', fog: [700, 3400], fogCol: '#ffe0f0', exp: 1.0,
  road: '#4d3a44', line: '#ffffff', curbA: '#ff3d8b', curbB: '#ffffff', wall: '#fff3fa', stripe: '#ff3d8b', concrete: '#f4c6a0',
  scenery: 'none', mountain: '#ffb3dc', clouds: 0.55, cloudCol: '#ffffff'
};
APEX_SCENERY['gumdrop-gulch'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, hw = K.hw, N = K.N;
  var sweets = ['#ff4f9a', '#ffd23f', '#3fd0ff', '#7dff6a', '#b46bff', '#ff8a3d'];
  K.gantry(25, 'DRIFTWING GP', { bg: '#ff3d8b', fg: '#ffffff', lamp: '#fff2c8' });
  K.brand(5, { bg: '#5a2a4a', fg: '#ffd23f' });

  // candy-stripe texture shared by canes, columns and taffy
  function stripes(a, b, n) { return K.tex(64, 256, function (x, w, h) { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; for (var k = -8; k < 24; k++) { x.beginPath(); x.moveTo(0, k * 256 / n); x.lineTo(w, k * 256 / n + 28); x.lineTo(w, k * 256 / n + 28 + 256 / n / 2); x.lineTo(0, k * 256 / n + 256 / n / 2); x.fill(); } }); }
  var caneMat = K.std('#ffffff', { map: stripes('#ffffff', '#ff2d6a', 8), roughness: 0.3 });
  var mintMat = K.std('#ffffff', { map: stripes('#ffffff', '#20c997', 8), roughness: 0.3 });

  // candy-stripe columns under every raised stretch (the course has no plain concrete pillars)
  var cols = 0;
  for (var i = 0; i < N; i += 22) { if (T.flag[i] & 1) continue; if (T.py[i] - gy > 2.6 && K.under(i, 2.6, 2.6, (i / 22 | 0) % 2 ? caneMat : mintMat, { geo: K.cyl(12) })) cols++; }
  K.mark('Candy-stripe columns (' + cols + ')');

  // lollipop trees: a stick and a swirl disc that faces the road
  var swirl = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.translate(64, 64); for (var a = 0; a < 6; a++) { x.rotate(Math.PI / 3); x.fillStyle = a % 2 ? '#ff4f9a' : '#ffd23f'; x.beginPath(); x.moveTo(0, 0); for (var t = 0; t < 1; t += 0.05) x.lineTo(Math.cos(t * 3) * t * 64, Math.sin(t * 3) * t * 64); x.lineTo(0, 0); x.fill(); } });
  var popMat = K.std('#ffffff', { map: swirl, roughness: 0.25 }), sticks = [], pops = [];
  ['lollipop-lane', 'marshmallow-esses', 'start'].forEach(function (zn) {
    K.zoneEach(zn, 16, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 9 + R() * 10)), h = 8 + R() * 6, y0 = gy;
      sticks.push([p.x, y0 + h / 2, p.z, 0.4, h, 0.4, 0]); pops.push([p.x, y0 + h + 2.6, p.z, 3.4, 0.8, 3.4, K.heading(i) + Math.PI / 2]); }); });
  });
  K.inst(K.cyl(6), K.std('#ffffff', { roughness: 0.5 }), sticks);
  // the discs stand upright: a cylinder rotated onto its side, as instanced boxes would look flat
  var discGeo = new THREE.CylinderGeometry(1, 1, 1, 24); discGeo.rotateX(Math.PI / 2);
  K.inst(discGeo, popMat, pops, { shadow: true });
  K.mark('Lollipop trees');

  // taffy twist: giant twisted taffy columns round the outside of the hairpin
  var tz = K.zoneMid('taffy-twist'), taffy = [];
  K.zoneEach('taffy-twist', 14, function (i) { var p = K.at(i, K.outside(i) * (hw + 14 + R() * 6)), h = 16 + R() * 10; taffy.push([p.x, gy + h / 2, p.z, 2.2, h, 2.2, R() * 6]); });
  K.inst(K.cyl(10), K.std('#ffffff', { map: stripes('#ffb3e6', '#8fe3ff', 5), roughness: 0.35 }), taffy, { shadow: true });
  K.mark('Taffy columns');
  K.view({ i: K.zone('taffy-twist')[0] - 30, lat: -18, up: 10, look: tz, lookUp: 2, fov: 64 });

  // rock-candy crystals down the sugar rush
  var crys = { '#ffc2e8': [], '#c2f0ff': [], '#fff1a8': [] }, cc = Object.keys(crys);
  K.zoneEach('sugar-rush', 10, function (i) { [-1, 1].forEach(function (s) { if (R() < 0.35) return; var p = K.at(i, s * (hw + 9 + R() * 18)), h = 4 + R() * 9; crys[cc[(R() * 3) | 0]].push([p.x, gy + h * 0.4, p.z, h * 0.35, h, h * 0.35, R() * 6]); }); });
  cc.forEach(function (c) { K.inst(K.cone(5), K.std(c, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85, emissive: c, emissiveIntensity: 0.25 }), crys[c]); });
  K.mark('Rock-candy crystals');

  // the chocolate river: runs along the floor of the gulch, under the jump and the wafer bridge
  var choc = K.std('#3a1c0b', { roughness: 0.15, metalness: 0.2 }), rivers = 0;
  K.zoneEach('choc-river', 30, function (i) { var p = K.at(i, 0); if (K.sheet(p.x, p.z, 90, 34, gy + 0.08, choc, K.heading(i) + Math.PI / 2)) rivers++; });
  var rz = K.zone('choc-river'), jump = rz[0]; for (var g = rz[0]; g < rz[1]; g++) if (T.flag[g] & 1) { jump = g; break; }
  var jp = K.at(jump + 20, 0); if (K.sheet(jp.x, jp.z, 260, 60, gy + 0.1, choc, K.heading(jump) + Math.PI / 2)) rivers++;
  K.mark('Chocolate river (' + rivers + ')');
  // chocolate fountain: three tiers beside the river
  var fz = K.at(jump, K.outside(jump) * (hw + 34));
  if (K.mesh(K.cyl(20), K.std('#e9d7c0', { roughness: 0.3 }), fz.x, gy + 1.5, fz.z, 9, 3, 9, 0, { shadow: true })) {
    [[6.5, 6], [4, 10], [2, 13]].forEach(function (t) { K.mesh(K.cyl(20), choc, fz.x, gy + t[1], fz.z, t[0], 2, t[0], 0, { force: true }); K.mesh(K.cyl(10), K.std('#e9d7c0'), fz.x, gy + t[1] - 2, fz.z, 0.8, 4, 0.8, 0, { force: true }); });
    K.mark('Chocolate fountain');
  }
  K.view({ i: jump - 50, lat: 26, up: 9, look: jump + 10, lookUp: 0, fov: 62 });

  // gumdrop hills: glossy sugared domes, big ones near the hills, small ones everywhere
  var drops = {};
  K.zoneEach('gumdrop-hills', 12, function (i) { [-1, 1].forEach(function (s) { var r = 3 + R() * 4, p = K.at(i, s * (hw + 16 + r + R() * 14)), c = sweets[(R() * sweets.length) | 0]; (drops[c] = drops[c] || []).push([p.x, gy, p.z, r, r * 1.2, r, 0]); }); });
  K.scatter(K.n(120), hw + 14, 260, function (x, z) { var r = Math.max(2, Math.min(3 + R() * 9, (K.distToRoad(x, z) - hw - 8) * 0.4)), c = sweets[(R() * sweets.length) | 0]; (drops[c] = drops[c] || []).push([x, gy, z, r, r * 1.1, r, 0]); });
  var domeGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  Object.keys(drops).forEach(function (c) { K.inst(domeGeo, K.std(c, { roughness: 0.15, metalness: 0.05 }), drops[c], { shadow: true }); });
  K.mark('Gumdrop hills');

  // candy canes: a striped post with a hook, both sides of the chicane
  var hook = new THREE.TorusGeometry(1.6, 0.45, 8, 16, Math.PI), hooks = [], canes = [];
  K.zoneEach('candy-canes', 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 8)), h = 9 + R() * 3, a = K.heading(i) + (s > 0 ? 0 : Math.PI);
    canes.push([p.x, gy + h / 2, p.z, 0.45, h, 0.45, 0]); hooks.push([p.x + Math.sin(a + Math.PI / 2) * 1.6, gy + h, p.z + Math.cos(a + Math.PI / 2) * 1.6, 1, 1, 1, a]); }); });
  K.inst(K.cyl(10), caneMat, canes, { shadow: true }); K.inst(hook, caneMat, hooks);
  K.mark('Candy canes');

  // the giant cupcake inside the caramel carousel
  var cz0 = K.zone('caramel-carousel')[0] + 4, cz = K.at(cz0, -80), wrap = K.tex(256, 64, function (x, w, h) { for (var k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#ff9ac9' : '#ffd6ea'; x.fillRect(k * 16, 0, 16, h); } });
  var cake = K.mesh(K.cyl(24, 1.25), K.std('#ffffff', { map: wrap, roughness: 0.6 }), cz.x, gy + 9, cz.z, 22, 18, 22, 0, { shadow: true });
  if (cake) {
    K.mesh(K.sphere(24), K.std('#fff4fb', { roughness: 0.4 }), cz.x, gy + 20, cz.z, 27, 13, 27, 0, { force: true, shadow: true });
    K.mesh(K.sphere(20), K.std('#ffb3dc', { roughness: 0.4 }), cz.x, gy + 29, cz.z, 17, 9, 17, 0, { force: true });
    K.mesh(K.sphere(16), K.std('#e8173a', { roughness: 0.15 }), cz.x, gy + 39.5, cz.z, 4.2, 4.2, 4.2, 0, { force: true });
    var spr = []; for (var q = 0; q < 70; q++) { var a = R() * 6.28, rr = 6 + R() * 18, yy = gy + 20 + (1 - rr / 27) * 12; spr.push([cz.x + Math.cos(a) * rr, yy + 1, cz.z + Math.sin(a) * rr, 0.5, 2, 0.5, R() * 6]); }
    sweets.slice(0, 3).forEach(function (c, k) { K.inst(K.box(), K.std(c, { roughness: 0.4 }), spr.filter(function (_, n) { return n % 3 === k; }), { force: true }); });
    K.mark('Giant cupcake');
    K.view({ i: K.zone('caramel-carousel')[0] - 60, lat: 6, up: 7, look: cz0, lookLat: -80, lookUp: 14, fov: 62 });
  }

  // the wafer bridge: wafer-textured deck skirts on both sides of the raised road
  var wafer = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#e8b56a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b97f3a'; x.lineWidth = 6; for (var k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16, h); x.stroke(); x.beginPath(); x.moveTo(0, k * 16); x.lineTo(w, k * 16); x.stroke(); } }, [1, 1]);
  var wmat = K.std('#ffffff', { map: wafer, roughness: 0.8 }), wb = 0;
  K.zoneEach('wafer-bridge', 22, function (i) { if (K.under(i, 2 * hw - 4, 3.5, wmat)) wb++; });
  K.view({ i: K.zone('gumdrop-hills')[0] + 10, lat: 0, up: 4, look: K.zoneMid('wafer-bridge'), lookUp: 10, fov: 70 });
  if (wb) K.mark('Wafer bridge');

  // marshmallow fields
  var mm = { '#ffffff': [], '#ffd1ea': [], '#d8f4ff': [] }, mk = Object.keys(mm);
  K.zoneEach('marshmallow-esses', 9, function (i) { [-1, 1].forEach(function (s) { if (R() < 0.4) return; var p = K.at(i, s * (hw + 22 + R() * 30)), r = 2 + R() * 1.6; mm[mk[(R() * 3) | 0]].push([p.x, gy + r * 0.9, p.z, r, r * 1.8, r, R() * 6]); }); });
  mk.forEach(function (c) { K.inst(K.cyl(14), K.std(c, { roughness: 0.95 }), mm[c]); });
  K.mark('Marshmallow fields');

  // frosted donut hoop over the home straight and spinning pinwheel candies by the start
  if (K.hoop(K.zoneMid('home'), K.std('#ff9ad5', { roughness: 0.35 }), { tube: 0.16 })) K.mark('Donut hoop');
  var wheels = [], pin = K.tex(128, 128, function (x, w, h) { x.translate(64, 64); for (var a = 0; a < 8; a++) { x.fillStyle = a % 2 ? '#ffffff' : sweets[a % 6]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 64, a * Math.PI / 4, (a + 1) * Math.PI / 4); x.fill(); } });
  K.zoneEach('start', 60, function (i) { var s = (i / 60 | 0) % 2 ? 1 : -1, p = K.at(i, s * (hw + 16)), h = 12;
    if (!K.mesh(K.cyl(6), K.std('#ffffff'), p.x, gy + h / 2, p.z, 0.5, h, 0.5, 0)) return;
    var w = K.mesh(discGeo, K.std('#ffffff', { map: pin, roughness: 0.3 }), p.x, gy + h + 3, p.z, 4.5, 4.5, 0.6, K.heading(i) + Math.PI / 2, { force: true }); if (w) { w.userData.fx = true; wheels.push(w); } });
  K.anim(function (t, dt) { wheels.forEach(function (w, k) { w.rotateZ(dt * (1.2 + k * 0.1)); }); });
  if (wheels.length) K.mark('Pinwheel candies');

  // cotton-candy clouds drifting overhead, sprinkles on the meadow, ice-cream mountains far away
  var puffs = { '#ffc4e6': [], '#c4ecff': [] };
  for (var c2 = 0; c2 < K.n(36); c2++) { var a2 = R() * 6.28, d2 = 300 + R() * 700, s2 = 20 + R() * 30; puffs[c2 % 2 ? '#ffc4e6' : '#c4ecff'].push([K.center.x + Math.cos(a2) * d2, gy + 120 + R() * 90, K.center.z + Math.sin(a2) * d2, s2, s2 * 0.6, s2, 0]); }
  Object.keys(puffs).forEach(function (c) { K.inst(K.ico(1), K.std(c, { roughness: 1, flatShading: true }), puffs[c], { force: true, kind: 'far' }); });
  var spr2 = {}; K.scatter(K.n(260), hw + 8, 200, function (x, z) { var c = sweets[(R() * 6) | 0]; (spr2[c] = spr2[c] || []).push([x, gy + 0.25, z, 0.5, 0.5, 2, R() * 6]); });
  Object.keys(spr2).forEach(function (c) { K.inst(K.box(), K.std(c, { roughness: 0.5 }), spr2[c], { receive: false }); });
  var cones = [], scoops = { '#ffb3dc': [], '#fff1c8': [], '#b8f0d8': [] }, sk = Object.keys(scoops);
  for (var m = 0; m < K.n(18); m++) { var a3 = m / K.n(18) * 6.28 + R() * 0.2, d3 = 800 + R() * 350, h3 = 140 + R() * 120, x3 = K.center.x + Math.cos(a3) * d3, z3 = K.center.z + Math.sin(a3) * d3;
    cones.push([x3, gy + h3 / 2, z3, h3 * 0.28, h3, h3 * 0.28, Math.PI]); scoops[sk[m % 3]].push([x3, gy + h3 + h3 * 0.12, z3, h3 * 0.34, h3 * 0.3, h3 * 0.34, 0]); }
  var coneGeo = new THREE.ConeGeometry(1, 1, 10); coneGeo.rotateX(Math.PI);
  K.inst(coneGeo, K.std('#e2a35a', { flatShading: true }), cones, { kind: 'far' });
  sk.forEach(function (c) { K.inst(K.sphere(12), K.std(c, { flatShading: true }), scoops[c], { kind: 'far' }); });
  K.mark('Ice-cream mountains');
};
