/* Desert Drift scenery: rolling sand dunes, saguaro cacti, mesas round the hairpin, a palm-ringed oasis and
   tumbleweeds rolling across the dust bowl. */
APEX_SCENERY['desert-drift'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw;
  var sand = K.std('#e8c07a', { roughness: 1 }), rock = K.std('#b4562e', { flatShading: true, roughness: 0.95 }), band = K.std('#d9824f', { flatShading: true });
  K.gantry(25, 'DRIFTWING GP');
  K.brand(5);
  var dunes = []; K.scatter(K.n(70), hw + 18, 320, function (x, z) { var r = 18 + R() * 40; dunes.push([x, gy - r * 0.55, z, r, r * 0.7, r * 1.6, R() * 6]); });
  K.inst(K.sphere(14), sand, dunes);
  K.mark('Sand dunes');
  var trunks = [], arms = []; K.scatter(K.n(110), hw + 10, 240, function (x, z) { var h = 5 + R() * 6, a = R() * 6; trunks.push([x, gy + h / 2, z, 0.8, h, 0.8, 0]); arms.push([x + Math.cos(a) * 1.2, gy + h * 0.6, z + Math.sin(a) * 1.2, 0.5, h * 0.4, 0.5, a]); });
  K.inst(K.cyl(8), K.std('#4f7a3a'), trunks, { shadow: true }); K.inst(K.cyl(8), K.std('#4f7a3a'), arms);
  K.mark('Cacti');
  var mc = K.centroid('mesa-hairpin');
  for (var k = 0; k < 4; k++) { var a = k * 1.6, d = 140 + R() * 60, x = mc.x + Math.cos(a) * d, z = mc.z + Math.sin(a) * d, h = 30 + R() * 30; if (K.mesh(K.cyl(9), rock, x, gy + h / 2, z, 30, h, 30, R() * 3, { shadow: true })) K.mesh(K.cyl(9), band, x, gy + h * 0.3, z, 32, h * 0.2, 32, 0); }
  K.mark('Mesas');
  var oz = K.zoneMid('oasis'), op = K.at(oz, -K.outside(oz) * (hw + 45));
  if (K.sheet(op.x, op.z, 70, 50, gy + 0.08, K.std('#3fb6c9', { roughness: 0.1 }), K.heading(oz))) {
    var palms = [], fronds = []; for (var q = 0; q < 10; q++) { var pa = q / 10 * 6.28, px = op.x + Math.cos(pa) * 42, pz = op.z + Math.sin(pa) * 32; palms.push([px, gy + 6, pz, 0.7, 12, 0.7, 0]); fronds.push([px, gy + 12.5, pz, 6, 1.4, 6, pa]); }
    K.inst(K.cyl(6), K.std('#7a5a3a'), palms); K.inst(K.cone(7), K.std('#3f8f3a', { flatShading: true }), fronds);
    K.mark('Oasis');
  }
  // tumbleweeds, each rocking where it lies (never on the road)
  var weeds = [], wm = K.std('#a07a46', { wireframe: true });
  K.scatter(K.n(14), hw + 14, 160, function (x, z) { var m = K.mesh(K.ico(1), wm, x, gy + 1.4, z, 1.4, 1.4, 1.4, 0); if (!m) return false; weeds.push(m); });
  K.anim(function (t) { weeds.forEach(function (m, k) { m.rotation.x = Math.sin(t * 1.3 + k) * 0.6; m.position.y = gy + 1.4 + Math.abs(Math.sin(t * 1.3 + k)) * 0.5; }); });
  K.mark('Tumbleweeds');
  K.view({ i: K.zone('dune-sweep')[0], lat: -30, up: 12, look: K.zoneMid('dune-sweep'), lookUp: 0, fov: 64 });
};
