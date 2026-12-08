// Reflections on the cars. three.js gives a standard material with no map of its own the
// scene's reflection strength (scene.environmentIntensity), whatever the material asks for.
// That strength falls to 0.35 at night, and car paint lives on its reflections, so the cars
// went almost black. Here each car material gets the scene's own reflection texture as its map
// (the same texture, so no shader changes) and a strength of its own, scaled by the time of day.

import * as THREE from 'three';

/** The paint's own strength: in the day the paint shows the scene's strength, as before. */
export const PAINT_OWN = 1.35;
/** At and above this scene strength (from mid-morning to late afternoon) nothing changes. */
export const DAY_ENV = 0.8;
/** At and below this scene strength (night) the paint holds NIGHT_FLOOR. */
export const NIGHT_ENV = 0.35;
/** The paint's reflection strength at night, enough for the body to read against the road. */
export const NIGHT_FLOOR = 1.2;

/** The paint's strength for a scene strength: the scene's own in the day; below DAY_ENV it
 *  rises smoothly as the sky darkens, to NIGHT_FLOOR at night. The night sky in the reflections
 *  is dark blue, so even 1.2 shows the body's shape without making it glow. */
export function paintEnv(env: number) {
  if (env >= DAY_ENV) return env;
  const t = THREE.MathUtils.smoothstep(env, NIGHT_ENV, DAY_ENV);
  return NIGHT_FLOOR + (DAY_ENV - NIGHT_FLOOR) * t;
}

/** A material's strength: its own strength next to the paint's, times the paint's strength. */
export function carEnvIntensity(own: number, env: number) {
  return (own / PAINT_OWN) * paintEnv(env);
}

type EnvMaterial = THREE.MeshStandardMaterial & { userData: { ownEnv?: number } };
interface CarEnvState { materials: EnvMaterial[]; env: number; garage: boolean; map: THREE.Texture | null }
const states = new WeakMap<THREE.Object3D, CarEnvState>();

function collect(root: THREE.Object3D): CarEnvState {
  const materials: EnvMaterial[] = [];
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      const s = mat as EnvMaterial;
      if (!s.isMeshStandardMaterial || materials.includes(s)) continue;
      // a map of its own (none on the cars today) is left as it is
      if (s.envMap && s.userData.ownEnv === undefined) continue;
      if (s.userData.ownEnv === undefined) s.userData.ownEnv = s.envMapIntensity;
      materials.push(s);
    }
  });
  return { materials, env: NaN, garage: false, map: null };
}

/** Call each frame for each car in the race scene, after the sky has set the scene's
 *  reflections. In the garage (garage = true) every material keeps the scene's strength,
 *  as it always had. Allocates nothing after the first call for a car. */
export function updateCarEnv(root: THREE.Object3D, scene: THREE.Scene, garage = false) {
  const map = scene.environment;
  if (!map) return;
  let st = states.get(root);
  if (!st) states.set(root, (st = collect(root)));
  const env = scene.environmentIntensity;
  if (st.env === env && st.garage === garage && st.map === map) return;
  st.env = env;
  st.garage = garage;
  st.map = map;
  for (const m of st.materials) {
    m.envMap = map;
    m.envMapIntensity = garage ? env : carEnvIntensity(m.userData.ownEnv!, env);
  }
}
