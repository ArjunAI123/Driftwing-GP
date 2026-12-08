/* Neon Helix scenery: a glowing tower the helix winds round, light rings it climbs through, neon
   platforms under the hops, the corkscrew's light pillar and a night skyline. */
APEX_SCENERY['neon-helix-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw, th = K.th;
  var body = K.std('#140c2a', { metalness: 0.6, roughness: 0.3 }), cyan = K.glow(th.glowA), pink = K.glow(th.glowB);
  K.gantry(30, 'DRIFTWING GP', { bg: '#160a2c', fg: '#25e6ff', lamp: '#ff2bd6' });
  K.brand(4, { bg: '#160a2c', fg: '#25e6ff' });

  // the tower inside the helix, banded with light
  var hc = K.centroid('helix'), H = T.maxY + 70;
  if (K.mesh(K.cyl(24), body, hc.x, gy + H / 2, hc.z, 30, H, 30, 0, { shadow: true })) {
    var bands = []; for (var y = 6; y < H; y += 8) bands.push([hc.x, gy + y, hc.z, 30.4, 0.8, 30.4, 0]);
    K.inst(K.cyl(24), (y / 8 | 0) % 2 ? cyan : pink, bands, { force: true });
    var cap = K.mesh(K.cone(24), pink, hc.x, gy + H + 15, hc.z, 18, 30, 18, 0);
    K.sprite(hc.x, gy + H + 34, hc.z, 60, th.glowB, { opacity: 0.6 });
    K.anim(function (t) { if (cap) cap.rotation.y = t * 0.4; });
    K.mark('Helix tower');
  }
  K.view({ i: K.zone('helix')[0] - 30, lat: 0, up: 6, look: K.zoneMid('helix'), lookUp: 30, fov: 72 });

  // light rings the helix climbs through
  var rings = 0; K.zoneEach('helix', 70, function (i) { if (K.hoop(i, (i / 70 | 0) % 2 ? cyan : pink, { tube: 0.035 })) rings++; });
  K.zoneEach('boosts', 40, function (i) { K.hoop(i, cyan, { tube: 0.03 }); });
  K.mark('Light rings (' + rings + ')');

  // neon platforms carrying the hops, and the corkscrew's light pillar
  K.embank('platforms', 8, 2 * hw + 6, body);
  var pl = []; K.zoneEach('platforms', 8, function (i) { if (T.flag[i] & 1) return; [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 3.5)); pl.push([p.x, T.py[i] - 4.4, p.z, 0.6, 0.6, 8.5, K.heading(i)]); }); });
  K.inst(K.box(), pink, pl, { force: true });
  K.mark('Neon platforms');
  var cc = K.centroid('corkscrew');
  if (K.mesh(K.cyl(16), cyan, cc.x, gy + 40, cc.z, 4, 80, 4, 0)) { K.sprite(cc.x, gy + 82, cc.z, 30, th.glowA); K.mark('Corkscrew light pillar'); }

  // night skyline
  var sky = [], wins = K.windows('#ff7af0', '#120a24', 7); wins.repeat.set(2, 10);
  for (var k = 0; k < K.n(120); k++) { var a = k / 120 * Math.PI * 2 + R() * 0.1, r = K.center.span + 450 + R() * 600, h = 60 + R() * 220, w = 30 + R() * 40; sky.push([K.center.x + Math.cos(a) * r, gy + h / 2, K.center.z + Math.sin(a) * r, w, h, w, a]); }
  K.inst(K.box(), K.std('#ffffff', { map: wins, emissive: '#ffffff', emissiveMap: wins, emissiveIntensity: 0.6, roughness: 0.4 }), sky, { kind: 'far' });
  K.mark('Night skyline');
};
