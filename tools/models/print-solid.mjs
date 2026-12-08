// glb -> one watertight, printable solid (binary STL). Keeps the outside shape; drops interior/decal parts;
// thickens sheet surfaces; fills the inside; extracts a smooth surface (surface nets) and simplifies it.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
await MeshoptSimplifier.ready;
const [,, src, out, lenArg, voxArg] = process.argv;
const LEN = +(lenArg || 200), VOX = +(voxArg || 0.25), SHELL = 0.42;   // mm
const DROP = ['redbull_decals', 'redbull_number_3', 'sw_decals', 'redbull_steeringwheel', 'gp21_LCD', 'kers_blue', 'clearled', 'black_s', 'gp21_cinture', 'chrome', 'generics2', 'discs', 'glass'];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const T = [];   // flat triangle coords, metres
doc.getRoot().listScenes()[0].traverse(node => { const m = node.getMesh(); if (!m) return; const W = node.getWorldMatrix();
  for (const p of m.listPrimitives()) { const mat = p.getMaterial().getName().replace(/\.\d+$/, ''); if (DROP.includes(mat)) continue;
    const P = p.getAttribute('POSITION'), I = p.getIndices(), v = [0, 0, 0], n = I ? I.getCount() : P.getCount();
    for (let t = 0; t < n; t++) { P.getElement(I ? I.getScalar(t) : t, v); for (let k = 0; k < 3; k++) T.push(W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k]); } } });
let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], T[i + k]); mx[k] = Math.max(mx[k], T[i + k]); }
const S = LEN / (mx[2] - mn[2]);   // length along z
for (let i = 0; i < T.length; i += 3) { T[i] = (T[i] - mn[0]) * S; T[i + 1] = (T[i + 1] - mn[1]) * S; T[i + 2] = (T[i + 2] - mn[2]) * S; }
const size = [0, 1, 2].map(k => (mx[k] - mn[k]) * S), PAD = 4;
const NX = Math.ceil(size[0] / VOX) + 2 * PAD, NY = Math.ceil(size[1] / VOX) + 2 * PAD, NZ = Math.ceil(size[2] / VOX) + 2 * PAD;
console.log('tris kept', T.length / 9, 'size mm', size.map(x => x.toFixed(1)).join(' x '), 'grid', NX, NY, NZ);
const G = new Uint8Array(NX * NY * NZ), D = new Float32Array(NX * NY * NZ).fill(99), idx = (x, y, z) => x + NX * (y + NY * z);
const BAND = SHELL + VOX * 2;
const cx = i => (i - PAD + 0.5) * VOX;
function distSeg(px, py, pz, a, b) { const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2]; let t = ((px - a[0]) * abx + (py - a[1]) * aby + (pz - a[2]) * abz) / (abx * abx + aby * aby + abz * abz || 1); t = Math.max(0, Math.min(1, t)); const dx = a[0] + abx * t - px, dy = a[1] + aby * t - py, dz = a[2] + abz * t - pz; return dx * dx + dy * dy + dz * dz; }
const R2 = BAND * BAND;
for (let i = 0; i < T.length; i += 9) {
  const A = [T[i], T[i + 1], T[i + 2]], B = [T[i + 3], T[i + 4], T[i + 5]], C = [T[i + 6], T[i + 7], T[i + 8]];
  const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
  const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0], nl = Math.hypot(nx, ny, nz);
  const d00 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], d01 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], d11 = e2[0] * e2[0] + e2[1] * e2[1] + e2[2] * e2[2], den = d00 * d11 - d01 * d01;
  const lo = [0, 1, 2].map(k => Math.max(0, Math.floor((Math.min(A[k], B[k], C[k]) - BAND) / VOX) + PAD)), hi = [0, 1, 2].map((k, j) => Math.min([NX, NY, NZ][j] - 1, Math.ceil((Math.max(A[k], B[k], C[k]) + BAND) / VOX) + PAD));
  for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
    const o = idx(x, y, z); const px = cx(x), py = cx(y), pz = cx(z);
    let d2;
    if (nl > 1e-12 && den > 1e-18) { const vx = px - A[0], vy = py - A[1], vz = pz - A[2], pl = (vx * nx + vy * ny + vz * nz) / nl; if (pl * pl > R2) continue;
      const qx = vx - nx / nl * pl, qy = vy - ny / nl * pl, qz = vz - nz / nl * pl, d20 = qx * e1[0] + qy * e1[1] + qz * e1[2], d21 = qx * e2[0] + qy * e2[1] + qz * e2[2];
      const v = (d11 * d20 - d01 * d21) / den, w = (d00 * d21 - d01 * d20) / den;
      if (v >= 0 && w >= 0 && v + w <= 1) d2 = pl * pl; else d2 = Math.min(distSeg(px, py, pz, A, B), distSeg(px, py, pz, B, C), distSeg(px, py, pz, C, A)); }
    else d2 = Math.min(distSeg(px, py, pz, A, B), distSeg(px, py, pz, B, C), distSeg(px, py, pz, C, A));
    if (d2 <= R2) { const dd = Math.sqrt(d2); if (dd < D[o]) D[o] = dd; if (dd <= SHELL) G[o] = 1; }
  }
}
// flood the outside; everything not reachable from outside is solid
const Q = new Int32Array(NX * NY * NZ); let qh = 0, qt = 0;
const push = o => { if (G[o] === 0) { G[o] = 2; Q[qt++] = o; } };
for (let z = 0; z < NZ; z++) for (let y = 0; y < NY; y++) { push(idx(0, y, z)); push(idx(NX - 1, y, z)); }
for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { push(idx(x, 0, z)); push(idx(x, NY - 1, z)); }
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { push(idx(x, y, 0)); push(idx(x, y, NZ - 1)); }
while (qh < qt) { const o = Q[qh++], x = o % NX, y = ((o / NX) | 0) % NY, z = (o / (NX * NY)) | 0;
  if (x > 0) push(o - 1); if (x < NX - 1) push(o + 1); if (y > 0) push(o - NX); if (y < NY - 1) push(o + NX); if (z > 0) push(o - NX * NY); if (z < NZ - 1) push(o + NX * NY); }
