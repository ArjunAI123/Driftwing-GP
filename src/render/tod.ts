// Time of day and weather: the "Chasing the Sun" hook.
// Each event sweeps between two times (and optionally a storm) as the race progresses.

import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';

export interface Atmosphere {
  hour: number;
  sunDir: THREE.Vector3;
  moonDir: THREE.Vector3;
  zenith: THREE.Color;
  horizon: THREE.Color;
  ground: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  envIntensity: number;
  fogColor: THREE.Color;
  fogDensity: number;
  exposure: number;
  cloudLit: THREE.Color;
  cloudShade: THREE.Color;
  cloudCover: number;
  stars: number;
  lights: number; // 0..1 streetlights / headlights / emissive windows
  bloom: number;
  grade: { tint: THREE.Color; saturation: number; contrast: number; lift: number };
  wetness: number; // road wetness 0..1
  rain: number; // rain intensity 0..1
  visibility: number; // 0..1 (1 = clear)
  grip: number; // surface grip multiplier from wetness
  glow: number; // sun glow strength
}

interface Key {
  h: number;
  zenith: string; horizon: string; ground: string; sun: string;
  sunI: number; env: number; fog: string; fogD: number; exp: number;
  cloudLit: string; cloudShade: string; stars: number; lights: number; bloom: number;
  tint: string; sat: number; con: number; lift: number; glow: number;
}

