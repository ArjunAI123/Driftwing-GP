// The ruins (P3): the Sun Terrace and its strangler fig, the two seated jaguars, Onça Causeway's fire
// bowls on their corbels, and Buttress Alley's root fins (CITY.md 7.1, LANDMARKS 7, 8 and 12; ported from
// lm/arch.ts and lm/trees.ts). All invented and generic: a low stepped platform with a stone ring, no
// temple house; plain faceted big cats of our own design; lamps that hang below the deck's edge.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { DISTRICTS, JAGUARS, PLANNED, ROOT_FINS, SUN_TERRACE, type RootFin } from '../places';
import {
  CELL, finGeo, hash, placeAt, rng, V,
  type ColFn, type DistrictId, type Kit, type Lod, type Part, type ShapeOpts,
} from './core';

/** Colours (LANDMARKS 2.1). */
export const RC = {
  laterite: '#9a5a3a', sandstone: '#a8906c', stoneDark: '#6f6558', statue: '#8f8577', slab: '#8d8676', disc: '#9b9282',
  bowl: '#7d7466', ember: '#ff9a3a', figBark: '#8a7f68', moss: '#55703a', mossDark: '#3f5a2a',
  kapok: '#bdb7a8', kapokDark: '#8e897b', log: '#5e4a36', logEnd: '#b89468', plank: '#8a6a48', rope: '#b9a57a',
  earth: '#9a5a3a', driftwood: '#c8bba4', wetRock: '#2e2b28', cliff: '#5a5048',
};

/** Mossy stone (LANDMARKS 2.5): moss on faces whose normal y is over `up`, 15 % of the rest the darker
 *  rubble tone, chosen by position. */
export function stone(base: string, cell: number, up = 0.55): ShapeOpts {
  const tint: ColFn = (x, y, z) => (hash(Math.round(x * 0.7), Math.round(y * 0.7), Math.round(z * 0.7)) > 0.85 ? RC.stoneDark : base);
  return { cell, tint, moss: up };
}

/** The district a world point belongs to (its bounds, or the nearest). */
export function districtOf(x: number, z: number): DistrictId {
  let best: DistrictId = 'start', d = Infinity;
  for (const [id, b] of Object.entries(DISTRICTS) as [DistrictId, (typeof DISTRICTS)['start']][]) {
    const e = Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
    if (e < d) { d = e; best = id; }
  }
  return best;
}

/** The road sample at s metres. */
export const sampleAt = (t: Track, s: number) => t.idx(Math.round(s / t.ds));
/** The yaw that turns a local +x across the road towards its right at sample i (FixedProp.rot). */
export const acrossYaw = (t: Track, i: number) => Math.atan2(-t.rz[i], t.rx[i]);

// ------------------------------------------------------------------------------------------------
// The Sun Terrace (LANDMARKS 7): local frame, the stair up the local -z face.

function rounded(s: number, rc: number, segs: number) {
  const pts: [number, number][] = [];
  for (const [cx, cz, a0] of [[s - rc, s - rc, 0], [-(s - rc), s - rc, 0.5], [-(s - rc), -(s - rc), 1], [s - rc, -(s - rc), 1.5]] as const)
    for (let i = 0; i <= segs; i++) { const a = (a0 + (i / segs) * 0.5) * Math.PI; pts.push([cx + Math.cos(a) * rc, cz + Math.sin(a) * rc]); }
  return pts;
}

