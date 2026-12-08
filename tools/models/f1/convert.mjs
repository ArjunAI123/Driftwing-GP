// glb -> simplified, quantised parts for the game. Geometry stays as modelled (world transforms baked, then
// simplified); the four wheels are split out around their own centres so the game can spin and steer them.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
await MeshoptSimplifier.ready;
const [,, src, out, ratioArg, errArg] = process.argv, RATIO = +(ratioArg || 0.08), ERR = +(errArg || 0.02);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const WHEEL_MATS = ['discs', 'redbull_wheel_hub', 'sidewall'], TILED = ['redbull_carbon1', 'redbull_carbon2', 'redbull_carbon3'];
const key = n => n.replace(/\.\d+$/, '');
const raw = {};   // material -> { pos:[], uv:[], idx:[] } (world space)
doc.getRoot().listScenes()[0].traverse(node => {
  const mesh = node.getMesh(); if (!mesh) return; const W = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    const mk = key(p.getMaterial().getName()), P = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
    const r = raw[mk] || (raw[mk] = { pos: [], uv: [], idx: [] }), base = r.pos.length / 3, v = [0, 0, 0], t = [0, 0];
    for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); for (let k = 0; k < 3; k++) r.pos.push(W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k]); if (T) T.getElement(i, t); r.uv.push(T ? t[0] : 0, T ? t[1] : 0); }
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
  const useUV = !TILED.includes(mk);
  if (WHEEL_MATS.includes(mk)) {
    // split into the four wheels by which corner each triangle sits in
    const groups = [[], [], [], []];
    for (let t = 0; t < r.idx.length; t += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += r.pos[3 * r.idx[t + k]]; cz += r.pos[3 * r.idx[t + k] + 2]; }
      groups[(cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0)].push(r.idx[t], r.idx[t + 1], r.idx[t + 2]); }
    groups.forEach((g, w) => { const b = build(r.pos, r.uv, g, useUV); parts.push({ m: mk, w, ...b }); total += b.I.length / 3; });
  } else { const b = build(r.pos, r.uv, r.idx, useUV); parts.push({ m: mk, w: -1, ...b }); total += b.I.length / 3; }
}
// wheel centres from the tyres (sidewall) of each corner
const wheels = [0, 1, 2, 3].map(w => { const ps = parts.filter(p => p.w === w && p.m === 'sidewall'); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  ps.forEach(p => { for (let i = 0; i < p.P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.P[i + k]); mx[k] = Math.max(mx[k], p.P[i + k]); } });
  return { c: mn.map((a, k) => (a + mx[k]) / 2), r: (mx[1] - mn[1]) / 2, x: [mn[0], mx[0]] }; });
const Q = 8000, QU = 8000;
const outParts = parts.map(p => { const c = p.w >= 0 ? wheels[p.w].c : [0, 0, 0];
  const pos = p.P.map((x, i) => Math.round((x - c[i % 3]) * Q)), uv = p.U.map(x => Math.round(x * QU));
  return { m: p.m, w: p.w, pos: b64(pos, Int16Array), uv: TILED.includes(p.m) ? null : b64(uv, Int16Array), idx: b64(p.I, p.P.length / 3 < 65536 ? Uint16Array : Uint32Array), i32: p.P.length / 3 >= 65536 }; });
fs.writeFileSync(out, JSON.stringify({ q: Q, qu: QU, wheels: wheels.map(w => ({ c: w.c.map(x => +x.toFixed(4)), r: +w.r.toFixed(4) })), parts: outParts }));
console.log('triangles', total, 'parts', parts.length, 'json KB', (fs.statSync(out).size / 1024).toFixed(0));
console.log('wheels', JSON.stringify(wheels.map(w => ({ c: w.c.map(x => +x.toFixed(3)), r: +w.r.toFixed(3) }))));
const by = {}; parts.forEach(p => by[p.m] = (by[p.m] || 0) + p.I.length / 3); console.log(by);