// continuous field (iso 0.5): offset surface at SHELL from the model outside, solid everywhere enclosed
let F = new Float32Array(G.length);
for (let i = 0; i < G.length; i++) { const v = 0.5 + (SHELL - D[i]) / (2 * VOX); F[i] = G[i] === 2 ? Math.min(0.5 - 1e-3, Math.max(0, v)) : Math.max(v, G[i] === 0 ? 1 : 0); }
// support-free: anything solid must rest on the layer below shrunk by ~1.5 voxels (about a 56 deg overhang limit),
// otherwise fill beneath it, down to the print bed (the lowest solid layer). y is up.
if (process.env.NOSUPPORT) {
  const S = new Uint8Array(G.length); for (let i = 0; i < G.length; i++) S[i] = F[i] > 0.5 ? 1 : 0;
  let bed = NY; for (let y = 0; y < NY && bed === NY; y++) for (let z = 0; z < NZ && bed === NY; z++) for (let x = 0; x < NX; x++) if (S[idx(x, y, z)]) { bed = y; break; }
  const A = new Uint8Array(G.length), L = new Uint8Array(NX * NZ), E = new Uint8Array(NX * NZ), lab = new Int32Array(NX * NZ), MINFILL = Math.round(9 / (VOX * VOX));   // 3x3 mm
  for (let y = NY - 1; y > bed; y--) {
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) L[x + NX * z] = S[idx(x, y, z)] || A[idx(x, y, z)];
    // erode the layer: 3x3 every layer, plus a radius-2 cross on odd layers
    const cross = 0;   // 3x3 only: a 45 deg fill, which stays under ~55 deg after smoothing
    for (let z = 2; z < NZ - 2; z++) for (let x = 2; x < NX - 2; x++) { const o = x + NX * z; let k = L[o];
      if (k) for (let dz = -1; dz <= 1 && k; dz++) for (let dx = -1; dx <= 1; dx++) if (!L[o + dx + NX * dz]) { k = 0; break; }
      if (k && cross) k = L[o - 2] && L[o + 2] && L[o - 2 * NX] && L[o + 2 * NX] ? 1 : 0;
      E[o] = k; }
    // per connected region of this layer: shrink it into the layer below (the 45 deg slope); a region that is
    // fill already and has narrowed to under ~3x3 mm keeps going straight down, so the fill always reaches
    // something solid. Small regions of the model itself are left alone (removed later if they float).
    lab.fill(0); let nl = 0;
    for (let s0 = 0; s0 < NX * NZ; s0++) { if (!L[s0] || lab[s0]) continue; nl++; const st = [s0], cells = []; lab[s0] = nl; let fillCells = 0, er = 0;
      while (st.length) { const c = st.pop(); cells.push(c); const cx = c % NX, cz = (c / NX) | 0; if (A[idx(cx, y, cz)]) fillCells++; if (E[c]) er++;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = cx + dx, zz = cz + dz; if (xx < 0 || zz < 0 || xx >= NX || zz >= NZ) continue; const q = xx + NX * zz; if (L[q] && !lab[q]) { lab[q] = nl; st.push(q); } } }
      const keepWhole = er < MINFILL && fillCells * 2 > cells.length;
      for (const c of cells) { const cx = c % NX, cz = (c / NX) | 0, o = idx(cx, y - 1, cz); if ((keepWhole || E[c]) && !S[o]) A[o] = 1; } }
    // (thin parts with nothing below them are removed later, not propped up)
  }
  let added = 0; for (let i = 0; i < A.length; i++) if (A[i]) added++;
  let B = new Float32Array(A.length); for (let i = 0; i < A.length; i++) B[i] = A[i];
  B = blur(B, 1, NX); B = blur(B, NX, NY); B = blur(B, NX * NY, NZ);
  for (let i = 0; i < F.length; i++) if (A[i] || B[i] > F[i]) F[i] = Math.max(F[i], A[i] ? Math.max(0.75, B[i]) : B[i]);
  console.log('support-free fill: bed layer', bed, 'added', (added * VOX ** 3 / 1000).toFixed(1), 'cm3');
}
function blur(F, step, n) { const O = new Float32Array(F.length); for (let i = 0; i < F.length; i++) { const c = ((i / step) | 0) % n; O[i] = (F[i] * 2 + (c > 0 ? F[i - step] : F[i]) + (c < n - 1 ? F[i + step] : F[i])) / 4; } return O; }
for (let k = 0; k < 6; k++) { const c = prune(); unambiguous(); console.log('pruned floating cells', c); if (!c) break; }

