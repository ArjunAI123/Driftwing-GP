/* Starfall Ridge scenery: the observatory the summit loop circles, rock ridges under the mountain road,
   lantern posts, ice spires in the crevasse under the jump, valley dishes and meteors. */
APEX_THEMES.starpeak = {
  top: '#050818', hor: '#24325e', bot: '#0a0d1a', sun: [0.3, 0.35, -0.55], sunCol: '#9fb4ff', sunI: 1.0,
  hemiSky: '#5a6aa8', hemiGround: '#151a2c', hemiI: 0.6, ground: '#d8e0f0', groundB: '#c0cbe0', fog: [320, 2700], fogCol: '#1a2140', exp: 1.15,
  road: '#2a2d36', line: '#cfe0ff', curbA: '#3a6dff', curbB: '#e8eeff', wall: '#d8e2f4', stripe: '#3a6dff', concrete: '#5a6478',
  scenery: 'pines', mountain: '#1c2236', leaf: '#16261e', trunk: '#2a2018', stars: 1, aurora: 0.8, night: true, bloom: 0.55, bloomTh: 0.8
};
APEX_SCENERY['starfall-ridge-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var white = K.std('#e8ecf4', { metalness: 0.3, roughness: 0.35 }), dark = K.std('#2a2f3c', { metalness: 0.4, roughness: 0.5 }), ridgeM = K.std('#3a4258', { flatShading: true, roughness: 1 });
  K.gantry(30, 'DRIFTWING GP', { bg: '#0c1226', fg: '#7fb4ff', lamp: '#bcd4ff' });
  K.brand(4, { bg: '#0c1226', fg: '#7fb4ff' });

  // the mountain: rock under every raised stretch of road
  for (var ri = 0; ri < N; ri += 18) if (!(T.flag[ri] & 1) && T.py[ri] - gy > 5) K.platform(K.cyl(6, 0.6), ridgeM, T.px[ri], T.pz[ri], hw + 9, hw + 9, R() * 3);
  K.mark('Rock ridge');

  // the observatory inside the summit loop
  var oc = K.centroid('observatory'), top = K.maxRoadY(K.zoneMid('observatory'), 200);
  K.platform(K.cyl(20), ridgeM, oc.x, oc.z, 40, 40, 0, { maxTop: top + 2 });
  var base = K.mesh(K.cyl(28), K.std('#c8ccd6'), oc.x, top + 7, oc.z, 16, 12, 16, 0, { shadow: true });
  if (base) {
    var dome = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), white); dome.position.set(oc.x, top + 13, oc.z); dome.castShadow = true; dome.userData.kit = true; K.world.add(dome);
    var slit = K.mesh(K.box(), K.glow('#ffd9a0'), oc.x, top + 21, oc.z, 3, 12, 32, 0, { force: true });
    K.anim(function (t) { dome.rotation.y = t * 0.05; if (slit) slit.rotation.y = t * 0.05; });
    K.mark('Summit observatory');
  }
  K.view({ i: K.zone('observatory')[0] - 40, lat: 0, up: 6, look: K.zoneMid('observatory'), lookUp: 8, fov: 70 });

  // ice spires in the crevasse below the jump
  var ice = [];
  for (var i = 0; i < N; i++) if ((T.flag[i] & 1) && !(T.flag[i] & 16)) { for (var q = 0; q < 3; q++) { var p = K.at(i, (R() * 2 - 1) * hw), h = Math.max(4, T.py[i] - gy - 6); ice.push([p.x, gy + h / 2, p.z, 1.6 + R() * 2, h * (0.6 + R() * 0.4), 1.6 + R() * 2, R() * 6]); } i += 3; }
  K.inst(K.cone(5), K.std('#bfe6ff', { emissive: '#4aa0ff', emissiveIntensity: 0.6, roughness: 0.15, flatShading: true }), ice);
  K.mark('Ice spires under the crevasse jump');

  // lantern posts on the hairpins and ridge
  var posts = [];
  for (i = 0; i < N; i += 40) { if (T.flag[i] & 13) continue; var s2 = (i / 40 | 0) % 2 ? 1 : -1, pp = K.at(i, s2 * (hw + 5.5)); posts.push([pp.x, pp.y + 2, pp.z, 0.3, 4, 0.3, 0]); K.sprite(pp.x, pp.y + 4.4, pp.z, 3.5, '#ffd28a'); }
  K.inst(K.box(), dark, posts);
  K.mark('Lantern posts');

  // radio dishes in the valley under the glide (well off the glide line)
  var vz = K.zone('launch'), vmid = K.wrap(vz[0] + ((vz[1] - vz[0] + N) % N) * 0.6), dishM = K.std('#dfe4ee', { side: THREE.DoubleSide, metalness: 0.35, roughness: 0.4 }), made = 0;
  for (var k = 0; k < 3; k++) {
    var dp = K.at(vmid + (k - 1) * 110, (k % 2 ? 1 : -1) * (hw + 150 + R() * 40));
    if (!K.mesh(K.cyl(8), dark, dp.x, gy + 9, dp.z, 1.8, 18, 1.8, 0)) continue;
    var dish = new THREE.Mesh(new THREE.SphereGeometry(16, 28, 10, 0, Math.PI * 2, 0, 0.8), dishM); dish.position.set(dp.x, gy + 22, dp.z); dish.rotation.x = Math.PI * 0.7; dish.userData.kit = true; K.world.add(dish); made++;
  }
  if (made) K.mark('Valley radio dishes');

  var met = [];
  for (k = 0; k < 4; k++) { var mm = K.mesh(K.box(), K.glow('#d8e8ff', { additive: true, opacity: 0.9 }), K.center.x, 3000, K.center.z, 1.4, 1.4, 120, 0, { force: true }); mm.userData.fx = true; met.push(mm); }
  K.anim(function (t) { met.forEach(function (m, j) { var per = 5 + j * 1.7, ph = ((t + j * 2.1) % per) / per, a = Math.floor((t + j * 2.1) / per) * 1.9 + j; m.visible = ph < 0.2; m.position.set(K.center.x + Math.cos(a) * 1500 - Math.sin(a) * ph * 2400, 1100 - ph * 900, K.center.z + Math.sin(a) * 1500 + Math.cos(a) * ph * 2400); m.rotation.set(0.35, a + Math.PI / 2, 0); }); });
};
