/* Meridian Boulevard scenery: spire towers on the avenue, office blocks whose roofs carry the road,
   the parking garage the helix winds through, a tower the road tunnels under, and the harbour. */
APEX_THEMES.metro = {
  top: '#2a6fd6', hor: '#cfe7ff', bot: '#4a5566', sun: [0.4, 0.62, 0.45], sunCol: '#fff3dc', sunI: 2.8,
  hemiSky: '#d6e8ff', hemiGround: '#4a5060', hemiI: 0.85, ground: '#5d6672', groundB: '#4f5763', fog: [520, 3500], exp: 1.0,
  road: '#34373e', line: '#ffffff', curbA: '#d8262b', curbB: '#ffffff', wall: '#e8edf3', stripe: '#2a6fd6', concrete: '#9aa3ae',
  scenery: 'city', mountain: '#6d7d93', clouds: 0.45
};
APEX_SCENERY['meridian-boulevard-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  K.gantry(30, 'DRIFTWING GP');
  K.brand(4);
  var winT = K.windows('#ffe9b0', '#22303f', 11); winT.repeat.set(3, 8);
  var glass = K.std('#ffffff', { map: winT, emissive: '#ffffff', emissiveMap: winT, emissiveIntensity: 0.25, metalness: 0.5, roughness: 0.25 });
  var conc = K.std('#9aa3ae', { roughness: 0.85 }), white = K.std('#eef1f5', { roughness: 0.5 }), gold = K.std('#d9b45a', { metalness: 0.8, roughness: 0.3 }), yellow = K.std('#f2b91c', { metalness: 0.4, roughness: 0.5 });

  // office blocks: the road runs across their roofs and jumps the streets between them
  var rz = K.zone('rooftops'), a = rz[0], roofs = 0;
  for (var i = rz[0]; i <= rz[1]; i++) {
    var j = K.wrap(i), edge = (T.flag[j] & 1) || i === rz[1];
    if (edge) {
      if (i - a > 12) { var m = K.wrap((a + i) / 2), p = K.at(m, 0); if (K.platform(K.box(), glass, p.x, p.z, 2 * hw + 26, i - a + 2, K.heading(m))) roofs++; }
      while (i < rz[1] && (T.flag[K.wrap(i + 1)] & 1)) i++;
      a = i + 1;
    }
  }
  K.embank('on-ramp', 12, 2 * hw + 6, conc);
  K.embank('roof-corner', 12, 2 * hw + 14, glass);
  K.mark('Rooftop run (' + roofs + ' blocks)');
  // cranes over the street gaps
  for (i = rz[0]; i <= rz[1]; i++) if ((T.flag[K.wrap(i)] & 1) && !(T.flag[K.wrap(i - 1)] & 1)) {
    var cp = K.at(i, hw + 26), mast = []; for (var y = 0; y < T.py[K.wrap(i)] + 40; y += 5) mast.push([cp.x, gy + y + 2.5, cp.z, 2.5, 5, 2.5, 0]);
    K.inst(K.box(), yellow, mast, { shadow: true }); K.mesh(K.box(), yellow, cp.x, gy + T.py[K.wrap(i)] + 42, cp.z, 2, 2, 50, K.heading(i) + 0.7);
  }
  K.view({ i: rz[0] - 40, lat: 0, up: 5, look: K.zoneMid('rooftops'), lookUp: 0, fov: 66 });

  // parking garage: a core inside the helix with floor decks under each lap
  var gc = K.centroid('garage');
  K.platform(K.cyl(16), conc, gc.x, gc.z, 30, 30, 0, { maxTop: T.py[K.zone('garage')[0]] + 14 });
  K.embank('garage', 10, 2 * hw + 4, conc);
  var lamps = []; K.zoneEach('garage', 24, function (i) { var p = K.at(i, 0); lamps.push([p.x, T.py[i] + 9.5, p.z, 4, 0.3, 1, K.heading(i)]); });
  K.inst(K.box(), K.glow('#fff1c8'), lamps);
  K.mark('Parking garage helix');

  // a tower straddling the road: the lobby tunnel
  var li = K.wrap(K.zone('lobby')[1] - 25), lp = K.at(li, 0), lt = K.maxRoadY(li, 60) + 9.5, lh = 140;
  if (K.mesh(K.box(), glass, lp.x, lt + lh / 2, lp.z, 2 * hw + 30, lh, 44, K.heading(li), { shadow: true })) {
    [-1, 1].forEach(function (s) { var p = K.at(li, s * (hw + 9)); K.mesh(K.box(), white, p.x, (gy + lt) / 2, p.z, 6, lt - gy, 44, K.heading(li)); });
    K.mesh(K.cone(4), gold, lp.x, lt + lh + 20, lp.z, 12, 40, 12, K.heading(li) + Math.PI / 4);
    var lobLights = []; for (var d = -30; d <= 30; d += 10) { var q = K.at(li + d, 0); lobLights.push([q.x, lt - 0.3, q.z, 2 * hw, 0.3, 1.5, K.heading(li)]); }
    K.inst(K.box(), K.glow('#ffe9b0'), lobLights);
    K.mark('Lobby tower');
  }

  // spire towers along the avenue and lamps
  var towers = 0;
  ['avenue', 'north-turn'].forEach(function (zn) {
    K.zoneEach(zn, 60, function (i) {
      var s = -K.outside(i), p = K.at(i, s * (hw + 40 + R() * 20)), h = 120 + R() * 100, w = 26 + R() * 10;
      if (K.mesh(K.box(), glass, p.x, gy + h / 2, p.z, w, h, w, K.heading(i), { shadow: true })) { towers++; K.mesh(K.cone(4), gold, p.x, gy + h + 16, p.z, w * 0.32, 32, w * 0.32, K.heading(i) + Math.PI / 4); K.sprite(p.x, gy + h + 34, p.z, 10, '#ff4040'); }
    });
  });
  if (towers) K.mark('Spire towers');
  var poles = [], heads = [];
  ['avenue', 'market', 'harbour', 'north-turn'].forEach(function (zn) { K.zoneEach(zn, 30, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 5.6)); poles.push([p.x, gy + 5, p.z, 0.35, 10, 0.35, 0]); heads.push([p.x, gy + 10.2, p.z, 1.6, 0.4, 0.6, K.heading(i)]); }); }); });
  K.inst(K.cyl(6), K.std('#2a2f38', { metalness: 0.6 }), poles); K.inst(K.box(), K.glow('#fff1c8'), heads);

  // harbour water, boats and a lighthouse beside the harbour run
  var hi = K.zoneMid('harbour'), side = K.outside(hi), hp = K.at(hi, side * (hw + 170));
  K.sheet(hp.x, hp.z, 300, 900, gy + 0.15, K.std('#2a6fa0', { metalness: 0.35, roughness: 0.1 }), K.heading(hi));
  for (var b = 0; b < K.n(10); b++) { var bp = K.at(hi + (b - 5) * 40, side * (hw + 60 + R() * 120)); if (K.mesh(K.box(), white, bp.x, gy + 1.4, bp.z, 5, 2.4, 14, K.heading(hi) + (R() - 0.5) * 0.4, { shadow: true })) K.mesh(K.box(), K.std('#2a6fd6'), bp.x, gy + 3.6, bp.z, 3.6, 2, 5, K.heading(hi)); }
  var lh2 = K.at(hi + 200, side * (hw + 110));
  if (K.mesh(K.cyl(16, 0.7), K.std('#f4f4f4'), lh2.x, gy + 18, lh2.z, 5, 36, 5, 0, { shadow: true })) { K.mesh(K.cyl(16), K.std('#d8262b'), lh2.x, gy + 26, lh2.z, 4.2, 5, 4.2, 0); var beam = K.sprite(lh2.x, gy + 39, lh2.z, 14, '#fff6c8'); K.anim(function (t) { if (beam) beam.material.opacity = 0.6 + 0.4 * Math.max(0, Math.sin(t * 2)); }); }
  K.mark('Harbour');
};
