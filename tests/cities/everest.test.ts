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
describe('P5 camp, ice and furniture', () => {
  it.todo('pins base camp: tents, barrels, yaks and the crowd stands (CITY.md 8)');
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
