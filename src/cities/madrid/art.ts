// Madrid's art: a stub so the art registry compiles. P2 replaces it with the city's real art.

import * as THREE from 'three';
import type { CityArt } from '../artTypes';

export const art: CityArt = {
  sceneryGeometry: () => new THREE.BoxGeometry(1, 1, 1),
  buildProps: () => ({ group: new THREE.Group(), update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} }),
  extras: () => [],
};