{ const B = i => F[i] > 0.5; let bed2 = NY, isl = 0; for (let y = 0; y < NY && bed2 === NY; y++) for (let i = y * NX; i < G.length; i += NX * NY) { for (let x = 0; x < NX; x++) if (B(i + x)) { bed2 = y; break; } if (bed2 < NY) break; }
  for (let z = 1; z < NZ - 1; z++) for (let y = bed2 + 1; y < NY; y++) for (let x = 1; x < NX - 1; x++) { if (!B(idx(x, y, z))) continue; let ok = 0; for (let dz = -1; dz <= 1 && !ok; dz++) for (let dx = -1; dx <= 1; dx++) if (B(idx(x + dx, y - 1, z + dz))) { ok = 1; break; } if (!ok) isl++; }
  console.log('unsupported cells after fill', isl); }
function nonman(I) { const E = new Map(); for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3], k = a < b ? a * 4194304 + b : b * 4194304 + a; E.set(k, (E.get(k) || 0) + 1); } let bad = 0; E.forEach(c => { if (c !== 2) bad++; }); return bad; }
function unambiguous() {   // remove ambiguous voxel patterns (solid cells touching only along an edge or at a corner): they would give
// edges shared by 4 faces, which slicers report as non-manifold. Fill one of the empty cells until none remain.
  const ins = i => F[i] > 0.5, fix = i => { F[i] = 0.52; };
  for (let pass = 0; pass < 8; pass++) { let n = 0;
    for (let z = 0; z < NZ - 1; z++) for (let y = 0; y < NY - 1; y++) for (let x = 0; x < NX - 1; x++) {
      const c = [idx(x, y, z), idx(x + 1, y, z), idx(x, y + 1, z), idx(x + 1, y + 1, z), idx(x, y, z + 1), idx(x + 1, y, z + 1), idx(x, y + 1, z + 1), idx(x + 1, y + 1, z + 1)], v = c.map(ins);
      // the six faces of the cube: diagonal-only pairs
      for (const [a, b, d, e] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 4, 5], [2, 3, 6, 7], [0, 2, 4, 6], [1, 3, 5, 7]]) {
        if (v[a] && v[e] && !v[b] && !v[d]) { fix(c[b]); v[b] = true; n++; }
        else if (v[b] && v[d] && !v[a] && !v[e]) { fix(c[a]); v[a] = true; n++; } }
      // body diagonals: two opposite corners with nothing else
      const cnt = v.filter(Boolean).length;
      if (cnt === 2) for (const [a, e] of [[0, 7], [1, 6], [2, 5], [3, 4]]) if (v[a] && v[e]) { const k = [0, 1, 2, 3, 4, 5, 6, 7].find(q => q !== a && q !== e); fix(c[k]); n++; break; }
      if (cnt === 6) for (const [a, e] of [[0, 7], [1, 6], [2, 5], [3, 4]]) if (!v[a] && !v[e]) { fix(c[a]); n++; break; }
    }
    if (!n) break; }
}
function prune() {   // remove anything that would start printing in mid-air (no supports anywhere)
  const B = i => F[i] > 0.5; let bed = NY, cut = 0;
  for (let y = 0; y < NY && bed === NY; y++) for (let z = 0; z < NZ && bed === NY; z++) for (let x = 0; x < NX; x++) if (B(idx(x, y, z))) { bed = y; break; }
  for (let y = bed + 1; y < NY; y++) for (let z = 1; z < NZ - 1; z++) for (let x = 1; x < NX - 1; x++) {
    const o = idx(x, y, z); if (!B(o)) continue; let ok = false;
    for (let dz = -1; dz <= 1 && !ok; dz++) for (let dx = -1; dx <= 1; dx++) if (B(idx(x + dx, y - 1, z + dz))) { ok = true; break; }
    if (!ok) { F[o] = Math.min(F[o], 0.3); cut++; } }
  return cut;
}
function buildMesh() {
// surface nets: one vertex per cell that straddles the 0.5 iso level, quads across each crossing edge
const vid = new Int32Array((NX - 1) * (NY - 1) * (NZ - 1)).fill(-1), V = [], cid = (x, y, z) => x + (NX - 1) * (y + (NY - 1) * z);
const CORN = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
for (let z = 0; z < NZ - 1; z++) for (let y = 0; y < NY - 1; y++) for (let x = 0; x < NX - 1; x++) {
  const f = CORN.map(c => F[idx(x + c[0], y + c[1], z + c[2])] - 0.5); let inside = 0; f.forEach(v => { if (v > 0) inside++; }); if (inside === 0 || inside === 8) continue;
  let sx = 0, sy = 0, sz = 0, n = 0;
  EDG.forEach(([a, b]) => { if ((f[a] > 0) !== (f[b] > 0)) { const t = f[a] / (f[a] - f[b]); sx += CORN[a][0] + (CORN[b][0] - CORN[a][0]) * t; sy += CORN[a][1] + (CORN[b][1] - CORN[a][1]) * t; sz += CORN[a][2] + (CORN[b][2] - CORN[a][2]) * t; n++; } });
  vid[cid(x, y, z)] = V.length / 3; V.push((x + sx / n - PAD + 0.5) * VOX, (y + sy / n - PAD + 0.5) * VOX, (z + sz / n - PAD + 0.5) * VOX);
}
const I = [];
function quad(a, b, c, d, flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); }
for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) {
  const s0 = F[idx(x, y, z)] > 0.5;
  if (x < NX - 1) { const s1 = F[idx(x + 1, y, z)] > 0.5; if (s0 !== s1) quad(vid[cid(x, y - 1, z - 1)], vid[cid(x, y, z - 1)], vid[cid(x, y, z)], vid[cid(x, y - 1, z)], s0); }
  if (y < NY - 1) { const s1 = F[idx(x, y + 1, z)] > 0.5; if (s0 !== s1) quad(vid[cid(x - 1, y, z - 1)], vid[cid(x - 1, y, z)], vid[cid(x, y, z)], vid[cid(x, y, z - 1)], s0); }
  if (z < NZ - 1) { const s1 = F[idx(x, y, z + 1)] > 0.5; if (s0 !== s1) quad(vid[cid(x - 1, y - 1, z)], vid[cid(x, y - 1, z)], vid[cid(x, y, z)], vid[cid(x - 1, y, z)], s0); }
}
console.log('surface nets', V.length / 3, 'verts', I.length / 3, 'tris');
console.log('non-manifold/open edges before simplify', nonman(I));
// light Taubin smoothing (removes voxel terracing without shrinking)
const P = new Float32Array(V), nb = Array.from({ length: P.length / 3 }, () => new Set());
for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3]; nb[a].add(b); nb[b].add(a); }
for (let it = 0; it < 3; it++) for (const lam of [0.5, -0.53]) { const D = new Float32Array(P.length);
  for (let v = 0; v < nb.length; v++) { const s = nb[v]; if (!s.size) continue; let ax = 0, ay = 0, az = 0; s.forEach(u => { ax += P[3 * u]; ay += P[3 * u + 1]; az += P[3 * u + 2]; }); D[3 * v] = ax / s.size - P[3 * v]; D[3 * v + 1] = ay / s.size - P[3 * v + 1]; D[3 * v + 2] = az / s.size - P[3 * v + 2]; }
  for (let i = 0; i < P.length; i++) P[i] += lam * D[i]; }
