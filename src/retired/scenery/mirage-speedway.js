/* Mirage Speedway scenery: a white salt flat under a blazing sky. Pit garages and a control tower
   on the main straight, a covered grandstand with its crowd, tyre walls on the turns, sand dunes
   on the horizon, a shimmering mirage lake and wind socks. */
APEX_THEMES.salt = {
  top: '#4a90e0', hor: '#f2f0e8', bot: '#e8e4da', sun: [0.3, 0.75, 0.25], sunCol: '#fff8ea', sunI: 3.0,
  hemiSky: '#ffffff', hemiGround: '#e6dfd0', hemiI: 0.95, ground: '#efeae0', groundB: '#ddd5c4', fog: [650, 3900], fogCol: '#f3efe4', exp: 0.9,
  road: '#3a3a3d', line: '#ffffff', curbA: '#ff3b30', curbB: '#ffffff', wall: '#ffffff', stripe: '#ff3b30', concrete: '#d8d0c0',
  scenery: 'none', mountain: '#c9b9a0', clouds: 0.15
};
APEX_SCENERY['mirage-speedway'] = function (K) {
  var THREE = K.THREE, T = K.T, R = K.R, gy = K.groundY, N = K.N, hw = K.hw;
  var white = K.std('#f4f4f2', { roughness: 0.5 }), glass = K.std('#2a3a4a', { metalness: 0.8, roughness: 0.1 }), red = K.std('#ff3b30', { roughness: 0.5 });
  K.gantry(40, 'DRIFTWING GP');
  K.brand(5);

  // pit garages along the main straight, with a control tower
  var doorT = K.tex(128, 64, function (x, w, h) { x.fillStyle = '#d8dde4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#9aa2ae'; for (var k = 0; k < 12; k++) { x.beginPath(); x.moveTo(0, k * 5 + 4); x.lineTo(w, k * 5 + 4); x.stroke(); } x.fillStyle = '#ff3b30'; x.fillRect(0, 0, w, 6); }, [1, 1]);
  var door = K.std('#ffffff', { map: doorT, roughness: 0.6 }), pits = 0, ps = -K.outside(K.zoneMid('pits'));
  K.zoneEach('pits', 22, function (i) {
    var p = K.at(i, ps * (hw + 22));
    if (K.mesh(K.box(), white, p.x, gy + 5, p.z, 16, 10, 20, K.heading(i), { shadow: true })) { pits++; var dp = K.at(i, ps * (hw + 13.9)); K.mesh(K.box(), door, dp.x, gy + 3.5, dp.z, 0.2, 7, 16, K.heading(i)); }
  });
  var ti = K.zoneMid('pits'), tp = K.at(ti, ps * (hw + 34));
  if (K.mesh(K.cyl(12), white, tp.x, gy + 20, tp.z, 4, 40, 4, 0, { shadow: true })) { K.mesh(K.cyl(12), glass, tp.x, gy + 44, tp.z, 9, 8, 9, 0); K.mesh(K.cyl(12, 0.6), white, tp.x, gy + 49.5, tp.z, 10, 3, 10, 0); K.mark('Control tower'); }
  if (pits) K.mark('Pit garages');
  K.view({ i: K.N - 200, lat: -ps * 4, up: 5, look: ti, lookLat: ps * 30, lookUp: 12, fov: 64 });

  // covered grandstand across the straight with a crowd
  var gs = -ps, seats = [], crowd = [], crowdCols = ['#ff3b30', '#2a6fd6', '#ffcf1a', '#3ddc84', '#ffffff', '#ff7a1a'];
  K.zoneEach('pits', 12, function (i) {
    for (var row = 0; row < 8; row++) {
      var p = K.at(i, gs * (hw + 18 + row * 3.2)), y = gy + 1 + row * 1.6;
      seats.push([p.x, y, p.z, 3, 1, 12.5, K.heading(i)]);
      for (var c = 0; c < 4; c++) { var q = K.at(i - 4.5 + c * 3, gs * (hw + 18 + row * 3.2)); crowd.push([q.x, y + 1.1, q.z, 0.8, 1.2, 0.8, 0]); }
    }
    var rp = K.at(i, gs * (hw + 30)); seats.push([rp.x, gy + 18, rp.z, 22, 0.6, 12.5, K.heading(i)]);
  });
  K.inst(K.box(), K.std('#c8ccd4'), seats, { shadow: true });
  var cm = new THREE.MeshStandardMaterial({ vertexColors: false, color: 0xffffff, roughness: 0.8 });
  var ci = K.inst(K.box(), cm, crowd);
  if (ci) { for (var k = 0; k < ci.count; k++) ci.setColorAt(k, K.col(crowdCols[k % crowdCols.length])); ci.instanceColor.needsUpdate = true; K.anim(function (t) { ci.position.y = Math.abs(Math.sin(t * 3)) * 0.15; }); }
  K.mark('Grandstand and crowd');

  // tyre walls behind the barriers on every turn
  var tyres = [];
  ['turn12', 'turn34'].forEach(function (zn) { K.zoneEach(zn, 3, function (i) { var s = K.outside(i); for (var h2 = 0; h2 < 3; h2++) { var p = K.at(i, s * (hw + 5.2)); tyres.push([p.x, gy + 0.45 + h2 * 0.9, p.z, 1.1, 0.9, 1.1, 0]); } }); });
  K.inst(K.cyl(10), K.std('#18181a', { roughness: 0.9 }), tyres);
  K.mark('Tyre walls');

  // dunes on the horizon and a mirage lake in the heat
  var dunes = [];
  for (k = 0; k < K.n(40); k++) { var a = k / 40 * Math.PI * 2 + R() * 0.1, r = K.center.span + 700 + R() * 900, w = 160 + R() * 260; dunes.push([K.center.x + Math.cos(a) * r, gy - w * 0.12, K.center.z + Math.sin(a) * r, w, w * 0.35, w * 0.6, a]); }
  K.inst(K.sphere(16), K.std('#e2c79a', { roughness: 1 }), dunes, { kind: 'far' });
  K.mark('Sand dunes');
  var mi = K.zoneMid('back'), mp = K.at(mi, -K.outside(mi) * -1 * (K.center.span * 0.0 + hw + 420));
  K.sheet(mp.x, mp.z, 700, 240, gy + 0.05, K.std('#bcd8f2', { metalness: 0.95, roughness: 0.05, transparent: true, opacity: 0.55 }), K.heading(mi));
  K.mark('Mirage lake');

  // the dry canal under the dune-ramp jump
  var gi = -1; for (var i = 0; i < N; i++) if ((T.flag[i] & 1) && !(T.flag[(i - 1 + N) % N] & 1)) { gi = i; break; }
  if (gi >= 0) { var gp = K.at(gi + 20, 0); K.mesh(K.box(), K.std('#8a7a62', { roughness: 1 }), gp.x, gy + 0.03, gp.z, 140, 0.06, 26, K.heading(gi), { force: true }).userData.fx = true; }

  // wind socks
  var socks = [];
  for (k = 0; k < 6; k++) {
    var si = K.wrap(k * N / 6 + 80), sp = K.at(si, K.outside(si) * (hw + 12));
    if (!K.mesh(K.cyl(6), white, sp.x, gy + 6, sp.z, 0.3, 12, 0.3, 0)) continue;
    var sock = K.mesh(K.cyl(10, 0.5), red, sp.x, gy + 11.5, sp.z, 0.9, 4, 0.9, 0, { rz: Math.PI / 2, force: true });
    if (sock) socks.push(sock);
  }
  K.anim(function (t) { socks.forEach(function (s, j) { s.rotation.y = 0.6 + Math.sin(t * 0.7 + j) * 0.3; }); });
  K.mark('Wind socks');
};
