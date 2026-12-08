// A plain atmosphere for the look-core tests (the districts' update only passes it through).
import type { Atmosphere } from '../../src/render/tod';
export const atmosphereFor = () => ({ lights: 0 } as unknown as Atmosphere);
