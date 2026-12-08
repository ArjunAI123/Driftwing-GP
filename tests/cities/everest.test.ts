import { describe, it } from 'vitest';

// Everest's tests (docs/cities/everest/CITY.md 2.1): one describe block per build package. Each
// package edits only its own block, so the worktrees merge without conflicts.

// ---------- P1: land, routes, events and sound ----------
describe('P1 ground, routes and events', () => {
  it.todo('pins the routes, gates, ramps, rings, checkpoints, events, radio and sound (CITY.md 5.5, 11)');
});

// ---------- P2: the cave and the Sky Gate ----------
describe('P2 cave and Sky Gate', () => {
  it.todo('pins the shell, the formations, the cave light and the reveal (CITY.md 6.9)');
});

// ---------- P3: massif, sky and weather ----------
describe('P3 massif, sky and weather', () => {
  it.todo('pins the massif, the sightlines, the cloud deck, snow and the postcard (CITY.md 7)');
});

// ---------- P4: look core and sacred sites ----------
describe('P4 look core and sacred sites', () => {
  it.todo('pins the atlases, the sacred rules, the flags and the gantry clearance (CITY.md 3, 8.3)');
});

// ---------- P5a: camp ----------
describe('P5 camp, ice and furniture', () => {
  it.todo('pins base camp: tents, barrels, yaks and the crowd stands (CITY.md 8)');
});

