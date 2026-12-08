/* Gumdrop Gulch scenery: a sweet-shop valley. Lollipop trees along the lane, a chocolate river under the jump,
   glossy gumdrop hills, candy-stripe posts and a frosted-donut hoop over the home straight. */
APEX_THEMES.candy = {
  top: '#ff7ac8', hor: '#ffe1f2', bot: '#9fe8c8', sun: [0.4, 0.55, 0.4], sunCol: '#fff4fb', sunI: 2.6,
  hemiSky: '#ffe6f6', hemiGround: '#7fd6b0', hemiI: 1.0, ground: '#9ff0cf', groundB: '#86e3bf', fog: [500, 2400], fogCol: '#ffe1f2', exp: 1.05,
  road: '#4a3a40', line: '#ffffff', curbA: '#ff3d8b', curbB: '#ffffff', wall: '#fff3fa', stripe: '#ff3d8b', concrete: '#f4c6a0',
  scenery: 'none', mountain: '#ffb3dc', clouds: 0.5, cloudCol: '#ffffff'
};
APEX_SCENERY['gumdrop-gulch'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw;
  var sweets = ['#ff4f9a', '#ffd23f', '#3fd0ff', '#7dff6a', '#b46bff', '#ff8a3d'];
  K.gantry(25, 'DRIFTWING GP', { bg: '#ff3d8b', fg: '#ffffff' });
  K.brand(4, { bg: '#5a2a4a' });

  // lollipop trees: a stick and a big candy disc
  var sticks = [], pops = {};
  ['lollipop-lane', 'caramel-curve'].forEach(function (zn) {
    K.zoneEach(zn, 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 9 + R() * 8)), h = 7 + R() * 5, c = sweets[(R() * sweets.length) | 0];
      sticks.push([p.x, gy + h / 2, p.z, 0.35, h, 0.35, 0]); (pops[c] = pops[c] || []).push([p.x, gy + h + 2, p.z, 3.2, 3.2, 0.9, K.heading(i)]); }); });
  });
  K.inst(K.cyl(6), K.std('#ffffff'), sticks);
  Object.keys(pops).forEach(function (c) { K.inst(K.cyl(18), K.std(c, { roughness: 0.25 }), pops[c].map(function (p) { return p; }), { shadow: true }); });
  K.mark('Lollipop trees');

  // the chocolate river under the jump
  var rz = K.zoneMid('choc-river'), rp = K.at(rz, 0);
  K.sheet(rp.x, rp.z, 300, 60, gy + 0.08, K.std('#5b3216', { roughness: 0.25, metalness: 0.1 }), K.heading(rz) + Math.PI / 2);
  K.mark('Chocolate river');
  K.view({ i: K.zone('choc-river')[0] - 40, lat: 30, up: 10, look: rz, lookUp: 0, fov: 62 });

  // gumdrop hills: glossy domes in every candy colour
  var drops = {};
  K.scatter(K.n(90), hw + 14, 220, function (x, z) { var r = 4 + R() * 9, c = sweets[(R() * sweets.length) | 0]; (drops[c] = drops[c] || []).push([x, gy + r * 0.25, z, r, r * 1.1, r, 0]); });
  Object.keys(drops).forEach(function (c) { K.inst(K.sphere(16), K.std(c, { roughness: 0.2 }), drops[c], { shadow: true }); });
  K.mark('Gumdrop hills');

  // candy-stripe posts
  var stripe = K.tex(32, 128, function (x, w, h) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff2d6a'; for (var k = -4; k < 12; k++) { x.beginPath(); x.moveTo(0, k * 16); x.lineTo(w, k * 16 + 12); x.lineTo(w, k * 16 + 22); x.lineTo(0, k * 16 + 10); x.fill(); } });
  var caneMat = K.std('#ffffff', { map: stripe, roughness: 0.3 }), canes = [];
  K.zoneEach('candy-canes', 18, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 8)), h = 9 + R() * 4; canes.push([p.x, gy + h / 2, p.z, 0.9, h, 0.9, R() * 6]); }); });
  K.inst(K.cyl(10), caneMat, canes, { shadow: true });
  K.mark('Candy-stripe posts');

  // frosted donut over the home straight
  if (K.hoop(K.zoneMid('home'), K.std('#ff9ad5', { roughness: 0.35 }), { tube: 0.16 })) K.mark('Donut hoop');
  // far candy mountains
  K.ring(K.cone(6), K.std('#ffb3dc', { flatShading: true }), K.n(26), 700, 1100, 120, 260, 120, 220);
};
