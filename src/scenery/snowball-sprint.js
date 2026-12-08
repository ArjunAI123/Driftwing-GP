/* Snowball Sprint scenery: a snowy summit, pine forest, snowmen lining the slalom, a frozen lake below the
   ski-jump and the chairlift pylons along the road back up. */
APEX_SCENERY['snowball-sprint'] = function (K) {
  var T = K.T, R = K.R, gy = K.groundY, hw = K.hw;
  var snow = K.std('#f4f8fc', { roughness: 0.9 }), coal = K.std('#20232a'), carrot = K.std('#ff7a1a'), rock = K.std('#8f9caf', { flatShading: true });
  K.gantry(20, 'DRIFTWING GP', { bg: '#24477a', fg: '#ffffff' });
  K.brand(4, { bg: '#24477a' });
  K.trees(260, { leaf: '#21402f', cap: '#f4f8fc', h: 14, hv: 10, min: hw + 12, spread: 260 });
  K.mark('Snowy pines');
  // snowmen beside the slalom
  var b1 = [], b2 = [], b3 = [], noses = [], hats = [];
  K.zoneEach('slalom', 20, function (i) { var s = (i / 20 | 0) % 2 ? 1 : -1, p = K.at(i, s * (hw + 8)), y = T.py[i] - 1;
    if (y < gy) y = gy; b1.push([p.x, y + 1.6, p.z, 2.2, 2.0, 2.2, 0]); b2.push([p.x, y + 4.2, p.z, 1.6, 1.5, 1.6, 0]); b3.push([p.x, y + 6.1, p.z, 1.1, 1.1, 1.1, 0]);
    noses.push([p.x, y + 6.1, p.z, 0.25, 1.0, 0.25, K.heading(i)]); hats.push([p.x, y + 7.4, p.z, 0.8, 1.2, 0.8, 0]); });
  K.inst(K.sphere(12), snow, b1, { shadow: true }); K.inst(K.sphere(12), snow, b2); K.inst(K.sphere(12), snow, b3); K.inst(K.cone(6), carrot, noses); K.inst(K.cyl(10), coal, hats);
  K.mark('Snowmen');
  // the frozen lake
  var lz = K.zoneMid('frozen-lake'), lp = K.at(lz, -K.outside(lz) * (hw + 70));
  K.sheet(lp.x, lp.z, 120, 160, gy + 0.08, K.std('#bfe6ff', { roughness: 0.08, metalness: 0.2 }), K.heading(lz));
  K.mark('Frozen lake');
  K.view({ i: K.zone('ski-jump')[0] - 30, lat: 24, up: 9, look: K.zoneMid('ski-jump'), lookUp: 0, fov: 62 });
  // chairlift pylons and chairs beside the climb
  var pyl = [], arms = [];
  K.zoneEach('lift', 40, function (i) { var p = K.at(i, -(hw + 16)), top = T.py[i] + 22; pyl.push([p.x, (gy + top) / 2, p.z, 1.2, top - gy, 1.2, 0]); arms.push([p.x, top, p.z, 7, 0.6, 0.6, K.heading(i) + Math.PI / 2]); });
  K.inst(K.box(), K.std('#d22b3a', { metalness: 0.3 }), pyl, { shadow: true }); K.inst(K.box(), K.std('#2a2f3a'), arms);
  K.mark('Chairlift');
  K.ring(K.cone(7), K.std('#dfe9f6', { flatShading: true }), K.n(30), 700, 1200, 160, 340, 160, 280);
  var rocks = []; K.scatter(K.n(60), hw + 10, 200, function (x, z) { var s = 2 + R() * 4; rocks.push([x, gy + s * 0.3, z, s, s * 0.7, s, R() * 6]); });
  K.inst(K.ico(0), rock, rocks);
};
