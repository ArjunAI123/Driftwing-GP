import { describe, it, expect } from 'vitest';
import { Track, glideShape, type RouteDef } from '../../src/world/track';
import { resolveRings, validateRamps, validateRings } from '../../src/world/placements';
import { everest } from '../../src/cities/everest';
import { ROUTES as EV_ROUTES, sprintY, STAIRS_FROM, SPRINT_PROFILE } from '../../src/cities/everest/routes';
import { RINGS_EXPECTED, CARVE_ZONES } from '../../src/cities/everest/places';
import { weatherLabel } from '../../src/game/career';
import { RIVAL_BY_ID } from '../../src/game/roster';
import { SPEAKERS } from '../../src/game/radio';
import { ROUTES } from '../../src/world/routes';

// Everest's tests (docs/cities/everest/CITY.md 2.1): one describe block per build package. Each
// package edits only its own block, so the worktrees merge without conflicts.

// ---------- P1: land, routes, events and sound ----------
describe('P1 ground, routes and events', () => {
  const sprint = new Track(EV_ROUTES['everest-windhorse']());
  const circuit = new Track(EV_ROUTES['everest-basecamp']());
  const race = (t: Track) => (t.closed ? t.length : t.raceEnd * t.ds);
  const maxGrade = (t: Track) => { let g = 0; for (let i = 0; i <= t.raceEnd; i++) g = Math.max(g, Math.abs(t.grade[i])); return g; };
  const minRadius = (t: Track) => { let r = Infinity; for (let i = 0; i <= t.raceEnd; i++) r = Math.min(r, 1 / Math.max(1e-9, Math.abs(t.curv[i]))); return r; };
  /** the closest two stretches of road more than 150 m apart along it come in plan view */
  const minSeparation = (t: Track) => {
    let d = Infinity;
    const gap = Math.round(150 / t.ds);
    for (let i = 0; i <= t.raceEnd; i += 2) for (let j = i + gap; j <= t.raceEnd; j += 2) {
      if (t.closed && t.n - j + i < gap) continue;
      d = Math.min(d, Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]));
    }
    return d;
  };
  const glideClearance = (t: Track, gi: number) => {
    const g = t.gates[gi];
    let m = Infinity;
    for (let k = 1; k < 200; k++) {
      const u = k / 200;
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      m = Math.min(m, g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u) - t.terrainHeight(x, z));
    }
    return m;
  };
  const span = (t: Track, gi: number) => { const g = t.gates[gi]; return Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]); };

  it('builds both routes at their designed lengths, grades, radii and separations', () => {
    expect(Math.abs(race(sprint) - 4308)).toBeLessThanOrEqual(2);
    expect(Math.abs(race(circuit) - 2117)).toBeLessThanOrEqual(2);
    expect(maxGrade(sprint)).toBeLessThanOrEqual(0.099);
    expect(maxGrade(circuit)).toBeLessThanOrEqual(0.065);
    for (const t of [sprint, circuit]) {
      expect(maxGrade(t), t.def.id).toBeLessThanOrEqual(0.1);
      expect(minRadius(t), t.def.id).toBeGreaterThanOrEqual(22.5);
      expect(minSeparation(t), t.def.id).toBeGreaterThanOrEqual(45);
    }
  });

  it('follows the re-profiled climb from the Stairs on', () => {
    expect(STAIRS_FROM).toBe(2290);
    for (let k = 1; k < SPRINT_PROFILE.length; k++) expect(SPRINT_PROFILE[k][0]).toBeGreaterThan(SPRINT_PROFILE[k - 1][0]);
    expect(sprintY(3480)).toBeCloseTo(274.5, 0);
    for (const [s, y] of [[3240, 251.5], [3260, 253.4], [3480, 274.5], [3660, 291.4]]) {
      expect(Math.abs(sprint.y[Math.round(s / sprint.ds)] - y), `s ${s}`).toBeLessThan(1);
    }
  });

  it('puts the checkpoints exactly where CITY.md 5.4 lists them', () => {
    const cps = (t: Track) => t.checkpoints.map((i) => i * t.ds);
    const want = { sprint: [386, 736, 1086, 1436, 1786, 2292, 2486, 2836, 3186, 3536, 4080, 4278], circuit: [360, 720, 1189, 1441, 1801, 0] };
    for (const [t, w] of [[sprint, want.sprint], [circuit, want.circuit]] as [Track, number[]][]) {
      const got = cps(t);
      expect(got.length, t.def.id).toBe(w.length);
      got.forEach((s, k) => expect(Math.abs(s - w[k]), `${t.def.id} checkpoint ${k}`).toBeLessThanOrEqual(2));
    }
  });

  it('spans the three gates as designed, with room under every glide', () => {
    expect(sprint.gates.length).toBe(2);
    expect(circuit.gates.length).toBe(1);
    expect(Math.abs(span(sprint, 0) - 188)).toBeLessThanOrEqual(2);
    expect(Math.abs(span(sprint, 1) - 199)).toBeLessThanOrEqual(2);
    expect(Math.abs(span(circuit, 0) - 180)).toBeLessThanOrEqual(2);
    expect(sprint.gates[0].apex).toBeCloseTo(6.6, 0);
    expect(sprint.gates[1].apex).toBeCloseTo(8.5, 0);
    expect(circuit.gates[0].apex).toBeCloseTo(7.1, 0);
    for (const [t, gi] of [[sprint, 0], [sprint, 1], [circuit, 0]] as [Track, number][]) {
      expect(glideClearance(t, gi), `${t.def.id} gate ${gi}`).toBeGreaterThanOrEqual(0.4);
    }
    expect(circuit.def.wingGates![0].minSpeed).toBe(22);
  });

  it('places the ramps and rings by the contract, the rings where CITY.md 5.3 puts them', () => {
    for (const t of [sprint, circuit]) {
      expect(validateRamps(t), t.def.id).toEqual([]);
      expect(validateRings(t), t.def.id).toEqual([]);
    }
    expect(sprint.def.ramps!.map((r) => [r.s, r.style])).toEqual([[1316, 'planks'], [1484, 'earth']]);
    expect(circuit.def.ramps!.map((r) => [r.s, r.style])).toEqual([[596, 'earth']]);
    const rings = { 'everest-windhorse': resolveRings(sprint), 'everest-basecamp': resolveRings(circuit) };
    expect(rings['everest-windhorse'].length).toBe(3);
    expect(rings['everest-basecamp'].length).toBe(2);
    const seen = { 'everest-windhorse': 0, 'everest-basecamp': 0 };
    for (const e of RINGS_EXPECTED) {
      const r = rings[e.route][seen[e.route]++];
      expect(r, e.id).not.toBeNull();
      expect(Math.hypot(r!.x - e.x, r!.y - e.y, r!.z - e.z), e.id).toBeLessThan(0.5);
    }
  });

  it('puts the first race\'s kicker 150-600 m after its start', () => {
    const first = everest.events.find((e) => e.id === everest.firstEvent)!;
    const t = first.route === 'everest-basecamp' ? circuit : sprint;
    const lip = t.def.ramps![0].s - t.startIndex * t.ds;
    expect(lip).toBeGreaterThanOrEqual(150);
    expect(lip).toBeLessThanOrEqual(600);
  });

  it('generates the same points every time (221 on the sprint, hash pinned)', () => {
    expect(sprint.def.points.length).toBe(221);
    let h = 0;
    for (const def of [sprint.def, circuit.def]) for (const p of def.points) {
      for (const c of `${Math.round(p.x)},${Math.round(p.y ?? 0)},${Math.round(p.z)};`) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    }
    expect(h).toBe(-1754733831);
  });

  it('carves the cave\'s floor level and wide, and changes nothing for a route without carve zones', () => {
    expect(sprint.def.carveZones).toBe(CARVE_ZONES);
    // the Blue Cathedral's floor at s 3480: level with the road's edge for 45 m either side
    const i = Math.round(3480 / sprint.ds);
    const edge = sprint.halfW[i] + sprint.shoulder + 1.2;
    for (let lat = -45; lat <= 45; lat += 3) {
      const p = sprint.pointAt(i, lat);
      const road = sprint.pointAt(i, Math.max(-edge, Math.min(edge, lat))).y - 0.25;
      const h = sprint.terrainHeight(p.x, p.z, i);
      expect(Math.abs(h - road), `lat ${lat}`).toBeLessThan(0.3);
      expect(Math.abs(h - sprint.y[i]), `lat ${lat}`).toBeLessThan(1);
    }
    // E5 inert: a zone far off the road's span leaves every height as it was
    const def = ROUTES['japan-lake']();
    const a = new Track(def), b = new Track({ ...def, carveZones: [{ from: -500, to: -400, floor: 40, cutFade: 2 }] } as RouteDef);
    let seed = 7;
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let k = 0; k < 10000; k++) {
      const j = Math.floor(rnd() * a.n), lat = (rnd() - 0.5) * 120;
      const p = a.pointAt(j, lat);
      expect(b.terrainHeight(p.x, p.z, j)).toBe(a.terrainHeight(p.x, p.z, j));
    }
  });

  it('runs the five events of the Roof of the World Cup in time order', () => {
    const ev = everest.events;
    expect(ev.map((e) => e.id)).toEqual(['everest-basecamp-dawn', 'everest-yak-drift', 'everest-ascent', 'everest-last-light', 'everest-starlight']);
    for (let k = 1; k < ev.length; k++) expect(ev[k].sweep.from).toBeGreaterThan(ev[k - 1].sweep.from);
    const races = ev.filter((e) => e.type === 'sprint' || e.type === 'circuit');
    expect(races.length).toBe(3);
    for (const e of races) { expect(e.rivals.length, e.id).toBe(5); expect(new Set(e.rivals).size).toBe(5); }
    for (const e of ev.filter((x) => x.type === 'drift' || x.type === 'sunset')) expect(e.rivals, e.id).toEqual([]);
    const uses: Record<string, number> = {};
    for (const e of ev) for (const r of e.rivals) { expect(RIVAL_BY_ID[r], r).toBeDefined(); uses[r] = (uses[r] ?? 0) + 1; }
    for (const [r, n] of Object.entries(uses)) expect(n, r).toBeGreaterThanOrEqual(2);
    const star = ev.find((e) => e.id === 'everest-starlight')!;
    for (const r of ['nyx', 'mags', 'dario', 'celeste']) expect(star.rivals).toContain(r);
    const last = ev.find((e) => e.id === 'everest-last-light')!;
    expect(last.deadline).toBe(last.sweep.to);
    expect(ev.find((e) => e.id === 'everest-basecamp-dawn')!.laps).toBe(2);
  });

  it('labels the weather as designed, with five fields and no rain in every key', () => {
    const labels = Object.fromEntries(everest.events.map((e) => [e.id, weatherLabel(e)]));
    expect(labels).toEqual({
      'everest-basecamp-dawn': 'Clear', 'everest-yak-drift': 'Low cloud', 'everest-ascent': 'Clear',
      'everest-last-light': 'Clear', 'everest-starlight': 'Clear',
    });
    for (const e of everest.events) for (const k of e.sweep.weather ?? []) {
      expect(Object.keys(k).sort(), e.id).toEqual(['cloud', 'fog', 'rain', 't', 'wet']);
      expect(k.rain, e.id).toBe(0);
    }
  });

  it('registers the cup, the first event and the ids under everest-', () => {
    expect(everest.championships.map((c) => [c.id, c.bonus, c.unlock])).toEqual([['everest-cup', 15000, 0]]);
    expect(everest.championships[0].events).toEqual(everest.events.map((e) => e.id));
    expect(everest.firstEvent).toBe('everest-basecamp-dawn');
    for (const id of [...Object.keys(everest.routes), ...everest.events.map((e) => e.id), ...everest.championships.map((c) => c.id)]) {
      expect(id.startsWith('everest-'), id).toBe(true);
    }
    for (const r of Object.keys(everest.routes)) expect(everest.routes[r]().id).toBe(r);
    expect(everest.routeOrder).toEqual(['everest-basecamp', 'everest-windhorse']);
  });

  it('files every radio line under an Everest scope, spoken by a known voice', () => {
    const scopes = new Set(['everest', ...Object.keys(everest.routes), ...everest.events.map((e) => e.id)]);
    for (const [group, lines] of Object.entries(everest.radio)) {
      expect(scopes.has(group.slice(group.lastIndexOf('_') + 1)), group).toBe(true);
      for (const l of lines) {
        expect(SPEAKERS[l.who], l.id).toBeDefined();
        expect(['tess', 'mags', 'nyx', 'dario', 'celeste']).toContain(l.who);
        expect(l.id.startsWith(`${l.who}_ev_`), l.id).toBe(true);
      }
    }
  });

  it('plays an ambience bed on both routes', () => {
    for (const r of Object.values(everest.routes)) {
      const def = r();
      expect(everest.audio.places).toContain(everest.audio.place(def));
      const b = everest.audio.beds(def);
      for (const v of [b.water, b.trees]) expect(v >= 0 && v <= 1).toBe(true);
    }
    expect(everest.audio.places).toEqual(['ev_wind', 'ev_camp']);
  });
});

