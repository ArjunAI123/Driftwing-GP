/* Toy Box Turbo scenery: a giant playroom floor. A tower of building blocks, a toy-block ramp under the jump,
   a toy train running round its own oval, giant crayons, marbles and a big beach ball. */
APEX_SCENERY['toy-box-turbo'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw, THREE = K.THREE;
  var toy = ['#e63946', '#f4a261', '#2a9d8f', '#ffd166', '#457b9d', '#9b5de5'];
  K.gantry(22, 'DRIFTWING GP', { bg: '#e63946', fg: '#ffffff' });
  K.brand(4);
  // building-block tower
  var bt = K.zoneMid('block-tower'), side = K.outside(bt), base = K.at(bt, side * (hw + 22)), blocks = {};
  for (var lvl = 0; lvl < 7; lvl++) for (var q = 0; q < 2; q++) { var c = toy[(lvl * 2 + q) % toy.length]; (blocks[c] = blocks[c] || []).push([base.x + (q - 0.5) * 7 + (R() - 0.5), gy + 3 + lvl * 6, base.z + (R() - 0.5) * 2, 6.5, 6, 6.5, R() * 0.4]); }
  Object.keys(blocks).forEach(function (c) { K.inst(K.box(), K.std(c, { roughness: 0.4 }), blocks[c], { shadow: true }); });
  K.mark('Block tower');
  K.embank('block-jump', 10, 2 * hw + 6, K.std('#ffd166', { roughness: 0.45 }), K.box());
  K.view({ i: K.zone('block-jump')[0] - 30, lat: 24, up: 9, look: K.zoneMid('block-jump'), lookUp: 0, fov: 62 });
  // toy train on its own oval beside the train loop
  var tc = K.centroid('train-loop'), rr = 26, rails = [];
  for (var a = 0; a < 40; a++) { var an = a / 40 * Math.PI * 2; rails.push([tc.x + Math.cos(an) * rr, gy + 0.2, tc.z + Math.sin(an) * rr * 0.6, 1.2, 0.3, 4, -an]); }
  if (K.inst(K.box(), K.std('#6b4a2e'), rails)) {
    var cars = []; for (var w = 0; w < 4; w++) { var m = new THREE.Mesh(K.box(), K.std(toy[w], { roughness: 0.4 })); m.scale.set(3, 2.6, 5); m.castShadow = true; m.userData.kit = true; m.userData.fx = true; K.world.add(m); cars.push(m); }
    K.anim(function (t) { cars.forEach(function (m, k) { var an = t * 0.5 - k * 0.22; m.position.set(tc.x + Math.cos(an) * rr, gy + 1.6, tc.z + Math.sin(an) * rr * 0.6); m.rotation.y = -an; }); });
    K.mark('Toy train');
  }
  // giant crayons lying along the crayon row
  var bodies = {}, tips = {};
  K.zoneEach('crayon-row', 22, function (i) { var s = (i / 22 | 0) % 2 ? 1 : -1, p = K.at(i, s * (hw + 10)), c = toy[(R() * toy.length) | 0], h = K.heading(i);
    (bodies[c] = bodies[c] || []).push([p.x, gy + 7, p.z, 1.8, 14, 1.8, h]); });
  Object.keys(bodies).forEach(function (c) { K.inst(K.cyl(8), K.std(c, { roughness: 0.5 }), bodies[c], { shadow: true }); });
  K.mark('Crayons');
  // marbles and a beach ball
  var marbles = []; K.scatter(K.n(40), hw + 10, 180, function (x, z) { var r = 1.5 + R() * 2; marbles.push([x, gy + r, z, r, r, r, 0]); });
  K.inst(K.sphere(14), K.std('#7fd3ff', { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 }), marbles);
  var ballTex = K.tex(128, 64, function (x, w, h) { var c = ['#ffffff', '#e63946', '#ffd166', '#2a9d8f', '#457b9d', '#ffffff']; for (var k = 0; k < 6; k++) { x.fillStyle = c[k]; x.fillRect(k * w / 6, 0, w / 6 + 1, h); } });
  var bp = null; K.scatter(1, hw + 30, 120, function (x, z) { bp = K.mesh(K.sphere(24), K.std('#ffffff', { map: ballTex, roughness: 0.35 }), x, gy + 9, z, 9, 9, 9, 0, { shadow: true }); if (!bp) return false; });
  K.mark('Marbles and beach ball');
};