// ---------- P5b: ice and furniture ----------
describe('P5b ice and furniture', () => {
  // imports stay inside the block, so the other packages' blocks merge without touching the file's head
  const load = async () => {
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/everest/routes');
    const { placeProps } = await import('../../src/world/propsLayout');
    const { itemClearance, corridorDistance, glideDistance, GLIDE_HALF_WIDTH } = await import('../../src/world/sceneryLayout');
    const { rampFlightZones } = await import('../../src/world/placements');
    const furniture = await import('../../src/cities/everest/kits/furniture');
    const ice = await import('../../src/cities/everest/kits/ice');
    const { CHECK_KINDS, kit } = await import('../../src/cities/everest/kit');
    const tracks = Object.keys(ROUTES).map((id) => new Track(ROUTES[id]()));
    return { tracks, placeProps, itemClearance, corridorDistance, glideDistance, GLIDE_HALF_WIDTH, rampFlightZones, furniture, ice, CHECK_KINDS, kit };
  };

  it('puts 55-75 lamp posts in CITY.md 8.5\'s zones, at their spacings and sides, off the glides and flights', async ({ expect }) => {
    const m = await load();
    let total = 0;
    for (const t of m.tracks) {
      const posts = m.furniture.lampPosts(t);
      const placed = m.placeProps(t).filter((p) => p.kind === 'lamp-post');
      expect(placed.length).toBe(posts.length); // the placer keeps every one
      total += posts.length;
      const zones = m.furniture.LAMP_ZONES.filter((z) => z.route === t.def.id);
      const flights = m.rampFlightZones(t.def);
      for (const p of posts) {
        const i = t.nearestGlobal(p.x, p.z);
        const lat = (p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i];
        const s = t.sAt(i);
        const zn = zones.find((z) => s >= z.from - 3 && s <= z.to + 3 && z.sides.includes(Math.sign(lat) as 1 | -1));
        expect(zn, `post at s ${s.toFixed(0)} lat ${lat.toFixed(1)}`).toBeTruthy();
        const k = (s - zn!.from) / zn!.every;
        expect(Math.abs(k - Math.round(k)) * zn!.every).toBeLessThan(3);
        // the corridor's edge + 4.6 m, give or take the bends
        const gap = m.corridorDistance(t, p.x, p.z) - m.furniture.SIZES['lamp-post'].radius;
        expect(gap).toBeGreaterThanOrEqual(4.5);
        expect(gap).toBeLessThan(5.5);
        expect(m.glideDistance(t, p.x, p.z) - m.GLIDE_HALF_WIDTH).toBeGreaterThan(4);
        if (!t.closed) for (const f of flights) expect(s >= f.from && s <= f.to).toBe(false);
        // its arm (local +z) turns to the road
        const fx = Math.sin(p.rot), fz = Math.cos(p.rot);
        expect(fx * (t.x[i] - p.x) + fz * (t.z[i] - p.z)).toBeGreaterThan(0);
      }
    }
    expect(total).toBeGreaterThanOrEqual(55);
    expect(total).toBeLessThanOrEqual(75);
  }, 30000);

  it('keeps the instanced counts by preset (CITY.md 8.7)', async ({ expect }) => {
    const m = await load();
    expect(m.ice.pinnacleSpots().length).toBe(40);
    expect(m.ice.icefallSpots().length).toBe(80);
    const want = { pinnacle: { low: 20, medium: 40, high: 40, ultra: 40 }, serac: { low: 30, medium: 60, high: 60, ultra: 80 } };
    for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
      expect(Math.min(m.ice.pinnacleSpots().length, m.ice.PINNACLE_CAP[q])).toBe(want.pinnacle[q]);
      expect(Math.min(m.ice.icefallSpots().length, m.ice.SERAC_CAP[q])).toBe(want.serac[q]);
    }
    // Low's first 20 pinnacles still spread over the field
    const low = m.ice.pinnacleSpots().slice(0, 20);
    const xs = low.map((p) => p.x), zs = low.map((p) => p.z);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(50);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(50);
    expect(m.ice.stairsCairns().length).toBe(12);
  });

  it('keeps every zone-drawn piece on both routes, off the corridors and from under the glides', async ({ expect }) => {
    const m = await load();
    for (const k of m.furniture.INSTANCED_PROP_KINDS) expect(m.CHECK_KINDS.has(k)).toBe(false);
    for (const k of [...m.ice.ICE_KINDS, ...m.furniture.FURNITURE_KINDS]) expect(m.CHECK_KINDS.has(k)).toBe(true);
    for (const t of m.tracks) {
      const mine = [...m.ice.iceFixed(t), ...m.furniture.furnitureFixed(t)];
      const placed = m.placeProps(t);
      for (const f of mine) {
        const r = f.radius ?? m.kit.props.sizes[f.kind].radius * (f.scale ?? 1);
        const c = m.itemClearance(t, { x: f.x, z: f.z, radius: r });
        expect(c, `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) on ${t.def.id}`).toBeGreaterThanOrEqual(4.5);
        expect(placed.some((p) => p.kind === f.kind && p.x === f.x && p.z === f.z)).toBe(true);
      }
      if (t.def.id === 'everest-windhorse') {
        // the balcony 5.1 m from the corridor (LANDMARKS 10.1)
        const b = mine.find((f) => f.kind === 'balcony')!;
        expect(m.itemClearance(t, { x: b.x, z: b.z, radius: 3 })).toBeCloseTo(5.1, 0);
        // the kicker poles beside the Serac Kicker's lip, on both sides
        const lip = { x: 190.3, z: -1320.2 };
        const poles = mine.filter((f) => f.kind === 'banner-pole' && Math.hypot(f.x - lip.x, f.z - lip.z) < 25);
        expect(poles.length).toBe(2);
        for (const p of poles) expect(Math.hypot(p.x - lip.x, p.z - lip.z)).toBeGreaterThanOrEqual(14);
      }
    }
  }, 30000);

  it('hangs the Rift Bridge rim to rim and keeps the Stairs\' cairns on the hairpins\' outsides', async ({ expect }) => {
    const m = await load();
    const r = m.furniture.riftSpec();
    expect(r.span).toBeGreaterThan(50);
    expect(r.span).toBeLessThan(70);
    expect(r.sag / r.span).toBeCloseTo(1 / 14, 2);
    for (const end of [r.south, r.north]) expect(end.y).toBeGreaterThan(250);
    for (const l of r.lines) for (const p of [l.south, l.north]) expect(p.y).toBeGreaterThan(250);
    const hp = m.ice.hairpins();
    for (const c of m.ice.stairsCairns()) {
      const h = hp[c.hairpin];
      // outside: beyond the turn's centre, away from the legs
      expect((c.x - h.cx) * h.ox + (c.z - h.cz) * h.oz).toBeGreaterThan(20);
    }
  });
});

// ---------- P6: nature, ground paint and water ----------
describe('P6 nature and water', () => {
  it.todo('pins the scatter counts, the ground paint and the ice sheet (CITY.md 4, 9)');
});

// ---------- P7: assembly ----------
describe('P7 assembly', () => {
  it.todo('pins the targets, the sun test and the kit\'s kinds (CITY.md 11.3, 15 P7)');
});
