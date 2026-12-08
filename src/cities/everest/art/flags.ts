// Prayer-flag strings: every string added with addFlagString, drawn as one InstancedMesh.
// Skeleton by P1: P4 builds it; the exported names and signatures are final.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';

export function flagsExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track; void ctx;
  return [];
}
