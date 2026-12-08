// New York's ground paint (P5 owns it; this is P1's first working version): wet asphalt, granite
// setts and brick paving in the built zones, rock on the bluff and the cliffs, green only in the
// park, the Heights' gardens, the cliffs and the far shore. Writes LINEAR RGB.

import type { GroundSample } from '../types';
import { smoothstep } from '../../core/math';
import { nyNoise, nyZoneAt } from './land';

const lin = (hex: string): [number, number, number] => {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
};

const STYLE: Record<string, [[number, number, number], [number, number, number], number]> = {
  wharf: [lin('#4a4642'), lin('#5c5048'), 0],
  heights: [lin('#4b4a3e'), lin('#3f4a30'), 0.6],
  brooklyn: [lin('#4c4844'), lin('#56504a'), 0],
  civic: [lin('#5a5852'), lin('#6a665e'), 0],
  lumen: [lin('#3e3c44'), lin('#4a4652'), 0],
  midtown: [lin('#4e4c4a'), lin('#5a5652'), 0],
  downtown: [lin('#4e4c4a'), lin('#5a5652'), 0],
  manhattan: [lin('#4c4a48'), lin('#585450'), 0],
  cliffs: [lin('#4a4c3a'), lin('#5a5848'), 0.8],
  farshore: [lin('#3e4a32'), lin('#4c5640'), 0.9],
  river: [lin('#2a2c2a'), lin('#34322c'), 0],
};
const ROCK = lin('#5e5a54');
const LAWN = lin('#3c5a2e');

export function paintGround(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  const zone = nyZoneAt(x, z);
  const [a, b, veg] = STYLE[zone] ?? STYLE.manhattan;
  const n = nyNoise(x, z, 0.05) * 0.5 + 0.5;
  o.r = a[0] + (b[0] - a[0]) * n;
  o.g = a[1] + (b[1] - a[1]) * n;
  o.b = a[2] + (b[2] - a[2]) * n;
  o.veg = veg;
  o.rock = 0;
  o.tone = 2;
  // Lamplighter Park's lawn
  if (Math.abs(x + 415) < 20 && Math.abs(z - 65) < 15) { o.r = LAWN[0]; o.g = LAWN[1]; o.b = LAWN[2]; o.veg = 1; }
  const rock = smoothstep(0.25, 0.45, 1 - ny);
  if (rock > 0) {
    o.r += (ROCK[0] - o.r) * rock; o.g += (ROCK[1] - o.g) * rock; o.b += (ROCK[2] - o.b) * rock;
    o.rock = rock; o.veg *= 1 - rock;
  }
  if (h < 0.5) o.veg = 0;
  void roadDist;
}
