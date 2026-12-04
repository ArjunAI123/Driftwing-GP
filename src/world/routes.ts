// Route layouts on the Solmara Coast. Each route is a stretch of the same region.

import { COVES, BASINS, GORGES, WATERFRONT_Z, shoreZ, naturalHeight, type Cove, type Gorge } from './region';
import type { RouteDef, RoutePoint, WingGateDef } from './track';

const coast = (x: number, d: number, y?: number): RoutePoint => ({ x, z: shoreZ(x) - d, y });

/** Road around the inland side of a water inlet (a cove or the harbour), leaving and rejoining
 *  the straight line z = zRoad, with the inlet's own radii plus a margin (radX, radZ). Also the
 *  wing gate that glides straight across the inlet's mouth, and points on that line before the
 *  detour and after it (so the run-up to the kicker and the landing are straight). */
function inletDetour(c: Cove, zRoad: number, radX: number, radZ: number, steps: number) {
  const a0 = Math.asin(Math.max(-0.9, Math.min(0.9, (c.z - zRoad) / radZ)));
  const at = (a: number): RoutePoint => ({ x: c.x + radX * Math.cos(a), z: c.z + radZ * Math.sin(a) });
  const pts: RoutePoint[] = [];
  const start = Math.PI + a0, end = 2 * Math.PI - a0;
  for (let i = 0; i <= steps; i++) pts.push(at(start + ((end - start) * i) / steps));
  const s = pts[0], e = pts[pts.length - 1];
  const dx = e.x - s.x, dz = e.z - s.z;
  const l = Math.hypot(dx, dz);
  const ux = dx / l, uz = dz / l;
  const gate: WingGateDef = { launch: [s.x - ux * 14, s.z - uz * 14], land: [e.x + ux * 24, e.z + uz * 24] };
  const before = (dist: number): RoutePoint => ({ x: s.x - ux * dist, z: s.z - uz * dist });
  const after = (dist: number): RoutePoint => ({ x: e.x + ux * dist, z: e.z + uz * dist });
  return { pts, gate, before, after };
}

/** Points around the inland side of a cove at road offset `d` from the shore, with a long
 *  straight run-up and run-out, plus the wing gate that glides across the cove's mouth. */
function coveDetour(c: Cove, d: number, steps = 7) {
  const k = 1.18 + 44 / c.rz;
  const r = inletDetour(c, shoreZ(c.x) - d, c.rx * (k + 0.25), c.rz * k, steps);
  return { pts: [r.before(130), r.before(55), ...r.pts, r.after(55), r.after(130)], gate: r.gate };
}

function corniche(): RouteDef {
  const c1 = coveDetour(COVES[0], 55);
  const c2 = coveDetour(COVES[1], 55);
  const points: RoutePoint[] = [
    coast(-3720, 80),
    coast(-3600, 62),
    coast(-3480, 88),
    coast(-3360, 66),
    coast(-3250, 70),
    ...c1.pts,
    coast(-2700, 70),
    coast(-2600, 108),
    coast(-2490, 84),
    coast(-2390, 140),
    coast(-2290, 225),
    coast(-2170, 255),
    coast(-2070, 205),
    coast(-2010, 120),
    ...c2.pts,
    coast(-1480, 92),
    coast(-1370, 68),
    coast(-1250, 105),
    coast(-1130, 78),
    coast(-1010, 118),
    coast(-890, 158),
    coast(-770, 178),
  ];
  return {
    id: 'corniche', name: 'Corniche Alta', area: 'Cliffs of Solmara', theme: 'cliff', closed: false,
    points, width: 13.5, barrier: 'guardrail', wingGates: [c1.gate, c2.gate], checkpointSpacing: 330, minY: 6,
  };
}

function gullPoint(): RouteDef {
  // A loop around the lighthouse headland: coast road out, swinging inland round a cove (the
  // wing gate glides across its mouth, the lighthouse dead ahead), then the inland road back.
  const cove = coveDetour(COVES[2], 50);
  const pts: RoutePoint[] = [
    coast(880, 55), coast(1010, 45), ...cove.pts, coast(1580, 52), coast(1660, 60),
    coast(1760, 120), coast(1730, 230), coast(1620, 300), coast(1480, 330), coast(1330, 290),
    coast(1200, 330), coast(1060, 300), coast(940, 250), coast(850, 170),
  ];
  return {
    id: 'gull', name: 'Gull Point', area: 'Lighthouse headland', theme: 'headland', closed: true,
    points: pts, width: 14, barrier: 'stone', wingGates: [cove.gate], checkpointSpacing: 300, minY: 5,
  };
}

function portoLume(): RouteDef {
  // Harbour loop. The start is on the town road; the waterfront runs out over the bay on a
  // causeway, then swings round the harbour's quays while the wing gate jumps the harbour mouth.
  const b = BASINS[0];
  const quay = inletDetour(b, WATERFRONT_Z, b.rx + 18, b.rz + 18, 8);
  const pts: RoutePoint[] = [
    { x: 420, z: -182 }, { x: 300, z: -192 }, { x: 200, z: -178 }, { x: 128, z: -138 },
    { x: 82, z: -55 }, { x: 104, z: 10 }, quay.before(75), quay.before(30),
    ...quay.pts,
    quay.after(30), quay.after(70), { x: 505, z: 8 }, { x: 522, z: -70 }, { x: 486, z: -148 },
  ];
  return {
    id: 'porto', name: 'Porto Lume', area: 'Harbour town', theme: 'harbour', closed: true,
    points: pts, width: 13, barrier: 'stone', wingGates: [quay.gate], checkpointSpacing: 260, minY: 3.2,
  };
}

