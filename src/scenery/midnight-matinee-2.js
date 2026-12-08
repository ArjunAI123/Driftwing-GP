/* Midnight Matinee scenery: velvet hall, seats beside the aisle, the stage, a giant screen the road
   drives through, the backstage corridor, the projection booth inside the helix and the balcony. */
APEX_THEMES.cinema = {
  top: '#0a0608', hor: '#24100e', bot: '#0a0606', sun: [0.2, 0.85, 0.3], sunCol: '#ffd6a8', sunI: 1.2,
  hemiSky: '#ffb38a', hemiGround: '#2a0a0a', hemiI: 0.62, ground: '#4a0f16', groundB: '#360a10', fog: [260, 1100], fogCol: '#1a0808', exp: 1.15,
  road: '#2a2226', line: '#ffcf7a', curbA: '#d4af37', curbB: '#5a0d16', wall: '#6a1420', stripe: '#d4af37', concrete: '#3a2a2a',
  scenery: 'none', noMountains: true, night: true, mountain: '#000000'
};
APEX_SCENERY['midnight-matinee-2'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var velvet = K.std('#6a1420', { roughness: 0.95 }), gold = K.std('#d4af37', { metalness: 0.85, roughness: 0.3 }), dark = K.std('#140a0c', { roughness: 0.9 }), stageM = K.std('#3a2414', { roughness: 0.6 });
  K.gantry(30, 'DRIFTWING GP', { bg: '#2a0a10', fg: '#ffcf7a', lamp: '#ffe2a8' });
  K.brand(4, { bg: '#2a0a10', fg: '#ffcf7a' });

  // the hall
  var b = T.bounds, x0 = b[0] - 110, x1 = b[1] + 110, z0 = b[2] - 110, z1 = b[3] + 110, H = Math.max(70, T.maxY + 50), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  [[cx, z0, x1 - x0, 4], [cx, z1, x1 - x0, 4], [x0, cz, 4, z1 - z0], [x1, cz, 4, z1 - z0]].forEach(function (w) { K.mesh(K.box(), velvet, w[0], gy + H / 2, w[1], w[2], H, w[3], 0, { force: true }); });
  var pil = []; for (var px = x0 + 40; px < x1; px += 60) pil.push([px, gy + H / 2, z0 + 3, 4, H, 3, 0], [px, gy + H / 2, z1 - 3, 4, H, 3, 0]);
  for (var pz = z0 + 40; pz < z1; pz += 60) pil.push([x0 + 3, gy + H / 2, pz, 3, H, 4, 0], [x1 - 3, gy + H / 2, pz, 3, H, 4, 0]);
  K.inst(K.box(), gold, pil, { force: true });
  var ceilT = K.tex(128, 128, function (x, w, h) { x.fillStyle = '#2a1014'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a6a2a'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); }, [Math.round((x1 - x0) / 40), Math.round((z1 - z0) / 40)]);
  K.mesh(K.plane(), K.std('#ffffff', { map: ceilT, roughness: 0.9, side: THREE.DoubleSide }), cx, gy + H, cz, x1 - x0, z1 - z0, 1, 0, { force: true, rx: Math.PI / 2 });
  K.mark('Velvet hall');

  // the screen: the road runs through a portal cut in it
  var si = K.zone('screen')[0] + Math.round((K.zone('screen')[1] - K.zone('screen')[0]) * 0.6), scr = document.createElement('canvas'); scr.width = 512; scr.height = 212;
  var sx = scr.getContext('2d'), scrTex = new THREE.CanvasTexture(scr); scrTex.encoding = THREE.sRGBEncoding;
  var smat = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false, side: THREE.DoubleSide }), ry = K.heading(si), top = K.maxRoadY(si, 10) + 9.5, half = hw + 6.5, SW = 70, SH = 40;
  [-1, 1].forEach(function (s) { var p = K.at(si, s * (half + SW / 2)); K.mesh(K.plane(), smat, p.x, gy + SH / 2 + 2, p.z, SW, SH, 1, ry); });
  var tp = K.at(si, 0); K.mesh(K.plane(), smat, tp.x, top + (gy + SH + 2 - top) / 2, tp.z, 2 * half, gy + SH + 2 - top, 1, ry);
  K.arch(si, gold, { depth: 3, thick: 2, pw: 2, pad: 1.5 });
  var last = -1; K.anim(function (t) {
    if (t - last < 1 / 15) return; last = t;
    var g = sx.createLinearGradient(0, 0, 512, 212); g.addColorStop(0, 'hsl(' + (t * 20 % 360) + ',80%,30%)'); g.addColorStop(1, 'hsl(' + ((t * 20 + 140) % 360) + ',80%,22%)'); sx.fillStyle = g; sx.fillRect(0, 0, 512, 212);
    for (var k = 0; k < 8; k++) { sx.strokeStyle = 'hsla(' + ((t * 40 + k * 40) % 360) + ',100%,65%,0.8)'; sx.lineWidth = 6; sx.beginPath(); for (var u = 0; u <= 512; u += 16) { var yy = 106 + Math.sin(u * 0.02 + t * (1 + k * 0.2) + k) * (30 + k * 8); if (u) sx.lineTo(u, yy); else sx.moveTo(u, yy); } sx.stroke(); }
    sx.save(); sx.translate(256, 60); sx.transform(1, 0, -0.18, 1, 0, 0); sx.font = '900 italic 52px "Saira Condensed", "Arial Narrow", sans-serif'; sx.textAlign = 'center'; var w0 = sx.measureText('DRIFTWING ').width, w1 = sx.measureText('GP').width, st = -(w0 + w1) / 2; sx.textAlign = 'left'; sx.fillStyle = '#ffffff'; sx.fillText('DRIFTWING ', st, 0); sx.fillStyle = '#ffcf1a'; sx.fillText('GP', st + w0, 0); sx.restore();
    scrTex.needsUpdate = true;
  });
  K.mark('Drive-through screen');
  K.view({ i: K.zone('stage')[0] + 120, lat: 0, up: 5, look: si, lookUp: 12, fov: 70 });

  // stage boards under the stage run, curtains at its ends
  K.embank('stage', 12, 2 * hw + 30, stageM, K.box(), { below: 0.2 });
  // seats beside the aisle and under the seat hops
  var seats = [], backs = [];
  for (var gx = x0 + 60; gx < x1 - 60; gx += 4.2) for (var gz = z0 + 60; gz < z1 - 60; gz += 7) {
    if (K.distToRoad(gx, gz) < hw + 14) continue;
    seats.push([gx, gy + 0.6, gz, 3.6, 1.2, 3, 0]); backs.push([gx, gy + 1.9, gz - 1.4, 3.6, 2.4, 0.5, 0]);
  }
  seats = seats.slice(0, K.n(2400)); backs = backs.slice(0, K.n(2400));
  K.inst(K.box(), K.std('#9a1428', { roughness: 0.8 }), seats); K.inst(K.box(), K.std('#7a0f20', { roughness: 0.8 }), backs);
  K.mark('Stalls seating');

  // backstage: a covered corridor of flats and rigging
  K.tunnel('backstage', 16, dark, { roofMat: K.std('#2a1a1a') });
  K.mark('Backstage corridor');
  // projection booth inside the helix, with its beam
  var hc = K.centroid('helix');
  K.platform(K.cyl(12), dark, hc.x, hc.z, 24, 24, 0, { maxTop: K.maxRoadY(K.zone('balcony')[0], 2) + 6 });
  var bp = K.sprite(hc.x, K.maxRoadY(K.zone('balcony')[0], 2) + 8, hc.z, 10, '#cfe0ff');
  K.mark('Projection booth');
  // the balcony: velvet front and gold rail under the balcony road
  K.embank('balcony', 12, 2 * hw + 10, velvet);
  var rail = []; K.zoneEach('balcony', 6, function (i) { [-1, 1].forEach(function (s) { var p = K.at(i, s * (hw + 6)); rail.push([p.x, T.py[i] - 3.6, p.z, 0.5, 0.5, 6.4, K.heading(i)]); }); });
  K.inst(K.box(), gold, rail, { force: true });
  K.mark('Balcony');

  // chandeliers and sweeping spotlights
  for (var cX = x0 + 120; cX < x1 - 80; cX += 170) for (var cZ = z0 + 120; cZ < z1 - 80; cZ += 170) { if (K.mesh(K.torus(0.1), gold, cX, gy + H - 18, cZ, 8, 8, 8, 0, { rx: Math.PI / 2 })) K.sprite(cX, gy + H - 18, cZ, 24, '#ffd9a0', { opacity: 0.7 }); }
  var beams = [];
  for (var k2 = 0; k2 < 5; k2++) {
    var bx = cx + (k2 - 2) * (x1 - x0) / 6, bz = cz + (k2 % 2 ? 1 : -1) * (z1 - z0) * 0.3;
    var beamL = Math.max(10, H - (T.maxY - gy) - 14), cone = new THREE.Mesh(new THREE.ConeGeometry(10, beamL, 24, 1, true), new THREE.MeshBasicMaterial({ color: K.col(k2 % 2 ? '#ffe2a8' : '#a8c8ff'), transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.geometry.translate(0, -beamL / 2, 0); var holder = new THREE.Group(); holder.position.set(bx, gy + H - 1, bz); holder.add(cone); holder.userData.kit = true; holder.userData.fx = true; K.world.add(holder); beams.push(holder);
  }
  K.anim(function (t) { beams.forEach(function (h, j) { h.rotation.z = Math.sin(t * 0.4 + j) * 0.3; h.rotation.x = Math.cos(t * 0.33 + j * 2) * 0.25; }); });
  K.mark('Chandeliers and spotlights');
};
