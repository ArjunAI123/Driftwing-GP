// Everest's ground paint: the colour of every terrain vertex, the road's verge included. This is
// P1's stub: each biome's base and alternate colours (ATMOSPHERE 2.2) mixed by noise, rock on steep
// faces. P6 replaces the body with the rules of CITY.md 4.2; the signature stays. Pure TS.

import type { GroundSample } from '../types';
import { Simplex } from '../../core/rng';
import { smoothstep } from '../../core/math';
import { biomeAt, type EverestBiome } from './terrain';

const n = new Simplex(4242);

/** sRGB hex to linear RGB (as three.js stores colours). */
function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

/** Each biome's base, alternate and rock colours, how much the noise mixes them, and its vegetation. */
const STYLE: Record<EverestBiome, { base: [number, number, number]; alt: [number, number, number]; rock: [number, number, number]; mix: number; veg: number }> = {
  pasture: { base: lin('#8a7a4e'), alt: lin('#6b6a3e'), rock: lin('#6e6862'), mix: 0.45, veg: 0.55 },
  moraine: { base: lin('#7b746a'), alt: lin('#8f877a'), rock: lin('#575350'), mix: 0.5, veg: 0.12 },
  tarn: { base: lin('#7d7564'), alt: lin('#8a7a4e'), rock: lin('#6e6862'), mix: 0.4, veg: 0.3 },
  glacier: { base: lin('#dfe6ec'), alt: lin('#9cc8da'), rock: lin('#4e4b49'), mix: 0.35, veg: 0 },
  icefall: { base: lin('#cfe2ec'), alt: lin('#9cc8da'), rock: lin('#4a4846'), mix: 0.5, veg: 0 },
  crevasse: { base: lin('#bcd8e4'), alt: lin('#5fa9c6'), rock: lin('#4a4846'), mix: 0.6, veg: 0 },
  icecap: { base: lin('#e6ecf1'), alt: lin('#c9d9e4'), rock: lin('#4e4b4a'), mix: 0.3, veg: 0 },
  snow: { base: lin('#dfe6ec'), alt: lin('#c8d4de'), rock: lin('#3f3d3c'), mix: 0.4, veg: 0 },
  rock: { base: lin('#575350'), alt: lin('#6e6862'), rock: lin('#3c3a39'), mix: 0.45, veg: 0.05 },
  rift: { base: lin('#46423f'), alt: lin('#5c5753'), rock: lin('#2e2c2b'), mix: 0.4, veg: 0 },
};

const mixInto = (o: GroundSample, c: [number, number, number], k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};

/** The ground at a terrain vertex (Land.ground without the theme). `roadDist` is metres past the
 *  road's shoulder (99 far off), `ny` the normal's up component. */
export function paintGround(x: number, z: number, h: number, ny: number, roadDist: number, out: GroundSample): void {
  const st = STYLE[biomeAt(x, z, h)];
  const k = (n.noise(x * 0.012, z * 0.012) * 0.5 + 0.5) * st.mix * 2;
  out.r = st.base[0]; out.g = st.base[1]; out.b = st.base[2];
  mixInto(out, st.alt, Math.min(1, k));
  out.veg = st.veg; out.rock = 0; out.tone = 1;
  // rock where it is steep: blended over ny 0.75 -> 0.6
  const rock = 1 - smoothstep(0.6, 0.75, ny);
  if (rock > 0) {
    mixInto(out, st.rock, rock);
    out.rock = rock;
    out.veg *= 1 - rock;
  }
  if (roadDist < 8) out.veg *= 0.4 + 0.6 * (roadDist / 8);
}