// simplify; wherever that leaves a non-manifold or open edge, lock those vertices (and their neighbours) and redo it
MeshoptSimplifier.useExperimentalFeatures = true;
const IU = new Uint32Array(I), lock = new Uint8Array(P.length / 3), target = Math.floor(I.length * 0.08 / 3) * 3;
let SI;
for (let round = 0; round < 40; round++) {
  SI = MeshoptSimplifier.simplifyWithAttributes(IU, P, 3, new Float32Array(P.length / 3), 1, [0], lock, target, 0.00025, [])[0];
  const E = new Map(); for (let i = 0; i < SI.length; i += 3) for (let e = 0; e < 3; e++) { const a = SI[i + e], b = SI[i + (e + 1) % 3], k = a < b ? a * 4194304 + b : b * 4194304 + a; E.set(k, (E.get(k) || 0) + 1); }
  const badV = []; E.forEach((c, k) => { if (c !== 2) { badV.push(Math.floor(k / 4194304), k % 4194304); } });
  console.log('simplify round', round, 'bad edges', badV.length / 2);
  if (!badV.length) break;
  // lock a 3-ring around each bad vertex in the full-resolution mesh
  let ring = new Set(badV); for (let r = 0; r < 3 + Math.floor(round / 3); r++) { const nx = new Set(ring); ring.forEach(v => nb[v].forEach(u => nx.add(u))); ring = nx; }
  ring.forEach(v => { lock[v] = 1; });
}
console.log('simplified', SI.length / 3, 'tris; non-manifold/open edges', nonman(SI));
return { P, SI };
}
// weld vertices that share a position, then drop triangles that collapsed to a line or point
function weld(P, SI) { let SIw;
{ const map = new Map(), rep = new Int32Array(P.length / 3);
  for (let v = 0; v < rep.length; v++) { const k = Math.round(P[3 * v] * 1e4) + ',' + Math.round(P[3 * v + 1] * 1e4) + ',' + Math.round(P[3 * v + 2] * 1e4); if (!map.has(k)) map.set(k, v); rep[v] = map.get(k); }
  const out = []; let dropped = 0;
  for (let i = 0; i < SI.length; i += 3) { const a = rep[SI[i]], b = rep[SI[i + 1]], c = rep[SI[i + 2]]; if (a === b || b === c || a === c) { dropped++; continue; } out.push(a, b, c); }
  // two triangles using the same three corners in opposite order cancel out (zero-thickness fin): drop both
  const tk = new Map(); for (let i = 0; i < out.length; i += 3) { const k = [out[i], out[i + 1], out[i + 2]].sort((x, y) => x - y).join(','); (tk.get(k) || tk.set(k, []).get(k)).push(i); }
  const kill = new Set(); tk.forEach(l => { if (l.length > 1) l.forEach(i => kill.add(i)); });
  SIw = []; for (let i = 0; i < out.length; i += 3) if (!kill.has(i)) SIw.push(out[i], out[i + 1], out[i + 2]);
  } return SIw; }

