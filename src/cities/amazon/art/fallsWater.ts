// Sumaúma Falls' water (P7, CITY.md 6.3; ATMOSPHERE §4.3; the strips ported from lm/arch.ts's
// fallsCurtain). Two draws:
// - the curtains: three chutes and four threads that bow out and widen as they fall, a darker copy
//   0.6 m behind, and the curved lip where the plateau river bends over; streaks scroll at the
//   water's own free-fall speed (1.5 m/s at the lip, about 30 m/s at the foot);
// - the spray: the foot cloud and the updraft veil, soft billboards animated in the shader, lit
//   brighter towards the sun, with the rainbow computed per pixel (only where the sun is behind
//   the camera, at 40.6–42.3° from the antisolar point, and a faint secondary bow).
// update() writes uniforms only.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { FALLS } from '../places';
import { amazonHeight } from '../terrain';
import { CORNERS, fogUniforms, paintedTexture, presetOf, quadBuffer, rng } from './fx';

const G = 9.81;
const V0 = 1.5; // m/s over the lip

/** Seconds of free fall to drop `d` metres from the lip. */
export const fallTime = (d: number) => (Math.sqrt(2 * G * d + V0 * V0) - V0) / G;

/** The chutes and threads (centre x from the curtain's middle, width at the lip): LANDMARKS §4. */
export const CHUTES: [number, number][] = [[-12, 11], [1, 8.5], [12, 6.5], [-19, 1.6], [-4.5, 1.2], [6.5, 2.2], [18, 1.4]];
const ROWS = 12;

/** The curtain's local frame: the lip runs along x at local z 0; +z faces the gorge (south). */
export const CURTAIN_AT = { x: (FALLS.x0 + FALLS.x1) / 2, z: FALLS.z };

/** How far south of the lip's line (m) the land at (x, y) is: the face under the lip is not sheer
 *  in the terrain (about 65° from 44 m to the pool), so the water clears it by `gap`. */
export function faceOut(x: number, y: number, gap: number) {
  let z = FALLS.z - 3;
  while (z < FALLS.z + 40 && amazonHeight(x, z) > y - 0.3) z += 0.25;
  return z - FALLS.z + gap;
}

/** Where the curtain meets the pool (the spray's foot): the face's foot under the middle chute. */
export const sprayFoot = () => ({ x: FALLS.spray.x, y: FALLS.spray.y, z: Math.max(FALLS.spray.z, FALLS.z + faceOut(FALLS.spray.x, 0.5, 4)) });

/** The curtains' geometry, in world space: front strips, the back copy, the lip. */
export function curtainGeometry() {
  const pos: number[] = [], uv: number[] = [], info: number[] = [], idx: number[] = [];
  const top = FALLS.top, drop = FALLS.top - FALLS.foot;
  const strip = (cx: number, w: number, back: boolean) => {
    const cols = w > 3 ? 6 : 1;
    const base = pos.length / 3;
    const wide0 = back ? w * 1.1 : w;
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS;
      const y = top - drop * t;
      const bow = 3.2 * Math.sqrt(t) - 0.5 * t - (back ? 0.6 : 0);
      const wide = wide0 * (1 + 0.15 * t);
      const tf = fallTime(drop * t);
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = cx + (u - 0.5) * wide;
        // the free-fall bow, or clear of the face where the land leans out further
        const out = r === 0 ? bow : Math.max(bow, faceOut(CURTAIN_AT.x + x, y, back ? 1.1 : 1.8));
        pos.push(CURTAIN_AT.x + x, y, CURTAIN_AT.z + out);
        uv.push(x / 9, tf);
        info.push(t, back ? 0.72 : 1, u);
      }
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
      const a = base + r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  };
  for (const [cx, w] of CHUTES) strip(cx, w, true);
  for (const [cx, w] of CHUTES) strip(cx, w, false);
  // the lip: from the river ribbon's end (2 m back) curving over the edge, 1.2 m down
  const lipBase = pos.length / 3, LC = 10, LR = 3;
  for (let r = 0; r <= LR; r++) {
    const a = (r / LR) * Math.PI * 0.5;
    const z = -2 + 2.4 * Math.sin(a), y = top - 1.2 * (1 - Math.cos(a));
    for (let c = 0; c <= LC; c++) {
      const u = c / LC, x = (u - 0.5) * 40;
      pos.push(CURTAIN_AT.x + x, y, CURTAIN_AT.z + z);
      uv.push(x / 7, -0.4 + 0.4 * (r / LR));
      info.push(0, 2, u);
    }
  }
  for (let r = 0; r < LR; r++) for (let c = 0; c < LC; c++) {
    const a = lipBase + r * (LC + 1) + c, b = a + 1, d = a + LC + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3));
  g.setIndex(idx);
  return g;
}

