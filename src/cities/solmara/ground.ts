// The Solmara Coast's ground colours: sand and wet sand at the waterline, dry grass and olive on
// the cliffs, pine needles in the forest, alpine grass and snow on the pass, rock on steep faces,
// and the gorge's wet stone. Moved from terrainMesh.ts when cities came in.

import * as THREE from 'three';
import { biomeAt, regionNoise, shoreZ, gorgeAtPoint } from './land';
import type { GroundSample } from '../types';

const C = (hex: string) => new THREE.Color(hex);
const PAL = {
  sand: C('#c9b48c'), wetSand: C('#8f7d60'), shallow: C('#4fa3a0'), deep: C('#1d4a5e'),
  dryGrass: C('#a39a5c'), olive: C('#67713f'), green: C('#55703a'), forest: C('#3c4a2b'), needles: C('#5a4a33'),
  limestone: C('#b8a78f'), granite: C('#6e6c69'), alpine: C('#738448'), snow: C('#e9eef2'), dirt: C('#7d6a52'),
  cityGround: C('#6b6862'), moss: C('#4d5f2c'),
};
const tmp = new THREE.Color(), tmp2 = new THREE.Color();
/** What the ground is made of at the last colorFor() call: vegetation and rock, 0..1, and the
 *  rock's tone: 0 pale limestone, 1 grey granite, more for granite darkened by spray. */
const kind = { veg: 0, rock: 0, tone: 0 };

function colorFor(x: number, z: number, h: number, ny: number, roadDist: number, out: THREE.Color, inland: boolean) {
  const biome = biomeAt(x, z);
  const n = regionNoise(x, z, 0.012) * 0.5 + 0.5;
  kind.veg = 0; kind.rock = 0;
  // inland rock is granite (the coast's limestone gives way to it on the way into the forest)
  kind.tone = THREE.MathUtils.smoothstep(shoreZ(x) - z, 560, 760);
  if (h < -0.3) {
    out.copy(PAL.shallow).lerp(PAL.deep, THREE.MathUtils.smoothstep(-h, 0.5, 14));
    return out;
  }
  if (h < 2.2 && biome !== 'city') {
    out.copy(PAL.wetSand).lerp(PAL.sand, THREE.MathUtils.smoothstep(h, 0.1, 1.6));
    return out;
  }
  kind.veg = biome === 'city' ? 0.3 : 1;
  switch (biome) {
    case 'forest': out.copy(PAL.forest).lerp(PAL.needles, n * 0.6); break;
    case 'mountain': {
      out.copy(PAL.alpine).lerp(PAL.forest, n * 0.5);
      // the forest floor fades into alpine grass over 1700-1900 m inland, so the biome line isn't a seam;
      // only on the inland routes: the coast routes' far hills keep the colours they had
      const f = inland ? 1 - THREE.MathUtils.smoothstep(shoreZ(x) - z, 1700, 1900) : 0;
      if (f > 0) out.lerp(tmp2.copy(PAL.forest).lerp(PAL.needles, n * 0.6), f);
      break;
    }
    case 'city': out.copy(PAL.cityGround).lerp(PAL.olive, n * 0.3); break;
    case 'harbour': out.copy(PAL.olive).lerp(PAL.dryGrass, n); break;
    default: out.copy(PAL.dryGrass).lerp(PAL.olive, n * 0.8); break;
  }
  // rock on steep faces
  const rock = THREE.MathUtils.smoothstep(1 - ny, 0.22, 0.42);
  if (rock > 0) {
    tmp.copy(biome === 'mountain' || biome === 'forest' ? PAL.granite : PAL.limestone);
    tmp.multiplyScalar(0.85 + n * 0.3);
    out.lerp(tmp, rock);
  }
  kind.rock = rock;
  kind.veg *= 1 - rock;
  // a gorge: dark wet stone just above the water, stains where water runs down the walls, and
  // moss higher up. Stains and moss follow the gorge, so they hang straight down its walls.
  const gq = gorgeAtPoint(x, z);
  if (gq) {
    const above = h - gq.water;
    const wet = 1 - THREE.MathUtils.smoothstep(above, 0.8, 6);
    const k = gq.along / 7 + gq.side * 31;
    const stain = rock * THREE.MathUtils.smoothstep(regionNoise(k, 0, 1), 0.15, 0.55);
    out.multiplyScalar((1 - 0.45 * wet) * (1 - 0.3 * stain));
    kind.tone = Math.min(1.45, kind.tone + 0.4 * wet + 0.3 * stain);
    const moss = THREE.MathUtils.smoothstep(regionNoise(k * 0.6 + 11, above * 0.04, 1), 0.05, 0.5);
    out.lerp(PAL.moss, rock * moss * THREE.MathUtils.smoothstep(above, 9, 24) * 0.75);
  }
  if (h > 430) {
    const snow = THREE.MathUtils.smoothstep(h + n * 60, 430, 520) * (1 - rock * 0.6);
    out.lerp(PAL.snow, snow);
    kind.veg *= 1 - snow;
  }
  // worn verges near the road
  if (roadDist < 12) {
    out.lerp(tmp2.copy(PAL.dirt), (1 - roadDist / 12) * 0.55);
    kind.veg *= 0.4 + 0.6 * roadDist / 12;
  }
  return out;
}

const out = new THREE.Color();

/** Land.ground for the coast. */
export function coastGround(x: number, z: number, h: number, ny: number, roadDist: number, theme: string, s: GroundSample) {
  colorFor(x, z, h, ny, roadDist, out, theme === 'forest' || theme === 'mountain');
  s.r = out.r; s.g = out.g; s.b = out.b;
  s.veg = kind.veg; s.rock = kind.rock; s.tone = kind.tone;
}
