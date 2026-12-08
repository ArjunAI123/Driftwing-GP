// Madrid's props: lamps, furniture, churches, crowd groups and tribunas (P4). Stub: draws nothing.
// Kinds in checks.ts's CHECK_KINDS are drawn by the district meshes and never here.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  void items; void shadows;
  const group = new THREE.Group();
  group.name = 'props';
  return {
    group,
    update() {},
    setShadows() {},
    loadBaked: () => Promise.resolve(),
    dispose() { group.clear(); },
  };
}