export function buildSunTerrace(lod: Lod, kit: Kit, seed = 3) {
  const R = rng(seed);
  kit.prism(stone(RC.stoneDark, CELL.rubble), rounded(21.5, 4, lod === 2 ? 1 : 3), -1.0, 1.0); // rubble footing
  for (let t = 0; t < 4; t++) {
    const s = 20 - t * 4;
    kit.prism(stone(t % 2 ? RC.sandstone : RC.laterite, t % 2 ? CELL.sandstone : CELL.laterite), rounded(s, 3, lod === 2 ? 1 : 3), t * 3, 3, 0.3);
  }
  if (lod === 2) return;
  for (let t = 0; t < 4; t++) {
    const z0 = -(20 - t * 4);
    if (lod === 0) for (let s = 0; s < 12; s++) kit.box(stone(RC.sandstone, CELL.sandstone, 0.8), 4, (s + 1) * 0.25, 0.34, 0, t * 3 + ((s + 1) * 0.25) / 2, z0 + 4 - (s + 0.5) * 0.333);
    else kit.prism({ cell: CELL.sandstone, tint: RC.sandstone }, [[-2, z0], [2, z0], [2, z0 + 4], [-2, z0 + 4]], t * 3, 3);
    for (const sx of [-1, 1]) kit.box(stone(RC.laterite, CELL.laterite), 0.7, 3.4, 4.2, sx * 2.35, t * 3 + 1.7, z0 + 2);
  }
  // the sun frieze: a 0.6 m band round the top course of tier 4
  kit.prism({ cell: CELL.frieze, tint: '#c0a882' }, rounded(7.8, 2.9, 2), 11.35, 0.6);
  // the stone circle on top: twelve leaning slabs (two fallen) round a carved disc
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, h = 2.2 + R() * 1.8;
    const o = stone(RC.slab, CELL.statue, 0.7);
    if (i === 4 || i === 9) kit.box(o, 0.9, 0.45, h, Math.cos(a) * 6.4, 12.22, Math.sin(a) * 6.4, a + 0.3);
    else kit.box(o, 0.9, h, 0.45, Math.cos(a) * 6, 12 + h / 2, Math.sin(a) * 6, -a + Math.PI / 2, (R() - 0.5) * 0.18, (R() - 0.5) * 0.18);
  }
  kit.cylinder({ cell: CELL.disc, tint: RC.disc, moss: 0.9 }, 2.4, 2.5, 0.5, lod === 0 ? 20 : 10, 0, 12, 0);
  if (lod === 0) {
    for (let i = 0; i < 24; i++) {
      const a = R() * Math.PI * 2, d = 21 + R() * 5;
      kit.box(stone(RC.laterite, CELL.laterite), 1.2, 0.6, 0.8, Math.cos(a) * d, 0.1, Math.sin(a) * d, R() * 3, (R() - 0.5) * 0.5);
    }
    for (let t = 0; t < 4; t++) for (let side = 0; side < 4; side++) for (let j = 0; j < 3; j++) {
      const s = 20 - t * 4, along = (j - 1) * s * 0.55, a = (side * Math.PI) / 2;
      const x = Math.cos(a) * s - Math.sin(a) * along, z = Math.sin(a) * s + Math.cos(a) * along;
      kit.cards({ cell: CELL.leafMoss, tint: RC.mossDark, sway: 0.15 }, [x, t * 3 + 2.4, z], [0.3, 0.3, 0.3], 1, 2.6, R);
    }
  }
}

/** The strangler fig on the terrace's top (lm/trees.ts terraceFig): roots pour down the tiers on the
 *  side away from the stair; a dark glossy crown 14-17 m above the top. */
export function buildTerraceFig(lod: Lod, kit: Kit, seed = 5, drop = 12, run = 14) {
  const R = rng(seed);
  const bark: ShapeOpts = { cell: CELL.fig, tint: RC.figBark, moss: 0.6 };
  const n = lod === 0 ? 12 : lod === 1 ? 6 : 0;
  for (let i = 0; i < n; i++) {
    const a = -0.3 + (i / Math.max(1, n - 1)) * 2.2 + (R() - 0.5) * 0.15;
    const pts: THREE.Vector3[] = [];
    const steps = lod === 0 ? 10 : 5;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, d = 1.5 + t * (run + R() * 2);
      const stepY = -Math.min(drop, Math.max(0, Math.floor((d - 1.5) / 4) * 3 + Math.max(0, ((d - 1.5) % 4) - 3.0) * 3));
      pts.push(V(Math.cos(a) * d, stepY + 0.35 + (j === 0 ? 1.2 : 0), Math.sin(a) * d));
    }
    kit.tube(bark, pts, pts.map((_, j) => 0.7 - 0.45 * (j / steps)), lod === 0 ? 5 : 3);
  }
  if (lod < 2) for (let s = 0; s < 4; s++) {
    const a = s * 1.6;
    kit.tube(bark, [V(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9), V(Math.cos(a) * 0.6, 7, Math.sin(a) * 0.6), V(Math.cos(a) * 3, 12, Math.sin(a) * 3)], [0.9, 0.7, 0.45], lod === 0 ? 6 : 4);
  }
  const fig: ColFn = (_x, _y, _z, _nx, ny) => (ny < -0.35 ? '#1f3818' : ny > 0.5 ? '#4a7a30' : '#2f5a26');
  const blobs: [number, number, number, number][] = lod === 2 ? [[0, 15, 0, 11]] : [[2, 14, 1, 7], [-3, 15, -2, 6.5], [1, 17, -4, 6], [-1, 16.5, 4, 6]];
  for (const [x, y, z, r] of blobs) {
    kit.blob({ mat: 'leaf', cell: CELL.leafFill, tint: fig, sway: 0.25 }, lod === 0 ? 2 : 1, [r, r * 0.62, r], [x, y, z], 0.3, 0.5);
    if (lod === 0) kit.cards({ cell: CELL.leafFig, tint: '#2f5a26', sway: 0.35 }, [x, y, z], [r, r * 0.62, r], 5, 4, R);
  }
}

