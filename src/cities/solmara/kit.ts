// The Solmara Coast's kit: what grows where (stone pines, cypresses, olives, forest pines, scrub
// and limestone boulders), the landmarks each route asks for, and the billboards' advertisers.
// Pure TS (no three.js).

import { shoreZ, BASINS, treeDensity, regionNoise } from './land';
import type { Track } from '../../world/track';
import type { CityKit, PropWant } from '../types';
import { lerp, smoothstep } from '../../core/math';

export const SCENERY_KINDS = ['pine', 'cypress', 'olive', 'conifer', 'bush', 'rock'];

/** Footprint radius of each kind at scale 1 (canopy, not trunk: branches must stay clear too). */
const KIND_RADIUS: Record<string, number> = {
  pine: 4.6, cypress: 0.95, olive: 2.9, conifer: 2.3, bush: 1.3, rock: 1.6,
};

// The scenery's shapes as bands (from art.ts): [radius, bottom, top] at scale 1.
const BANDS: Record<string, [number, number, number][]> = {
  pine: [[0.45, 0, 9.6], [4.3, 8.7, 11.7]],
  cypress: [[0.95, 0, 11.1]],
  olive: [[0.4, 0, 2.2], [2.5, 1.9, 4.9]],
  conifer: [[0.35, 0, 2.4], [1.8, 2.2, 12.6]],
  bush: [[1.1, 0, 1.4]],
  rock: [[1.3, -0.3, 1.2]],
};

/** Weighted pick of what grows here. */
function pickKind(biome: string, x: number, z: number, h: number, slope: number, r: number): string | null {
  const trees = treeDensity(x, z);
  const grove = regionNoise(x, z, 0.0065) * 0.5 + 0.5; // patches: olive groves, pine stands
  const scrub = regionNoise(x + 913, z - 377, 0.021) * 0.5 + 0.5;
  const rocky = smoothstep(0.12, 0.35, slope) + (regionNoise(x - 211, z + 97, 0.03) > 0.45 ? 0.35 : 0);
  let wPine = 0, wCyp = 0, wOlive = 0, wCon = 0, wBush = 0, wRock = 0, wNone = 1;
  switch (biome) {
    case 'cliff':
    case 'headland':
      wPine = 0.05 + 0.5 * smoothstep(0.55, 0.85, grove) + trees * 0.4;
      wCyp = 0.03 + 0.25 * smoothstep(0.7, 0.9, scrub);
      wOlive = 0.25 * smoothstep(0.35, 0.6, grove) * (1 - smoothstep(0.75, 0.9, grove));
      wBush = 0.45 + 0.6 * scrub;
      wRock = 0.08 + rocky * 0.5;
      wNone = 1.2;
      break;
    case 'harbour':
      wOlive = 0.35 + 0.4 * grove;
      wCyp = 0.18;
      wPine = 0.12 + trees * 0.3;
      wBush = 0.4 + 0.3 * scrub;
      wRock = 0.05 + rocky * 0.3;
      wNone = 1.4;
      break;
    case 'forest':
      wCon = 0.9 * trees + 0.2;
      wPine = 0.25 * trees;
      wBush = 0.3;
      wRock = 0.05 + rocky * 0.4;
      wNone = 0.6;
      break;
    case 'mountain': {
      // below the treeline the pass is wooded like the forest (conifers, no pines); where the trees thin
      // out (treeDensity) or the ground climbs past 380-470 m it turns to rock and grass
      const alpine = smoothstep(380, 470, h);
      const wood = smoothstep(0, 0.5, trees) * (1 - alpine);
      wCon = 1.4 * trees * (1 - alpine);
      wBush = lerp(0.15, 0.3, wood);
      wRock = lerp(0.15 + rocky * 0.6, 0.08 + rocky * 0.3, wood);
      wNone = lerp(1.2, 0.6, wood);
      break;
    }
    case 'city':
      wCyp = 0.2; wOlive = 0.15; wBush = 0.2; wNone = 3;
      break;
  }
  // steep ground: only rocks and the odd bush (mountain conifers cling on to 0.8, where colorFor
  // turns to granite); beaches: rocks only
  if (slope > (biome === 'mountain' ? 0.8 : 0.45)) { wPine = wCyp = wOlive = wCon = 0; wBush *= 0.3; }
  if (h < 2.4) { wPine = wCyp = wOlive = wCon = wBush = 0; wRock *= 0.6; wNone += 1; }
  const total = wPine + wCyp + wOlive + wCon + wBush + wRock + wNone;
  let u = r * total;
  if ((u -= wPine) < 0) return 'pine';
  if ((u -= wCyp) < 0) return 'cypress';
  if ((u -= wOlive) < 0) return 'olive';
  if ((u -= wCon) < 0) return 'conifer';
  if ((u -= wBush) < 0) return 'bush';
  if ((u -= wRock) < 0) return 'rock';
  return null;
}

/** Footprint radius and height (m). Models and stand-ins are scaled to fit inside both. */
export const PROP_SIZE: Record<string, { radius: number; height: number }> = {
  billboard: { radius: 4.6, height: 7.6 },
  lighthouse: { radius: 6.5, height: 21 },
  chapel: { radius: 7, height: 11 },
  chapel_alpine: { radius: 7, height: 11 },
  windmill: { radius: 6, height: 13 },
  fishing_boat: { radius: 4.2, height: 3.4 },
  market_stall: { radius: 2.6, height: 3.2 },
  cafe_table: { radius: 1.6, height: 2.4 },
  beach_umbrella: { radius: 1.9, height: 2.6 },
};

