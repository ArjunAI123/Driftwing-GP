/* Quarry Hollow scenery: the spoil heap the road spirals round, the crane whose jib crosses the road,
   the cavern roof with stalactites and crystals, timber scaffolds carrying the zig-zag climb. */
APEX_THEMES.depths = {
  top: '#35577e', hor: '#e9c38e', bot: '#5a4632', sun: [0.55, 0.32, -0.45], sunCol: '#ffd9a6', sunI: 2.5,
  hemiSky: '#ffe2bd', hemiGround: '#5d4630', hemiI: 0.75, ground: '#9b7a52', groundB: '#7d5f3d', fog: [340, 2800], exp: 1.0,
  road: '#3b3631', line: '#f4ede0', curbA: '#e0802a', curbB: '#f4ede0', wall: '#ece4d6', stripe: '#e0802a', concrete: '#a78d6c',
  scenery: 'mesas', rock: '#a8794d', mountain: '#8a6a4c', clouds: 0.35, cloudCol: '#ffe6c8'
};
APEX_SCENERY['quarry-hollow-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var rock = K.std('#8f6a45', { flatShading: true, roughness: 0.95 }), dark = K.std('#4a3a2c', { flatShading: true, roughness: 1 });
  var steel = K.std('#e2a12a', { metalness: 0.5, roughness: 0.45 }), timber = K.std('#8a6238', { roughness: 0.9 });
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // the spoil heap: a stepped mound inside the spiral, and the embankment the road climbs on
  var c = K.centroid('heap');
  // the discs step down 0.5 m apart and the embankment sits between, so no two flat tops share a height (no flicker)
  for (var k = 0; k < 5; k++) K.platform(K.cyl(12, 0.92), k % 2 ? rock : dark, c.x, c.z, 95 - k * 16, 95 - k * 16, k * 0.4, { maxTop: 8 + k * 7, below: 0.5 + k * 0.5 });
  K.embank('heap', 10, 2 * hw + 8, rock, K.box(), { below: 0.2 });
  K.mark('Spoil heap');
  K.view({ i: K.zone('pit')[0] - 20, lat: 0, up: 6, look: K.zone('pit')[1] + 40, lookUp: -4, fov: 70 });

  // crane: its jib swings over the road at the top of the heap
  var ci = K.zoneMid('heap-top'), cp = K.at(ci, K.outside(ci) * (hw + 30)), mast = [];
  for (var y = 0; y < 70; y += 6) [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (o) { mast.push([cp.x + o[0], gy + y + 3, cp.z + o[1], 0.5, 6, 0.5, 0]); });
  K.inst(K.box(), steel, mast, { shadow: true });
  var jibY = Math.max(gy + 66, K.maxRoadY(ci, 60) + 16), jib = new THREE.Group(); jib.position.set(cp.x, jibY, cp.z); jib.userData.kit = true; jib.userData.fx = true; K.world.add(jib);
  var jm = new THREE.Mesh(K.box(), steel); jm.scale.set(2.2, 2.2, 90); jm.position.z = 30; jib.add(jm);
  var hook = new THREE.Mesh(K.box(), dark); hook.scale.set(4, 3, 4); hook.position.set(0, -6, 60); jib.add(hook);
  K.anim(function (t) { jib.rotation.y = K.heading(ci) + Math.PI / 2 + Math.sin(t * 0.15) * 0.6; });
  K.mark('Swinging crane');

  // cavern: roof, stalactites, crystals and a still lake
  K.tunnel('cavern', 16, dark, { roofMat: dark });
  var crystals = [], stal = [];
  K.zoneEach('cavern', 18, function (i) {
    var top = K.maxRoadY(i, 20) + 9; for (var s = 0; s < 3; s++) { var p = K.at(i + R() * 18, (R() * 2 - 1) * hw * 0.8); stal.push([p.x, top - 1.2, p.z, 1.2 + R(), 2.2, 1.2 + R(), R() * 6]); }
    [-1, 1].forEach(function (sd) { var q = K.at(i, sd * (hw + 9 + R() * 6)); crystals.push([q.x, T.py[i] + 1, q.z, 1.2 + R(), 3 + R() * 4, 1.2 + R(), R() * 6]); });
  });
  var st = K.inst(K.cone(6), K.std('#5a4836', { flatShading: true }), stal); if (st) { st.geometry = st.geometry.clone(); st.geometry.rotateX(Math.PI); }
  K.inst(K.ico(0), K.std('#7ff3ff', { emissive: '#36d6ff', emissiveIntensity: 1.6, roughness: 0.2, flatShading: true }), crystals);
  var li = K.zoneMid('cavern'), lp = K.at(li, K.outside(li) * (hw + 60));
  K.sheet(lp.x, lp.z, 80, 80, gy + 0.2, K.std('#1d5f7a', { metalness: 0.4, roughness: 0.08, emissive: '#0b3a52', emissiveIntensity: 0.6 }));
  K.mark('Crystal cavern');

  // timber scaffolds carrying the zig-zag climb
  K.embank('scaffold', 9, 2 * hw + 2, timber, K.box(), { below: 0.4 });
  var sc = []; K.zoneEach('scaffold', 18, function (i) { [-1, 1].forEach(function (sd) { var p = K.at(i, sd * (hw + 6)), h = T.py[i] - gy + 7; sc.push([p.x, gy + h / 2, p.z, 0.5, h, 0.5, 0]); }); });
  K.inst(K.box(), timber, sc, { shadow: true });
  K.mark('Timber scaffolds');

  var motes = K.points(K.n(500), function () { return [c.x + (R() * 2 - 1) * 400, gy + 3 + R() * 40, c.z + (R() * 2 - 1) * 400]; }, '#ffe2b0', 0.5, { opacity: 0.5 });
  K.anim(function (t) { motes.position.x = Math.sin(t * 0.1) * 6; });
};
