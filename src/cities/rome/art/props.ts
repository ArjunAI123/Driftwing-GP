// Rome's street furniture and props (P5): buildProps. Stub from P2's API commit: an empty build.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { QualityPreset } from '../../../render/quality';

export function buildRomeProps(items: PropItem[], shadows: boolean, preset: QualityPreset | null): PropsBuild {
  const group = new THREE.Group();
  group.name = 'rome-props';
  return {
    group,
    update() {},
    setShadows() {},
    loadBaked: () => Promise.resolve(),
    dispose() { group.clear(); },
  };
}