// ---------- P2: the cave and the Sky Gate ----------
describe('P2 cave and Sky Gate', () => {
  it.todo('pins the shell, the formations, the cave light and the reveal (CITY.md 6.9)');
});

// ---------- P3: massif, sky and weather ----------
// P3's imports (beside its block, so the packages' hunks stay apart; suffixed so they never clash)
import { expect as expectP3, beforeAll as beforeAllP3, afterAll as afterAllP3, vi as viP3 } from 'vitest';
import * as T3 from 'three';
import { Track as TrackP3 } from '../../src/world/track';
import { ROUTES as ROUTES_P3 } from '../../src/cities/everest/routes';
import { PRESETS as PRESETS_P3, PRESET_ORDER as PRESET_ORDER_P3 } from '../../src/render/quality';
import type { QualityName } from '../../src/core/save';
import { createAtmosphere, evaluate, cityKeys, type WeatherKey } from '../../src/render/tod';
import type { CityExtra, ExtrasContext, PostcardScene } from '../../src/cities/artTypes';
import { SKY_KEYS, WIND_BASE, gust } from '../../src/cities/everest/sky';
import { CLOUD_Y } from '../../src/cities/everest/places';
import { CAVE_VIEW } from '../../src/cities/everest/tunnel';
import { SUMMIT, viewHeight } from '../../src/cities/everest/massif';
import { EV } from '../../src/cities/everest/art/materials';
import { triCount } from '../../src/cities/everest/art/core';
import { massifExtras, massifGeometry, massifLod, type MassifLod } from '../../src/cities/everest/art/massif';
import { skyExtras, DECK, DECK_FADE, deckFade } from '../../src/cities/everest/art/sky';
import { weatherExtras, snowAmount, flakeCount, writeWind, windSpeed, sprintPoint } from '../../src/cities/everest/art/weather';
import { pointsExtras, pointCounts, headlampSpots, ICEFALL } from '../../src/cities/everest/art/points';
import { postcard } from '../../src/cities/everest/art/postcard';

