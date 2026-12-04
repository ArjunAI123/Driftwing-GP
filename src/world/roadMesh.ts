// Road surface, shoulders, barriers, wing gates, checkpoint flags and start/finish markers.

import * as THREE from 'three';
import type { Track, BarrierKind } from './track';
import { worldUniforms } from './terrainMesh';
import { worldNormalGLSL } from '../render/shaderChunks';
import { canvasTexture } from '../render/textures';
import { naturalHeight } from './region';

export interface RoadBuild {
  group: THREE.Group;
  gateBarriers: THREE.Mesh[]; // one per wing gate (holographic barrier)
  gateUniforms: { uOpen: { value: number }; uTime: { value: number } }[];
  checkpointMarkers: THREE.Object3D[];
  materials: THREE.Material[];
  dispose(): void;
}

export const roadUniforms = {
  uLampSpacing: { value: 0 },
};

function roadMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms, roadUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRoad;\nvarying vec4 vRoad;\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRoad = aRoad;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform sampler2D uDetail; uniform float uWet; uniform float uLights; uniform float uLampSpacing;
varying vec4 vRoad; varying vec3 vWPos;
float dwPuddle; float dwPaint;
${worldNormalGLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float lat = vRoad.x, hw = vRoad.y, curb = vRoad.z, dist = vRoad.w;
  float alat = abs(lat);
  vec4 rn1 = texture2D(uNoise, vWPos.xz * 0.045);
  vec4 rn2 = texture2D(uNoise, vWPos.xz * 0.55);
  vec3 asphalt = vec3(0.085, 0.084, 0.088) * (0.8 + rn1.r * 0.34 + rn2.a * 0.16);
  float patchK = smoothstep(0.63, 0.67, texture2D(uNoise, vWPos.xz * 0.011).g);
  asphalt = mix(asphalt, asphalt * 0.72, patchK);
  // polished racing groove
  float groove = exp(-pow((lat - sign(lat) * hw * 0.45) / (hw * 0.25), 2.0)) * 0.12;
  asphalt *= 1.0 - groove;
  vec3 rc = asphalt;
  float sh = smoothstep(hw + 0.05, hw + 0.4, alat);
  vec3 gravel = vec3(0.30, 0.27, 0.23) * (0.7 + rn2.r * 0.6);
  rc = mix(rc, gravel, sh);
  float edgeLine = smoothstep(hw - 0.78, hw - 0.66, alat) * (1.0 - smoothstep(hw - 0.42, hw - 0.3, alat));
  float dash = step(0.45, fract(dist / 10.0));
  float centre = (1.0 - smoothstep(0.1, 0.18, alat)) * dash;
  float curbZone = smoothstep(hw - 1.25, hw - 1.1, alat) * (1.0 - smoothstep(hw + 0.25, hw + 0.4, alat)) * curb;
  dwPaint = max(edgeLine, centre) * (1.0 - curbZone);
  float wear = 0.75 + 0.25 * rn2.g;
  rc = mix(rc, vec3(0.86, 0.85, 0.8) * wear, dwPaint * 0.92);
  float stripe = step(0.5, fract(dist / 3.2));
  rc = mix(rc, mix(vec3(0.72, 0.07, 0.05), vec3(0.86, 0.86, 0.84), stripe), curbZone);
  dwPuddle = smoothstep(0.58, 0.7, texture2D(uNoise, vWPos.xz * 0.032).b + (1.0 - uWet) * 0.6) * uWet * (1.0 - sh);
  rc *= 1.0 - uWet * 0.42;
  rc = mix(rc, rc * 0.55, dwPuddle);
  diffuseColor.rgb = rc;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(0.86, 0.62, dwPaint);
  roughnessFactor = mix(roughnessFactor, 0.16, uWet * 0.8);
  roughnessFactor = mix(roughnessFactor, 0.03, dwPuddle);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  vec3 rdn = texture2D(uDetail, vWPos.xz * 0.35).xyz * 2.0 - 1.0;
  normal = dwPerturb(normal, rdn.xy, (0.45 + 0.4 * (1.0 - smoothstep(vRoad.y, vRoad.y + 0.4, abs(vRoad.x)))) * (1.0 - dwPuddle * 0.95));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (uLampSpacing > 0.0) {
    float lp = mod(vRoad.w, uLampSpacing) - uLampSpacing * 0.5;
    float side = vRoad.y - 1.2;
    float pool = exp(-lp * lp / 50.0) * exp(-pow(vRoad.x - side, 2.0) / 22.0);
    float streak = exp(-lp * lp / 300.0) * exp(-pow(vRoad.x - side, 2.0) / 0.7) * uWet;
    totalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * (pool * 0.11 + streak * 0.5) * uLights;
  }`);
  };
  return mat;
}

function barrierMaterial(kind: BarrierKind) {
  switch (kind) {
    case 'stone': {
      const m = new THREE.MeshStandardMaterial({ color: 0xd8c8ad, roughness: 0.92 });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, worldUniforms);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aWall;\nvarying vec2 vWall;\nvarying vec3 vWPos;')
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWall = aWall;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uWet;\nvarying vec2 vWall; varying vec3 vWPos;')
          .replace('#include <color_fragment>', `#include <color_fragment>
  float row = floor(vWall.y / 0.3);
  float bx = fract(vWall.x / 0.85 + row * 0.5 + texture2D(uNoise, vec2(row * 0.13, 0.5)).r);
  float by = fract(vWall.y / 0.3);
  float mortar = (1.0 - smoothstep(0.0, 0.05, bx)) + (1.0 - smoothstep(0.0, 0.12, by));
  float tone = texture2D(uNoise, vec2(floor(vWall.x / 0.85 + row * 0.5) * 0.071, row * 0.31)).g;
  diffuseColor.rgb *= (0.78 + tone * 0.38) * (1.0 - clamp(mortar, 0.0, 1.0) * 0.45);
  diffuseColor.rgb *= 1.0 - uWet * 0.3;`);
      };
      return m;
    }
    case 'concrete': return new THREE.MeshStandardMaterial({ color: 0xbdbab3, roughness: 0.85 });
    case 'wood': return new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.9 });
    default: return new THREE.MeshStandardMaterial({ color: 0xc9cdd2, roughness: 0.32, metalness: 0.85 });
  }
}

/** Cross-section profiles (lateral outward, height) for each barrier kind. */
const PROFILES: Record<Exclude<BarrierKind, 'none'>, [number, number][]> = {
  guardrail: [[-0.02, 0.42], [0.06, 0.5], [0.0, 0.6], [0.06, 0.7], [-0.02, 0.78], [0.1, 0.8], [0.12, 0.42]],
  stone: [[-0.05, -0.4], [-0.05, 0.88], [0.0, 0.98], [0.55, 0.98], [0.6, 0.88], [0.6, -0.4]],
  concrete: [[-0.02, -0.2], [0.0, 0.18], [0.16, 0.34], [0.22, 0.95], [0.38, 0.95], [0.44, 0.34], [0.6, 0.18], [0.62, -0.2]],
  wood: [[-0.02, 0.5], [-0.02, 0.72], [0.14, 0.72], [0.14, 0.5]],
};

export function buildRoad(track: Track): RoadBuild {
  const group = new THREE.Group();
  group.name = 'road';
  const materials: THREE.Material[] = [];
  const n = track.n;
  const last = track.closed ? n : n - 1;

  // ---- road surface ----
  const sh = track.shoulder;
  const fracs = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1];
  const cols = fracs.length + 4; // + shoulders + skirts
  const pos: number[] = [], road: number[] = [], idx: number[] = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) dist += track.ds;
    const hw = track.halfW[i];
    const lats = [-(hw + sh), -(hw + sh), ...fracs.map((f) => f * hw), hw + sh, hw + sh];
    const curvSign = Math.sign(track.curv[i]);
    const curbAmt = THREE.MathUtils.smoothstep(Math.abs(track.curv[i]), 0.01, 0.022);
    lats.forEach((lat, c) => {
      const p = track.pointAt(i, lat);
      let y = p.y;
      if (c === 0 || c === cols - 1) y -= track.bridge[i] ? 1.3 : 3.5;
      else if (c === 1 || c === cols - 2) y -= 0.04;
      pos.push(p.x, y + 0.02, p.z);
      const inside = (lat > 0 ? 1 : -1) === curvSign ? curbAmt : 0;
      road.push(lat, hw, inside, dist);
    });
  }
  const segRows = track.closed ? n : n - 1;
  for (let i = 0; i < segRows; i++) {
    const a = i * cols, b = ((i + 1) % n) * cols;
    for (let c = 0; c < cols - 1; c++) {
      idx.push(a + c, b + c, a + c + 1, a + c + 1, b + c, b + c + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aRoad', new THREE.Float32BufferAttribute(road, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const rmat = roadMaterial();
  materials.push(rmat);
  const roadMesh = new THREE.Mesh(geo, rmat);
  roadMesh.receiveShadow = true;
  roadMesh.name = 'road-surface';
  group.add(roadMesh);

  // ---- bridges: deck underside and pillars ----
  const pillar = new THREE.BoxGeometry(1.6, 1, 1.6);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xbfb6a6, roughness: 0.9 });
  materials.push(pillarMat);
  const pillarMats: THREE.Matrix4[] = [];
  for (let i = 0; i < n; i += 12) {
    if (!track.bridge[i]) continue;
    for (const s of [-1, 1]) {
      const p = track.pointAt(i, s * track.halfW[i] * 0.6);
      const ground = naturalHeight(p.x, p.z);
      const h = p.y - 1.2 - Math.max(ground, -6);
      if (h < 1) continue;
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x, p.y - 1.2 - h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1),
      );
      pillarMats.push(m);
    }
  }
  if (pillarMats.length) {
    const im = new THREE.InstancedMesh(pillar, pillarMat, pillarMats.length);
    pillarMats.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = true;
    im.receiveShadow = true;
    group.add(im);
  }

  // ---- barriers ----
  const byKind = new Map<BarrierKind, { pos: number[]; wall: number[]; idx: number[] }>();
  const posts: THREE.Matrix4[] = [];
  for (const side of [1, -1] as const) {
    let run: number[] = [];
    const flush = () => {
      if (run.length < 2) { run = []; return; }
      const kind = track.barrierAt(run[0]);
      if (kind === 'none') { run = []; return; }
      let b = byKind.get(kind);
      if (!b) byKind.set(kind, (b = { pos: [], wall: [], idx: [] }));
      const prof = PROFILES[kind];
      const base = b.pos.length / 3;
      let along = 0;
      run.forEach((i, r) => {
        if (r > 0) along += track.ds;
        const off = track.wallOffset(i) * side;
        const p = track.pointAt(i, off);
        for (const [o, h] of prof) {
          const q = track.pointAt(i, off + o * side);
          b!.pos.push(q.x, p.y + h, q.z);
          b!.wall.push(along, h);
        }
      });
      const pc = prof.length;
      for (let r = 0; r < run.length - 1; r++) for (let k = 0; k < pc - 1; k++) {
        const a = base + r * pc + k, c = base + (r + 1) * pc + k;
        if (side === 1) b.idx.push(a, a + 1, c, a + 1, c + 1, c);
        else b.idx.push(a, c, a + 1, a + 1, c, c + 1);
      }
      if (kind === 'guardrail' || kind === 'wood') {
        for (let r = 0; r < run.length; r += 2) {
          const i = run[r];
          const p = track.pointAt(i, (track.wallOffset(i) + 0.18) * side);
          const h = kind === 'wood' ? 0.95 : 0.85;
          posts.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y + h / 2 - 0.1, p.z),
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.heading), new THREE.Vector3(1, h, 1)));
        }
      }
      run = [];
    };
    for (let i = 0; i <= last; i++) {
      const k = track.idx(i);
      if (i === last && !track.closed) { run.push(k); flush(); break; }
      if (track.inGap(k, side) || (run.length && track.barrierAt(k) !== track.barrierAt(run[0]))) { flush(); if (!track.inGap(k, side)) run.push(k); continue; }
      run.push(k);
      if (i === last) flush();
    }
    flush();
  }
  for (const [kind, b] of byKind) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('aWall', new THREE.Float32BufferAttribute(b.wall, 2));
    g.setIndex(b.idx);
    g.computeVertexNormals();
    const m = barrierMaterial(kind);
    materials.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = kind !== 'guardrail';
    mesh.receiveShadow = true;
    mesh.name = 'barrier-' + kind;
    group.add(mesh);
  }
  if (posts.length) {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.7 });
    materials.push(postMat);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1, 0.16), postMat, posts.length);
    posts.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = true;
    group.add(im);
  }

  // ---- wing gates ----
  const gateBarriers: THREE.Mesh[] = [];
  const gateUniforms: RoadBuild['gateUniforms'] = [];
  const signTex = canvasTexture(1024, 160, (g) => {
    g.fillStyle = '#0e1116'; g.fillRect(0, 0, 1024, 160);
    g.fillStyle = '#33e1ff'; g.font = 'italic 800 104px "Barlow Condensed", Impact, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('DRIFTWING GATE', 512, 84);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 1.2, roughness: 0.5 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.4, metalness: 0.6 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
  padMat.onBeforeCompile = (sh2) => {
    Object.assign(sh2.uniforms, worldUniforms);
    sh2.vertexShader = sh2.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPad;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPad = uv;');
    sh2.fragmentShader = sh2.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPad; uniform float uLights; uniform float uWet;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  float chev = step(0.55, fract(vPad.y * 0.25 - abs(vPad.x - 0.5) * 0.9));
  float edge = step(0.92, abs(vPad.x - 0.5) * 2.0);
  vec3 pc = vec3(0.09, 0.09, 0.1);
  pc = mix(pc, vec3(0.2, 0.88, 1.0) * 0.8, max(chev * 0.85, edge));
  diffuseColor.rgb = pc * (1.0 - uWet * 0.3);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += vec3(0.2, 0.88, 1.0) * max(chev * 0.85, edge) * (0.15 + uLights * 0.8);`);
  };
  materials.push(signMat, pylonMat, padMat);
  track.gates.forEach((gate) => {
    const pad = gate.pad;
    const rx = -pad.dz, rz = pad.dx;
    // pad surface (flat part + kicker), built as a strip
    const steps = 18;
    const pp: number[] = [], uv: number[] = [], ii: number[] = [];
    for (let s = 0; s <= steps; s++) {
      const d = -2 + ((pad.len + 2) * s) / steps;
      const cx = pad.cx + pad.dx * d, cz = pad.cz + pad.dz * d;
      const y = (track.padHeight(pad, cx, cz) ?? pad.y0) + 0.03;
      for (const l of [-1, 1]) {
        pp.push(cx + rx * pad.halfW * l, y, cz + rz * pad.halfW * l);
        uv.push(l < 0 ? 0 : 1, d);
      }
    }
    for (let s = 0; s < steps; s++) { const a = s * 2; ii.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    // kicker side faces and front drop
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    kg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    kg.setIndex(ii);
    kg.computeVertexNormals();
    const padMesh = new THREE.Mesh(kg, padMat);
    padMesh.receiveShadow = true;
    group.add(padMesh);
    // support under the kicker
    const endX = pad.cx + pad.dx * pad.len, endZ = pad.cz + pad.dz * pad.len;
    const kickTop = pad.y0 + pad.kickH;
    const under = new THREE.Mesh(new THREE.BoxGeometry(pad.halfW * 2, 1, 14), pylonMat);
    under.position.set(endX - pad.dx * 7, (kickTop + pad.y0 - 6) / 2, endZ - pad.dz * 7);
    under.scale.y = kickTop - pad.y0 + 6;
    under.rotation.y = Math.atan2(pad.dx, pad.dz);
    under.castShadow = true;
    group.add(under);
    // arch at the entrance
    const entX = pad.cx + pad.dx * 1.5, entZ = pad.cz + pad.dz * 1.5;
    const heading = Math.atan2(pad.dx, pad.dz);
    for (const l of [-1, 1]) {
      const py = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.2, 0.7), pylonMat);
      py.position.set(entX + rx * (pad.halfW + 0.6) * l, pad.y0 + 2.6, entZ + rz * (pad.halfW + 0.6) * l);
      py.castShadow = true;
      group.add(py);
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(pad.halfW * 2 + 2, 1.1, 0.35), [pylonMat, pylonMat, pylonMat, pylonMat, signMat, signMat]);
    sign.position.set(entX, pad.y0 + 5.4, entZ);
    sign.rotation.y = heading;
    group.add(sign);
    // holographic barrier
    const u = { uOpen: { value: 0 }, uTime: worldUniforms.uTime };
    const bmat = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uOpen; uniform float uTime; varying vec2 vUv;
        void main(){
          vec3 closed = vec3(1.0, 0.18, 0.12), open = vec3(0.15, 1.0, 0.55);
          vec3 c = mix(closed, open, uOpen);
          float bars = step(0.5, fract(vUv.x * 9.0 - vUv.y * 2.0 + uTime * (0.6 + uOpen * 1.8)));
          float edge = smoothstep(0.85, 1.0, abs(vUv.y - 0.5) * 2.0) + smoothstep(0.9, 1.0, abs(vUv.x - 0.5) * 2.0);
          float a = (0.16 + bars * 0.22) * (1.0 - vUv.y * 0.6) + edge * 0.6;
          gl_FragColor = vec4(c * a * (1.0 - uOpen * 0.55), 1.0);
        }`,
    });
    materials.push(bmat);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(pad.halfW * 2, 3.2), bmat);
    bar.position.set(entX, pad.y0 + 1.6, entZ);
    bar.rotation.y = heading;
    bar.renderOrder = 5;
    group.add(bar);
    gateBarriers.push(bar);
    gateUniforms.push(u);
  });

  // ---- checkpoint flags and start/finish towers (always outside the corridor + 4 m) ----
  const checkpointMarkers: THREE.Object3D[] = [];
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xffb020, emissiveIntensity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  materials.push(flagMat);
  const cpList = [...track.checkpoints];
  if (!track.closed) cpList.unshift(track.startIndex);
  cpList.forEach((ci, k) => {
    const isLine = (track.closed && ci === 0) || ci === track.finishIndex || (!track.closed && k === 0);
    const holder = new THREE.Group();
    for (const s of [-1, 1]) {
      const off = (track.wallOffset(ci) + 4.6) * s;
      const p = track.pointAt(ci, off);
      const ground = Math.max(track.terrainHeight(p.x, p.z, ci), p.y - 1);
      const h = isLine ? 7.5 : 4.2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, h, 6), pylonMat);
      pole.position.set(p.x, ground + h / 2, p.z);
      holder.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(isLine ? 2.4 : 1.4, isLine ? 3.4 : 1.8), isLine ? lineMat() : flagMat);
      flag.position.set(p.x - track.rx[ci] * s * (isLine ? 1.3 : 0.8), ground + h - (isLine ? 1.8 : 1.0), p.z - track.rz[ci] * s * (isLine ? 1.3 : 0.8));
      flag.rotation.y = p.heading;
      holder.add(flag);
    }
    group.add(holder);
    checkpointMarkers.push(holder);
  });
  // painted start / finish lines
  const chequer = canvasTexture(256, 64, (g) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#f4f1ea' : '#15171b'; g.fillRect(x * 16, y * 16, 16, 16); }
  });
  const lineMatPaint = new THREE.MeshStandardMaterial({ map: chequer, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  materials.push(lineMatPaint);
  const lines = track.closed ? [0] : [track.startIndex, track.finishIndex];
  for (const li of lines) {
    const w = track.halfW[li] * 2;
    const g = new THREE.PlaneGeometry(w, 2.4);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, lineMatPaint);
    const p = track.pointAt(li);
    m.position.set(p.x, p.y + 0.04, p.z);
    m.rotation.y = p.heading;
    m.receiveShadow = true;
    group.add(m);
  }

  function lineMat() {
    const m = new THREE.MeshStandardMaterial({ map: chequer, roughness: 0.6, side: THREE.DoubleSide });
    materials.push(m);
    return m;
  }

  return {
    group, gateBarriers, gateUniforms, checkpointMarkers, materials,
    dispose() {
      group.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
      for (const m of materials) {
        const mm = m as THREE.MeshStandardMaterial;
        mm.map?.dispose();
        m.dispose();
      }
      signTex.dispose();
      chequer.dispose();
    },
  };
}
