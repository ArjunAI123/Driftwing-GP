// The look core's entry: the BuildCtx every module gets, and the batch extra the pieces end up in.

import * as THREE from 'three';
import type { Track } from '../../../../world/track';
import type { CityExtra, ExtrasContext } from '../../../artTypes';
import type { BandLike } from '../../../../game/tvCams';
import type { ArchPiece, BuildCtx, Preset, VeniceUniforms } from '../contract';
import { Kit } from './kit';

export interface Core {
  ctx: BuildCtx;
  /** finalize the batches; call once, after every module has built */
  finish(): CityExtra;
}

export function makeUniforms(): VeniceUniforms {
  return { uTime: { value: 0 }, lights: { value: 0 }, litShare: { value: 0 }, wind: { value: 0 }, wet: { value: 0 }, fogShare: { value: 0 } };
}

export function createCore(track: Track, x: ExtrasContext): Core {
  const preset = x.preset.name as Preset;
  const uniforms = makeUniforms();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true });
  const pieces: ArchPiece[] = [];
  const skyline: ArchPiece[] = [];
  const bands: BandLike[] = [];
  const ctx: BuildCtx = {
    track, preset, shadows: x.shadows,
    // null in tests (ExtrasContext allows it); nothing draws there
    renderer: x.renderer as THREE.WebGLRenderer,
    kit: () => new Kit(),
    addPiece: (p) => { pieces.push(p); },
    addSkyline: (p) => { skyline.push(p); },
    addBands: (b) => { bands.push(...b); },
    material,
    uniforms,
  };
  return {
    ctx,
    finish() {
      const group = new THREE.Group();
      group.name = 'venice-arch';
      return { object: group, bands, dispose: () => material.dispose() };
    },
  };
}
