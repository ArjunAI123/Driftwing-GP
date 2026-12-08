// Rome's art (stub until the art core lands): placeholder scenery shapes, no props, no extras.

import * as THREE from 'three';
import type { CityArt } from '../artTypes';
import type { PropsBuild } from '../../world/meshKit';

export const art: CityArt = {
  sceneryGeometry: () => new THREE.ConeGeometry(1, 3, 5),
  buildProps(): PropsBuild {
    const group = new THREE.Group();
    return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
  },
  extras: () => [],
};
