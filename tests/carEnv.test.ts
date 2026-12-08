import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { carEnvIntensity, paintEnv, updateCarEnv, DAY_ENV, NIGHT_ENV, NIGHT_FLOOR, PAINT_OWN } from '../src/render/carEnv';

describe('car reflections by time of day', () => {
  it('leaves the day as it was: the paint shows the scene strength', () => {
    for (const env of [0.8, 0.85, 0.9, 1.2]) expect(carEnvIntensity(PAINT_OWN, env)).toBeCloseTo(env, 10);
    // other materials keep their strength next to the paint's
    expect(carEnvIntensity(0.6, 0.9)).toBeCloseTo(0.9 * 0.6 / PAINT_OWN, 10);
  });

  it('holds the night floor', () => {
    for (const env of [0, 0.2, 0.35]) expect(paintEnv(env)).toBeCloseTo(NIGHT_FLOOR, 10);
    expect(NIGHT_FLOOR).toBeGreaterThan(NIGHT_ENV);
  });

  it('only rises as the sky darkens from day to night, with no jumps', () => {
    let last = paintEnv(DAY_ENV);
    for (let env = DAY_ENV; env >= -1e-9; env -= 0.005) {
      const v = paintEnv(env);
      expect(v).toBeGreaterThanOrEqual(last - 1e-12);
      expect(Math.abs(v - last)).toBeLessThan(0.02);
      last = v;
    }
    // and never drops below the scene strength
    for (let env = 0; env <= 1.2; env += 0.01) expect(paintEnv(env)).toBeGreaterThanOrEqual(env - 1e-12);
  });

  it('sets the scene texture and own strength, and the scene strength in the garage', () => {
    const scene = new THREE.Scene();
    scene.environment = new THREE.Texture();
    scene.environmentIntensity = 0.35;
    const paint = new THREE.MeshPhysicalMaterial({ envMapIntensity: PAINT_OWN });
    const carbon = new THREE.MeshStandardMaterial({ envMapIntensity: 0.6 });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BufferGeometry(), [paint, carbon]), new THREE.Mesh(new THREE.BufferGeometry(), paint));
    updateCarEnv(root, scene);
    expect(paint.envMap).toBe(scene.environment);
    expect(paint.envMapIntensity).toBeCloseTo(NIGHT_FLOOR, 10);
    expect(carbon.envMapIntensity).toBeCloseTo(NIGHT_FLOOR * 0.6 / PAINT_OWN, 10);
    updateCarEnv(root, scene, true);
    expect(paint.envMapIntensity).toBe(0.35);
    expect(carbon.envMapIntensity).toBe(0.35);
    scene.environmentIntensity = 0.9;
    updateCarEnv(root, scene);
    expect(paint.envMapIntensity).toBeCloseTo(0.9, 10);
    expect(paint.userData.ownEnv).toBe(PAINT_OWN);
  });
});
