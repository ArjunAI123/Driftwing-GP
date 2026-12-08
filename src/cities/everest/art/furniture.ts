// Shared furniture: the balcony, the Rift Bridge and its flag lines, the finish floods, and the small
// kinds the engine places (lamp posts, cairns, banner poles), one InstancedMesh each (CITY.md 8).
// Skeleton by P1: P5b builds it; the exported names and signatures are final.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { CityExtra, ExtrasContext } from '../../artTypes';

export function furnitureExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track; void ctx;
  return [];
}

/** The props the engine placed for the city (INSTANCED_PROP_KINDS); check-only kinds draw nothing. */
export function buildFurnitureProps(items: PropItem[], shadows: boolean): PropsBuild {
  void items; void shadows;
  const group = new THREE.Group();
  group.name = 'everest-props';
  return {
    group,
    update() {},
    setShadows() {},
    loadBaked: async () => {},
    dispose() {},
  };
}
