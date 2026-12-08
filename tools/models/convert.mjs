import fs from 'fs';
// glb -> simplified, quantised parts for the game. Geometry stays as modelled (world transforms baked, then
// simplified); the four wheels are split out around their own centres so the game can spin and steer them.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const [,, src, out, ratioArg, errArg, cfgArg] = process.argv, RATIO = +(ratioArg || 0.08), ERR = +(errArg || 0.02);
// per-model options: which parts are wheels (by material or node name), which drop their UVs, which to leave out, and a lift
const CFG = cfgArg ? JSON.parse(fs.readFileSync(cfgArg, 'utf8')) : {};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const WHEEL_MATS = CFG.wheelMats || ['discs', 'redbull_wheel_hub', 'sidewall'], TILED = CFG.noUV || ['redbull_carbon1', 'redbull_carbon2', 'redbull_carbon3'];
const WHEEL_NODE = CFG.wheelNodes ? new RegExp(CFG.wheelNodes) : null, DROP_NODE = CFG.dropNodes ? new RegExp(CFG.dropNodes) : null, DROP_MAT = CFG.dropMats || [], LIFT = CFG.lift || 0, KEEP_UV = CFG.keepUV || null, TYRE = CFG.tyreMat || 'sidewall';
const key = n => n.replace(/\.\d+$/, '');
const raw = {};   // material -> { pos:[], uv:[], idx:[] } (world space)
doc.getRoot().listScenes()[0].traverse(node => {
  const mesh = node.getMesh(); if (!mesh) return; const W = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    const nm = node.getName() || '', mat = key(p.getMaterial().getName());
    if ((DROP_NODE && DROP_NODE.test(nm)) || DROP_MAT.includes(mat)) continue;
    const mk = (WHEEL_NODE && WHEEL_NODE.test(nm) ? 'W:' : '') + mat, P = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
    const r = raw[mk] || (raw[mk] = { pos: [], uv: [], idx: [] }), base = r.pos.length / 3, v = [0, 0, 0], t = [0, 0];
    for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); for (let k = 0; k < 3; k++) r.pos.push(W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k] + (k === 1 ? LIFT : 0)); if (T) T.getElement(i, t); r.uv.push(T ? t[0] : 0, T ? t[1] : 0); }
    const n = I ? I.getCount() : P.getCount(); for (let i = 0; i < n; i++) r.idx.push(base + (I ? I.getScalar(i) : i));
  }
});
function build(pos, uv, idx, useUV) {
  // weld identical position+uv, simplify, compact
  const map = new Map(), P = [], U = [], remap = new Int32Array(pos.length / 3);
  for (let i = 0; i < pos.length / 3; i++) { const k = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]].map(x => Math.round(x * 2e4)).join(',') + (useUV ? '|' + Math.round(uv[2 * i] * 4e3) + ',' + Math.round(uv[2 * i + 1] * 4e3) : '');
    let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); U.push(uv[2 * i], uv[2 * i + 1]); } remap[i] = j; }
  let I = new Uint32Array(idx.map(i => remap[i]));
  const tris = I.length / 3, target = Math.max(36, Math.floor(tris * (tris < 400 ? Math.max(RATIO, 0.5) : RATIO)) * 3);
  if (tris > 60) I = MeshoptSimplifier.simplify(I, new Float32Array(P), 3, target, ERR, [])[0];
  const used = new Map(), P2 = [], U2 = [], I2 = [];
  for (const i of I) { let j = used.get(i); if (j === undefined) { j = P2.length / 3; used.set(i, j); P2.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); U2.push(U[2 * i], U[2 * i + 1]); } I2.push(j); }
  return { P: P2, U: U2, I: I2 };
}
const b64 = (arr, T) => Buffer.from(new T(arr).buffer).toString('base64');
const parts = []; let total = 0;
for (const [mk, r] of Object.entries(raw)) {
  const base = mk.replace(/^W:/, ''), useUV = KEEP_UV ? KEEP_UV.includes(base) : !TILED.includes(base);
  if (WHEEL_MATS.includes(mk) || mk.startsWith('W:')) {
    // split into the four wheels by which corner each triangle sits in
    const groups = [[], [], [], []];
    for (let t = 0; t < r.idx.length; t += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += r.pos[3 * r.idx[t + k]]; cz += r.pos[3 * r.idx[t + k] + 2]; }
      groups[(cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0)].push(r.idx[t], r.idx[t + 1], r.idx[t + 2]); }
    groups.forEach((g, w) => { if (!g.length) return; const b = build(r.pos, r.uv, g, useUV); parts.push({ m: base, w, uvOK: useUV, ...b }); total += b.I.length / 3; });
  } else { const b = build(r.pos, r.uv, r.idx, useUV); parts.push({ m: base, w: -1, uvOK: useUV, ...b }); total += b.I.length / 3; }
}
// wheel centres and axles from the tyres: the centre is the tyre's centroid, and the axle is the horizontal direction
// the tyre is thinnest along. A wheel modelled turned (steered) is straightened so it spins true on the game's axle.
const wheels = [0, 1, 2, 3].map(w => {
  const ps = parts.filter(p => p.w === w && p.m === TYRE); let n = 0; const c = [0, 0, 0];
  ps.forEach(p => { for (let i = 0; i < p.P.length; i += 3) { c[0] += p.P[i]; c[1] += p.P[i + 1]; c[2] += p.P[i + 2]; n++; } });
  if (!n) return null; c[0] /= n; c[1] /= n; c[2] /= n;
  let xx = 0, xz = 0, zz = 0, ymax = -1e9, ymin = 1e9;
  ps.forEach(p => { for (let i = 0; i < p.P.length; i += 3) { const dx = p.P[i] - c[0], dz = p.P[i + 2] - c[2]; xx += dx * dx; xz += dx * dz; zz += dz * dz; ymax = Math.max(ymax, p.P[i + 1]); ymin = Math.min(ymin, p.P[i + 1]); } });
  // direction of least spread in the ground plane = the axle; th is its angle from the x axis
  const t0 = 0.5 * Math.atan2(2 * xz, xx - zz), v = t => xx * Math.cos(t) ** 2 + 2 * xz * Math.cos(t) * Math.sin(t) + zz * Math.sin(t) ** 2;
  let th = v(t0) < v(t0 + Math.PI / 2) ? t0 : t0 + Math.PI / 2; while (th > Math.PI / 2) th -= Math.PI; while (th < -Math.PI / 2) th += Math.PI;
  // turn this wheel's parts by -th about its centre so the axle lies along x
  const cs = Math.cos(-th), sn = Math.sin(-th);
  parts.filter(p => p.w === w).forEach(p => { for (let i = 0; i < p.P.length; i += 3) { const dx = p.P[i] - c[0], dz = p.P[i + 2] - c[2]; p.P[i] = c[0] + dx * cs - dz * sn; p.P[i + 2] = c[2] + dx * sn + dz * cs; } });
  return { c, r: (ymax - ymin) / 2, steer: th };
});
// each axle's two wheels mirror each other (a modelled steering angle shifts the wheels' centres)
[[0, 1], [2, 3]].forEach(([a, b]) => { if (!wheels[a] || !wheels[b]) return; const A = wheels[a].c, B = wheels[b].c, x = (Math.abs(A[0]) + Math.abs(B[0])) / 2, y = (A[1] + B[1]) / 2, z = (A[2] + B[2]) / 2;
  A[0] = Math.sign(A[0]) * x; B[0] = Math.sign(B[0]) * x; A[1] = B[1] = y; A[2] = B[2] = z; });