// ------------------------------------------------------------------------------------------------
// The jaguars (LANDMARKS 8): seated, 7 m to the ears, on a stepped plinth inside r 2.5, facing +z.

/** The plinth's lower step (m square): its half-diagonal is 2.47 m, inside the check's r 2.5. */
export const PLINTH = 3.5;

export function buildJaguar(lod: Lod, kit: Kit) {
  const st = stone(RC.statue, CELL.statue, 0.7);
  kit.box(stone(RC.stoneDark, CELL.rubble), PLINTH, 1.0, PLINTH, 0, 0.5, 0);
  kit.box(stone(RC.laterite, CELL.laterite), 2.9, 0.8, 2.9, 0, 1.4, 0);
  if (lod === 2) { kit.blob(st, 1, [1.25, 2.6, 1.3], [0, 4.4, 0], 0.15); return; }
  const d = lod === 0 ? 1 : 0;
  for (const s of [-1, 1]) kit.blob(st, d, [1.25, 1.15, 1.25], [s * 0.85, 2.85, -0.45], 0.12); // haunches
  kit.blob(st, d, [1.2, 1.9, 1.05], [0, 3.9, -0.15], 0.1); // body, upright
  kit.blob(st, d, [1.0, 1.05, 0.95], [0, 4.7, 0.45], 0.1); // chest
  for (const s of [-1, 1]) {
    kit.tube(st, [V(s * 0.55, 1.9, 1.0), V(s * 0.52, 3.2, 0.85), V(s * 0.5, 4.4, 0.6)], [0.36, 0.34, 0.3], lod === 0 ? 6 : 4); // forelegs
    kit.box(st, 0.75, 0.42, 1.0, s * 0.56, 2.0, 1.15); // paws
    kit.add('solid', new THREE.ConeGeometry(0.3, 0.55, lod === 0 ? 6 : 4).translate(s * 0.55, 6.7, 0.55), { cell: CELL.statue, tint: RC.statue });
    // eye stones, inset: they glow faintly amber at night
    kit.box({ cell: CELL.eyeStone, glow: CELL.eyeStone, tint: '#c8a040' }, 0.26, 0.12, 0.06, s * 0.32, 6.02, 1.58);
  }
  const head = new THREE.IcosahedronGeometry(1, 0);
  head.scale(0.88, 0.74, 0.82).translate(0, 6.0, 0.8);
  kit.add('solid', head, { cell: CELL.statue, tint: RC.statue, moss: 0.7 });
  kit.box(st, 0.95, 0.55, 0.7, 0, 5.62, 1.42); // muzzle
  const steps = lod === 0 ? 10 : 5, tail: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 - (i / steps) * Math.PI * 1.1;
    tail.push(V(Math.cos(a) * 1.6 + 0.15, 2.05 + 0.05 * i, Math.sin(a) * 1.45 + 0.35));
  }
  kit.tube(st, tail, tail.map((_, i) => 0.28 - i * 0.012), lod === 0 ? 5 : 3);
  if (lod === 0) for (const s of [-1, 1]) kit.glow('eye', V(s * 0.32, 6.02, 1.64), 0.5);
}

// ------------------------------------------------------------------------------------------------
// Onça Causeway's fire bowls (LANDMARKS 8, CITY.md 7.1): every 30 m from 2,600 to 3,058 on both sides,
// rims 0.2 m under the deck and 9.6 m from the centre, each on a stone corbel out of the deck's edge.

export const BOWL = { lat: 9.6, below: 0.2, top: 1.3 };

/** The bowls' road samples and sides (32: 16 stations, both sides). */
export function bowlSpots(t: Track) {
  const z = PLANNED['amazon-canopy'].lampZones[0];
  const out: { i: number; s: number; side: 1 | -1 }[] = [];
  for (let s = z.from; s <= z.to; s += z.spacing) for (const side of [-1, 1] as const) out.push({ i: sampleAt(t, s), s, side });
  return out;
}

