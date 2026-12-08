/* Volcano Hop scenery: a smoking volcano in the middle of the lap, glowing lava channels under both jumps,
   black obsidian boulders and grey ash fields. */
APEX_SCENERY['volcano-hop'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw;
  var lava = K.glow('#ff5a14'), basalt = K.std('#2a2224', { flatShading: true, roughness: 0.9 }), ash = K.std('#6d6466', { roughness: 1 });
  K.gantry(20, 'DRIFTWING GP', { bg: '#2a0c06', fg: '#ff7a1a' });
  K.brand(4, { bg: '#2a0c06' });
  // the volcano, its glowing crater and smoke: the biggest cone that fits clear of the road
  var vol = null;
  [150, 120, 95, 75, 55].some(function (vr) {
    K.scatter(30, vr + hw + 12, 380, function (x, z) { var vh = vr * 1.1; if (K.mesh(K.cone(12), basalt, x, gy + vh / 2, z, vr, vh, vr, 0, { shadow: true })) { vol = { x: x, z: z, r: vr, h: vh }; return true; } return false; });
    return !!vol;
  });
  if (vol) {
    K.sprite(vol.x, gy + vol.h, vol.z, vol.r * 0.9, '#ff6a1a', { force: true });
    var smoke = K.points(K.n(120), function () { return [vol.x + (K.R() - 0.5) * 20, gy + vol.h + K.R() * 120, vol.z + (K.R() - 0.5) * 20]; }, '#3a3436', 14, { opacity: 0.5 });
    var pa = smoke.geometry.attributes.position;
    K.anim(function (t, dt) { for (var q = 0; q < pa.count; q++) { var y = pa.getY(q) + dt * 9; if (y > gy + vol.h + 140) y = gy + vol.h; pa.setY(q, y); } pa.needsUpdate = true; });
    K.mark('Smoking volcano');
  }
  // glowing lava pools beside both jumps
  var pools = 0;
  ['first-hop', 'second-hop', 'ash-field'].forEach(function (zn) { var m = K.zoneMid(zn); [-1, 1].forEach(function (sd) { var p = K.at(m, sd * (hw + 40)); if (K.sheet(p.x, p.z, 50, 36, gy + 0.1, lava, K.heading(m))) pools++; }); });
  if (pools) K.mark('Lava pools (' + pools + ')');
  K.view({ i: K.zone('first-hop')[0] - 40, lat: 26, up: 10, look: K.zoneMid('first-hop'), lookUp: 0, fov: 62 });
  // obsidian boulders and ash fields
  var rocks = []; K.scatter(K.n(80), hw + 10, 240, function (x, z) { var s = 3 + K.R() * 7; rocks.push([x, gy + s * 0.35, z, s, s * 0.8, s, K.R() * 6]); });
  K.inst(K.ico(0), basalt, rocks, { shadow: true });
  var patches = []; K.zoneEach('ash-field', 20, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 20)); patches.push([p.x, gy + 0.05, p.z, 30, 0.1, 22, K.heading(i)]); }); });
  K.inst(K.box(), ash, patches);
  K.mark('Obsidian and ash');
  // basalt column clusters with steam vents
  var cols6 = [], vents = 0;
  K.scatter(K.n(18), hw + 14, 220, function (x, z) { var n = 4 + (K.R() * 5 | 0); for (var c = 0; c < n; c++) { var h = 4 + K.R() * 12; cols6.push([x + (K.R() - 0.5) * 8, gy + h / 2, z + (K.R() - 0.5) * 8, 1.6, h, 1.6, K.R()]); } if (K.R() < 0.5 && K.sprite(x, gy + 6, z, 10, '#ffb38a', { opacity: 0.35 })) vents++; });
  if (K.inst(K.cyl(6), basalt, cols6, { shadow: true })) K.mark('Basalt columns and steam vents');
  K.ring(K.cone(6), K.std('#3a2a26', { flatShading: true }), K.n(22), 700, 1100, 120, 240, 120, 220);
};
