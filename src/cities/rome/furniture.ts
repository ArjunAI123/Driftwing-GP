// Rome's street furniture as pure lists (CITY.md 7.2-7.3, 7.6): the lamp posts and their heads
// (from checkProps.ts, so check-world holds them), the furniture the placer searches ground for,
// the pictogram signs and the cats' perches. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import { hash2 } from '../../core/rng';
import { inTunnelSpan, lampPosts, palazzi, roadGap } from './checkProps';
import { CROWD_GROUPS, LANDMARKS_AT, TUNNEL, inside, landmarkAt } from './places';

export { lampPosts, lampHeads, LAMP } from './checkProps';

// ---------- where furniture never stands ----------

/** The white monument's steps and the piazza in front of them (CITY.md 7.2). */
export function inStepsZone(x: number, z: number, grow = 0): boolean {
  if (x >= -70 - grow && x <= 70 + grow && z >= 94 - grow && z <= 230 + grow) return true;
  return Math.abs(x) < 30 + grow && z >= 60 - grow && z <= 100 + grow;
}

/** The churches (their fronts and doors): the twin domes by the column, the church on the hill,
 *  the church on the Bocca piazza and the island's church. */
const CHURCHES = ['rome-lm-dome-loreto', 'rome-lm-dome-nome-maria', 'rome-lm-aracoeli', 'rome-lm-cosmedin', 'rome-lm-island'];
const CHURCH_AT = LANDMARKS_AT.filter((l) => CHURCHES.includes(l.kind));
/** metres kept round a church's footprint: its door and the steps before it */
const CHURCH_KEEP = 14;
export function atChurchDoor(x: number, z: number, grow = 0): boolean {
  for (const c of CHURCH_AT) if (inside(c, x, z, CHURCH_KEEP + grow)) return true;
  // the hill church's long stair, running west from its facade, and the ground at its foot
  return x >= -200 - grow && x <= -150 + grow && z >= 172 - grow && z <= 200 + grow;
}

/** Within the tunnel's cut (35 m either side of the line over the cut's span). */
export function inTunnelCut(t: Track, x: number, z: number, grow = 0): boolean {
  const c = t.def.id === 'rome-trionfi' ? TUNNEL.cut.trionfi : TUNNEL.cut.anello;
  const lim = (TUNNEL.cut.half + grow) ** 2;
  const i0 = Math.max(0, Math.floor(c.from / t.ds)), i1 = Math.min(t.n - 1, Math.ceil(c.to / t.ds));
  for (let i = i0; i <= i1; i++) {
    const dx = t.x[i] - x, dz = t.z[i] - z;
    if (dx * dx + dz * dz < lim) return true;
  }
  return false;
}

/** Beside the road from 30 m before the gate's kick to 40 m past its landing (the gap it flies). */
export function inGateGap(t: Track, x: number, z: number): boolean {
  const i = t.nearestGlobal(x, z);
  for (const g of t.gates) {
    const a = g.kickFrom - Math.round(30 / t.ds), b = g.land + Math.round(40 / t.ds);
    if (i >= a && i <= b) return true;
  }
  return false;
}

/** In a visible crowd's block, with 4 m round it (LANDMARKS 6.2). */
export function inCrowd(x: number, z: number, grow = 0): boolean {
  for (const c of CROWD_GROUPS) {
    // the block's long axis: its front (+z) faces (sin yaw, cos yaw), so the axis is (cos yaw, -sin yaw)
    const ax = Math.cos(c.yaw), az = -Math.sin(c.yaw);
    const dx = x - c.x, dz = z - c.z;
    const along = Math.abs(dx * ax + dz * az), across = Math.abs(-dx * az + dz * ax);
    if (along < c.len / 2 + 4 + grow && across < c.ranks + 4 + grow) return true;
  }
  return false;
}

/** Can furniture stand anywhere within `r` of (x, z)? */
export function furnitureFree(t: Track, x: number, z: number, r: number): boolean {
  if (inStepsZone(x, z, r) || atChurchDoor(x, z, r) || inTunnelCut(t, x, z, r) || inCrowd(x, z, r)) return false;
  if (inGateGap(t, x, z)) return false;
  if (landmarkAt(x, z, r + 1.5)) return false;
  // dry, and at street level (not at the foot of an embankment or on a quay's wall)
  const i = t.nearestGlobal(x, z);
  if (i < 0) return false;
  for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
    const px = x + ox, pz = z + oz;
    const h = t.terrainHeight(px, pz);
    const w = t.def.land.waterAt(px, pz);
    if (w !== null && h < w + 0.5) return false;
    if (Math.abs(h - t.y[i]) > 1.5) return false;
  }
  return true;
}

// ---------- the wants ----------

/** Sizes the placer uses (kit.ts holds the same). */
const NASONE_R = 0.4, BOLLARD_R = 0.35;
/** furniture stands this far past the corridor's edge (the engine keeps 4.5 m plus the radius) */
const NASONE_OFF = 5.4, BOLLARD_OFF = 5.2;
const REACH = 3;

/** Bollard rows (paracarri) at piazza edges: near the row's middle (world) and how many. The row
 *  runs along the road on the side the point is on. */
