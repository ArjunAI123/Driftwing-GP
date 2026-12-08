// Venice (CITY.md §16): one block per build package, in package order. Each package edits only its
// own block, and imports what it tests inside its block's beforeAll, so a module that isn't built
// yet fails only its own block. Nothing here makes a sound.

import { describe, it, expect, beforeAll } from 'vitest';

describe('Venice P1: data, land, routes and events', () => {
  let places: typeof import('../../src/cities/venice/places');
  let checks: typeof import('../../src/cities/venice/checks');
  let region: typeof import('../../src/cities/venice/region');
  let routes: typeof import('../../src/cities/venice/routes');
  let lamps: typeof import('../../src/cities/venice/lamps');
  let events: typeof import('../../src/cities/venice/events');
  let radio: typeof import('../../src/cities/venice/radio');
  let city: typeof import('../../src/cities/venice');
  let P: typeof import('../../src/world/placements');
  let career: typeof import('../../src/game/career');
  let TrackC: typeof import('../../src/world/track').Track;
  let ROUTES: typeof import('../../src/world/routes').ROUTES;
  type T = InstanceType<typeof TrackC>;
  let L: T, S: T;
  beforeAll(async () => {
    places = await import('../../src/cities/venice/places');
    checks = await import('../../src/cities/venice/checks');
    region = await import('../../src/cities/venice/region');
    routes = await import('../../src/cities/venice/routes');
    lamps = await import('../../src/cities/venice/lamps');
    events = await import('../../src/cities/venice/events');
    radio = await import('../../src/cities/venice/radio');
    city = await import('../../src/cities/venice');
    P = await import('../../src/world/placements');
    career = await import('../../src/game/career');
    TrackC = (await import('../../src/world/track')).Track;
    ROUTES = (await import('../../src/world/routes')).ROUTES;
    L = new TrackC(routes.laguna());
    S = new TrackC(routes.ponteLungo());
  });
  const near = (a: number[], b: number[], tol: number, what: string) => {
    for (let k = 0; k < b.length; k++) expect(Math.abs(a[k] - b[k]), `${what}: ${a.map((v) => v.toFixed(2))} vs ${b}`).toBeLessThanOrEqual(tol);
  };
  const steepest = (t: T) => {
    let g = 0;
    const last = t.closed ? t.n : t.raceEnd + 1;
    for (let i = 1; i < last; i++) g = Math.max(g, Math.abs(t.y[t.idx(i)] - t.y[i - 1]) / t.ds);
    return g;
  };

  it('pins the lengths, the grades and the gate (CITY.md §4.5)', () => {
    expect(Math.abs(L.length - 2647)).toBeLessThanOrEqual(3);
    expect(Math.abs(S.raceEnd * S.ds - 3472)).toBeLessThanOrEqual(3);
    expect(Math.abs(S.finishIndex * S.ds - 3442)).toBeLessThanOrEqual(3);
    expect(steepest(L)).toBeLessThanOrEqual(0.1 + 1e-6);
    expect(steepest(S)).toBeLessThanOrEqual(0.1 + 1e-6);
    const pins: [T, number[], number[], number][] = [
      [L, [-418.1, 3.5, 195.5], [-224.1, 2.5, 121.1], 8.03],
      [S, [-417.4, 3.5, 195.5], [-223.6, 2.5, 121.1], 7.99],
    ];
    for (const [t, lip, target, apex] of pins) {
      expect(t.gates.length).toBe(1);
      const g = t.gates[0];
      near(g.start, lip, 0.5, 'lip');
      near(g.target, target, 0.5, 'target');
      expect(Math.abs(g.apex - apex)).toBeLessThanOrEqual(0.3);
      expect(Math.abs(g.span - 208)).toBeLessThanOrEqual(1);
    }
  });

  it('pins the ramps, their flight zones and the rings, and the contract finds nothing wrong', () => {
    expect(P.validateRamps(L)).toEqual([]);
    expect(P.validateRamps(S)).toEqual([]);
    expect(P.validateRings(L)).toEqual([]);
    expect(P.validateRings(S)).toEqual([]);
    const ramps: [T, number, number[], number[], number][] = [
      [L, 1261, [-327.1, 7.5, -70.0], [-407.1, 2.6, -70.0], 9.6],
      [S, 430, [-2133.8, 3.8, -694.5], [-2063.8, 2.6, -692.1], 8.4],
      [S, 2420, [-656.0, 4.1, -141.0], [-656.2, 2.6, -71.0], 8.4],
    ];
    for (const [t, s, start, target, apex] of ramps) {
      const r = t.def.ramps!.find((x) => x.s === s)!;
      const f = P.nominalFlight(t, r);
      near(f.start, start, 0.5, `ramp ${s} start`);
      near(f.target, target, 0.5, `ramp ${s} target`);
      expect(Math.abs(f.apex - apex)).toBeLessThanOrEqual(0.3);
    }
    expect(P.rampFlightZones(L.def).map((z) => [z.from, z.to])).toEqual([[1221, 1386]]);
    expect(P.rampFlightZones(S.def).map((z) => [z.from, z.to])).toEqual([[415, 535], [2380, 2545]]);
    const rings: [T, number[][]][] = [
      [L, [[-359.9, 8.9, 173.1, 4.5], [-304.2, 10.3, 144.3, 3.5], [-357.1, 14.1, -70.0, 4.5]]],
      [S, [[-2098.8, 11.6, -693.3, 4.5], [-656.1, 10.4, -117.0, 4.5], [-359.3, 8.9, 173.2, 4.5], [-303.6, 10.3, 144.3, 3.5]]],
    ];
    for (const [t, want] of rings) {
      const got = P.resolveRings(t);
      expect(got.length).toBe(want.length);
      got.forEach((r, k) => { near([r!.x, r!.y, r!.z], want[k].slice(0, 3), 0.5, `ring ${k}`); expect(r!.r).toBe(want[k][3]); });
    }
    // La Passerella, 150-600 m into the city's first race
    expect(Math.abs(430 - S.startIndex * S.ds - 394)).toBeLessThanOrEqual(1);
  });

  it('EC1: humps lay the bridges, and a route without them keeps its heights', () => {
    const top = (t: T, at: [number, number]) => {
      const i = t.nearestGlobal(at[0], at[1]);
      let best = i;
      for (let k = -40; k <= 40; k++) { const j = t.idx(i + k); if (t.y[j] > t.y[best]) best = j; }
      return best;
    };
    for (const t of [L, S]) {
      for (const h of t.def.humps!) {
        const i = top(t, h.at);
        expect(Math.hypot(t.x[i] - h.at[0], t.z[i] - h.at[1]), h.name).toBeLessThanOrEqual(3);
      }
    }
    expect(Math.abs(L.y[top(L, places.HUMPS.grande.at)] - 7.5)).toBeLessThanOrEqual(0.3);
    expect(Math.abs(S.y[top(S, places.HUMPS.sfide.at)] - 4.1)).toBeLessThanOrEqual(0.3);
    for (const id of ['japan-lake', 'japan-gates']) {
      const d = ROUTES[id]();
      const a = new TrackC(d), b = new TrackC({ ...d, humps: [] });
      expect(Array.from(b.y), id).toEqual(Array.from(a.y));
    }
  });

  it('EC2: every bridge run lies inside a dressed span, and the road draws no pillars there', async () => {
    for (const t of [L, S]) {
      const spans = t.def.dressedSpans!;
      for (let i = 0; i < t.n; i++) {
        if (!t.bridge[i]) continue;
        const s = i * t.ds;
        expect(spans.some((d) => s >= d.from && s <= d.to), `${t.def.id} bridge at s ${s}`).toBe(true);
      }
    }
    const { vi } = await import('vitest');
    const { buildRoad } = await import('../../src/world/roadMesh');
    const THREE = await import('three');
    const paint: unknown = new Proxy({}, {
      get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
        : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
        : () => {},
      set: () => true,
    });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    try {
      const pillars = (t: T) => {
        const road = buildRoad(t);
        let n = 0;
        road.group.traverse((o) => {
          const g = (o as import('three').InstancedMesh).geometry;
          if ((o as import('three').InstancedMesh).isInstancedMesh && g instanceof THREE.BoxGeometry && g.parameters.width === 1.6) n += (o as import('three').InstancedMesh).count;
        });
        road.dispose();
        return n;
      };
      expect(pillars(S)).toBe(0);
      expect(pillars(new TrackC({ ...routes.ponteLungo(), dressedSpans: undefined }))).toBeGreaterThan(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('the land: quays, beds, the mainland, the water and no fine terrain', () => {
    const land = city.venice.land;
    expect(land.height(-100, -70)).toBe(2.0); // the Piazza
    expect(land.height(300, 121)).toBe(2.0); // the Riva
    expect(land.height(-328, 40)).toBe(-2.6); // the Grand Canal under the Ponte di Legno
    expect(land.height(0, 250)).toBe(-3.4); // the Bacino
    expect(land.height(-2800, -600)).toBe(3.0); // the mainland
    expect(land.waterAt(-328, 40)).toBe(0);
    expect(land.waterAt(0, 250)).toBe(0);
    expect(land.waterAt(-100, -70)).toBeNull();
    expect(land.waterAt(300, 121)).toBeNull();
    expect(land.seaLevel).toBe(0);
    expect(land.fine(-400, 0, -300, 100)).toBe(false);
    expect(land.biome(-328, 40)).toBe('canal');
    expect(land.biome(0, 250)).toBe('lagoon');
    expect(land.biome(-100, -70)).toBe('campo');
    expect(land.trees(-100, -70)).toBeLessThan(0.1);
  });

  it('stands every land box on land, and holds the landmarks to CLEAR on both Volo lines', () => {
    for (const [tag, b] of Object.entries(places.LM)) {
      if (b.water) continue;
      expect(region.isWater(b.x, b.z), tag).toBe(false);
    }
    expect(places.LM.AS.water).toBe(true);
    for (const t of [L, S]) expect(checks.clearFailures(t, checks.clearItems(t)), t.def.id).toEqual([]);
    // every check-only kind has a size, and the landmarks are among them
    const props = city.venice.kit.props;
    for (const f of props.fixed!(L)) expect(props.sizes[f.kind], f.kind).toBeDefined();
    for (const tag of Object.keys(places.LM)) expect(checks.CHECK_KINDS).toContain(checks.lmKind(tag));
    for (const k of ['fabric', 'campanile', 'pontoon', 'pt-cable', 'pylon-globo', 'board-punta']) expect(checks.CHECK_KINDS).toContain(k);
  });

  it('matches VOLO_LINES to the built gates, and clearFailures flags each limit', () => {
    for (const l of places.VOLO_LINES) {
      const g = (l.route === 'venice-laguna' ? L : S).gates[0];
      near([l.ax, l.az], [g.start[0], g.start[2]], 0.5, 'Volo lip');
      near([l.bx, l.bz], [g.target[0], g.target[2] + l.landLat], 0.5, 'Volo target');
    }
    const fails = (t: T, it: import('../../src/cities/venice/checks').ClearItem) => checks.clearFailures(t, [it]);
    const glideOff = (x: number, z: number) => Math.min(...places.VOLO_LINES.map((l) => places.voloDist(l, x, z)));
    // a spot south of the Volo, over the Bacino
    const gx = -320, gz = 185, off = glideOff(gx, gz);
    expect(fails(L, { name: 'low', x: gx, z: gz, r: off - 12.55, h: 3 }).length).toBe(1);
    expect(fails(L, { name: 'low', x: gx, z: gz, r: off - 12.65, h: 3 })).toEqual([]);
    expect(fails(L, { name: 'tall', x: gx, z: gz, r: off - 28.55, h: 11 }).length).toBe(1);
    expect(fails(L, { name: 'tall', x: gx, z: gz, r: off - 28.65, h: 11 })).toEqual([]);
    // a registered footprint beside the Fondamenta dei Greci (s 500)
    const i = Math.round(500 / L.ds), edge = L.halfW[i] + L.shoulder;
    const at = (lat: number) => ({ x: L.x[i] + L.rx[i] * lat, z: L.z[i] + L.rz[i] * lat });
    expect(fails(L, { name: 'reg', ...at(edge + 1 + 3.95), r: 1, h: 3, registered: true }).length).toBe(1);
    expect(fails(L, { name: 'reg', ...at(edge + 1 + 4.05), r: 1, h: 3, registered: true })).toEqual([]);
    // overhead in R2's flight span (s 1350), and tall beside it (s 1300)
    const j = Math.round(1350 / L.ds);
    expect(fails(L, { name: 'over', x: L.x[j], z: L.z[j], r: 1, h: 2, underside: 15.9 }).length).toBe(1);
    expect(fails(L, { name: 'over', x: L.x[j], z: L.z[j], r: 1, h: 2, underside: 16.1 })).toEqual([]);
    const k = Math.round(1300 / L.ds), side = (lat: number) => ({ x: L.x[k] + L.rx[k] * lat, z: L.z[k] + L.rz[k] * lat });
    const ek = L.halfW[k] + L.shoulder;
    const besideGap = (lat: number) => {
      const p = side(lat);
      let g = Infinity;
      for (let q = Math.floor(1221 / L.ds); q <= Math.ceil(1420 / L.ds); q++) g = Math.min(g, Math.hypot(L.x[q] - p.x, L.z[q] - p.z) - 1 - L.halfW[q] - L.shoulder);
      return g;
    };
    let lat = ek + 1 + 20;
    while (besideGap(lat) < 20.05) lat += 0.01;
    expect(fails(L, { name: 'beside', ...side(lat - 0.1), r: 1, h: 11 }).length).toBe(1);
    expect(fails(L, { name: 'beside', ...side(lat), r: 1, h: 11 })).toEqual([]);
  });

  it('keeps the lamps off the Volo, out from under the arches and off the bridge decks', () => {
    for (const t of [L, S]) {
      const posts = lamps.lampPosts(t);
      expect(posts.length, t.def.id).toBeGreaterThan(20);
      for (const p of posts) {
        for (const l of places.VOLO_LINES) expect(places.voloDist(l, p.x, p.z)).toBeGreaterThanOrEqual(12.6);
        expect(places.inLm(places.LM.AR, p.x, p.z)).toBe(false);
        expect(t.bridge[Math.round(p.s / t.ds)]).toBe(0);
        expect(p.y).toBeGreaterThan(0);
      }
    }
  });

  it('runs the cup through the day: five events, their rivals, skies and labels', () => {
    const ev = events.EVENTS;
    expect(ev.map((e) => e.id)).toEqual(['venice-arrivo', 'venice-acqua-alta', 'venice-temporale', 'venice-ultimo-raggio', 'venice-notte-dei-fuochi']);
    expect(events.CHAMPIONSHIPS[0].events).toEqual(ev.map((e) => e.id));
    expect(city.venice.firstEvent).toBe('venice-arrivo');
    for (const e of ev) {
      expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
      if (e.type === 'drift' || e.type === 'sunset') expect(e.rivals, e.id).toEqual([]);
      else { expect(e.rivals.length, e.id).toBe(5); expect(new Set(e.rivals).size).toBe(5); }
    }
    const raggio = ev[3];
    expect(raggio.deadline).toBe(raggio.sweep.to);
    expect(raggio.sweep.to).toBe(19.0);
    for (let k = 1; k < 4; k++) expect(raggio.targets[k]).toBeLessThan(raggio.targets[k - 1]);
    for (let k = 2; k < ev.length; k++) expect(ev[k].sweep.to, ev[k].id).toBeGreaterThanOrEqual(ev[k - 1].sweep.to);
    expect(ev.map((e) => career.weatherLabel(e))).toEqual(['Clear', 'Low cloud', 'Storm', 'Clear', 'Clear']);
    expect(L.def.driftZones).toEqual([{ from: 1500, to: 1830, name: 'Campo dei Remi and the Zattere turn' }]);
    expect(S.def.driftZones).toEqual([{ from: 1040, to: 1300, name: 'Porta di Terra' }]);
  });

  it('files the radio under known groups, and sets the two ambience beds', () => {
    const plain = ['start', 'wingFull', 'gateRefused', 'glideClean', 'glideRough', 'driftZone', 'lead', 'lostLead', 'finalLap', 'respawn', 'win', 'podium', 'finish'];
    const scopes = ['venice', 'venice-laguna', 'venice-ponte', ...events.EVENTS.map((e) => e.id)];
    for (const key of Object.keys(radio.RADIO)) {
      const cut = key.indexOf('_');
      expect(plain.includes(key.slice(0, cut)) && scopes.includes(key.slice(cut + 1)), key).toBe(true);
    }
    const ids = [...Object.values(radio.RADIO), ...Object.values(radio.RADIO_PENDING)].flat().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(city.venice.radio).toBe(radio.RADIO);
    const audio = city.venice.audio;
    expect(audio.place(L.def)).toBe('venice_canal');
    expect(audio.place(S.def)).toBe('venice_lagoon');
    expect(audio.beds(L.def)).toEqual({ water: 0.3, trees: 0.1 });
    expect(audio.beds(S.def)).toEqual({ water: 0.45, trees: 0.15 });
  });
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
