// The 3D world for one route: sky and sun, the sea, terrain, the road and its gates,
// fog, and the time-of-day atmosphere that drives all of them.

import * as THREE from 'three';
import { Sky } from '../render/sky';
import { Water } from '../render/water';
import { createAtmosphere, evaluate, type Atmosphere, type SkySweep, type WeatherKey } from '../render/tod';
import { buildTerrain, createTerrainMaterial, worldUniforms, type TerrainBuild } from '../world/terrainMesh';
import { buildRoad, type RoadBuild } from '../world/roadMesh';
import type { Track } from '../world/track';
import type { QualityPreset } from '../render/quality';
import { smoothstep } from '../core/math';

export class World {
  scene = new THREE.Scene();
  sky: Sky;
  water: Water;
  terrain: TerrainBuild;
  road: RoadBuild;
  atm: Atmosphere = createAtmosphere();
  fog: THREE.FogExp2;
  private terrainMaterial: THREE.MeshStandardMaterial;

  constructor(private renderer: THREE.WebGLRenderer, public track: Track, preset: QualityPreset) {
    const scene = this.scene;
    this.fog = new THREE.FogExp2(0x9fb0c0, 0.0008);
    scene.fog = this.fog;
    this.sky = new Sky(renderer, scene, preset.envSize);
    this.applyPreset(preset);
    this.water = new Water();
    scene.add(this.water.mesh);
    this.terrainMaterial = createTerrainMaterial();
    this.terrain = buildTerrain(track, this.terrainMaterial, preset.terrainDetail);
    scene.add(this.terrain.group);
    this.road = buildRoad(track);
    scene.add(this.road.group);
  }

  applyPreset(p: QualityPreset) {
    this.sky.bakeInterval = p.envInterval;
    this.sky.setShadowExtent(p.shadowExtent, Math.max(512, p.shadowMap));
    this.sky.sun.castShadow = p.shadowMap > 0;
  }

  /** Set the sky from an hour and weather. */
  setTime(hour: number, weather: WeatherKey, sweep?: SkySweep) {
    evaluate(this.atm, hour, weather, sweep?.sunYaw ?? 0, sweep?.baseCloud ?? 0.3);
  }

  /** Per frame, after the atmosphere is set. */
  update(time: number, camera: THREE.Camera, focus: THREE.Vector3, forceBake = false) {
    const a = this.atm;
    this.sky.update(a, time, camera, focus, forceBake);
    this.water.update(camera);
    this.fog.color.copy(a.fogColor);
    this.fog.density = a.fogDensity;
    worldUniforms.uTime.value = time;
    worldUniforms.uWet.value = a.wetness;
    worldUniforms.uLights.value = a.lights;
    const t = this.track;
    for (let gi = 0; gi < this.road.gateUniforms.length; gi++) {
      const u = this.road.gateUniforms[gi];
      const raise = t.kickRaise[gi] ?? 0;
      u.uRaise.value = raise;
      u.uOpen.value = smoothstep(0.25, 0.9, raise);
    }
  }

  dispose() {
    this.terrain.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.terrainMaterial.dispose();
    this.road.dispose();
    this.sky.dispose();
    this.water.mesh.geometry.dispose();
    this.water.material.dispose();
    this.scene.clear();
  }
}
