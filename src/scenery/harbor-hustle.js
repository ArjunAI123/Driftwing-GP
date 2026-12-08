/* Harbor Hustle scenery: open water, stacks of shipping containers, tall dock cranes, moored boats, pier
   pilings and a striped lighthouse with a turning lamp. */
APEX_SCENERY['harbor-hustle'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw;
  K.gantry(30, 'DRIFTWING GP', { bg: '#0d3b66', fg: '#ffcf1a' });
  K.brand(4);
  // pier pilings under the whole road
  var wood = K.std('#6b4a2e', { roughness: 0.95 }); for (var i = 0; i < K.N; i += 24) if (!(T.flag[i] & 1)) { K.under(i, 2.2, 2.2, wood); }
  K.mark('Pier pilings');
  // shipping containers
  var cols = ['#c0392b', '#2471a3', '#f1c40f', '#27ae60', '#e67e22', '#7d3c98'], boxes = {};
  K.zoneEach('containers', 9, function (i) { [-1, 1].forEach(function (s) { var stack = 1 + (R() * 3 | 0); for (var k = 0; k < stack; k++) { var p = K.at(i, s * (hw + 9 + R() * 4)), c = cols[(R() * cols.length) | 0];
    (boxes[c] = boxes[c] || []).push([p.x, T.py[i] - 1 + k * 2.7 + 1.3, p.z, 2.5, 2.6, 6.2, K.heading(i)]); } }); });
  Object.keys(boxes).forEach(function (c) { K.inst(K.box(), K.std(c, { roughness: 0.6, metalness: 0.2 }), boxes[c], { shadow: true }); });
  K.mark('Container stacks');
  // dock cranes
  var legs = [], booms = [], yellow = K.std('#f2b705', { metalness: 0.4, roughness: 0.5 });
  K.zoneEach('crane-row', 60, function (i) { var p = K.at(i, -(hw + 18)), top = T.py[i] + 34;
    legs.push([p.x, (gy + top) / 2, p.z, 1.6, top - gy, 1.6, 0]); booms.push([p.x, top, p.z, 40, 1.6, 1.6, K.heading(i) + Math.PI / 2]); });
  K.inst(K.box(), yellow, legs, { shadow: true }); K.inst(K.box(), yellow, booms, { shadow: true });
  K.mark('Dock cranes');
  // the lighthouse and its lamp
  var lz = K.zoneMid('lighthouse'), lp = K.at(lz, K.outside(lz) * (hw + 40));
  var band = K.tex(32, 128, function (x, w, h) { for (var k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#d62828'; x.fillRect(0, k * 16, w, 16); } });
  if (K.mesh(K.cyl(16, 0.7), K.std('#ffffff', { map: band }), lp.x, gy + 22, lp.z, 5, 44, 5, 0, { shadow: true })) {
    var lamp = K.sprite(lp.x, gy + 46, lp.z, 22, '#fff2b0', { force: true });
    K.anim(function (t) { if (lamp) lamp.material.opacity = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.4)); });
    K.mark('Lighthouse');
  }
  K.view({ i: K.zone('pier-jump')[0] - 30, lat: 28, up: 10, look: K.zoneMid('pier-jump'), lookUp: 0, fov: 62 });
  // boats
  var hulls = [], cabins = [];
  K.scatter(K.n(30), hw + 30, 300, function (x, z) { var a = R() * 6; hulls.push([x, gy + 0.6, z, 5, 1.6, 14, a]); cabins.push([x, gy + 2.4, z, 3.6, 2.2, 4.5, a]); });
  K.inst(K.box(), K.std('#f4f1ea'), hulls); K.inst(K.box(), K.std('#1d3557'), cabins);
  K.mark('Boats');
};
