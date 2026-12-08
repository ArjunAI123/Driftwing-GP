// The one atlas material (CITY.md §6.1, LANDMARKS §2.2): a MeshStandardMaterial patched in
// onBeforeCompile. Geometry carries uv in metres and the cell index; the vertex shader looks the cell up
// in uCell[72] (atlas rect) and uRM[72] (tile size in metres, roughness, metalness) and the fragment
// shader repeats the tile with fract() and samples it with textureGrad on the unwrapped uv (no mip seams).
// Tint = vertex colour (x instance colour on InstancedMesh) where the colour atlas's alpha is 1.
// At night: windows (mask R) glow where a per-window hash falls under litShare, x lights; floodlit
// stone (mask B) takes its instance's flood row (a 256 x 2 float DataTexture: colour x strength, then
// y0, y1 and the falloff at y1), x lights.
// Variants: 'packed' (the ArchBatch: Uint8 pair aCellFlood), 'float' (a module's own movers: toGeometry's
// float aCell, no flood) and 'skyline' (packed, with ATMOSPHERE §5.4's haze instead of the engine fog,
// and nothing drawn nearer than uSkyNear).

import * as THREE from 'three';
import type { Atlas } from './atlas';
import { MAX_CELLS } from './cells';
import type { VeniceUniforms } from '../contract';

export type Variant = 'packed' | 'float' | 'skyline';
export const FLOOD_ROWS = 256;

