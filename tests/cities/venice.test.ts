// Venice (CITY.md §16): one block per build package, in package order. Each package edits only its
// own block, and imports what it tests inside its block's beforeAll, so a module that isn't built
// yet fails only its own block. Nothing here makes a sound.

import { describe, it, beforeAll } from 'vitest';

describe('Venice P1: data, land, routes and events', () => {
  let places: typeof import('../../src/cities/venice/places');
  let checks: typeof import('../../src/cities/venice/checks');
  beforeAll(async () => {
    places = await import('../../src/cities/venice/places');
    checks = await import('../../src/cities/venice/checks');
  });
  it('loads the shared places and checks', () => {
    if (!places.LM.BT || typeof checks.clearFailures !== 'function') throw new Error('skeleton missing');
  });
  it.todo('pins the route numbers (CITY.md §4.5)');
  it.todo('validateRamps and validateRings return [] on both routes');
  it.todo('EC1: humps change nothing without humps, and every hump top is within 3 m of its at');
  it.todo('EC2: every bridge run lies inside a dressed span');
  it.todo('the land: quays, beds, the mainland, waterAt and fine');
  it.todo('the LM boxes stand where LAYOUT says, and landmarkChecks passes CLEAR');
  it.todo('VOLO_LINES match the built gates, and clearFailures flags each limit');
  it.todo('lampPosts keep off the glides, the arches and the bridge decks');
  it.todo('the events, the cup, the radio and the audio');
});

describe('Venice P2: the look core', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/places');
  });
  it.todo('toGeometry and mergeKeep keep uv and aCell');
  it.todo('the ArchBatch\'s merged cells hold every piece the modules added');
  it.todo('LOD: 10 % hysteresis, switched per cell');
  it.todo('the shadow proxies are on layer 7 only');
  it.todo('at most 72 cells');
  it.todo('litShare is 22, 34 and 38 % at dusk, evening and night');
  it.todo('no BatchedMesh anywhere in the Tier 1 art');
  it.todo('the packed attributes survive the merge');
});

describe('Venice P3: landmarks', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/places');
  });
  it.todo('every landmark\'s LOD0 bounding box fits its LM box, + 0.5 m');
  it.todo('heights within 0.5 m of CITY.md §7');
  it.todo('triangles within + 15 % of LANDMARKS §13.1, totals within 34k / 8k / 4k');
  it.todo('the Torre del Globo\'s globe: centre y 20.3, r 2.1');
  it.todo('addBands received BT, C1, C2, DT, AR\'s piers and the Portici\'s piers');
});

describe('Venice P4: cityscape', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/fabricLayout');
  });
  it.todo('fabricLayout is deterministic, and no two lots overlap');
  it.todo('the exclusions: LM + 6 m, OPEN_ZONES, water, gardens and parks, the corridor + 4 m, GATE_DRESS + 3 m');
  it.todo('the height rules near the Volo lines and the flight zones');
  it.todo('2,000-2,600 lots within 650 m of the routes');
  it.todo('the campanili keep 120 m from the Campanile d\'Oro and every clearance');
  it.todo('fabricChecks registers every lot within 40 m of a corridor, and nothing farther');
  it.todo('canal fronts stand within 0.1 m of the quay wall line');
  it.todo('the Porta di Terra cable\'s lowest point is at least 12.5 m over the road');
});

describe('Venice P5: waterfront', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/waterfrontLayout');
  });
  it.todo('the quay pieces follow quayEdges(), clear of the glide lines');
  it.todo('about 471 mooring groups');
  it.todo('one dress per dressed span; R2 keeps 6.5 m clear under its arch');
  it.todo('every boat on water and outside both glide bands');
  it.todo('the pontoons and AS are registered water: true');
  it.todo('addBands received a band for every bridge\'s arch');
});

describe('Venice P6: nature and street', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/trees');
    await import('../../src/cities/venice/furniture');
  });
  it.todo('pick returns null in fabric, quay and water');
  it.todo('the cypresses: 24, 14, 10 and 6, on land, clear of both Volo lines');
  it.todo('furnitureFixed passes CLEAR; no laundry line over a route or low in a flight zone');
  it.todo('lamp types by zone');
  it.todo('buildProps draws nothing for any kind in CHECK_KINDS');
});

describe('Venice P7: sky and atmosphere', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/sky');
  });
  it.todo('every recipe\'s hours lie on the shared key ramp, and SKY inserts no key');
  it.todo('the skyline at 2.2 km is fogged at most 45 % at 17.9 h');
  it.todo('F\'s fog density is finite and at least 0');
  it.todo('E\'s rainbow at lap 3\'s Volo');
  it.todo('D at S s 800: the sun within 1.5 degrees of the Campanile\'s bearing');
  it.todo('the moon at 273 degrees in G and 90 in N');
  it.todo('fireworks: at most 3 large flashes a second, each burst capped');
  it.todo('the counts per preset, and each extra only at its hours and weather');
});

describe('Venice P8: race day and the whole city', () => {
  beforeAll(async () => {
    await import('../../src/cities/venice/raceday');
  });
  it.todo('GATE_DRESS passes CLEAR on both Volo variants');
  it.todo('the global CLEAR test over every pure module\'s clearItems');
  it.todo('the TV bands, SET_PIECES and PHOTO_SPOTS');
  it.todo('the target ladders');
  it.todo('the Fanali hop lands inside the walls');
  it.todo('the sprint\'s run-off and L\'Ultimo Raggio\'s stop');
  it.todo('the Volo landing with C1, Ring B, no dry dive, the crest flights, rivals sharing the gate');
});