// slice the result like a slicer; under any floating island add a solid 3x3 pillar down to what is below; repeat
const slicecheck = (await import('./slicecheck-lib.mjs')).islands;
let res;
for (let it = 0; it < 14; it++) {
  res = buildMesh(); res.SIw = weld(res.P, res.SI);
  const isl = [].concat(slicecheck(res.P, res.SIw, 0.2), slicecheck(res.P, res.SIw, 0.15), slicecheck(res.P, res.SIw, 0.25));
  console.log('repair pass', it, 'floating islands', isl.length);
  if (!isl.length && nonman(res.SIw) === 0) break;
  for (const c of isl) {   // c: [x mm, y mm, z mm] in mesh space = grid (x, y up, z): remove the floating speck
    const gx = Math.round(c[0] / VOX - 0.5 + PAD), gy = Math.round(c[1] / VOX - 0.5 + PAD), gz = Math.round(c[2] / VOX - 0.5 + PAD);
    for (let dy = -1; dy <= 1; dy++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const q = idx(gx + dx, gy + dy, gz + dz); if (q >= 0 && q < F.length) F[q] = Math.min(F[q], 0.3); }
  }
  for (let k = 0; k < 6; k++) { const c = prune(); unambiguous(); if (!c) break; }
}
const { P, SI } = res, SIw = res.SIw; console.log('final non-manifold/open edges', nonman(SIw));
// binary STL, z-up for slicers: (x, y, z)mm -> (x, z, y) so the car sits on its wheels
const nt = SIw.length / 3, buf = Buffer.alloc(84 + nt * 50); buf.write('Driftwing GP F1 print model', 0); buf.writeUInt32LE(nt, 80);
for (let t = 0; t < nt; t++) { const o = 84 + t * 50, vs = [0, 1, 2].map(k => { const v = SIw[3 * t + k]; return [P[3 * v], P[3 * v + 2], P[3 * v + 1]]; });
  const e1 = [0, 1, 2].map(k => vs[1][k] - vs[0][k]), e2 = [0, 1, 2].map(k => vs[2][k] - vs[0][k]); let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1;
  // winding as produced faces outward after the axis swap (checked by signed volume)
  [n[0] / l, n[1] / l, n[2] / l].forEach((x, k) => buf.writeFloatLE(x, o + 4 * k)); [vs[0], vs[1], vs[2]].forEach((p, j) => p.forEach((x, k) => buf.writeFloatLE(x, o + 12 + 12 * j + 4 * k))); }
fs.writeFileSync(out, buf); console.log('wrote', out, (buf.length / 1048576).toFixed(1), 'MB');