/** The billboards' advertisers, all invented for the Solmara Coast. */
export const BRANDS = [
  { picture: 'bb_citrus', name: 'SOLMARA FIZZ', line: 'Sparkling lemon since 1931', ink: '#1d3a2a', panel: '#ffd23f' },
  { picture: 'bb_ferry', name: 'LUME FERRIES', line: 'The islands, every hour', ink: '#ffffff', panel: '#1d6fa5' },
  { picture: 'bb_tyres', name: 'TIDEGRIP', line: 'Tyres for wet coast roads', ink: '#ffffff', panel: '#23262b' },
  { picture: 'bb_radio', name: 'RADIO SOLMARA 98.4', line: 'Sunset hits, all night', ink: '#ffffff', panel: '#e4573d' },
  { picture: 'bb_gelato', name: 'GELATERIA LUME', line: 'Twenty flavours on the quay', ink: '#4a2a3a', panel: '#ffc4d6' },
] as const;

const onCoast = (x: number, inland: number): [number, number] => [x, shoreZ(x) - inland];

/** What each route asks for. Search points are rough: the placer finds legal ground nearby. */
function wants(track: Track): PropWant[] {
  switch (track.def.id) {
    case 'corniche':
      return [
        // on the headland the road swings inland to round, between the road and the sea
        { kind: 'chapel', at: onCoast(-2190, 170), reach: 70, ground: 'land', maxRoad: 90, facing: 'road', level: 2.5 },
        { kind: 'windmill', at: onCoast(-1180, 150), reach: 70, ground: 'land', maxRoad: 80, facing: 'sea', level: 2.5 },
        { kind: 'windmill', at: onCoast(-3420, 150), reach: 70, ground: 'land', maxRoad: 90, facing: 'sea', level: 2.5 },
      ];
    case 'gull':
      return [
        // on the cape between the coast road and the cliff edge, the sea behind it
        { kind: 'lighthouse', at: onCoast(1600, 22), reach: 60, ground: 'land', maxRoad: 40, facing: 'sea', level: 3 },
        { kind: 'windmill', at: onCoast(1120, 175), reach: 60, ground: 'land', facing: 'sea', level: 2.5 },
        { kind: 'windmill', at: onCoast(1420, 190), reach: 60, ground: 'land', facing: 'sea', level: 2.5 },
        // a viewpoint café on the cape, near the lighthouse
        { kind: 'cafe_table', at: onCoast(1530, 20), reach: 90, ground: 'land', maxRoad: 24, facing: 'sea', count: 4, spacing: 4.5, level: 1 },
      ];
    case 'porto': {
      const b = BASINS[0];
      return [
        { kind: 'fishing_boat', at: [b.x, b.z], reach: 60, ground: 'water', facing: 'random', count: 4, spacing: 18 },
        { kind: 'fishing_boat', at: [b.x + 40, shoreZ(b.x + 40) + 40], reach: 120, ground: 'water', facing: 'random', count: 3, spacing: 22 },
        { kind: 'market_stall', at: [310, -215], reach: 90, ground: 'land', maxRoad: 14, facing: 'road', count: 3, spacing: 7, level: 1 },
        { kind: 'cafe_table', at: [390, -210], reach: 90, ground: 'land', maxRoad: 14, facing: 'road', count: 5, spacing: 4.5, level: 0.8 },
        { kind: 'beach_umbrella', at: [b.x - 120, shoreZ(b.x - 120) - 4], reach: 110, ground: 'shore', facing: 'sea', count: 4, spacing: 6 },
      ];
    }
    case 'halvard':
      return [
        // the col chapel, in the middle of Chapel Hairpin: the road wraps round it
        { kind: 'chapel_alpine', at: [-2324, -2828], reach: 24, ground: 'land', maxRoad: 30, facing: 'road', level: 2 },
      ];
    default:
      return [];
  }
}

export const kit: CityKit = {
  scenery: {
    kinds: SCENERY_KINDS,
    radius: KIND_RADIUS,
    shadowless: ['bush'],
    bands: BANDS,
    pick: pickKind,
    scale(kind, v, far) {
      const s = kind === 'bush' ? 0.65 + v * 0.8 : kind === 'rock' ? 0.45 + v * 1.4 : 0.78 + v * 0.5;
      return far && kind === 'bush' ? s * 1.3 : s; // far scrub reads as texture, keep it chunky
    },
    // on steep mountain ground a flat base set at its centre's height hangs off the downhill side,
    // so rocks and bushes there settle into the face by its slope
    drop(kind, scale, slope, biome) {
      const sink = biome === 'mountain' ? slope : 0;
      return kind === 'rock' ? (0.28 + 0.75 * sink) * scale : kind === 'bush' ? 0.25 + 0.6 * sink * scale : 0.25;
    },
  },
  props: { sizes: PROP_SIZE, wants, brands: BRANDS },
  snowPoles: ['mountain'],
};