/** 64 × 512 vertical streaks, #f2ece0 on transparent, alpha 0.55–0.95 (painted on first use). */
let streakTex: THREE.Texture | null = null;
function streaks() {
  if (streakTex) return streakTex;
  streakTex = paintedTexture(64, 512, (g) => {
    const r = rng(5);
    g.clearRect(0, 0, 64, 512);
    for (let k = 0; k < 70; k++) {
      const x = r() * 64, w = 2 + r() * 6, y = r() * 512, h = 60 + r() * 300, a = 0.55 + r() * 0.4;
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, 'rgba(242,236,224,0)');
      gr.addColorStop(0.3, `rgba(242,236,224,${a})`);
      gr.addColorStop(1, 'rgba(242,236,224,0)');
      g.fillStyle = gr;
      for (const dy of [0, -512, 512]) {
        g.fillRect(x, y + dy, w, h);
        if (x + w > 64) g.fillRect(x - 64, y + dy, w, h);
      }
    }
  });
  return streakTex;
}

const curtainVert = /* glsl */ `
attribute vec3 aInfo; // t down the drop, shade (1 front, 0.72 back, 2 the lip), u across
varying vec2 vUv;
varying vec3 vInfo;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vInfo = aInfo;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const curtainFrag = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform vec3 uLight;
uniform vec3 uTea, uFoam, uLip;
varying vec2 vUv;
varying vec3 vInfo;
#include <fog_pars_fragment>
void main() {
  float lip = step(1.5, vInfo.y);
  // the streaks fall at the water's own speed: v = 4·tf − 4·time; two scales, so the curtain never
  // reads as one sheet; ragged sides and see-through gaps between the ropes of water
  float v = vUv.y * 4.0 - uTime * 4.0;
  float s = texture2D(uMap, vec2(vUv.x, v * 0.5)).a;
  float s2 = texture2D(uMap, vec2(vUv.x * 2.7 + 0.37, v * 0.23 + 0.5)).a;
  float rope = max(s, s2 * 0.85);
  float rag = 0.12 + 0.1 * s2;
  float edge = smoothstep(0.0, rag, vInfo.z) * smoothstep(1.0, 1.0 - rag, vInfo.z);
  float a = mix(0.32, 0.97, smoothstep(0.05, 0.75, rope)) * mix(edge, 1.0, lip);
  // the falls whiten and thicken as they aerate towards the foot
  a = mix(a, max(a, 0.75), smoothstep(0.55, 0.95, vInfo.x)) * mix(1.0, 0.7, lip);
  a *= 1.0 - smoothstep(0.93, 1.0, vInfo.x) * 0.5;
  vec3 col = mix(uTea, uFoam, smoothstep(0.0, 0.7, vInfo.x)) * min(vInfo.y, 1.0) * (0.8 + 0.35 * rope);
  col = mix(col, uLip, lip);
  gl_FragColor = vec4(col * uLight, a);
  #include <fog_fragment>
}`;

// ---------------------------------------------------------------- spray

export const SPRAY = { foot: 22, footLow: 10, veil: 6 };