/** The world point of a bowl's centre line at its rim (x, rim y, z): 0.2 m under the deck's edge. */
export function bowlRim(t: Track, i: number, side: 1 | -1) {
  const p = t.pointAt(i, side * BOWL.lat);
  return { x: p.x, y: Math.min(p.y, t.y[i]) - BOWL.below, z: p.z };
}

export function buildFireBowl(lod: Lod, kit: Kit, side: 1 | -1) {
  // local frame: the bowl's foot at the origin, +x across the road to its right
  kit.lathe({ cell: CELL.statue, tint: RC.bowl, moss: 0.8 }, [[0.55, 0], [0.5, 0.6], [0.45, 0.62], [0.9, 1.0], [1.05, 1.25], [0.95, 1.3], [0.4, 1.05]], lod === 0 ? 10 : 6);
  kit.cylinder({ cell: CELL.flame, glow: CELL.flame, tint: RC.ember }, 0.85, 0.85, 0.08, lod === 0 ? 10 : 6, 0, 1.12, 0);
  // the corbel, stepped out of the deck's edge (toward the road) under the bowl
  if (lod === 0) kit.box(stone(RC.statue, CELL.sandstone, 0.6), 1.4, 0.6, 1.0, -side * 0.45, -0.3, 0);
  if (lod === 0) kit.glow('flame', V(0, 1.75, 0), 2.2);
}

// ------------------------------------------------------------------------------------------------
// Buttress Alley's root fins (LANDMARKS 12): standalone plank roots from ROOT_FINS (the Hollow's butt
// flanges are P4's), following the ground along their length.

const tmpP = new THREE.Vector3();
const FIN_FOOT = '#5b5844', FIN_LICHEN = '#7f8a5c';

export function buildRootFin(lod: Lod, kit: Kit, f: RootFin, ground: (x: number, z: number) => number) {
  if (lod === 2) return;
  const flip = hash(f.x, f.z) > 0.5;
  const g = finGeo(flip ? Math.PI : 0, -f.len / 2, f.len / 2, f.h - 0.35, 0.5 + hash(f.z, f.x) * 0.7, 0.55, 0.16, lod === 0 ? 9 : 5);
  const m = placeAt(f.x, 0, f.z, f.yaw);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    tmpP.fromBufferAttribute(p, k).applyMatrix4(m);
    p.setXYZ(k, tmpP.x, tmpP.y + ground(tmpP.x, tmpP.z), tmpP.z);
  }
  g.computeVertexNormals();
  // the fin is in world space here: shade by height over the ground (wet dark foot, lichen-green
  // patches, pale bark above) so it reads as a living root, not a concrete wedge
  kit.add('solid', g, {
    cell: CELL.kapok, moss: 0.75,
    tint: (x, y, z) => {
      const a = y - ground(x, z);
      if (a < 0.9) return FIN_FOOT;
      if (hash(Math.floor(x * 0.6), Math.floor(y * 0.8), Math.floor(z * 0.6)) < 0.3) return FIN_LICHEN;
      return a < 2.2 ? RC.kapokDark : RC.kapok;
    },
  });
}

// ------------------------------------------------------------------------------------------------

export function ruins(): Part[] {
  const T = SUN_TERRACE;
  return [
    {
      id: 'sun-terrace', district: 'plateau', cls: 'hero',
      build(lod, kit) {
        kit.at(placeAt(T.x, T.y, T.z, T.yaw));
        buildSunTerrace(lod, kit);
        kit.at(placeAt(T.x, T.y + 12, T.z, T.yaw));
        buildTerraceFig(lod, kit);
      },
    },
    ...JAGUARS.map((j, n): Part => ({
      id: `jaguar-${n}`, district: 'plateau', cls: 'large', keepLod1: true,
      build(lod, kit) {
        kit.at(placeAt(j.x, j.y, j.z, j.yaw));
        buildJaguar(lod, kit);
      },
    })),
    {
      id: 'fire-bowls', district: 'causeway', cls: 'large', routes: ['amazon-canopy'],
      build(lod, kit, t) {
        if (lod === 2) return;
        for (const b of bowlSpots(t)) {
          const r = bowlRim(t, b.i, b.side);
          kit.at(placeAt(r.x, r.y - BOWL.top, r.z, acrossYaw(t, b.i)));
          buildFireBowl(lod, kit, b.side);
        }
      },
    },
    {
      id: 'root-fins', district: 'creek', cls: 'large',
      build(lod, kit, t) {
        const ground = (x: number, z: number) => t.def.land.height(x, z);
        for (const f of ROOT_FINS) if (!f.flange) buildRootFin(lod, kit, f, ground);
      },
    },
  ];
}