/** Road round the head of a gorge: off the line z = zRoad with a quarter turn of radius `turn`,
 *  up the near rim, round the head at radius r, down the far rim and back onto the line. Also
 *  the wing gate that glides straight across the gorge, and points on the line before the
 *  detour and after it. */
function gorgeDetour(g: Gorge, zRoad: number, r: number, turn: number) {
  const [hx, hz] = g.pts[0];
  const west = hx - r, east = hx + r;
  const pts: RoutePoint[] = [];
  for (let k = 0; k <= 3; k++) {
    const a = (Math.PI / 2) * (1 - k / 3);
    pts.push({ x: west - turn + turn * Math.cos(a), z: zRoad - turn + turn * Math.sin(a) });
  }
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * (1 + k / 6);
    pts.push({ x: hx + r * Math.cos(a), z: hz + r * Math.sin(a) });
  }
  for (let k = 0; k <= 3; k++) {
    const a = Math.PI * (1 - k / 6);
    pts.push({ x: east + turn + turn * Math.cos(a), z: zRoad - turn + turn * Math.sin(a) });
  }
  const gate: WingGateDef = { launch: [west - turn - 14, zRoad], land: [east + turn + 24, zRoad] };
  const before = (d: number): RoutePoint => ({ x: west - turn - d, z: zRoad });
  const after = (d: number): RoutePoint => ({ x: east + turn + d, z: zRoad });
  return { pts, gate, before, after };
}

/**
 * Heights for a route's control points from the ground smoothed along the road (a window of
 * plus or minus `window` metres), with the grade held under maxGrade: the road rides over the
 * forest's small bumps instead of following every one, and low cuttings and banks take up the
 * difference.
 */
function profiled(points: RoutePoint[], window = 70, maxGrade = 0.085): RoutePoint[] {
  const step = 4;
  const hs: number[] = [];
  const at: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 0; k < n; k++) hs.push(naturalHeight(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n));
    at.push(hs.length);
  }
  const last = points[points.length - 1];
  hs.push(naturalHeight(last.x, last.z));
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) {
      const j = i + k;
      if (j < 0 || j >= hs.length) continue;
      const wt = 1 - Math.abs(k) / (w + 1);
      sum += hs[j] * wt;
      cnt += wt;
    }
    return sum / cnt;
  });
  const lim = maxGrade * step;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < sm.length; i++) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = sm.length - 2; i >= 0; i--) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return points.map((p, i) => ({ ...p, y: p.y ?? sm[at[i]] }));
}

function greywater(): RouteDef {
  // An inland sprint through the pine forest above the Corniche: up out of the valley, across
  // the plateau and round the head of the Greywater gorge (the wing gate glides straight over
  // it), then down through the trees towards the coast.
  const gorge = gorgeDetour(GORGES[0], -880, 61, 32);
  // a hairpin: half a circle of radius r round (cx, cz), from angle a0 through a0 + span
  const hairpin = (cx: number, cz: number, r: number, a0: number, span: number): RoutePoint[] =>
    [0, 1, 2, 3, 4].map((k) => ({ x: cx + r * Math.cos(a0 + (span * k) / 4), z: cz + r * Math.sin(a0 + (span * k) / 4) }));
  const points: RoutePoint[] = profiled([
    { x: -3860, z: -745 }, { x: -3790, z: -748 }, { x: -3720, z: -752 }, { x: -3650, z: -758 },
    { x: -3585, z: -772 }, { x: -3525, z: -800 }, { x: -3475, z: -840 }, { x: -3420, z: -870 },
    { x: -3355, z: -878 }, { x: -3290, z: -862 }, { x: -3230, z: -835 }, { x: -3185, z: -795 },
    { x: -3135, z: -765 }, { x: -3070, z: -758 }, { x: -3010, z: -775 }, { x: -2960, z: -810 },
    { x: -2915, z: -855 }, { x: -2865, z: -890 }, { x: -2800, z: -905 }, { x: -2735, z: -893 },
    { x: -2675, z: -882 }, gorge.before(150), gorge.before(75), gorge.before(20),
    ...gorge.pts,
    gorge.after(55), gorge.after(130),
    { x: -2060, z: -893 }, { x: -2005, z: -920 }, { x: -1950, z: -945 }, { x: -1885, z: -955 },
    { x: -1820, z: -948 }, { x: -1760, z: -935 }, { x: -1700, z: -918 }, { x: -1640, z: -900 },
    ...hairpin(-1590, -862, 24, -Math.PI / 2, Math.PI),
    { x: -1650, z: -834 }, { x: -1720, z: -826 }, { x: -1790, z: -815 },
    ...hairpin(-1840, -782, 24, -Math.PI / 2, -Math.PI),
    { x: -1780, z: -754 }, { x: -1715, z: -746 }, { x: -1650, z: -735 }, { x: -1585, z: -722 },
    { x: -1515, z: -713 }, { x: -1445, z: -716 }, { x: -1375, z: -726 }, { x: -1305, z: -726 },
    { x: -1235, z: -716 }, { x: -1165, z: -704 },
  ], 50, 0.1);
  return {
    id: 'greywater', name: 'Greywater Pines', area: 'Forest above the coast', theme: 'forest', closed: false,
    points, width: 12.5, barrier: 'wood', wingGates: [gorge.gate], checkpointSpacing: 330, minY: 6, bridgeAbove: 12,
    // the gorge comes 40 s in and only once: start half charged, so a couple of drifts on the
    // climb are enough to fly it
    startWing: 0.5,
  };
}

export const ROUTES: Record<string, () => RouteDef> = {
  corniche,
  gull: gullPoint,
  porto: portoLume,
  greywater,
};

export const ROUTE_ORDER = ['corniche', 'porto', 'gull', 'greywater'];
