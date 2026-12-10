// Builds public/models/f1car.glb, the high-poly formula car every F1-class car in the garage wears.
// Source: "2026 Redbull RB22" by Dave Love (sketchfab.com/Tyler_Dave), CC-BY-4.0 — the same full-detail
// model the 3D-print version was carved from. All team, sponsor and driver marks are gone: the decal,
// number and steering-wheel decal layers are dropped or replaced by the cleaned Driftwing textures
// (tex-final.json), and the paint is a mask the game colours per car (red = paint, green = accent).
//
// Two detail levels: "hi" (close up: your car, the garage, nearby rivals) and "lo" (distant cars).
// The four wheels are split out around their own centres so the game can spin and steer them.
//
// Not part of the npm build (its tools live outside the game's dependencies):
//   mkdir /tmp/f1 && cd /tmp/f1 && npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
//   node <repo>/tools/f1-model/build-f1.mjs rb22.glb tex-final.json <repo>/public/models/f1car.glb
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

const [,, src, texPath, out] = process.argv;
const LEVELS = { hi: { body: 0.5, wheel: 0.3, err: 0.0015 }, lo: { body: 0.06, wheel: 0.05, err: 0.03 } };
const DROP = ['redbull_number_3', 'sw_decals', 'gp21_LCD'];
const WHEEL_MATS = ['discs', 'redbull_wheel_hub', 'sidewall'];
/** material -> texture key in tex-final.json */
const MAPS = { redbull_paint: 'paint', redbull_decals: 'decals', redbull_detail: 'detail', generics2: 'generics', rear_light_2: 'rearlight', glass: 'glass', discs: 'discs', redbull_wheel_hub: 'hub', sidewall: 'sidewall', redbull_steeringwheel: 'steering' };

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const srcDoc = await io.read(src);
const key = (n) => n.replace(/\.\d+$/, '');
const raw = {};
srcDoc.getRoot().listScenes()[0].traverse((node) => {
  const mesh = node.getMesh(); if (!mesh) return;
  const W = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    const mk = key(p.getMaterial().getName()); if (DROP.includes(mk)) continue;
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
    const r = raw[mk] || (raw[mk] = { pos: [], nrm: [], uv: [], idx: [] }), base = r.pos.length / 3, v = [0, 0, 0], n = [0, 0, 1], t = [0, 0];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, v); if (N) N.getElement(i, n); if (T) T.getElement(i, t);
      for (let k = 0; k < 3; k++) r.pos.push(W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k]);
      const nx = W[0] * n[0] + W[4] * n[1] + W[8] * n[2], ny = W[1] * n[0] + W[5] * n[1] + W[9] * n[2], nz = W[2] * n[0] + W[6] * n[1] + W[10] * n[2], l = Math.hypot(nx, ny, nz) || 1;
      r.nrm.push(nx / l, ny / l, nz / l); r.uv.push(t[0], t[1]);
    }
    const c = I ? I.getCount() : P.getCount(); for (let i = 0; i < c; i++) r.idx.push(base + (I ? I.getScalar(i) : i));
  }
});

function build(r, idx, ratio, err, centre) {
  // weld identical position+normal+uv, simplify (normals and uvs ride along), compact, recentre
  const map = new Map(), P = [], N = [], U = [], remap = new Int32Array(r.pos.length / 3).fill(-1);
  for (const i of new Set(idx)) {
    const k = [r.pos[3 * i] * 2e4, r.pos[3 * i + 1] * 2e4, r.pos[3 * i + 2] * 2e4, r.nrm[3 * i] * 50, r.nrm[3 * i + 1] * 50, r.nrm[3 * i + 2] * 50, r.uv[2 * i] * 4e3, r.uv[2 * i + 1] * 4e3].map(Math.round).join(',');
    let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(r.pos[3 * i], r.pos[3 * i + 1], r.pos[3 * i + 2]); N.push(r.nrm[3 * i], r.nrm[3 * i + 1], r.nrm[3 * i + 2]); U.push(r.uv[2 * i], r.uv[2 * i + 1]); }
    remap[i] = j;
  }
  let I = new Uint32Array(idx.map((i) => remap[i]));
  const tris = I.length / 3, target = Math.max(36, Math.floor(tris * (tris < 300 ? Math.max(ratio, 0.6) : ratio)) * 3);
  if (tris > 60 && ratio < 1) I = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(P), 3, new Float32Array(N), 3, [0.5, 0.5, 0.5], null, target, err, ratio >= 0.3 ? ['LockBorder'] : [])[0];
  const used = new Map(), P2 = [], N2 = [], U2 = [], I2 = [];
  for (const i of I) { let j = used.get(i); if (j === undefined) { j = P2.length / 3; used.set(i, j); P2.push(P[3 * i] - centre[0], P[3 * i + 1] - centre[1], P[3 * i + 2] - centre[2]); N2.push(N[3 * i], N[3 * i + 1], N[3 * i + 2]); U2.push(U[2 * i], U[2 * i + 1]); } I2.push(j); }
  return { P: P2, N: N2, U: U2, I: I2 };
}