const sprayVert = /* glsl */ `
attribute vec2 aCorner;
attribute vec4 aSeed; // kind (0 foot, 1 veil), three randoms
uniform float uTime;
uniform vec3 uFoot;
varying vec2 vCorner;
varying float vA;
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vec3 c; float size; float a;
  if (aSeed.x < 0.5) {
    // the foot cloud: rising at about 2.5–3.5 m/s to about 25 m, each puff living 6 s
    float ph = fract(uTime / 6.0 + aSeed.y);
    float ang = aSeed.z * 6.2832;
    float r0 = 3.0 + 9.0 * aSeed.w;
    c = uFoot + vec3(cos(ang) * r0 * (0.6 + 0.6 * ph), 22.0 * sqrt(ph), sin(ang) * r0 * (0.6 + 0.6 * ph) + 6.0 * ph);
    size = mix(6.0, 14.0, aSeed.w) * (0.7 + 0.6 * ph);
    a = 0.35 * smoothstep(0.0, 0.15, ph) * (1.0 - smoothstep(0.55, 1.0, ph));
  } else {
    // the updraft veil: past the brink to y 70, drifting south over the Leap's line at 1.2 m/s
    float ph = fract(uTime / 22.0 + aSeed.y);
    c = vec3(uFoot.x - 22.0 + 44.0 * aSeed.z, mix(34.0, 70.0, ph), uFoot.z - 8.0 + 26.0 * ph);
    size = 25.0;
    a = mix(0.1, 0.18, aSeed.w) * smoothstep(0.0, 0.2, ph) * (1.0 - smoothstep(0.6, 1.0, ph));
  }
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 w = c + (right * aCorner.x + up * aCorner.y) * size * 0.5;
  vCorner = aCorner;
  vA = a * smoothstep(2.0, 10.0, distance(cameraPosition, w));
  vWorld = w;
  vec4 mvPosition = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const sprayFrag = /* glsl */ `
