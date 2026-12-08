/* Neon Alley scenery: downtown at night. Towers with lit windows on both sides, glowing signs, an overpass on
   pillars, an arcade row of light boxes and a plaza of street lamps. */
APEX_SCENERY['neon-alley'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw;
  K.gantry(20, 'DRIFTWING GP', { bg: '#14002a', fg: '#ff2bd6' });
  K.brand(4, { bg: '#14002a', fg: '#25e6ff' });
  var neon = ['#ff2bd6', '#25e6ff', '#ffe600', '#7dff4a', '#ff6a00'];
  // towers along every street
  var mats = [K.std('#ffffff', { map: K.windows('#ffd28a', '#141826', 3), roughness: 0.6, emissive: '#221a10' }), K.std('#ffffff', { map: K.windows('#9fd8ff', '#101422', 7), roughness: 0.6, emissive: '#101a22' })], tw = [[], []];
  for (var i = 0; i < K.N; i += 30) [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 16 + R() * 14)), h = 30 + R() * 70, w = 12 + R() * 10; tw[(R() * 2) | 0].push([p.x, gy + h / 2, p.z, w, h, w, K.heading(i)]); });
  K.inst(K.box(), mats[0], tw[0], { shadow: true }); K.inst(K.box(), mats[1], tw[1], { shadow: true });
  K.mark('City towers');
  // glowing signs on the corners
  var signs = {};
  for (var j = 15; j < K.N; j += 45) { var s2 = (j / 45 | 0) % 2 ? 1 : -1, p2 = K.at(j, s2 * (hw + 10)), c = neon[(R() * neon.length) | 0]; (signs[c] = signs[c] || []).push([p2.x, T.py[j] + 7, p2.z, 8, 2.2, 0.4, K.heading(j) + Math.PI / 2]); }
  Object.keys(signs).forEach(function (c) { K.inst(K.box(), K.glow(c), signs[c]); });
  K.mark('Neon signs');
  // overpass pillars
  var piers = 0; K.zoneEach('overpass', 16, function (i) { if (K.under(i, 3, 3, K.std('#3a3f4f'))) piers++; });
  var ov = K.zoneMid('overpass'), op = K.at(ov, 0); K.sprite(op.x, T.py[ov] + 14, op.z, 18, '#ff2bd6', { opacity: 0.5 });
  K.mark('Overpass (' + piers + ' piers)');
  K.view({ i: K.zone('overpass')[0] - 20, lat: 22, up: 8, look: K.zoneMid('overpass'), lookUp: 2, fov: 64 });
  // arcade row light boxes and plaza lamps
  var boxes = [];
  K.zoneEach('arcade-row', 12, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 8)); boxes.push([p.x, T.py[i] + 1.2, p.z, 2.2, 3, 1.6, K.heading(i)]); }); });
  K.inst(K.box(), K.glow('#ff2bd6'), boxes);
  var lamps = [], heads = [];
  K.zoneEach('plaza', 14, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6)); lamps.push([p.x, T.py[i] + 3.5, p.z, 0.3, 7, 0.3, 0]); heads.push([p.x, T.py[i] + 7.2, p.z, 0.9, 0.9, 0.9, 0]); }); });
  K.inst(K.cyl(6), K.std('#2a2f3a'), lamps); K.inst(K.sphere(8), K.glow('#ffe9b0'), heads);
  K.mark('Arcade row and plaza');
};