console.log('wheel axles (deg)', wheels.map(w => w ? (w.steer * 180 / Math.PI).toFixed(1) : '-').join(' '));
const Q = 8000, QU = 8000;
const outParts = parts.map(p => { const c = p.w >= 0 ? wheels[p.w].c : [0, 0, 0];
  const pos = p.P.map((x, i) => Math.round((x - c[i % 3]) * Q)), uv = p.U.map(x => Math.round(x * QU));
  return { m: p.m, w: p.w, pos: b64(pos, Int16Array), uv: p.uvOK ? b64(uv, Int16Array) : null, idx: b64(p.I, p.P.length / 3 < 65536 ? Uint16Array : Uint32Array), i32: p.P.length / 3 >= 65536 }; });
fs.writeFileSync(out, JSON.stringify({ q: Q, qu: QU, wheels: wheels.map(w => ({ c: w.c.map(x => +x.toFixed(4)), r: +w.r.toFixed(4) })), parts: outParts }));
console.log('triangles', total, 'parts', parts.length, 'json KB', (fs.statSync(out).size / 1024).toFixed(0));
console.log('wheels', JSON.stringify(wheels.map(w => ({ c: w.c.map(x => +x.toFixed(3)), r: +w.r.toFixed(3) }))));
const by = {}; parts.forEach(p => by[p.m] = (by[p.m] || 0) + p.I.length / 3); console.log(by);