// split the wheel materials into the four corners, find each wheel's centre from its tyre
const corner = (r, t) => { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += r.pos[3 * r.idx[t + k]]; cz += r.pos[3 * r.idx[t + k] + 2]; } return (cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0); };
const wheelIdx = {};
for (const mk of WHEEL_MATS) { const r = raw[mk], g = [[], [], [], []]; for (let t = 0; t < r.idx.length; t += 3) g[corner(r, t)].push(r.idx[t], r.idx[t + 1], r.idx[t + 2]); wheelIdx[mk] = g; }
const wheels = [0, 1, 2, 3].map((w) => {
  const r = raw.sidewall, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const i of wheelIdx.sidewall[w]) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], r.pos[3 * i + k]); mx[k] = Math.max(mx[k], r.pos[3 * i + k]); }
  return { c: mn.map((a, k) => (a + mx[k]) / 2), r: (mx[1] - mn[1]) / 2 };
});

const doc = new Document();
const buf = doc.createBuffer();
const tex = JSON.parse(fs.readFileSync(texPath, 'utf8'));
const textures = {};
for (const [mk, tk] of Object.entries(MAPS)) {
  const [head, b64] = tex[tk].split(',', 2);
  textures[tk] ||= doc.createTexture(tk).setImage(Buffer.from(b64, 'base64')).setMimeType(head.includes('png') ? 'image/png' : 'image/jpeg');
}
const mats = {};
for (const mk of Object.keys(raw)) { const m = doc.createMaterial(mk); if (MAPS[mk]) m.setBaseColorTexture(textures[MAPS[mk]]); mats[mk] = m; }
const prim = (b, mk) => {
  const p = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(b.P)).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(b.N)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(b.I)).setBuffer(buf))
    .setMaterial(mats[mk]);
  if (MAPS[mk]) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(b.U)).setBuffer(buf));
  return p;
};
const scene = doc.createScene('f1car');
const stats = {};
for (const [lvl, L] of Object.entries(LEVELS)) {
  const bodyMesh = doc.createMesh('body-' + lvl);
  let tris = 0;
  for (const [mk, r] of Object.entries(raw)) {
    if (WHEEL_MATS.includes(mk)) continue;
    const b = build(r, r.idx, L.body, L.err, [0, 0, 0]); tris += b.I.length / 3; bodyMesh.addPrimitive(prim(b, mk));
  }
  scene.addChild(doc.createNode('body-' + lvl).setMesh(bodyMesh));
  for (let w = 0; w < 4; w++) {
    const wm = doc.createMesh(`wheel${w}-${lvl}`);
    for (const mk of WHEEL_MATS) { const b = build(raw[mk], wheelIdx[mk][w], L.wheel, L.err, wheels[w].c); tris += b.I.length / 3; wm.addPrimitive(prim(b, mk)); }
    scene.addChild(doc.createNode(`wheel${w}-${lvl}`).setMesh(wm).setTranslation(wheels[w].c).setExtras({ radius: wheels[w].r, centre: wheels[w].c }));
  }
  stats[lvl] = tris;
}
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(out, doc);
console.log('triangles', stats, 'wheels', JSON.stringify(wheels.map((w) => ({ c: w.c.map((x) => +x.toFixed(3)), r: +w.r.toFixed(3) }))), 'KB', (fs.statSync(out).size / 1024) | 0);