uniform vec3 uSunDir, uSunColor, uAmb, uWhite;
uniform float uCloud, uRain, uBow;
varying vec2 vCorner;
varying float vA;
varying vec3 vWorld;
#include <fog_pars_fragment>
vec3 spec(float t) { return clamp(vec3(1.5 - abs(4.0 * t - 3.8), 1.5 - abs(4.0 * t - 2.4), 1.5 - abs(4.0 * t - 1.0)), 0.0, 1.0); }
void main() {
  float d = length(vCorner);
  float sprayAlpha = vA * (1.0 - smoothstep(0.25, 1.0, d));
  if (sprayAlpha < 0.002) discard;
  vec3 v = normalize(vWorld - cameraPosition);
  vec3 L = normalize(uSunDir);
  // forward scattering: it glows looking towards the sun
  vec3 col = uWhite * (uAmb + uSunColor * 0.6 * (0.5 + 0.5 * dot(v, L)));
  // the rainbow, from the angle to the antisolar point
  float ang = degrees(acos(clamp(dot(v, -L), -1.0, 1.0)));
  float t1 = (ang - 40.6) / 1.7;
  float t2 = (53.2 - ang) / 3.2;
  vec3 bow = spec(t1) * smoothstep(0.0, 0.15, t1) * smoothstep(1.0, 0.85, t1) * 0.55
           + spec(t2) * smoothstep(0.0, 0.15, t2) * smoothstep(1.0, 0.85, t2) * 0.2;
  float inside = ang < 40.6 ? 0.08 : (ang < 50.0 ? -0.12 : 0.0);
  float vis = smoothstep(0.0, 0.02, L.y) * (1.0 - 0.8 * uCloud) * (1.0 - 0.5 * uRain);
  col *= 1.0 + inside * vis;
  gl_FragColor = vec4(col, sprayAlpha);
  #include <fog_fragment>
  // premultiplied: the bow adds light where the spray is
  gl_FragColor.rgb = gl_FragColor.rgb * sprayAlpha + bow * uSunColor * vis * sprayAlpha * uBow;
}`;

/** The falls' water: the curtains and the spray, two draws. */
export function fallsWater(_track: Track, ctx: ExtrasContext): CityExtra[] {
  const low = presetOf(ctx) === 'low';
  const group = new THREE.Group();
  group.name = 'amz-falls-water';

  const cGeo = curtainGeometry();
  const cUni = {
    ...fogUniforms(),
    uMap: { value: streaks() },
    uTime: { value: 0 },
    uLight: { value: new THREE.Color(1, 1, 1) },
    uTea: { value: new THREE.Color('#e4e6dc') },
    uFoam: { value: new THREE.Color('#ffffff') },
    uLip: { value: new THREE.Color('#b89a6a') },
  };
  const cMat = new THREE.ShaderMaterial({
    vertexShader: curtainVert, fragmentShader: curtainFrag, uniforms: cUni, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, fog: true,
  });
  const curtain = new THREE.Mesh(cGeo, cMat);
  curtain.name = 'amz-falls-curtain';
  curtain.renderOrder = 2;
  group.add(curtain);

  const foot = sprayFoot();
  const nFoot = low ? SPRAY.footLow : SPRAY.foot, nVeil = low ? 0 : SPRAY.veil;
  const { g: sGeo, arrays } = quadBuffer(nFoot + nVeil, { aCorner: 2, aSeed: 4, position: 3 });
  const r = rng(11);
  for (let q = 0; q < nFoot + nVeil; q++) {
    const seed = [q < nFoot ? 0 : 1, (q + r()) / (q < nFoot ? nFoot : nVeil) % 1, r(), r()];
    for (let c = 0; c < 4; c++) {
      const v = q * 4 + c;
      arrays.aCorner.set([CORNERS[c][0], CORNERS[c][1] * 2 - 1], v * 2);
      arrays.aSeed.set(seed, v * 4);
      arrays.position.set([foot.x, foot.y, foot.z], v * 3);
    }
  }
  const sUni = {
    ...fogUniforms(),
    uTime: { value: 0 },
    uFoot: { value: new THREE.Vector3(foot.x, foot.y, foot.z) },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color() },
    uAmb: { value: new THREE.Color() },
    uWhite: { value: new THREE.Color('#eef0ea') },
    uCloud: { value: 0 },
    uRain: { value: 0 },
    uBow: { value: 3.2 },
  };
  const sMat = new THREE.ShaderMaterial({
    vertexShader: sprayVert, fragmentShader: sprayFrag, uniforms: sUni, transparent: true, depthWrite: false,
    fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const spray = new THREE.Mesh(sGeo, sMat);
  spray.name = 'amz-falls-spray';
  spray.frustumCulled = false;
  spray.renderOrder = 3;
  group.add(spray);

  const update = (time: number, a: Atmosphere) => {
    cUni.uTime.value = time;
    sUni.uTime.value = time;
    // the falls face south: lit by the sky, and by the sun as it comes round to the front
    const front = 0.35 + 0.65 * Math.max(0, a.sunDir.z * 0.8 + a.sunDir.y * 0.6);
    const L = cUni.uLight.value;
    L.copy(a.horizon).lerp(a.zenith, 0.4).multiplyScalar(0.55 * a.envIntensity);
    L.r += a.sunColor.r * a.sunIntensity * 0.22 * front;
    L.g += a.sunColor.g * a.sunIntensity * 0.22 * front;
    L.b += a.sunColor.b * a.sunIntensity * 0.22 * front;
    // white water keeps its whiteness against the sandstone in a golden light: half desaturated,
    // a little brighter (the review: at 17-18.5 h the curtain read as more orange rock)
    const lum = (L.r + L.g + L.b) / 3;
    L.setRGB(lum + (L.r - lum) * 0.45, lum + (L.g - lum) * 0.45, lum + (L.b - lum) * 0.45).multiplyScalar(1.25);
    sUni.uSunDir.value.copy(a.sunDir);
    sUni.uSunColor.value.copy(a.sunColor).multiplyScalar(Math.min(1.2, a.sunIntensity * 0.3));
    sUni.uAmb.value.copy(a.horizon).lerp(a.zenith, 0.4).multiplyScalar(0.6 * a.envIntensity);
    sUni.uCloud.value = a.cloudCover;
    sUni.uRain.value = a.rain;
  };

  return [{
    object: group,
    update: (time, atm) => update(time, atm),
    dispose() {
      cGeo.dispose();
      cMat.dispose();
      sGeo.dispose();
      sMat.dispose();
    },
  }];
}
