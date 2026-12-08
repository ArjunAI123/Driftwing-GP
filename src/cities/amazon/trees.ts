// STUB (P1): the Amazon's scenery kit, replaced by P6 (Nature) with the six kinds and their pick.
// Three placeholder kinds (a tree, a shrub and a rock: the shared tests ask for rocks and shrubs)
// with a plain pick by biome.

import type { SceneryKit } from '../types';
import { smoothstep } from '../../core/math';

export const SCENERY_KINDS = ['tree', 'shrub', 'rock'];

function pick(biome: string, _x: number, _z: number, h: number, slope: number, r: number): string | null {
  let tree = 0, shrub = 0, rock = 0, none = 1;
  switch (biome) {
    case 'varzea': tree = 0.55; shrub = 0.2; rock = 0.04; none = 0.6; break;
    case 'terra': tree = 0.65; shrub = 0.2; rock = 0.05; none = 0.5; break;
    case 'flooded': tree = h > 1.1 ? 0.5 : 0; none = 1; break;
    case 'face': shrub = 0.4; rock = 0.25; tree = 0.1; none = 1; break;
    case 'clearing': shrub = 0.3; rock = 0.1; none = 2; break;
    case 'beach': rock = 0.05; shrub = 0.05; none = 3; break;
    default: return null; // the river, the gorge
  }
  const steep = smoothstep(0.4, 0.7, slope);
  tree *= 1 - steep; rock += steep * 0.3;
  const total = tree + shrub + rock + none;
  let u = r * total;
  if ((u -= tree) < 0) return 'tree';
  if ((u -= shrub) < 0) return 'shrub';
  if ((u -= rock) < 0) return 'rock';
  return null;
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: { tree: 3, shrub: 1.2, rock: 1.3 },
  shadowless: ['shrub'],
  bands: { tree: [[0.5, 0, 6], [3, 6, 15]], shrub: [[1, 0, 1.4]], rock: [[1.1, -0.3, 1.1]] },
  pick,
  scale: (kind, v) => (kind === 'rock' ? 0.5 + v * 1.2 : kind === 'shrub' ? 0.7 + v * 0.7 : 0.8 + v * 0.5),
  drop: (kind, scale, slope) => (kind === 'rock' ? (0.3 + 0.75 * slope) * scale : kind === 'shrub' ? 0.2 + 0.6 * slope * scale : 0.25),
};
