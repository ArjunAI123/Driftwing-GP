// Venice's street and campo props (CITY.md §10.5): a stub until P6 fills it in. Kinds in
// CHECK_KINDS (checks.ts) are check-only and draw nothing.

import * as THREE from 'three';
import type { PropItem } from '../../../../world/propsLayout';
import type { PropsBuild } from '../../../../world/meshKit';

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  void items; void shadows;
  const group = new THREE.Group();
  group.name = 'venice-props';
  return {
    group,
    update() {},
    setShadows() {},
    loadBaked: () => Promise.resolve(),
    dispose() {},
  };
}
