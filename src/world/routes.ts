// Route layouts on the Solmara Coast. Each route is a stretch of the same region.

import { COVES, BASINS, shoreZ, type Cove } from './region';
import type { RouteDef, RoutePoint, WingGateDef } from './track';

const coast = (x: number, d: number, y?: number): RoutePoint => ({ x, z: shoreZ(x) - d, y });

/** Points around the inland side of a cove at road offset `d` from the shore,
 *  plus the wing gate that glides straight across the cove's mouth. */
function coveDetour(c: Cove, d: number, steps = 7) {
  const k = 1.18 + 44 / c.rz;
  const zRoad = shoreZ(c.x) - d;
  const a0 = Math.asin(Math.max(-0.9, Math.min(0.9, (c.z - zRoad) / (c.rz * k))));
  const at = (a: number): RoutePoint => ({ x: c.x + c.rx * (k + 0.25) * Math.cos(a), z: c.z + c.rz * k * Math.sin(a) });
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
  return { pts: [before(130), before(55), ...pts, after(55), after(130)], gate };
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
  // A loop around the lighthouse headland: coast road out, inland road back.
  const pts: RoutePoint[] = [
    coast(880, 55), coast(1040, 45), coast(1200, 50), coast(1360, 42), coast(1520, 50), coast(1660, 60),
    coast(1760, 120), coast(1730, 230), coast(1620, 300), coast(1480, 330), coast(1330, 290),
    coast(1200, 330), coast(1060, 300), coast(940, 250), coast(850, 170),
  ];
  return {
    id: 'gull', name: 'Gull Point', area: 'Lighthouse headland', theme: 'headland', closed: true,
    points: pts, width: 14, barrier: 'stone', checkpointSpacing: 300, minY: 5,
  };
}

function portoLume(): RouteDef {
  const b = BASINS[0];
  // Harbour loop: quay road along the basin, through the town, back along the waterfront.
  const pts: RoutePoint[] = [
    { x: b.x - 150, z: b.z + 70 }, { x: b.x - 40, z: b.z + 72 }, { x: b.x + 80, z: b.z + 70 },
    { x: b.x + 170, z: b.z + 40 }, { x: b.x + 190, z: b.z - 40 }, { x: b.x + 150, z: b.z - 120 },
    { x: b.x + 40, z: b.z - 160 }, { x: b.x - 90, z: b.z - 150 }, { x: b.x - 200, z: b.z - 110 },
    { x: b.x - 250, z: b.z - 20 }, { x: b.x - 230, z: b.z + 45 },
  ];
  return {
    id: 'porto', name: 'Porto Lume', area: 'Harbour town', theme: 'harbour', closed: true,
    points: pts, width: 13, barrier: 'stone', checkpointSpacing: 260, minY: 3.2,
  };
}

export const ROUTES: Record<string, () => RouteDef> = {
  corniche,
  gull: gullPoint,
  porto: portoLume,
};

export const ROUTE_ORDER = ['corniche', 'porto', 'gull'];