// Art-directed palette keys (hour of day). Colours are sRGB hex, converted to linear.
const KEYS: Key[] = [
  { h: 0, zenith: '#03050f', horizon: '#141a3a', ground: '#05060b', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#0d1230', fogD: 0.0011, exp: 1.25, cloudLit: '#2b3466', cloudShade: '#0a0d1e', stars: 1, lights: 1, bloom: 1.1, tint: '#9fb0ff', sat: 1.05, con: 1.05, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060a1f', horizon: '#232a55', ground: '#07080f', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#1a2046', fogD: 0.0011, exp: 1.2, cloudLit: '#3a3f78', cloudShade: '#0d1024', stars: 0.9, lights: 1, bloom: 1.05, tint: '#a8b4ff', sat: 1.0, con: 1.05, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#2a3170', horizon: '#e48a8f', ground: '#1a1420', sun: '#ff9a7a', sunI: 0.9, env: 0.55, fog: '#a4729a', fogD: 0.0012, exp: 1.15, cloudLit: '#ffb3a0', cloudShade: '#4a3b6e', stars: 0.25, lights: 0.7, bloom: 0.95, tint: '#ffc3c8', sat: 1.08, con: 1.04, lift: 0.015, glow: 1.0 },
  { h: 6.4, zenith: '#4a68b5', horizon: '#ffc79a', ground: '#2b2420', sun: '#ffc08a', sunI: 2.4, env: 0.8, fog: '#e8b9a0', fogD: 0.0009, exp: 1.05, cloudLit: '#ffe0c0', cloudShade: '#7a6c9a', stars: 0, lights: 0.25, bloom: 0.8, tint: '#ffe0cc', sat: 1.08, con: 1.03, lift: 0.01, glow: 1.0 },
  { h: 8.5, zenith: '#3f7fd0', horizon: '#cfe3f2', ground: '#3a3a36', sun: '#fff1d8', sunI: 3.6, env: 1.0, fog: '#c4d8e8', fogD: 0.0006, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#9aa8c0', stars: 0, lights: 0, bloom: 0.6, tint: '#ffffff', sat: 1.06, con: 1.05, lift: 0.0, glow: 0.5 },
  { h: 12.5, zenith: '#2f74cc', horizon: '#d7e8f5', ground: '#3d3d3a', sun: '#fffaf0', sunI: 4.0, env: 1.05, fog: '#cadeee', fogD: 0.0005, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#a3b2c8', stars: 0, lights: 0, bloom: 0.55, tint: '#ffffff', sat: 1.05, con: 1.06, lift: 0.0, glow: 0.4 },
  { h: 16.2, zenith: '#3a6fc0', horizon: '#f0d9b8', ground: '#3d3830', sun: '#ffe2b0', sunI: 3.6, env: 1.0, fog: '#e2d3bd', fogD: 0.0006, exp: 1.0, cloudLit: '#fff2dc', cloudShade: '#a49ab0', stars: 0, lights: 0, bloom: 0.65, tint: '#fff3e2', sat: 1.08, con: 1.05, lift: 0.0, glow: 0.7 },
  { h: 17.9, zenith: '#34509a', horizon: '#ffb35c', ground: '#2e241c', sun: '#ffb060', sunI: 3.2, env: 0.9, fog: '#f0a868', fogD: 0.0008, exp: 1.02, cloudLit: '#ffc890', cloudShade: '#8a6a8a', stars: 0, lights: 0.1, bloom: 0.95, tint: '#ffd6a8', sat: 1.12, con: 1.06, lift: 0.0, glow: 1.3 },
  { h: 18.9, zenith: '#2b3a7a', horizon: '#ff7a59', ground: '#22181a', sun: '#ff7c45', sunI: 2.0, env: 0.7, fog: '#d77060', fogD: 0.001, exp: 1.08, cloudLit: '#ff9a6a', cloudShade: '#5a3a64', stars: 0.05, lights: 0.45, bloom: 1.1, tint: '#ffbca0', sat: 1.14, con: 1.06, lift: 0.01, glow: 1.5 },
  { h: 19.6, zenith: '#1f2558', horizon: '#c2477d', ground: '#140f18', sun: '#ff5a50', sunI: 0.7, env: 0.5, fog: '#6c3a6a', fogD: 0.0011, exp: 1.18, cloudLit: '#d06090', cloudShade: '#2e2148', stars: 0.35, lights: 0.85, bloom: 1.15, tint: '#e0a8d8', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.0 },
  { h: 20.6, zenith: '#080b22', horizon: '#2a2a5e', ground: '#06070d', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#171c42', fogD: 0.0011, exp: 1.25, cloudLit: '#373f7a', cloudShade: '#0b0e22', stars: 0.9, lights: 1, bloom: 1.1, tint: '#a8b4ff', sat: 1.05, con: 1.05, lift: 0.01, glow: 0.2 },
  { h: 24, zenith: '#03050f', horizon: '#141a3a', ground: '#05060b', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#0d1230', fogD: 0.0011, exp: 1.25, cloudLit: '#2b3466', cloudShade: '#0a0d1e', stars: 1, lights: 1, bloom: 1.1, tint: '#9fb0ff', sat: 1.05, con: 1.05, lift: 0.01, glow: 0.2 },
];

const lin = (hex: string) => new THREE.Color(hex);
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
const STORM = { zenith: lin('#3a4350'), horizon: lin('#6d7880'), fog: lin('#5a6670'), cloud: lin('#8a949c'), cloudShade: lin('#2a3038'), tint: lin('#cfdce6') };

export interface WeatherKey { t: number; wet: number; rain: number; cloud: number; fog: number }

export interface SkySweep {
  from: number; // start hour
  to: number; // end hour (may exceed 24)
  weather?: WeatherKey[];
  /** rotate the sun around the world so it sits where the route looks best (radians) */
  sunYaw?: number;
  baseCloud?: number;
}

function sampleWeather(keys: WeatherKey[] | undefined, t: number): WeatherKey {
  if (!keys || keys.length === 0) return { t, wet: 0, rain: 0, cloud: 0, fog: 0 };
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) {
      const f = smoothstep(a.t, b.t, t);
      return { t, wet: lerp(a.wet, b.wet, f), rain: lerp(a.rain, b.rain, f), cloud: lerp(a.cloud, b.cloud, f), fog: lerp(a.fog, b.fog, f) };
    }
  }
  return keys[keys.length - 1];
}

export function createAtmosphere(): Atmosphere {
  return {
    hour: 18, sunDir: new THREE.Vector3(0, 1, 0), moonDir: new THREE.Vector3(0, 1, 0),
    zenith: new THREE.Color(), horizon: new THREE.Color(), ground: new THREE.Color(), sunColor: new THREE.Color(),
    sunIntensity: 1, envIntensity: 1, fogColor: new THREE.Color(), fogDensity: 0.001, exposure: 1,
    cloudLit: new THREE.Color(), cloudShade: new THREE.Color(), cloudCover: 0.3, stars: 0, lights: 0, bloom: 1,
    grade: { tint: new THREE.Color(1, 1, 1), saturation: 1, contrast: 1, lift: 0 },
    wetness: 0, rain: 0, visibility: 1, grip: 1, glow: 1,
  };
}

/** Fill `out` with the atmosphere at a given hour plus weather. */
export function evaluate(out: Atmosphere, hourIn: number, w: WeatherKey, sunYaw = 0, baseCloud = 0.3) {
  const hour = ((hourIn % 24) + 24) % 24;
  out.hour = hour;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const f = smoothstep(0, 1, clamp((hour - a.h) / (b.h - a.h), 0, 1));
  const mix = (ka: string, kb: string, o: THREE.Color) => o.copy(tmpA.set(ka)).lerp(tmpB.set(kb), f);
  mix(a.zenith, b.zenith, out.zenith);
  mix(a.horizon, b.horizon, out.horizon);
  mix(a.ground, b.ground, out.ground);
  mix(a.sun, b.sun, out.sunColor);
  mix(a.fog, b.fog, out.fogColor);
  mix(a.cloudLit, b.cloudLit, out.cloudLit);
  mix(a.cloudShade, b.cloudShade, out.cloudShade);
  mix(a.tint, b.tint, out.grade.tint);
  const L = (x: number, y: number) => lerp(x, y, f);
  out.sunIntensity = L(a.sunI, b.sunI);
  out.envIntensity = L(a.env, b.env);
  out.fogDensity = L(a.fogD, b.fogD);
  out.exposure = L(a.exp, b.exp);
  out.stars = L(a.stars, b.stars);
  out.lights = L(a.lights, b.lights);
  out.bloom = L(a.bloom, b.bloom);
  out.grade.saturation = L(a.sat, b.sat);
  out.grade.contrast = L(a.con, b.con);
  out.grade.lift = L(a.lift, b.lift);
  out.glow = L(a.glow, b.glow);

  // sun path: rises in the east (+x), sets in the west, arcs over the sea (south, +z)
  const dayT = (hour - 6.2) / 12.9; // 0 at sunrise, 1 at sunset
  const elev = Math.sin(dayT * Math.PI) * 0.95; // radians-ish max ~ 54°
  const az = Math.PI * 0.5 - dayT * Math.PI + sunYaw; // east -> south -> west
  const ce = Math.cos(elev);
  out.sunDir.set(Math.cos(az) * ce, Math.sin(elev), Math.sin(az) * ce).normalize();
  // moon opposite-ish, always a bit up at night
  const mt = (hour + 12 - 6.2) / 12.9;
  const melev = Math.max(0.35, Math.sin(clamp(mt, 0, 1) * Math.PI) * 0.9);
  const maz = Math.PI * 0.5 - clamp(mt, 0, 1) * Math.PI + sunYaw + 0.4;
  out.moonDir.set(Math.cos(maz) * Math.cos(melev), Math.sin(melev), Math.sin(maz) * Math.cos(melev)).normalize();

  // weather blend
  const storm = clamp(w.cloud, 0, 1);
  out.cloudCover = clamp(baseCloud + storm * (1 - baseCloud), 0, 1);
  const dayness = clamp(out.sunIntensity / 3.5, 0, 1);
  if (storm > 0) {
    const k = storm * (0.35 + 0.55 * dayness);
    out.zenith.lerp(tmpA.copy(STORM.zenith).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.horizon.lerp(tmpA.copy(STORM.horizon).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.fogColor.lerp(tmpA.copy(STORM.fog).multiplyScalar(0.25 + 0.75 * dayness), k);
    out.cloudLit.lerp(tmpA.copy(STORM.cloud).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.cloudShade.lerp(tmpA.copy(STORM.cloudShade).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.grade.tint.lerp(STORM.tint, k * 0.7);
    out.sunIntensity *= 1 - 0.8 * storm;
    out.envIntensity *= 1 - 0.25 * storm;
    out.grade.saturation *= 1 - 0.25 * storm;
    out.glow *= 1 - storm;
    out.lights = Math.max(out.lights, storm * 0.6);
  }
  out.fogDensity *= 1 + w.fog * 2.5 + w.rain * 1.6;
  out.wetness = clamp(w.wet, 0, 1);
  out.rain = clamp(w.rain, 0, 1);
  out.visibility = clamp(1 - out.fogDensity / 0.004, 0.2, 1);
  out.grip = lerp(1, 0.72, out.wetness);
  return out;
}

export function sweepHour(s: SkySweep, progress: number) {
  return lerp(s.from, s.to, clamp(progress, 0, 1));
}

export function sweepWeather(s: SkySweep, progress: number) {
  return sampleWeather(s.weather, clamp(progress, 0, 1));
}

export function hourLabel(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}
