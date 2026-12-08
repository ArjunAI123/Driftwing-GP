// Stub (P5 replaces this file): the searched props. Landmarks are drawn by the districts, so kinds in
// CHECK_KINDS draw nothing here.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  void items; void shadows;
  const group = new THREE.Group();
  group.name = 'amz-props';
  return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
}
