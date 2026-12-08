/* ===== DRIFTWING GP scenery kit (THREE only) =====
   Course scenery files register into APEX_SCENERY[id](K) and themes into APEX_THEMES.
   The game calls APEX_SCENERY_KIT(...) when a course loads. Everything is seeded, so scenery
   is identical on every load, and every prop is checked against the 4 m barrier clearance rule. */
var APEX_THEMES = {}, APEX_SCENERY = {};
var APEX_SCENERY_KIT = function (o) {
  'use strict';
  var THREE = o.THREE, T = o.T, th = o.th, world = o.world, R = o.R, col = o.col;
  var hw = T.hw, N = T.N, CLEAR = hw + 0.75 + 4, placed = [], anims = [], geoCache = {}, matCache = {};
  var bnd = T.bounds, cx = (bnd[0] + bnd[1]) / 2, cz = (bnd[2] + bnd[3]) / 2, span = Math.max(bnd[1] - bnd[0], bnd[3] - bnd[2]) / 2;
  var K = { THREE: THREE, T: T, th: th, world: world, R: R, col: col, q: o.quality === 'high' ? 1 : 0.5, hw: hw, N: N, anims: anims, placed: placed, rejected: 0, canvasTex: o.canvasTex, textTex: o.textTex };

  /* ---- deck edge heights: on banked corners one edge sits well below the centre line ---- */
  var yLo = new Float32Array(N), yHi = new Float32Array(N);
  for (var e0 = 0; e0 < N; e0++) { var dy = Math.abs(T.ry[e0]) * (hw + 0.75); yLo[e0] = T.py[e0] - dy; yHi[e0] = T.py[e0] + dy; }
  K.yLo = yLo; K.yHi = yHi;
  /* ---- road lookup grid for clearance tests ---- */
  var CELL = 24, grid = {};
  for (var i = 0; i < N; i += 2) {
    if (T.flag[i] & 1 && !(T.flag[i] & 16)) continue; // jump gaps have no deck
    var key = Math.floor(T.px[i] / CELL) + ',' + Math.floor(T.pz[i] / CELL);
    (grid[key] = grid[key] || []).push(i);
  }
  /* Is a footprint of radius r spanning heights [bot, top] at (x, z) clear of the road?
     Overhead structures are fine when they clear the deck by 8.5 m (14 m near jumps); glide
     lines must stay open for 20 m around them. */
  function clearAt(x, z, r, bot, top) {
    var reach = CLEAR + r, g = Math.ceil((reach + 30) / CELL), gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    for (var a = -g; a <= g; a++) for (var b = -g; b <= g; b++) {
      var list = grid[(gx + a) + ',' + (gz + b)]; if (!list) continue;
      for (var k = 0; k < list.length; k++) {
        var j = list[k], dx = T.px[j] - x, dz = T.pz[j] - z, d = Math.sqrt(dx * dx + dz * dz), y = T.py[j], f = T.flag[j];
        if (f & 16) { if (d < 20 + r + hw && top > y - 30 && bot < y + 24) return false; continue; }
        if (d >= reach) continue;
        var head = (f & 9) || (T.flag[(j + 40) % N] & 1) ? 14 : 8.5;
        if (top > yLo[j] - 3 && bot < yHi[j] + head) return false;
      }
    }
    return true;
  }
  K.clearAt = clearAt;
  K.distToRoad = function (x, z) {
    var best = 1e9; for (var j = 0; j < N; j += 3) { var dx = T.px[j] - x, dz = T.pz[j] - z, d = dx * dx + dz * dz; if (d < best) best = d; }
    return Math.sqrt(best);
  };

  /* ---- materials & geometry (cached) ---- */
  /* a two-sided screen with writing on it: flips the picture on the back so it never reads mirrored */
  K.readBoth = function (m) {
    m.side = THREE.DoubleSide; m.customProgramCacheKey = function () { return 'readboth'; };
    m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 texelColor = mapTexelToLinear( texture2D( map, gl_FrontFacing ? vUv : vec2( 1.0 - vUv.x, vUv.y ) ) );\n diffuseColor *= texelColor;'); };
    return m;
  };
  K.std = function (c, o2) {
    var k = 's' + c + JSON.stringify(o2 || {}); if (matCache[k]) return matCache[k];
    var p = { color: col(c), roughness: 0.8, metalness: 0 }; o2 = o2 || {};
    for (var n in o2) p[n] = n === 'emissive' ? col(o2[n]) : o2[n];
    return (matCache[k] = new THREE.MeshStandardMaterial(p));
  };
  K.glow = function (c, o2) {
    var k = 'g' + c + JSON.stringify(o2 || {}); if (matCache[k]) return matCache[k];
    var p = { color: col(c), toneMapped: false }; o2 = o2 || {};
    for (var n in o2) p[n] = o2[n];
    if (p.additive) { delete p.additive; p.blending = THREE.AdditiveBlending; p.transparent = true; p.depthWrite = false; }
    return (matCache[k] = new THREE.MeshBasicMaterial(p));
  };
  function G(name, make) { return geoCache[name] || (geoCache[name] = make()); }
  K.box = function () { return G('box', function () { return new THREE.BoxGeometry(1, 1, 1); }); };
  K.cyl = function (seg, top) { seg = seg || 12; top = top == null ? 1 : top; return G('cyl' + seg + '_' + top, function () { return new THREE.CylinderGeometry(top, 1, 1, seg); }); };
  K.cone = function (seg) { seg = seg || 8; return G('cone' + seg, function () { return new THREE.ConeGeometry(1, 1, seg); }); };
  K.sphere = function (seg) { seg = seg || 14; return G('sph' + seg, function () { return new THREE.SphereGeometry(1, seg, Math.max(6, seg >> 1)); }); };
  K.ico = function (d) { d = d || 0; return G('ico' + d, function () { return new THREE.IcosahedronGeometry(1, d); }); };
  K.torus = function (t) { t = t || 0.08; return G('tor' + t, function () { return new THREE.TorusGeometry(1, t, 10, 40); }); };
  K.plane = function () { return G('plane', function () { return new THREE.PlaneGeometry(1, 1); }); };

  /* oriented footprint: geometry box after scale and the pitch/roll rotations, before the yaw */
  var _v3 = new THREE.Vector3(), _eu = new THREE.Euler(), _m4 = new THREE.Matrix4();
  function footprint(geo, sx, sy, sz, rx, rz) {
    if (!geo.boundingBox) geo.computeBoundingBox();
    var bb = geo.boundingBox, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    _m4.makeRotationFromEuler(_eu.set(rx || 0, 0, rz || 0, 'YXZ'));
    for (var c = 0; c < 8; c++) {
      _v3.set((c & 1 ? bb.max.x : bb.min.x) * sx, (c & 2 ? bb.max.y : bb.min.y) * sy, (c & 4 ? bb.max.z : bb.min.z) * sz).applyMatrix4(_m4);
      mn[0] = Math.min(mn[0], _v3.x); mn[1] = Math.min(mn[1], _v3.y); mn[2] = Math.min(mn[2], _v3.z);
      mx[0] = Math.max(mx[0], _v3.x); mx[1] = Math.max(mx[1], _v3.y); mx[2] = Math.max(mx[2], _v3.z);
    }
    return { ox: (mn[0] + mx[0]) / 2, oz: (mn[2] + mx[2]) / 2, ex: (mx[0] - mn[0]) / 2, ez: (mx[2] - mn[2]) / 2, bot: mn[1], top: mx[1], r: Math.hypot(mx[0] - mn[0], mx[2] - mn[2]) / 2 };
  }
  /* rectangle test: walk the long axis with circles that cover the short side */
  function clearRect(x, y, z, f, ry) {
    var c = Math.cos(ry || 0), s = Math.sin(ry || 0), cx0 = x + f.ox * c + f.oz * s, cz0 = z - f.ox * s + f.oz * c;
    var alongX = f.ex >= f.ez, L = alongX ? f.ex : f.ez, Wd = alongX ? f.ez : f.ex, step = Math.max(2 * Wd, 2), n = Math.max(1, Math.ceil(2 * L / step)), rad = Math.hypot(Wd, L / n);
    for (var k = 0; k < n; k++) {
      var t = -L + (k + 0.5) * (2 * L / n), lx = alongX ? t : 0, lz = alongX ? 0 : t;
      if (!clearAt(cx0 + lx * c + lz * s, cz0 - lx * s + lz * c, rad, y + f.bot, y + f.top)) return false;
    }
    return true;
  }
  K.clearRect = clearRect;
  /* add one mesh; returns null (and counts a rejection) if it would intrude on the road */
  K.mesh = function (geo, mat, x, y, z, sx, sy, sz, ry, opts) {
    sx = sx == null ? 1 : sx; sy = sy == null ? sx : sy; sz = sz == null ? sx : sz; opts = opts || {};
    var f = footprint(geo, sx, sy, sz, opts.rx, opts.rz);
    if (!opts.force && !clearRect(x, y, z, f, ry)) { K.rejected++; return null; }
    var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.order = 'YXZ'; m.rotation.y = ry || 0;
    if (opts.rx) m.rotation.x = opts.rx; if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = !!opts.shadow; m.receiveShadow = opts.receive !== false;
    m.userData.kit = true; world.add(m); placed.push({ x: x, z: z, r: f.r, bot: y + f.bot, top: y + f.top, kind: opts.kind || 'prop' });
    return m;
  };
  /* instanced props: list of [x, y, z, sx, sy, sz, ry]; anything intruding is dropped */
  K.inst = function (geo, mat, list, opts) {
    opts = opts || {}; var keep = [];
    list.forEach(function (p) {
      var f = footprint(geo, p[3], p[4], p[5]);
      if (opts.force || clearRect(p[0], p[1], p[2], f, p[6])) { keep.push(p); placed.push({ x: p[0], z: p[2], r: f.r, bot: p[1] + f.bot, top: p[1] + f.top, kind: opts.kind || 'inst' }); }
      else K.rejected++;
    });
    if (!keep.length) return null;
    var im = new THREE.InstancedMesh(geo, mat, keep.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    keep.forEach(function (p, k) { q.setFromAxisAngle(up, p[6] || 0); m4.compose(v.set(p[0], p[1], p[2]), q, s.set(p[3], p[4], p[5])); im.setMatrixAt(k, m4); });
    im.castShadow = !!opts.shadow; im.receiveShadow = opts.receive !== false; im.userData.kit = true;
    world.add(im); return im;
  };
  K.n = function (count) { return Math.max(1, Math.round(count * K.q)); };

  /* ---- track frames ---- */
  K.wrap = function (i) { return ((Math.round(i) % N) + N) % N; };
  K.at = function (i, lat, up) { i = K.wrap(i); up = up || 0; return { x: T.px[i] + T.rx[i] * lat, y: T.py[i] + up, z: T.pz[i] + T.rz[i] * lat, i: i }; };
  K.heading = function (i) { i = K.wrap(i); return Math.atan2(T.tx[i], T.tz[i]); };
  K.zone = function (name) { var z = T.zones && T.zones[name]; if (!z) throw new Error('Driftwing GP scenery: unknown zone ' + name + ' on ' + T.def.id); return z; };
  K.zoneEach = function (name, step, fn) { var z = K.zone(name), len = (z[1] - z[0] + N) % N; for (var d = 0; d <= len; d += step) fn(K.wrap(z[0] + d), d / Math.max(1, len)); };
  K.zoneMid = function (name) { var z = K.zone(name); return K.wrap(z[0] + ((z[1] - z[0] + N) % N) / 2); };
  K.groundY = T.groundY;
  /* +1 or -1: the lateral side of sample i that faces away from the course centre */
  K.outside = function (i) { i = K.wrap(i); var dx = T.px[i] - cx, dz = T.pz[i] - cz; return (dx * T.rx[i] + dz * T.rz[i]) >= 0 ? 1 : -1; };
  K.centroid = function (name) { var sx = 0, sz = 0, n = 0; K.zoneEach(name, 8, function (i) { sx += T.px[i]; sz += T.pz[i]; n++; }); return { x: sx / n, z: sz / n }; };
  K.minRoadY = function (i, span) { var m = 1e9; for (var d = -span; d <= span; d++) m = Math.min(m, T.py[K.wrap(i + d)]); return m; };
  K.maxRoadY = function (i, span) { var m = -1e9; for (var d = -span; d <= span; d++) m = Math.max(m, T.py[K.wrap(i + d)]); return m; };

  /* random point at least `min` metres from the road, inside `spread` of the course centre */
  K.center = { x: cx, z: cz, span: span };
  K.scatter = function (count, min, spread, fn) {
    var made = 0, tries = 0;
    while (made < count && tries++ < count * 12) {
      var x = cx + (R() * 2 - 1) * (span + spread), z = cz + (R() * 2 - 1) * (span + spread);
      if (K.distToRoad(x, z) < min) continue;
      if (fn(x, z, made) !== false) made++;
    }
    return made;
  };
  /* ring of far shapes */
  K.ring = function (geo, mat, count, rmin, rmax, hmin, hmax, wmin, wmax, y0) {
    var list = [];
    for (var k = 0; k < count; k++) { var a = k / count * Math.PI * 2 + R() * 0.2, r = rmin + R() * (rmax - rmin), h = hmin + R() * (hmax - hmin), w = wmin + R() * (wmax - wmin); list.push([cx + Math.cos(a) * r, (y0 == null ? T.groundY : y0) + h / 2 - 2, cz + Math.sin(a) * r, w, h, w, R() * 6]); }
    return K.inst(geo, mat, list, { kind: 'far' });
  };

  /* ---- Driftwing GP branding ---- */
  var signTex = {};
  function brandTex(text, bg, fg) {
    var k = text + bg + fg; if (signTex[k]) return signTex[k];
    var t = o.canvasTex(1024, 192, function (x, W, H) {
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.fillStyle = fg; x.fillRect(0, 0, W, 10); x.fillRect(0, H - 10, W, 10);
      x.save(); x.translate(W / 2, H / 2 + 6); x.transform(1, 0, -0.18, 1, 0, 0);
      x.font = '900 italic 128px "Saira Condensed", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var parts = text.split(' '); if (parts.length === 2 && parts[0] === 'DRIFTWING') { var w0 = x.measureText('DRIFTWING ').width, w1 = x.measureText(parts[1]).width, st = -(w0 + w1) / 2; x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.fillText('DRIFTWING ', st, 0); x.fillStyle = fg; x.fillText(parts[1], st + w0, 0); }
      else x.fillText(text, 0, 0);
      x.restore();
    }, false);
    return (signTex[k] = t);
  }
  K.brandTex = brandTex;
  /* billboard on two posts beside the road, facing oncoming cars; the whole panel stays outside the clearance */
  K.sign = function (i, side, text, opts) {
    opts = opts || {}; i = K.wrap(i);
    var w = opts.w || 14, h = w * 0.1875, lift = opts.lift || 3.2, lat = side * (CLEAR + w / 2 + 1 + (opts.out || 0));
    var p = K.at(i, lat), y0 = T.py[i] - 0.3, foot = Math.max(T.groundY, y0 - 24);
    if (!clearAt(p.x, p.z, w / 2 + 0.4, foot, y0 + lift + h + 0.4)) { K.rejected++; return null; }
    var grp = new THREE.Group(); grp.position.set(p.x, y0, p.z); grp.rotation.y = K.heading(i) + Math.PI - side * (opts.yaw == null ? 0.25 : opts.yaw);
    var panel = new THREE.Mesh(K.plane(), new THREE.MeshBasicMaterial({ map: brandTex(text || 'DRIFTWING GP', opts.bg || '#10141f', opts.fg || '#ffcf1a'), toneMapped: false }));
    panel.scale.set(w, h, 1); panel.position.set(0, lift + h / 2, 0.18); grp.add(panel);
    var back = new THREE.Mesh(K.box(), K.std('#1a1f2e', { metalness: 0.4, roughness: 0.5 })); back.scale.set(w + 0.4, h + 0.4, 0.3); back.position.set(0, lift + h / 2, 0); back.castShadow = true; grp.add(back);
    var postH = lift + h + (y0 - foot);
    [-1, 1].forEach(function (s) { var post = new THREE.Mesh(K.box(), K.std('#2a3142', { metalness: 0.5, roughness: 0.4 })); post.scale.set(0.45, postH, 0.45); post.position.set(s * w * 0.4, lift + h - postH / 2, -0.3); grp.add(post); });
    grp.userData.kit = true; grp.userData.sign = text || 'DRIFTWING GP'; world.add(grp);
    placed.push({ x: p.x, z: p.z, r: w / 2 + 0.4, bot: foot, top: y0 + lift + h, kind: 'sign' });
    K.signs = (K.signs || 0) + 1;
    return grp;
  };
  /* place at least `count` Driftwing GP signs, alternating sides, trying spots spread round the lap */
  K.brand = function (count, opts) {
    var made = 0, tries = 0, start = Math.floor(R() * N);
    while (made < count && tries < count * 8) {
      var i = K.wrap(start + tries * N / (count * 8) * 3.1), side = tries % 2 ? 1 : -1; tries++;
      if (T.flag[i] & 13) continue;
      if (K.sign(i, side, 'DRIFTWING GP', opts)) made++;
    }
    return made;
  };
  /* overhead gantry spanning the road: posts outside the clearance, banner 9.5 m above the deck */
  K.gantry = function (i, text, opts) {
    opts = opts || {}; i = K.wrap(i);
    var span = CLEAR + 1.5, w = Math.min(2 * span - 2, 24), h = w * 0.1875, H = Math.max(9.5, K.maxRoadY(i, 6) - T.py[i] + 9.5) + h, grp = new THREE.Group();
    var t = new THREE.Vector3(T.tx[i], T.ty[i], T.tz[i]), n = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(n, t).normalize();
    t.crossVectors(x, n).normalize();
    grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, t)); grp.position.set(T.px[i], T.py[i], T.pz[i]);
    var steel = K.std(opts.steel || '#20263a', { metalness: 0.6, roughness: 0.35 });
    var postLen = H + (T.py[i] - Math.max(T.groundY, T.py[i] - 40));
    [-1, 1].forEach(function (s) { var p = new THREE.Mesh(K.box(), steel); p.scale.set(1.1, postLen, 1.1); p.position.set(s * span, H - postLen / 2, 0); p.castShadow = true; grp.add(p); });
    var beam = new THREE.Mesh(K.box(), steel); beam.scale.set(2 * span + 1.2, 1.0, 1.2); beam.position.set(0, H + 0.5, 0); grp.add(beam);
    [1, -1].forEach(function (face) {
      var panel = new THREE.Mesh(K.plane(), new THREE.MeshBasicMaterial({ map: brandTex(text || 'DRIFTWING GP', opts.bg || '#10141f', opts.fg || '#ffcf1a'), toneMapped: false }));
      panel.scale.set(w, h, 1); panel.position.set(0, H - h / 2, face * 0.65); if (face < 0) panel.rotation.y = 0; else panel.rotation.y = Math.PI; grp.add(panel);
    });
    if (opts.lights !== false) {
      var lm = K.glow(opts.lamp || '#fff2c8');
      for (var k = -3; k <= 3; k++) { var l = new THREE.Mesh(K.box(), lm); l.scale.set(0.9, 0.25, 0.3); l.position.set(k * (w / 7), H + 1.15, 0); grp.add(l); }
    }
    // posts must clear the barriers by 4 m; the banner must sit above the overhead line
    var pL = K.at(i, -span), pR = K.at(i, span);
    if (!clearAt(pL.x, pL.z, 0.8, T.py[i] - 2, T.py[i] + H) || !clearAt(pR.x, pR.z, 0.8, T.py[i] - 2, T.py[i] + H)) { K.rejected++; return null; }
    grp.userData.kit = true; grp.userData.sign = text || 'DRIFTWING GP'; world.add(grp);
    placed.push({ x: pL.x, z: pL.z, r: 0.8, bot: T.py[i] - 2, top: T.py[i] + H, kind: 'post' }, { x: pR.x, z: pR.z, r: 0.8, bot: T.py[i] - 2, top: T.py[i] + H, kind: 'post' });
    K.signs = (K.signs || 0) + 1;
    return grp;
  };

  /* landmarks (named, for the report and tests) and showcase camera views */
  K.marks = []; K.views = [];
  K.mark = function (name) { K.marks.push(name); };
  K.view = function (v) { K.views.push(v); };

  /* support column under the deck (like the core pillars: allowed to meet the road from below) */
  K.under = function (i, w, d, mat, opts) {
    i = K.wrap(i); opts = opts || {};
    var top = K.minRoadY(i, Math.ceil(d / 2) + 2) - Math.abs(T.ry[i]) * hw - 1.45, bot = T.groundY - 0.5, h = top - bot; if (h < 2) return null;
    for (var j = 0; j < N; j += 3) { var sep = Math.min((i - j + N) % N, (j - i + N) % N); if (sep > 60 && T.py[j] < top - 1 && Math.hypot(T.px[j] - T.px[i], T.pz[j] - T.pz[i]) < hw + w + 3) return null; }
    var m = new THREE.Mesh(opts.geo || K.box(), mat); m.position.set(T.px[i], bot + h / 2, T.pz[i]); m.scale.set(w, h, d); m.rotation.y = K.heading(i);
    m.castShadow = true; m.receiveShadow = true; m.userData.kit = true; m.userData.support = true; world.add(m);
    return m;
  };

  /* A structure the road rides on: its top is set just under the lowest deck that passes over or
     beside it, so terraces, rooftops and mesas sit exactly under the road. Returns null if it would be
     too low to matter. geo spans y -0.5..0.5 (box, cylinder). */
  K.platform = function (geo, mat, x, z, sx, sz, ry, opts) {
    opts = opts || {}; var f = footprint(geo, sx, 1, sz), c = Math.cos(ry || 0), s = Math.sin(ry || 0), lo = 1e9;
    for (var j = 0; j < N; j++) {
      if ((T.flag[j] & 1) && !(T.flag[j] & 16)) continue;
      var dx = T.px[j] - x, dz = T.pz[j] - z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx - f.ox) < f.ex + CLEAR && Math.abs(lz - f.oz) < f.ez + CLEAR) lo = Math.min(lo, yLo[j]);
    }
    var top = Math.min(lo - 1.45 - (opts.below || 0), opts.maxTop == null ? 1e9 : opts.maxTop), bot = T.groundY - 0.5;
    if (top - bot < (opts.min || 1.5)) return null;
    var m = new THREE.Mesh(geo, mat); m.rotation.order = 'YXZ'; m.rotation.y = ry || 0;
    m.position.set(x, (top + bot) / 2, z); m.scale.set(sx, top - bot, sz);
    m.castShadow = opts.shadow !== false; m.receiveShadow = true; m.userData.kit = true; m.userData.support = true; world.add(m);
    return m;
  };
  /* portal over the road at sample i: pillars outside the clearance, lintel clear of the deck */
  K.arch = function (i, mat, opts) {
    opts = opts || {}; i = K.wrap(i);
    var span = CLEAR + (opts.pad || 2), th = opts.thick || 4, w = opts.depth || 6;
    var jump = false; for (var d = -10; d <= 40; d++) if (T.flag[K.wrap(i + d)] & 9) jump = true;
    var top = K.maxRoadY(i, Math.ceil(w) + 30) + (jump ? 14 : 9) + (opts.lift || 0), base = Math.max(T.groundY, T.py[i] - 40);
    var made = [];
    [-1, 1].forEach(function (sd) { var p = K.at(i, sd * (span + (opts.pw || 3) / 2)); made.push(K.mesh(opts.pillarGeo || K.box(), mat, p.x, (base + top + th) / 2, p.z, opts.pw || 3, top + th - base, w, K.heading(i), { shadow: true })); });
    var a = K.at(i, 0); made.push(K.mesh(opts.lintelGeo || K.box(), opts.lintelMat || mat, a.x, top + th / 2, a.z, 2 * span + 2 * (opts.pw || 3), th, w, K.heading(i), { shadow: true }));
    return made.every(Boolean) ? made : null;
  };
  /* covered stretch: a roof clear of the deck and walls just outside the barrier clearance */
  K.tunnel = function (zone, step, mat, opts) {
    opts = opts || {}; var n = 0;
    K.zoneEach(zone, step, function (i) {
      var top = K.maxRoadY(i, step) + 9, a = K.at(i, 0), base = Math.max(T.groundY, T.py[i] - 30);
      if (K.mesh(K.box(), opts.roofMat || mat, a.x, top + 1.5, a.z, 2 * CLEAR + 6, 3, step + 0.5, K.heading(i))) n++;
      [-1, 1].forEach(function (sd) { var p = K.at(i, sd * (CLEAR + 1.5)); K.mesh(K.box(), mat, p.x, (base + top + 2.8) / 2, p.z, 2.5, top + 2.8 - base, step + 0.5, K.heading(i)); });   // walls stop just under the roof top (no flicker)
    });
    return n;
  };

  /* embankment / viaduct fill under a stretch of road */
  K.embank = function (zone, step, w, mat, geo, opts) {
    var n = 0; K.zoneEach(zone, step, function (i) { if (T.flag[i] & 1) return; if (K.platform(geo || K.box(), mat, T.px[i], T.pz[i], w, step + 2, K.heading(i) + Math.PI / 2, opts)) n++; });
    return n;
  };
  /* hoop the road passes through: a vertical ring centred on the deck. Its radius clears the
     barrier zone at deck height, its top clears 8.5 m and its bottom dips under the deck, so it
     never touches the road (checked here analytically). */
  K.hoop = function (i, mat, opts) {
    opts = opts || {}; i = K.wrap(i);
    var R = CLEAR + (opts.pad || 4), cy = T.py[i] + 2, a = K.at(i, 0);
    if (Math.sqrt(R * R - 4) < CLEAR + 1 || cy + R < K.maxRoadY(i, 6) + 8.5) return null;
    var m = new THREE.Mesh(K.torus(opts.tube || 0.06), mat); m.position.set(a.x, cy, a.z); m.userData.hoop = true; m.rotation.y = K.heading(i); m.scale.setScalar(R);
    m.userData.kit = true; m.userData.fx = true; world.add(m); return m;
  };

  /* soft glow sprite (flames, lamps, crater light) */
  var glowTexC = null;
  K.glowTex = function () {
    return glowTexC || (glowTexC = o.canvasTex(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false));
  };
  K.sprite = function (x, y, z, size, color, opts) {
    opts = opts || {};
    if (!opts.force && !clearAt(x, z, size * 0.5, y - size * 0.35, y + size * 0.35)) { K.rejected++; return null; }
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex(), color: col(color), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: opts.opacity == null ? 0.9 : opts.opacity, fog: opts.fog !== false }));
    sp.position.set(x, y, z); sp.scale.set(size, size, 1); sp.userData.kit = true; sp.userData.glow = true; world.add(sp);
    return sp;
  };
  /* flat water or glow sheet (w x d, yawed by ry) at height y; every part of it must stay off the road */
  K.sheet = function (x, z, w, d, y, mat, ry) {
    ry = ry || 0; var c = Math.cos(ry), sn = Math.sin(ry), step = 18;
    for (var a = -w / 2; a <= w / 2 + 0.1; a += Math.min(step, w)) for (var b = -d / 2; b <= d / 2 + 0.1; b += Math.min(step, d)) {
      var px = x + a * c + b * sn, pz = z - a * sn + b * c;
      if (!clearAt(px, pz, step * 0.75, y - 0.2, y + 0.2)) { K.rejected++; return null; }
    }
    var m = new THREE.Mesh(K.plane(), mat); m.rotation.order = 'YXZ'; m.rotation.y = ry; m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z); m.scale.set(w, d, 1); m.receiveShadow = true; m.userData.kit = true; world.add(m);
    placed.push({ x: x, z: z, r: Math.hypot(w, d) / 2, bot: y, top: y, kind: 'sheet' });
    return m;
  };
  /* tree clusters: cone crowns + trunks, instanced */
  K.trees = function (count, opts) {
    opts = opts || {}; var crowns = [], trunks = [], tops = [], min = opts.min || hw + 14, spread = opts.spread == null ? 260 : opts.spread;
    K.scatter(K.n(count), min, spread, function (x, z) {
      var h = (opts.h || 12) + R() * (opts.hv || 9), w = h * (opts.w || 0.34), gy = T.groundY;
      crowns.push([x, gy + 2 + h / 2, z, w, h, w, R() * 6]); trunks.push([x, gy + 1.5, z, 1.2, 3, 1.2, 0]);
      if (opts.cap) tops.push([x, gy + 2 + h * 0.8, z, w * 0.42, h * 0.38, w * 0.42, R() * 6]);
    });
    K.inst(opts.round ? K.ico(1) : K.cone(7), K.std(opts.leaf || '#3f6b2a', { flatShading: true, roughness: 0.9 }), crowns, { shadow: true });
    K.inst(K.cyl(6), K.std(opts.trunk || '#5a3b26'), trunks);
    if (tops.length) K.inst(K.cone(7), K.std(opts.cap, { flatShading: true }), tops);
  };
  /* window texture for towers */
  var winTex = {};
  K.windows = function (lit, frame, seed) {
    var k = lit + frame + seed; if (winTex[k]) return winTex[k];
    var t = o.canvasTex(64, 128, function (x, w, h) { x.fillStyle = frame; x.fillRect(0, 0, w, h); var r = rngLocal(seed || 5); for (var i = 0; i < 4; i++) for (var j = 0; j < 12; j++) { var on = r(); x.fillStyle = on > 0.7 ? lit : on > 0.45 ? '#6f8db5' : '#26303f'; x.fillRect(4 + i * 15, 4 + j * 10, 10, 6); } }, true);
    return (winTex[k] = t);
  };
  function rngLocal(seed) { var s2 = seed >>> 0; return function () { s2 = (s2 + 0x6D2B79F5) >>> 0; var t = s2; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* points field (stars, embers, motes) that drifts with an animation */
  K.points = function (count, fn, color, size, opts) {
    opts = opts || {}; var pos = new Float32Array(count * 3);
    for (var k = 0; k < count; k++) { var p = fn(k); pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2]; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(g, new THREE.PointsMaterial({ color: col(color), size: size, sizeAttenuation: opts.atten !== false, transparent: true, opacity: opts.opacity || 0.9, depthWrite: false, blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: opts.fog !== false, map: opts.round ? K.glowTex() : null }));
    pts.frustumCulled = false; pts.userData.kit = true; pts.userData.fx = true; world.add(pts);
    return pts;
  };

  /* per-frame animation hooks (time in seconds, dt) */
  K.anim = function (fn) { anims.push(fn); };
  /* scrolling texture helper */
  K.scroll = function (tex, sx, sy) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; anims.push(function (t, dt) { tex.offset.x += sx * dt; tex.offset.y += sy * dt; }); return tex; };
  K.tex = function (w, h, draw, rep) { var t = o.canvasTex(w, h, draw, true); if (rep) t.repeat.set(rep[0], rep[1]); return t; };
  K.noise = o.noise;
  /* is a circle of radius r at (x, z) free of everything this course's scenery already placed? */
  K.free = function (x, z, r) { for (var k = 0; k < placed.length; k++) { var pp = placed[k]; if (pp.kind === 'far') continue; var dx = pp.x - x, dz = pp.z - z, rr = r + pp.r; if (dx * dx + dz * dz < rr * rr) return false; } return true; };
  return K;
};