const BOLLARD_ROWS: { x: number; z: number; n: number }[] = [
  { x: -48, z: 8, n: 10 }, // Piazza Venezia, west edge
  { x: 48, z: -6, n: 10 }, // Piazza Venezia, east edge
  { x: 486, z: 506, n: 8 }, // by the fountain's stump, south of the arena
  { x: 512, z: 543, n: 6 }, // the Arch's piazza
  { x: 808, z: 476, n: 12 }, // Piazza del Colosseo, east (Via Labicana's mouth)
  { x: 700, z: 610, n: 8 }, // Piazza del Colosseo, south-east
  { x: 456, z: 795, n: 8 }, // Porta Capena
  { x: -60, z: 612, n: 9 }, // the Bocca piazza, north edge
  { x: 186, z: 128, n: 7 }, // the start's piazza by the column
];

/** Clear of the palazzi and lamp posts by the placer's 1.5 m gap, anywhere within r. */
function clearOfFixed(fixed: FixedProp[], x: number, z: number, r: number) {
  for (const f of fixed) if (Math.hypot(f.x - x, f.z - z) < (f.radius ?? 0) + r + 1.6) return false;
  return true;
}

const sideOf = (t: Track, i: number, x: number, z: number) => ((x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i] >= 0 ? 1 : -1);

/** Nasoni every 80-120 m (nudged to the sharpest corner just ahead) and bollard rows at the piazza
 *  edges, for the placer to find ground for. Never on the corridor, in the gate's gap, in the
 *  tunnel's cut, on or before the monument's steps, at a church door or in a crowd. */
export function furnitureWants(t: Track): PropWant[] {
  const out: PropWant[] = [];
  const end = t.closed ? t.length - 40 : t.sAt(t.raceEnd) - 20;
  const look = Math.round(30 / t.ds);
  // the palazzi and lamp posts stand first: furniture finds the gaps between them
  const fixed = [...palazzi(t), ...lampPosts(t)];
  const free = (x: number, z: number, r: number) => clearOfFixed(fixed, x, z, r) && furnitureFree(t, x, z, r);
  // nasoni: one every 80-120 m, at the sharpest bend of the next 30 m that has room (a street corner)
  let k = 0;
  for (let s = 40; s < end; s += 80 + 40 * hash2(k * 17 + 3, 911), k++) {
    if (inTunnelSpan(t, s)) continue;
    const i0 = t.idx(Math.round(s / t.ds));
    const order: number[] = [];
    for (let j = 0; j <= look; j++) order.push(t.idx(i0 + j));
    order.sort((a, b) => Math.abs(t.curv[b]) - Math.abs(t.curv[a]));
    let placed = false;
    for (const i of order) {
      const outside = t.curv[i] > 0 ? -1 : 1; // the outside of the bend (+ curv turns right)
      const first = hash2(k, 4242) < 0.5 || Math.abs(t.curv[i]) > 0.004 ? outside : -outside;
      for (const sd of [first, -first]) {
        const o = t.halfW[i] + t.shoulder + NASONE_OFF + NASONE_R;
        const x = t.x[i] + t.rx[i] * o * sd, z = t.z[i] + t.rz[i] * o * sd;
        if (roadGap(t, x, z) < NASONE_OFF) continue;
        if (!free(x, z, REACH + NASONE_R)) continue;
        out.push({ kind: 'rome-nasone', at: [x, z], reach: REACH, ground: 'land', maxRoad: NASONE_OFF + REACH + 1, facing: 'road', level: 0.6 });
        placed = true;
        break;
      }
      if (placed) break;
    }
  }
  // bollard rows: one want per bollard, so they stand in a line
  for (const row of BOLLARD_ROWS) {
    const c = t.nearestGlobal(row.x, row.z);
    if (c < 0 || Math.hypot(t.x[c] - row.x, t.z[c] - row.z) > 40) continue;
    if (!t.closed && c > t.raceEnd) continue;
    const sd = sideOf(t, c, row.x, row.z);
    const step = Math.max(1, Math.round(2.4 / t.ds));
    for (let b = 0; b < row.n; b++) {
      const i = t.idx(Math.round(c + (b - (row.n - 1) / 2) * step));
      const o = t.halfW[i] + t.shoulder + BOLLARD_OFF + BOLLARD_R;
      const x = t.x[i] + t.rx[i] * o * sd, z = t.z[i] + t.rz[i] * o * sd;
      if (roadGap(t, x, z) < BOLLARD_OFF) continue;
      if (!free(x, z, 1 + BOLLARD_R)) continue;
      out.push({ kind: 'rome-bollard', at: [x, z], reach: 1, ground: 'land', maxRoad: BOLLARD_OFF + 2, facing: 'road', level: 0.6 });
    }
  }
  return out;
}

/** Shop and café signs: pictograms, no lettering (Tier 1b). */
export function signs(_t: Track): { x: number; y: number; z: number; rot: number; picture: number }[] {
  return [];
}

/** Where cats sit on the ruins (Tier 1b). */
export const CAT_SPOTS: [number, number, number][] = [];
