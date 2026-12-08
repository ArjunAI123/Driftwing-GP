export function islands(P, SI, H) {
  const n = SI.length / 3; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
  // columns run along y (up); the horizontal plane is x,z
  const NX = Math.ceil((mx[0] - mn[0]) / H) + 1, NZ = Math.ceil((mx[2] - mn[2]) / H) + 1, NY = Math.ceil((mx[1] - mn[1]) / H) + 1;
  const bins = Array.from({ length: NX * NZ }, () => []);
  for (let t = 0; t < n; t++) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let v = 0; v < 3; v++) { const p = SI[3 * t + v] * 3; x0 = Math.min(x0, P[p]); x1 = Math.max(x1, P[p]); z0 = Math.min(z0, P[p + 2]); z1 = Math.max(z1, P[p + 2]); }
    for (let j = Math.floor((z0 - mn[2]) / H); j <= Math.floor((z1 - mn[2]) / H); j++) for (let i = Math.floor((x0 - mn[0]) / H); i <= Math.floor((x1 - mn[0]) / H); i++) bins[i + NX * j].push(t); }
  const V = new Uint8Array(NX * NZ * NY);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const px = mn[0] + (i + 0.5) * H, pz = mn[2] + (j + 0.5) * H, ys = [];
    for (const t of bins[i + NX * j]) { const a = SI[3 * t] * 3, b = SI[3 * t + 1] * 3, c = SI[3 * t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) continue;
      const l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d, l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d, l3 = 1 - l1 - l2;
      if (l1 < 0 || l2 < 0 || l3 < 0) continue; ys.push(l1 * P[a + 1] + l2 * P[b + 1] + l3 * P[c + 1]); }
    ys.sort((a, b) => a - b);
    for (let k = 0; k + 1 < ys.length; k += 2) for (let y = Math.ceil((ys[k] - mn[1]) / H - 0.5); y <= Math.floor((ys[k + 1] - mn[1]) / H - 0.5); y++) if (y >= 0 && y < NY) V[i + NX * (j + NZ * y)] = 1;
  }
  const lab = new Int32Array(NX * NZ), out = [], first = Math.ceil(0.4 / H);   // the first 0.4 mm sits on the bed
  for (let y = first; y < NY; y++) { lab.fill(0); let L = 0;
    for (let s = 0; s < NX * NZ; s++) { if (!V[s + NX * NZ * y] || lab[s]) continue; L++; const st = [s], cells = []; lab[s] = L; let sup = false;
      while (st.length) { const c = st.pop(), i = c % NX, j = (c / NX) | 0; cells.push(c);
        for (let dj = -1; dj <= 1 && !sup; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < NX && jj < NZ && V[ii + NX * (jj + NZ * (y - 1))]) { sup = true; break; } }
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue; const q = ii + NX * jj; if (V[q + NX * NZ * y] && !lab[q]) { lab[q] = L; st.push(q); } } }
      if (!sup) cells.forEach(c => out.push([mn[0] + (c % NX + 0.5) * H, mn[1] + (y + 0.5) * H, mn[2] + (((c / NX) | 0) + 0.5) * H])); } }
  return out;
}