/** The flood rows: row 0 of each column is colour x strength (rgb, a = strength), row 1 y0, y1, falloff. */
export function makeFloodTexture(): THREE.DataTexture {
  const data = new Float32Array(FLOOD_ROWS * 2 * 4);
  for (let i = 0; i < FLOOD_ROWS; i++) data.set([0, 1, 1, 0], (FLOOD_ROWS + i) * 4);
  const t = new THREE.DataTexture(data, FLOOD_ROWS, 2, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  t.name = 'venice-flood';
  return t;
}

const VERT_PARS = /* glsl */ `
uniform vec4 uCell[${MAX_CELLS}];
uniform vec4 uRM[${MAX_CELLS}];
uniform sampler2D uFlood;
#ifdef VENICE_FLOAT_CELL
  attribute float aCell;
#else
  attribute vec2 aCellFlood;
#endif
flat varying vec4 vVRect;
flat varying vec4 vVTRM;
flat varying vec4 vVFloodC;
flat varying vec3 vVFloodY;
varying vec2 vVUv;
varying vec3 vVWorld;
`;

const VERT_MAIN = /* glsl */ `
#ifdef VENICE_FLOAT_CELL
  int vCi = int(aCell + 0.5);
  int vFr = 0;
#else
  int vCi = int(aCellFlood.x + 0.5);
  int vFr = int(aCellFlood.y + 0.5);
#endif
  vVRect = uCell[vCi];
  vVTRM = uRM[vCi];
  vVUv = uv;
  vVFloodC = vec4(0.0);
  vVFloodY = vec3(0.0, 1.0, 1.0);
  if (vFr > 0) {
    vVFloodC = texelFetch(uFlood, ivec2(vFr, 0), 0);
    vVFloodY = texelFetch(uFlood, ivec2(vFr, 1), 0).xyz;
  }
`;

const VERT_WORLD = /* glsl */ `
#ifdef USE_INSTANCING
  vVWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
  vVWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
`;

const FRAG_PARS = /* glsl */ `
uniform sampler2D uAtlas;
uniform sampler2D uMask;
uniform float uLights;
uniform float uLitShare;
uniform float uFogShare;
uniform float uSkyNear;
flat varying vec4 vVRect;
flat varying vec4 vVTRM;
flat varying vec4 vVFloodC;
flat varying vec3 vVFloodY;
varying vec2 vVUv;
varying vec3 vVWorld;
float vHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

const FRAG_MAP = /* glsl */ `
#ifdef VENICE_SKYLINE
  if (length(vVWorld.xz - cameraPosition.xz) < uSkyNear) discard;
#endif
  float vIsTile = step(0.0001, vVTRM.x);
  float vIsPic = step(vVTRM.x, -0.5);
  vec2 vT = vVUv / max(vVTRM.xy, vec2(0.001));
  vec2 vDx = mix(mix(vec2(0.0), dFdx(vVUv), vIsPic), dFdx(vT), vIsTile) * vVRect.zw;
  vec2 vDy = mix(mix(vec2(0.0), dFdy(vVUv), vIsPic), dFdy(vT), vIsTile) * vVRect.zw;
  vec2 vF = mix(mix(vec2(0.5), clamp(vVUv, 0.0, 1.0), vIsPic), fract(vT), vIsTile);
  vec2 vAUv = vVRect.xy + vF * vVRect.zw;
  vec4 vAt = textureGrad(uAtlas, vAUv, vDx, vDy);
  vec4 vMk = textureGrad(uMask, vAUv, vDx, vDy);
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
  diffuseColor.rgb *= mix(vAt.rgb, vAt.rgb * vColor.rgb, vAt.a);
#else
  diffuseColor.rgb *= vAt.rgb;
#endif
`;

const FRAG_EMISSIVE = /* glsl */ `
  {
    vec2 vTile = floor(vT) * vIsTile;
    float vSeed = vHash(vTile + floor(vVWorld.xz / 31.0) * 1.7 + vMk.r * 13.0);
    float vOn = step(0.05, vMk.r) * step(vSeed, uLitShare);
    float vPick = vHash(vTile.yx + floor(vVWorld.zx / 31.0) + vMk.r * 7.0 + 3.1);
    vec3 vWin = vPick < 0.6 ? vec3(1.0, 0.624, 0.254) : vPick < 0.82 ? vec3(1.0, 0.761, 0.434) * 1.27 : vPick < 0.94 ? vec3(1.0, 0.434, 0.162) : vec3(0.479, 0.578, 1.0);
    totalEmissiveRadiance += vWin * 1.1 * vOn * uLights;
    float vFt = clamp((vVWorld.y - vVFloodY.x) / max(vVFloodY.y - vVFloodY.x, 0.01), 0.0, 1.0);
    totalEmissiveRadiance += diffuseColor.rgb * vVFloodC.rgb * vVFloodC.a * vMk.b * uLights * mix(1.0, vVFloodY.z, vFt);
  }
`;

const SKY_FOG = /* glsl */ `
    float vBase = fogDensity * uFogShare;
    float vMist = max(fogDensity - vBase, 0.0);
    float vK = mix(0.3, 1.25, exp(-max(vFogWorldY - 2.0, 0.0) * 0.012));
    float fogFactor = 1.0 - exp(-vFogDepth * vFogDepth * ((0.5 * vBase) * (0.5 * vBase) * vK + vMist * vMist * exp(-max(vFogWorldY - 2.0, 0.0) / 14.0)));
`;

/** The engine's fog chunk with the fog factor swapped for the skyline's (the engine installs its own
 *  fog chunk at start; without it, three's plain chunk is patched the same way). */
function skylineFogChunk(): string {
  const src = THREE.ShaderChunk.fog_fragment;
  const re = /float fogFactor = 1\.0 - exp\([^;]*;/;
  if (re.test(src)) return src.replace(re, SKY_FOG);
  return src.replace(/float fogFactor[^;]*;/, SKY_FOG);
}

export interface AtlasMaterialOpts {
  atlas: Atlas;
  flood: THREE.DataTexture;
  uniforms: VeniceUniforms;
  variant: Variant;
  /** skyline only: nothing nearer than this (m, in plan) is drawn */
  skyNear?: { value: number };
}

export function makeAtlasMaterial(o: AtlasMaterialOpts): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.name = `venice-atlas-${o.variant}`;
  m.defines = {
    ...(o.variant === 'float' ? { VENICE_FLOAT_CELL: '' } : {}),
    ...(o.variant === 'skyline' ? { VENICE_SKYLINE: '' } : {}),
  };
  const skyNear = o.skyNear ?? { value: 0 };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uCell: { value: o.atlas.rects },
      uRM: { value: o.atlas.rm },
      uFlood: { value: o.flood },
      uAtlas: { value: o.atlas.colour },
      uMask: { value: o.atlas.mask },
      uLights: o.uniforms.lights,
      uLitShare: o.uniforms.litShare,
      uFogShare: o.uniforms.fogShare,
      uSkyNear: skyNear,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_WORLD}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <map_fragment>', FRAG_MAP)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vVTRM.z, 0.12, vMk.g);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vVTRM.w;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAG_EMISSIVE}`);
    if (o.variant === 'skyline') sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', skylineFogChunk());
  };
  m.customProgramCacheKey = () => `venice-atlas-${o.variant}`;
  return m;
}
