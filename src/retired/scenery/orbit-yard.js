/* Orbit Yard scenery: a coastal spaceport at sunset. Runway lights, the vehicle assembly hall,
   a lattice launch tower inside the gantry spiral, a rocket venting on its pad beside the glide,
   radar dishes that sweep, and the fuel farm. */
APEX_THEMES.launch = {
  top: '#2b4f8f', hor: '#ffc79a', bot: '#7a6a5a', sun: [-0.62, 0.17, 0.5], sunCol: '#ffc48a', sunI: 2.4,
  hemiSky: '#ffd9b8', hemiGround: '#6a5a48', hemiI: 0.78, ground: '#c8b08a', groundB: '#b39a72', fog: [420, 3200], exp: 1.0,
  road: '#363636', line: '#ffffff', curbA: '#ff6a1a', curbB: '#ffffff', wall: '#f2f2f2', stripe: '#ff6a1a', concrete: '#b8b2a8',
  scenery: 'none', mountain: '#8a7a6a', clouds: 0.35, cloudCol: '#ffd6b5'
};
APEX_SCENERY['orbit-yard'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var white = K.std('#f2f2f0', { roughness: 0.45 }), orange = K.std('#ff6a1a', { roughness: 0.5 }), steel = K.std('#8a929e', { metalness: 0.7, roughness: 0.35 });
  var redSteel = K.std('#c8352a', { metalness: 0.5, roughness: 0.45 }), conc = K.std('#b8b2a8', { roughness: 0.9 });
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);

  // runway edge lights
  var lights = [];
  K.zoneEach('runway', 9, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 5.2)); lights.push([p.x, gy + 0.4, p.z, 0.6, 0.5, 0.6, 0]); }); });
  K.inst(K.box(), K.glow('#6ab8ff'), lights);
  K.mark('Runway lights');

  // vehicle assembly hall
  var hi = K.zoneMid('hall'), hs = K.outside(hi), hp = K.at(hi, hs * (hw + 95)), rot = K.heading(hi);
  var stripeT = K.tex(128, 256, function (x, w, h) { x.fillStyle = '#e8e8e4'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9cbcf'; for (var k = 0; k < 16; k++) x.fillRect(k * 8, 0, 2, h); x.fillStyle = '#2a5fb0'; x.fillRect(0, 16, w, 20); x.fillStyle = '#d8262b'; x.fillRect(0, 40, w, 10); }, [4, 1]);
  if (K.mesh(K.box(), K.std('#ffffff', { map: stripeT, roughness: 0.7 }), hp.x, gy + 45, hp.z, 120, 90, 90, rot, { shadow: true })) {
    K.mesh(K.box(), K.std('#5a6270'), hp.x - Math.sin(rot) * 0, gy + 30, hp.z, 30, 60, 91, rot);
    K.mark('Assembly hall');
  }

  // launch tower inside the gantry spiral
  var gc = K.centroid('gantry'), tower = [];
  for (var y = 0; y < 96; y += 6) {
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (o) { tower.push([gc.x + o[0], gy + y + 3, gc.z + o[1], 0.9, 6, 0.9, 0]); });
    tower.push([gc.x, gy + y + 6, gc.z, 11, 0.6, 11, 0]);
  }
  K.inst(K.box(), redSteel, tower, { shadow: true });
  for (var arm = 0; arm < 3; arm++) K.mesh(K.box(), steel, gc.x + 10, gy + 40 + arm * 20, gc.z, 12, 1.2, 2, 0);
  K.sprite(gc.x, gy + 100, gc.z, 10, '#ff3030');
  K.mark('Launch tower');

  // rocket on its pad, well clear of the glide line, venting steam
  var gz = K.zone('glide'), mid = K.wrap(gz[0] + ((gz[1] - gz[0] + N) % N) * 0.55), rs = K.outside(mid), rp = K.at(mid, rs * (hw + 120));
  if (K.mesh(K.cyl(24), conc, rp.x, gy + 3, rp.z, 26, 6, 26, 0, { shadow: true })) {
    K.mesh(K.cyl(24), white, rp.x, gy + 38, rp.z, 5, 64, 5, 0, { shadow: true });
    K.mesh(K.cone(24), white, rp.x, gy + 78, rp.z, 5, 16, 5, 0, { shadow: true });
    K.mesh(K.cyl(24), K.std('#1c1d22'), rp.x, gy + 50, rp.z, 5.05, 3, 5.05, 0);
    [-1, 1].forEach(function (s) { K.mesh(K.cyl(16), white, rp.x + s * 7.5, gy + 26, rp.z, 2.4, 40, 2.4, 0, { shadow: true }); K.mesh(K.cone(16), orange, rp.x + s * 7.5, gy + 49, rp.z, 2.4, 6, 2.4, 0); });
    for (var f = 0; f < 4; f++) { var a = f * Math.PI / 2; K.mesh(K.box(), orange, rp.x + Math.cos(a) * 5.5, gy + 10, rp.z + Math.sin(a) * 5.5, 0.4, 8, 4, -a); }
    var steam = K.points(K.n(180), function () { return [rp.x + (R() - 0.5) * 30, gy + R() * 20, rp.z + (R() - 0.5) * 30]; }, '#f4f4f4', 6, { round: true, opacity: 0.45 });
    var sp = steam.geometry.attributes.position;
    K.anim(function (t, dt) { for (var q = 0; q < sp.count; q++) { var yy = sp.getY(q) + dt * (3 + (q % 5)); if (yy > gy + 28) yy = gy + 1; sp.setY(q, yy); } sp.needsUpdate = true; });
    K.mark('Rocket on the pad');
  }
  K.view({ i: K.zone('launch')[0] - 60, lat: 0, up: 6, look: mid, lookLat: rs * 120, lookUp: 50, fov: 70 });

  // radar dishes sweeping the sky
  var dishes = [];
  for (var dI = 0; dI < 3; dI++) {
    var di = K.wrap(K.zoneMid('fuel') + (dI - 1) * 120), dp = K.at(di, -K.outside(di) * (hw + 45));
    if (!K.mesh(K.cyl(8), steel, dp.x, gy + 6, dp.z, 1.2, 12, 1.2, 0)) continue;
    var dish = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 10, 0, Math.PI * 2, 0, 0.9), K.std('#f2f2f0', { side: THREE.DoubleSide, metalness: 0.3 }));
    dish.position.set(dp.x, gy + 15, dp.z); dish.rotation.x = Math.PI * 0.62; dish.userData.kit = true; dish.castShadow = true;
    var piv = new THREE.Group(); piv.position.set(0, 0, 0); piv.userData.kit = true; K.world.add(piv); piv.add(dish); dishes.push({ d: dish, x: dp.x, z: dp.z });
  }
  K.anim(function (t) { dishes.forEach(function (o, j) { o.d.rotation.z = t * 0.3 + j * 2; }); });
  if (dishes.length) K.mark('Radar dishes');

  // fuel farm: spherical tanks on legs
  var tanks = [], legs = [];
  K.zoneEach('fuel', 60, function (i) {
    var p = K.at(i, K.outside(i) * (hw + 40)), r = 7 + R() * 3;
    tanks.push([p.x, gy + r + 5, p.z, r, r, r, 0]); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o) { legs.push([p.x + o[0] * r * 0.6, gy + (r + 5) / 2, p.z + o[1] * r * 0.6, 0.6, r + 5, 0.6, 0]); });
  });
  K.inst(K.sphere(20), K.std('#f4f4f2', { metalness: 0.4, roughness: 0.3 }), tanks, { shadow: true });
  K.inst(K.box(), steel, legs);
  K.mark('Fuel farm');
};
