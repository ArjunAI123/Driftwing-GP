// Global shader tweaks applied to every built-in material:
// height fog (valleys and the sea get misty, ridges stay clear).

import * as THREE from 'three';

let installed = false;

export function installShaderChunks() {
  if (installed) return;
  installed = true;
  THREE.ShaderChunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying float vFogWorldY;
#endif`;
  THREE.ShaderChunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogWorldY = (inverse(viewMatrix) * mvPosition).y;
#endif`;
  THREE.ShaderChunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying float vFogWorldY;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
  THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float dwHeight = exp(-max(vFogWorldY - 2.0, 0.0) * 0.012);
    float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth * mix(0.3, 1.25, dwHeight));
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;
}

/** GLSL helpers shared by the terrain, road and water shaders. */
export const worldNormalGLSL = /* glsl */ `
vec3 dwPerturb(vec3 nView, vec2 d, float strength) {
  vec3 t = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  t = normalize(t - nView * dot(nView, t));
  vec3 b = cross(nView, t);
  return normalize(nView + (t * d.x - b * d.y) * strength);
}`;
