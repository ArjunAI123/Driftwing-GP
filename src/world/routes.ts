// Route layouts on the Solmara Coast. Each route is a stretch of the same region.

import { COVES, BASINS, WATERFRONT_Z, shoreZ, type Cove } from './region';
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

export const ROUTES: Record<string, () => RouteDef> = {
  corniche,
  gull: gullPoint,
  porto: portoLume,
};

export const ROUTE_ORDER = ['corniche', 'porto', 'gull'];