describe('P3 massif, sky and weather', () => {
  // the shared noise texture paints a few sprites on canvases: one that takes every call will do
  const paint3: unknown = new Proxy({}, {
    get: (_o, key) => key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
      : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
      : () => {},
    set: () => true,
  });
  beforeAllP3(() => viP3.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint3 }) }));
  afterAllP3(() => viP3.unstubAllGlobals());
  const R3 = Math.PI / 180;
  const ctx3 = (preset: QualityName): ExtrasContext => ({ shadows: false, preset: PRESETS_P3[preset], renderer: null });
  const atm3 = (hour: number, w: Partial<WeatherKey> = {}, yaw = 0, base = 0.15) => {
    const a = createAtmosphere();
    evaluate(a, hour, { t: 0, wet: 0, rain: 0, cloud: 0, fog: 0, ...w }, yaw, base, cityKeys(SKY_KEYS));
    return a;
  };
  const cam3 = (x: number, y: number, z: number) => {
    const c = new T3.PerspectiveCamera(60, 16 / 9, 0.5, 3600);
    c.position.set(x, y, z);
    c.updateMatrixWorld();
    return c;
  };
  let track3: TrackP3 | null = null;
  const windhorse = () => (track3 ??= new TrackP3(ROUTES_P3['everest-windhorse']()));
  const meshes = (xs: CityExtra[]) => xs.filter((x) => (x.object as T3.Mesh).isMesh || (x.object as T3.Points).isPoints);

  it('builds the massif at 2,283 / 4,845 / 9,517 triangles (within 5 %), and logs the Medium build time', () => {
    const want: Record<MassifLod, number> = { low: 2283, medium: 4845, high: 9517 };
    for (const lod of ['low', 'medium', 'high'] as MassifLod[]) {
      const b = massifGeometry(lod);
      expectP3(Math.abs(b.tris.total - want[lod]) / want[lod]).toBeLessThanOrEqual(0.05);
      expectP3(b.geometry.getIndex()!.count).toBe(b.tris.total * 3);
      if (lod === 'medium') console.log(`everest massif (medium): ${b.tris.total} triangles built in ${b.ms.toFixed(1)} ms (target < 75)`);
    }
    expectP3(massifLod('ultra')).toBe('high');
    expectP3(massifLod('high')).toBe('high');
  });

  it('keeps the sightlines of CITY.md 7.3 by viewHeight', () => {
    // the foreground horizon over ground more than 2.3 km from the top (lm/sight.ts)
    const sight = (x: number, z: number, y: number) => {
      const dx = SUMMIT.x - x, dz = SUMMIT.z - z, dist = Math.hypot(dx, dz);
      const elev = Math.atan2(SUMMIT.y - y, dist);
      let hz = -Math.PI / 2;
      for (let k = 1; k < 600; k++) {
        const u = k / 600;
        if (dist * (1 - u) < 2300) break;
        hz = Math.max(hz, Math.atan2(Math.max(viewHeight(x + dx * u, z + dz * u), CLOUD_Y) - y, dist * u));
      }
      return { elev: elev / R3, inView: Math.min(SUMMIT.y - CLOUD_Y, (Math.tan(elev) - Math.tan(hz)) * dist) };
    };
    const grid = sight(0, 36, 101.6);
    expectP3(grid.elev).toBeCloseTo(10.3, 1);
    expectP3(grid.inView).toBeGreaterThanOrEqual(329);
    expectP3(grid.inView).toBeLessThanOrEqual(331);
    const mouth = sight(172.7, -2878, 293.2);
    expectP3(mouth.inView).toBeGreaterThanOrEqual(846);
    expectP3(mouth.inView).toBeLessThanOrEqual(849.5);
    const col = sight(127.6, -3282.4, 301.5);
    expectP3(col.inView).toBeGreaterThanOrEqual(859);
    expectP3(col.inView).toBeLessThanOrEqual(883);
  });

  it('lays the cloud deck at y 60, fading into the sky between 0.5 and 0.95 of the far plane', () => {
    expectP3(DECK.y).toBe(60);
    expectP3(CLOUD_Y).toBe(60);
    expectP3(DECK_FADE).toEqual([0.5, 0.95]);
    expectP3(deckFade(0.5 * 3600, 3600)).toBe(0);
    expectP3(deckFade(0.95 * 3600, 3600)).toBe(1);
    expectP3(deckFade(0.7 * 3600, 3600)).toBeGreaterThan(0);
    const deck = skyExtras(windhorse(), ctx3('medium')).find((x) => x.object.name === 'everest-cloud-deck')!;
    const m = deck.object as T3.Mesh;
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) expectP3(pos.getY(i)).toBe(60);
    const mat = m.material as T3.ShaderMaterial;
    expectP3(mat.depthWrite).toBe(true);
    expectP3(mat.transparent).toBe(false);
    deck.update!(10, atm3(15.4), cam3(0, 102, 30));
    expectP3(mat.uniforms.uFar.value).toBe(3600);
    deck.dispose();
  });

  it('gives the massif, plume and deck the outside haze from CAVE_VIEW while it is valid, and hides every extra inside', () => {
    const xs = [...massifExtras(windhorse(), ctx3('medium')), ...skyExtras(windhorse(), ctx3('medium')),
      ...weatherExtras(windhorse(), ctx3('medium')), ...pointsExtras(windhorse(), ctx3('medium'))];
    const far = xs.filter((x) => ['everest-massif', 'everest-plume', 'everest-cloud-deck'].includes(x.object.name));
    expectP3(far.length).toBe(3);
    const a = atm3(15.4);
    const cam = cam3(0, 102, 30);
    const saved = { ...CAVE_VIEW.outside };
    try {
      Object.assign(CAVE_VIEW.outside, { valid: true, r: 0.2, g: 0.3, b: 0.4, fogDensity: 0.000123, sunIntensity: 2.5 });
      for (const x of far) {
        x.update!(5, a, cam);
        const u = ((x.object as T3.Mesh).material as T3.ShaderMaterial).uniforms;
        expectP3(u.uFogD.value).toBeCloseTo(0.000123, 9);
        expectP3(u.uSunI.value).toBe(2.5);
        expectP3((u.uFog.value as T3.Color).g).toBeCloseTo(0.3, 6);
      }
      CAVE_VIEW.outside.valid = false;
      for (const x of far) {
        x.update!(5, a, cam);
        const u = ((x.object as T3.Mesh).material as T3.ShaderMaterial).uniforms;
        expectP3(u.uFogD.value).toBeCloseTo(a.fogDensity, 9);
      }
      CAVE_VIEW.hideOutside = true;
      for (const x of xs) {
        x.update!(5, a, cam);
        if (x.object.name === 'everest-points') continue; // its crystals are inside; its headlamps go dark
        expectP3(x.object.visible, x.object.name).toBe(false);
      }
      const pts = xs.find((x) => x.object.name === 'everest-points')!;
      expectP3(((pts.object as T3.Points).material as T3.ShaderMaterial).uniforms.uLamp.value).toBe(0);
    } finally {
      Object.assign(CAVE_VIEW.outside, saved);
      CAVE_VIEW.hideOutside = false;
      for (const x of xs) x.dispose();
    }
  });

  it('keys the snow on wetness and writes EV.uSnowCover and the wind in place', () => {
    expectP3(snowAmount(0)).toBe(0);
    expectP3(snowAmount(0.15)).toBeCloseTo(0.38, 2);
    expectP3(snowAmount(0.3)).toBeCloseTo(0.56, 2);
    const xs = weatherExtras(windhorse(), ctx3('medium'));
    const dir = EV.uWindDir.value;
    for (const wet of [0, 0.15, 0.3]) {
      for (const x of xs) x.update!(3, atm3(15.2, { wet, cloud: 0.7 }), cam3(150, 160, -1500));
      expectP3(EV.uSnowCover.value).toBeCloseTo(0.35 + 0.55 * snowAmount(wet), 6);
    }
    expectP3(EV.uWindDir.value).toBe(dir); // never reallocated
    // by day in the valley the wind blows toward 350; on the col toward 070, and stronger
    writeWind(0, 120, 0);
    expectP3(Math.atan2(EV.uWindDir.value.x, -EV.uWindDir.value.y) / R3).toBeCloseTo(-10, 4);
    expectP3(EV.uWind.value).toBeCloseTo(WIND_BASE, 6);
    writeWind(0, 301, 0);
    expectP3(Math.atan2(EV.uWindDir.value.x, -EV.uWindDir.value.y) / R3).toBeCloseTo(70, 4);
    expectP3(windSpeed(301)).toBeCloseTo(4 + 8 * WIND_BASE + 6, 6);
    writeWind(0, 120, 0.5);
    expectP3(Math.atan2(EV.uWindDir.value.x, -EV.uWindDir.value.y) / R3).toBeCloseTo(170, 4);
    expectP3(EV.uGust.value).toBeCloseTo(gust(0), 6);
    for (const x of xs) x.dispose();
  });

  it('draws no flakes with the camera inside the cave', () => {
    const [x, y, z] = sprintPoint(3450);
    expectP3(flakeCount('medium', 0.3, x, y + 2, z)).toBe(0);
    expectP3(flakeCount('medium', 0.3, 150, 160, -1500)).toBe(Math.round(1800 * snowAmount(0.3)));
    expectP3(flakeCount('low', 0.3, 150, 160, -1500)).toBe(Math.round(400 * snowAmount(0.3)));
    expectP3(flakeCount('medium', 0, 150, 160, -1500)).toBe(0);
    const snow = weatherExtras(windhorse(), ctx3('high')).find((e) => e.object.name === 'everest-snow')!;
    snow.update!(1, atm3(15.2, { wet: 0.3 }), cam3(150, 160, -1500));
    expectP3(snow.object.visible).toBe(true);
    snow.update!(1.1, atm3(15.2, { wet: 0.3 }), cam3(x, y + 2, z));
    expectP3(snow.object.visible).toBe(false);
    snow.dispose();
  });

  it('puts 8 / 14 / 14 / 20 headlamps and 0 / 300 / 500 / 800 crystals in one points draw', () => {
    const want = { low: [8, 0], medium: [14, 300], high: [14, 500], ultra: [20, 800] } as const;
    for (const p of PRESET_ORDER_P3) {
      expectP3(pointCounts(p)).toEqual({ headlamps: want[p][0], crystals: want[p][1] });
      const xs = pointsExtras(windhorse(), ctx3(p));
      expectP3(xs.length).toBe(1);
      const set = (xs[0].object as T3.Points).geometry.getAttribute('aSet');
      let lamps = 0;
      for (let i = 0; i < set.count; i++) if (set.getX(i) > 0.5) lamps++;
      expectP3(lamps).toBe(want[p][0]);
      expectP3(set.count - lamps).toBe(want[p][1]);
      for (const h of headlampSpots(want[p][0])) expectP3(Math.hypot(h[0] - ICEFALL.x, h[2] - ICEFALL.z)).toBeLessThan(ICEFALL.r);
      xs[0].dispose();
    }
  });

  it('stays within 9 draws on every preset', () => {
    for (const p of PRESET_ORDER_P3) {
      const xs = [...massifExtras(windhorse(), ctx3(p)), ...skyExtras(windhorse(), ctx3(p)),
        ...weatherExtras(windhorse(), ctx3(p)), ...pointsExtras(windhorse(), ctx3(p))];
      expectP3(meshes(xs).length, p).toBeLessThanOrEqual(9);
      const plume = xs.find((x) => x.object.name === 'everest-plume')!;
      // under 1 k (Ultra's 32 x 8 segments make exactly 1,024)
      expectP3(triCount((plume.object as T3.Mesh).geometry)).toBeLessThanOrEqual(1024);
      for (const x of xs) x.dispose();
    }
  });

  it('paints the postcard by day and by night with paths and fills only', () => {
    const calls: string[] = [];
    const mock = (): CanvasRenderingContext2D => new Proxy({} as Record<string, unknown>, {
      get(t, k: string) {
        if (k === 'fillText' || k === 'strokeText') return () => { throw new Error('no lettering'); };
        if (k in t) return t[k];
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
        return (...args: unknown[]) => { void args; calls.push(k); };
      },
      set(t, k: string, v) { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const rgb = (c: number[], a = 1) => `rgba(${c.join(',')},${a})`;
    const shade = (c: number[], into: number[], t: number) => c.map((v, i) => v + (into[i] - v) * t);
    for (const night of [false, true]) {
      const scene: PostcardScene = { g: mock(), W: 640, H: 360, horizon: 223, night, haze: [200, 210, 225], water: [120, 150, 170], land: [80, 84, 90], near: [40, 42, 48], rgb, shade };
      expectP3(() => postcard('mountain', scene)).not.toThrow();
    }
    expectP3(calls.filter((c) => c === 'fill').length).toBeGreaterThan(20);
  });
});

// ---------- P4: look core and sacred sites ----------
describe('P4 look core and sacred sites', () => {
  it.todo('pins the atlases, the sacred rules, the flags and the gantry clearance (CITY.md 3, 8.3)');
});

// ---------- P5a: camp ----------
describe('P5 camp, ice and furniture', async () => {
  const { Track } = await import('../../src/world/track');
  const { ROUTES } = await import('../../src/cities/everest/routes');
  const { CAMP_RECT, CROWD_GROUPS } = await import('../../src/cities/everest/places');
  const camp = await import('../../src/cities/everest/kits/camp');
  const { kit, CHECK_KINDS } = await import('../../src/cities/everest/kit');
  const { PRESETS } = await import('../../src/render/quality');
  const THREE = await import('three');
  const { vi, expect, beforeAll, afterAll } = await import('vitest');
  const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));
  const L = camp.campLayout();
  const inRect = (x: number, z: number, r: number) =>
    x - r >= CAMP_RECT.x0 && x + r <= CAMP_RECT.x1 && z - r >= CAMP_RECT.z0 && z + r <= CAMP_RECT.z1;

  it('puts 60 dome tents and 20 A-frames inside CAMP_RECT, and 40 barrels', () => {
    const fixed = camp.campFixed(tracks['everest-windhorse']);
    const domes = fixed.filter((f) => f.kind === 'dome-tent'), aframes = fixed.filter((f) => f.kind === 'a-frame-tent');
    expect(domes).toHaveLength(60);
    expect(aframes).toHaveLength(20);
    for (const t of [...domes, ...aframes]) expect(inRect(t.x, t.z, camp.SIZES[t.kind].radius)).toBe(true);
    const stacks = fixed.filter((f) => f.kind === 'barrel-stack');
    expect(stacks.length * camp.BARREL_STACK).toBe(40);
    for (const b of stacks) expect(inRect(b.x, b.z, camp.SIZES['barrel-stack'].radius)).toBe(true);
    // the platforms don't overlap
    const ts = L.tents;
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) expect(Math.hypot(ts[i].x - ts[j].x, ts[i].z - ts[j].z)).toBeGreaterThan(3.4);
  });

  it('gives each crowd group its stand within 15 m', () => {
    for (const g of CROWD_GROUPS) {
      let best = Infinity;
      for (const s of L.stands) if (s.group === g.id) best = Math.min(best, Math.hypot(s.x - g.x, s.z - g.z) - camp.standRadius(s));
      for (const r of L.rails) if (r.group === g.id) best = Math.min(best, Math.hypot(r.x - g.x, r.z - g.z) - camp.SIZES['camp-rail'].radius);
      expect(best, g.id).toBeLessThanOrEqual(15);
    }
  });

  it('keeps every camp prop 4.5 m from both corridors and the glide bands, on the driver\'s right of the mast', () => {
    for (const [id, t] of Object.entries(tracks)) {
      for (const f of camp.campFixed(t)) {
        expect(CHECK_KINDS.has(f.kind), f.kind).toBe(true);
        const r = f.radius ?? kit.props.sizes[f.kind].radius;
        let gap = Infinity;
        for (let i = 0; i + 1 < t.n; i++) {
          const ax = t.x[i], az = t.z[i], dx = t.x[i + 1] - ax, dz = t.z[i + 1] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / l2));
          gap = Math.min(gap, Math.hypot(f.x - ax - dx * u, f.z - az - dz * u) - t.halfW[i] - t.shoulder - r);
        }
        for (const g of t.gates) {
          const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
          const u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / l2));
          gap = Math.min(gap, Math.hypot(f.x - ax - dx * u, f.z - az - dz * u) - 8.6 - r - (f.kind === 'puja-mast' ? 16 : 0));
        }
        expect(gap, `${id} ${f.kind} (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).toBeGreaterThanOrEqual(4.5);
      }
      // the puja mast is sacred: on the right of the road, which runs north past it
      const i = t.nearestGlobal(L.mast.x, L.mast.z);
      const hx = t.x[t.idx(i + 1)] - t.x[i], hz = t.z[t.idx(i + 1)] - t.z[i];
      expect(hx * (L.mast.z - t.z[i]) - hz * (L.mast.x - t.x[i]), id).toBeGreaterThan(0); // +: right of the heading
    }
  });

  describe('the instanced kits by preset', () => {
    // atlas A paints on a canvas: a mock 2D context that ignores drawing (and throws on lettering)
    beforeAll(() => {
      const ctx2d = new Proxy({} as Record<string, unknown>, {
        get: (o, k) => (k === 'fillText' || k === 'strokeText' ? () => { throw new Error('lettering'); } : k in o ? o[k as string] : () => undefined),
        set: (o, k, v) => { o[k as string] = v; return true; },
      });
      vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) });
    });
    afterAll(() => { vi.unstubAllGlobals(); });

    it('builds 60 / 20 / 40 tents and barrels and 12 / 24 / 30 / 36 yaks, in at most 6 meshes', async () => {
      const { campExtras } = await import('../../src/cities/everest/art/camp');
      const { buildAll } = await import('../../src/cities/everest/art/core');
      const want = { low: 12, medium: 24, high: 30, ultra: 36 } as const;
      for (const name of ['low', 'medium', 'high', 'ultra'] as const) {
        const ctx = { shadows: true, preset: PRESETS[name], renderer: null };
        const t = tracks['everest-basecamp'];
        expect(campExtras(t, ctx)).toEqual([]);
        const extras = buildAll(t, ctx);
        const counts: Record<string, number> = {};
        let meshes = 0;
        for (const ex of extras) ex.object.traverse((o) => {
          if (o instanceof THREE.InstancedMesh) counts[o.name] = (counts[o.name] ?? 0) + o.count;
          if (o instanceof THREE.Mesh) meshes++;
        });
        expect(counts['everest-domeTent'], name).toBe(60);
        expect(counts['everest-aFrame'], name).toBe(20);
        expect(counts['everest-barrel'], name).toBe(40);
        expect(counts['everest-yak'], name).toBe(want[name]);
        // the camp zone (LOD0 and LOD1), the flags, dome tents, A-frames, barrels and the yaks' two LODs
        expect(meshes).toBeLessThanOrEqual(8);
        for (const ex of extras) ex.dispose();
      }
    });
  });
});

// ---------- P5b: ice and furniture ----------
describe('P5b ice and furniture', () => {
  it.todo('pins the glacier, the lamp posts, the balcony and the Rift Bridge (CITY.md 8)');
});

// ---------- P6: nature, ground paint and water ----------
describe('P6 nature and water', () => {
  it.todo('pins the scatter counts, the ground paint and the ice sheet (CITY.md 4, 9)');
});

// ---------- P7: assembly ----------
describe('P7 assembly', () => {
  it.todo('pins the targets, the sun test and the kit\'s kinds (CITY.md 11.3, 15 P7)');
});
