// Shared helpers for laying out routes (pure TS).

import type { RoutePoint, WingGateDef } from './track';

/** Road round one side of a hollow (a garden bowl, an inlet) that leaves and rejoins a straight
 *  axis through its centre (cx, cz) heading (ux, uz); `side` +1 goes round on the right of travel.
 *  Also the wing gate that glides straight along the axis across the hollow, and points on the
 *  axis before and after it. */
export function axisDetour(cx: number, cz: number, ux: number, uz: number, radAlong: number, radAcross: number, side: 1 | -1, steps: number) {
  const rx = -uz * side, rz = ux * side; // to the detour's side
  const at = (a: number): RoutePoint => {
    const along = -radAlong * Math.cos(a), across = radAcross * Math.sin(a);
    return { x: cx + ux * along + rx * across, z: cz + uz * along + rz * across };
  };
  const pts: RoutePoint[] = [];
  for (let i = 0; i <= steps; i++) pts.push(at((Math.PI * i) / steps));
  const s = pts[0], e = pts[pts.length - 1];
  const gate: WingGateDef = { launch: [s.x - ux * 14, s.z - uz * 14], land: [e.x + ux * 24, e.z + uz * 24] };
  const before = (d: number, y?: number): RoutePoint => ({ x: s.x - ux * d, z: s.z - uz * d, y });
  const after = (d: number, y?: number): RoutePoint => ({ x: e.x + ux * d, z: e.z + uz * d, y });
  return { pts, gate, before, after };
}
