/* Prism Ribbon scenery: star hoops the ribbon passes through, crystal platforms under the hops, the
   ringed planet the spiral winds round, a sea of cloud, floating crystals and bead strings. */
APEX_THEMES.rainbow = {
  top: '#05021a', hor: '#2a1a6a', bot: '#04020c', sun: [0.2, 0.4, -0.6], sunCol: '#a8b4ff', sunI: 0.8,
  hemiSky: '#8a7cff', hemiGround: '#140a30', hemiI: 0.65, ground: '#0a0820', groundB: '#140f38', fog: [700, 4600], fogCol: '#1a1050', exp: 1.1,
  glassRoad: true, road: '#120a22', line: '#ffffff', curbA: '#ff3fb4', curbB: '#ffffff', wall: '#1b1240', stripe: '#7af0ff', concrete: '#2a1f55',
  neon: true, bloom: 0.7, bloomTh: 0.7, glowA: '#7af0ff', glowB: '#ff3fb4', scenery: 'none', noMountains: true, stars: 1, aurora: 0.4, mountain: '#120a26'
};
APEX_SCENERY['prism-ribbon-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, N = K.N, hw = K.hw;
  K.gantry(30, 'DRIFTWING GP', { bg: '#160a2c', fg: '#25e6ff', lamp: '#ff7af0' });
  K.brand(4, { bg: '#160a2c', fg: '#25e6ff' });
  var hues = ['#7af0ff', '#ff7af0', '#ffe36a', '#9b7aff', '#7aff9e'];

  // star hoops: the ribbon threads through them on the open sweep, each crowned with a star
  var shape = new THREE.Shape();
  for (var k = 0; k < 10; k++) { var a = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 0.42 : 1; if (k) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  var starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }); starGeo.center();
  var starMat = K.std('#ffe36a', { emissive: '#ffcf1a', emissiveIntensity: 1.6 }), stars = [], hoops = 0;
  K.zoneEach('star-ring', 60, function (i, f) {
    var h = K.hoop(i, K.glow(hues[hoops % hues.length]), { tube: 0.04 }); if (!h) return; hoops++;
    var a2 = K.at(i, 0), st = new THREE.Mesh(starGeo, starMat); st.position.set(a2.x, h.position.y + h.scale.x + 4, a2.z); st.scale.setScalar(6); st.rotation.y = K.heading(i); st.userData.kit = true; st.userData.fx = true; K.world.add(st); stars.push(st);
  });
  K.anim(function (t) { stars.forEach(function (s, j) { s.rotation.z = t * 0.8 + j; }); });
  K.mark('Star hoops (' + hoops + ')');
  K.view({ i: K.zone('star-ring')[0] - 30, lat: 0, up: 5, look: K.zone('star-ring')[0] + 120, lookUp: 6, fov: 70 });

  // crystal platforms under the hops
  K.embank('platforms', 8, 2 * hw + 8, K.std('#9b7aff', { emissive: '#4a2aa0', emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.3, flatShading: true }), K.cyl(6), { min: 1 });
  K.mark('Crystal platforms');

  // the ringed planet inside the spiral
  var pc = K.centroid('planet'), py = (K.maxRoadY(K.zone('planet')[0], 0) + K.maxRoadY(K.zone('planet')[1], 0)) / 2, pr = 60;
  if (K.mesh(K.sphere(40), K.std('#6a4aff', { emissive: '#2a1a7a', emissiveIntensity: 0.9, roughness: 0.6 }), pc.x, py, pc.z, pr, pr, pr, 0, { shadow: true })) {
    var ring = K.mesh(K.torus(0.05), K.glow('#ff9ad8', { additive: true, opacity: 0.7 }), pc.x, py, pc.z, pr * 1.35, pr * 1.35, pr * 1.35, 0, { force: true, rx: 1.2 });
    if (ring) { ring.userData.fx = true; K.anim(function (t) { ring.rotation.z = t * 0.1; }); }
    K.mark('Ringed planet');
  }

  // cloud sea, floating crystals, bead strings
  var clouds = [];
  for (k = 0; k < K.n(260); k++) { var cx = K.center.x + (R() * 2 - 1) * (K.center.span + 1400), cz = K.center.z + (R() * 2 - 1) * (K.center.span + 1400), s = 60 + R() * 140; clouds.push([cx, T.groundY + 40 + R() * 30, cz, s, s * 0.22, s * (0.6 + R() * 0.6), R() * 6]); }
  K.inst(K.sphere(10), K.std('#b9a8ff', { emissive: '#3a2a8a', emissiveIntensity: 0.55, roughness: 1, transparent: true, opacity: 0.85 }), clouds);
  var crys = [];
  K.scatter(K.n(40), hw + 40, 300, function (x, z, j) { var y = T.minY + R() * (T.maxY - T.minY + 60) - 10, s2 = 6 + R() * 10; var m = K.mesh(K.ico(0), K.std(hues[j % 5], { emissive: hues[j % 5], emissiveIntensity: 1.1, roughness: 0.15, flatShading: true }), x, y, z, s2 * 0.6, s2 * 1.4, s2 * 0.6, R() * 6); if (!m) return false; crys.push(m); });
  K.anim(function (t, dt) { crys.forEach(function (m, j) { m.rotation.y += dt * (0.3 + (j % 5) * 0.1); }); });
  var beads = [[], [], []], bc = ['#ff3fb4', '#7af0ff', '#ffe36a'];
  for (var i = 0; i < N; i += 7) { if (T.flag[i] & 1) continue; [-1, 1].forEach(function (side) { var p = K.at(i, side * (hw + 6.2), 0); beads[(i / 7 | 0) % 3].push([p.x, p.y - 3.4, p.z, 0.55, 0.55, 0.55, 0]); }); }
  beads.forEach(function (list, j) { K.inst(K.sphere(8), K.glow(bc[j]), list); });
  K.mark('Cloud sea, crystals and beads');
};
