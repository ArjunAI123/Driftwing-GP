// Tyre effects: skid marks laid on the road, smoke from sliding tyres, dust off the road, and
// sparks from a wall scrape. Live they come from the physics; in a replay from the tape. Skid
// marks carry the race time they were laid, so a replay shows each mark appear when the car made
// it (and a rewind can take back marks from a future that never happened).

import * as THREE from 'three';
import { getTextures } from './textures';

export type FxSurface = 'asphalt' | 'ramp' | 'gravel' | 'grass' | 'water';

/** One wheel's contact patch this frame. */
export interface FxWheel {
  x: number; y: number; z: number;
  /** 0..1: how hard the tyre is sliding, spinning or locked */
  slip: number;
  contact: boolean;
  surface: FxSurface;
}

/** What the effects need from a car this frame. */
export interface FxCar {
  /** front left, front right, rear left, rear right */
  wheels: FxWheel[];
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  speed: number;
  heading: number;
  halfWidth: number;
  halfLength: number;
  tyreWidth: number;
  /** sliding speed along a wall (m/s) and the side touching it (1 right, -1 left) */
  scrape: number;
  scrapeSide: number;
  /** true while drifting hard (adds golden drift sparks) or firing nitro/boost (adds cyan embers) */
  drifting?: boolean;
  boosting?: boolean;
  /** 0..1 road wetness for wet-weather F1 roostertail spray */
  wetness?: number;
  /** enable aerodynamic rear-diffuser road dust & wake turbulence behind moving cars */
  wake?: boolean;
}

// ---------------------------------------------------------------- skid marks

const MARK_MIN_STEP = 0.7; // metres a tyre travels before the next piece of mark
const MARK_MAX_STEP = 4; // a longer gap (a respawn, a jump) starts a new mark

interface Stream { x: number; z: number; y: number; lx: number; lz: number; rx: number; rz: number; s: number; live: boolean }

export class SkidMarks {
  readonly mesh: THREE.Mesh;
  readonly uTime = { value: 0 };
  private pos: Float32Array;
  private mark: Float32Array;
  private posAttr: THREE.BufferAttribute;
  private markAttr: THREE.BufferAttribute;
  private next = 0;
  private filled = 0;
  private dirtyLo = Infinity;
  private dirtyHi = -1;
  private wrapped = false;
  private streams = new Map<number, Stream>();

  constructor(readonly capacity: number) {
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(capacity * 12);
    this.mark = new Float32Array(capacity * 12);
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.markAttr = new THREE.BufferAttribute(this.mark, 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('aMark', this.markAttr);
    const idx = new Uint32Array(capacity * 6);
    for (let q = 0; q < capacity; q++) {
      const b = q * 4, o = q * 6;
      idx[o] = b; idx[o + 1] = b + 2; idx[o + 2] = b + 1;
      idx[o + 3] = b + 1; idx[o + 4] = b + 2; idx[o + 5] = b + 3;
    }
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setDrawRange(0, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0b0b0c, transparent: true, opacity: 0.85, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aMark; varying vec3 vMark;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMark = aMark;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vMark;')
        .replace('#include <color_fragment>', `#include <color_fragment>
  // not laid yet at this moment of the replay
  if (vMark.z > uTime + 0.02) discard;
  float edge = smoothstep(0.0, 0.25, vMark.x) * (1.0 - smoothstep(0.75, 1.0, vMark.x));
  diffuseColor.a *= vMark.y * edge;`);
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.name = 'skidmarks';
  }

  /** One tyre's mark (stream: a number for that tyre). strength 0 ends the mark. */
  lay(stream: number, x: number, y: number, z: number, width: number, strength: number, time: number) {
    let st = this.streams.get(stream);
    if (strength < 0.06) {
      if (st) st.live = false;
      return;
    }
    const hw = width * 0.5;
    if (!st || !st.live) {
      if (!st) { st = { x, z, y, lx: x, lz: z, rx: x, rz: z, s: strength, live: true }; this.streams.set(stream, st); }
      Object.assign(st, { x, z, y, s: strength, live: true });
      st.lx = st.rx = Number.NaN; // corners come from the first step's direction
      return;
    }
    const dx = x - st.x, dz = z - st.z;
    const d = Math.hypot(dx, dz);
    if (d < MARK_MIN_STEP) return;
    if (d > MARK_MAX_STEP) {
      Object.assign(st, { x, z, y, s: strength });
      st.lx = st.rx = Number.NaN;
      return;
    }
    // the mark runs across the direction the tyre moved
    const px = -dz / d * hw, pz = dx / d * hw;
    if (Number.isNaN(st.lx)) { st.lx = st.x + px; st.lz = st.z + pz; st.rx = st.x - px; st.rz = st.z - pz; }
    const q = this.next;
    const p = this.pos, m = this.mark, o = q * 12;
    const y0 = st.y + 0.025, y1 = y + 0.025;
    p[o] = st.lx; p[o + 1] = y0; p[o + 2] = st.lz;
    p[o + 3] = st.rx; p[o + 4] = y0; p[o + 5] = st.rz;
    p[o + 6] = x + px; p[o + 7] = y1; p[o + 8] = z + pz;
    p[o + 9] = x - px; p[o + 10] = y1; p[o + 11] = z - pz;
    m[o] = 0; m[o + 1] = st.s; m[o + 2] = time;
    m[o + 3] = 1; m[o + 4] = st.s; m[o + 5] = time;
    m[o + 6] = 0; m[o + 7] = strength; m[o + 8] = time;
    m[o + 9] = 1; m[o + 10] = strength; m[o + 11] = time;
    this.touch(q);
    this.next = (q + 1) % this.capacity;
    this.filled = Math.min(this.capacity, this.filled + 1);
    st.x = x; st.z = z; st.y = y; st.s = strength;
    st.lx = x + px; st.lz = z + pz; st.rx = x - px; st.rz = z - pz;
  }

  /** Every mark ends here (a restart of the strip after a respawn, a seek, a rewind). */
  breakAll() {
    for (const st of this.streams.values()) st.live = false;
  }

  /** A rewind to race time t: marks laid after it never happened. */
  cut(t: number) {
    this.breakAll();
    const m = this.mark;
    let any = false;
    for (let q = 0; q < this.filled; q++) {
      const o = q * 12;
      if (m[o + 2] > t) {
        for (let v = 0; v < 4; v++) m[o + v * 3 + 1] = 0;
        any = true;
      }
    }
    if (any) { this.dirtyLo = 0; this.dirtyHi = this.filled - 1; }
  }

  clear() {
    this.streams.clear();
    this.next = 0;
    this.filled = 0;
    this.mesh.geometry.setDrawRange(0, 0);
  }

  private touch(q: number) {
    if (q < this.dirtyLo) this.dirtyLo = q;
    if (q > this.dirtyHi) this.dirtyHi = q;
    if (q === this.capacity - 1) this.wrapped = true;
  }

  /** Send this frame's new pieces to the GPU. */
  flush() {
    if (this.dirtyHi < 0) return;
    const lo = this.wrapped ? 0 : this.dirtyLo, hi = this.wrapped ? this.capacity - 1 : this.dirtyHi;
    for (const a of [this.posAttr, this.markAttr]) {
      a.clearUpdateRanges();
      a.addUpdateRange(lo * 12, (hi - lo + 1) * 12);
      a.needsUpdate = true;
    }
    this.mesh.geometry.setDrawRange(0, this.filled * 6);
    this.dirtyLo = Infinity;
    this.dirtyHi = -1;
    this.wrapped = false;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

// ---------------------------------------------------------------- particles

interface ParticleLook {
  max: number;
  additive: boolean;
  /** stretch each particle along its velocity by this many seconds of travel (sparks) */
  stretch: number;
}

/** Camera-facing soft puffs (or velocity streaks), simulated on the CPU, one draw call. */
class Particles {
  readonly mesh: THREE.Mesh;
  count = 0;
  private p: Float32Array; // x y z vx vy vz age life size grow alpha rot vrot r g b drag rise
  private iPos: Float32Array;
  private iData: Float32Array;
  private iCol: Float32Array;
  private iVel: Float32Array | null;
  private attrs: THREE.InstancedBufferAttribute[] = [];
  private geo: THREE.InstancedBufferGeometry;
  static readonly F = 18;

  constructor(readonly look: ParticleLook, map: THREE.Texture) {
    const n = look.max;
    this.p = new Float32Array(n * Particles.F);
    const geo = (this.geo = new THREE.InstancedBufferGeometry());
    const quad = new THREE.PlaneGeometry(1, 1);
    geo.index = quad.index;
    geo.setAttribute('position', quad.getAttribute('position'));
    geo.setAttribute('uv', quad.getAttribute('uv'));
    const add = (name: string, size: number) => {
      const arr = new Float32Array(n * size);
      const a = new THREE.InstancedBufferAttribute(arr, size).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      this.attrs.push(a);
      return arr;
    };
    this.iPos = add('iPos', 3);
    this.iData = add('iData', 4);
    this.iCol = add('iCol', 3);
    this.iVel = look.stretch > 0 ? add('iVel', 3) : null;
    geo.instanceCount = 0;
    const mat = new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false,
      blending: look.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const stretch = look.stretch.toFixed(4);
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute vec3 iPos; attribute vec4 iData; attribute vec3 iCol;${look.stretch > 0 ? ' attribute vec3 iVel;' : ''}
varying float vAlpha; varying vec3 vCol;`)
        .replace('#include <begin_vertex>', look.stretch > 0 ? `#include <begin_vertex>
  // a streak along the motion, as wide as the particle
  vec3 along = iVel * ${stretch};
  float alen = max(length(along), 0.0001);
  vec3 side = normalize(cross(along / alen, normalize(iPos - cameraPosition)));
  transformed = iPos - along * (position.y + 0.5) + side * position.x * iData.x;
  vAlpha = iData.y; vCol = iCol;` : `#include <begin_vertex>
  // camera-facing, turned by its own spin
  vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float cs = cos(iData.z), sn = sin(iData.z);
  vec2 q = vec2(position.x * cs - position.y * sn, position.x * sn + position.y * cs) * iData.x;
  transformed = iPos + cr * q.x + cu * q.y;
  // thin out puffs right at the lens (a camera inside the cloud would see a white wall)
  vAlpha = iData.y * smoothstep(0.6, 3.5, length(iPos - cameraPosition) - iData.x * 0.5);
  vCol = iCol;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vAlpha; varying vec3 vCol;')
        .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= vCol;
  diffuseColor.a *= vAlpha;`);
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  get material() {
    return this.mesh.material as THREE.MeshBasicMaterial;
  }

  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, grow: number,
    alpha: number, r: number, g: number, b: number, drag: number, rise: number) {
    if (this.count >= this.look.max) return;
    const o = this.count++ * Particles.F, p = this.p;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz;
    p[o + 6] = 0; p[o + 7] = life; p[o + 8] = size; p[o + 9] = grow; p[o + 10] = alpha;
    p[o + 11] = Math.random() * Math.PI * 2; p[o + 12] = (Math.random() - 0.5) * 1.2;
    p[o + 13] = r; p[o + 14] = g; p[o + 15] = b; p[o + 16] = drag; p[o + 17] = rise;
  }

  update(dt: number) {
    const p = this.p, F = Particles.F;
    let n = this.count;
    if (dt > 0) {
      for (let k = 0; k < n; k++) {
        const o = k * F;
        p[o + 6] += dt;
        if (p[o + 6] >= p[o + 7]) {
          // swap in the last one
          n--;
          if (k !== n) p.copyWithin(o, n * F, n * F + F);
          k--;
          continue;
        }
        const drag = Math.exp(-p[o + 16] * dt);
        p[o + 3] *= drag; p[o + 5] *= drag;
        p[o + 4] = p[o + 4] * drag + p[o + 17] * dt;
        // gentle turbulent curl for non-streak clouds (dust/smoke/wake)
        if (!this.look.stretch) {
          const curl = 0.42 * dt;
          p[o + 3] += Math.cos(p[o + 11]) * curl;
          p[o + 5] += Math.sin(p[o + 11]) * curl;
        }
        p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt;
        p[o + 11] += p[o + 12] * dt;
      }
      this.count = n;
    }
    const pos = this.iPos, data = this.iData, col = this.iCol, vel = this.iVel;
    for (let k = 0; k < n; k++) {
      const o = k * F, f = p[o + 6] / p[o + 7];
      pos[k * 3] = p[o]; pos[k * 3 + 1] = p[o + 1]; pos[k * 3 + 2] = p[o + 2];
      // billows out quickly, then spreads slowly (grow: the most it adds to its size)
      data[k * 4] = p[o + 8] + p[o + 9] * (1 - Math.exp(-p[o + 6] * 1.4));
      // in at once, a long fade out
      data[k * 4 + 1] = p[o + 10] * Math.min(1, p[o + 6] * 14) * (1 - f) * (1 - f * 0.6);
      data[k * 4 + 2] = p[o + 11];
      col[k * 3] = p[o + 13]; col[k * 3 + 1] = p[o + 14]; col[k * 3 + 2] = p[o + 15];
      if (vel) { vel[k * 3] = p[o + 3]; vel[k * 3 + 1] = p[o + 4]; vel[k * 3 + 2] = p[o + 5]; }
    }
    for (const a of this.attrs) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
  }

  clear() {
    this.count = 0;
    this.geo.instanceCount = 0;
    this.mesh.visible = false;
  }

  dispose() {
    this.geo.dispose();
    this.material.dispose();
  }
}

// ---------------------------------------------------------------- all together

// Smoke puffs are spaced by the distance the tyre travels, so at speed they overlap into one trail
// instead of a line of dots; a tyre spinning on the spot still puffs steadily. Lower presets make
// fewer, slightly bigger puffs.
const SMOKE_SPACING = 0.85; // metres between puffs from one tyre (High preset)
const SMOKE_IDLE_RATE = 16; // puffs a second from a tyre sliding at walking pace
const DUST_RATE = 18;
const MARK_FADE = 4; // a mark fades out over a quarter of a second once the tyre grips again
const MARK_PIECES = 12288; // about a whole race of sliding, all cars together

export class TyreFx {
  readonly group = new THREE.Group();
  readonly marks: SkidMarks;
  private smoke: Particles;
  private wake: Particles;
  private sparks: Particles;
  private acc = new Map<number, number>();
  private markS: number[] = [];
  private density = 1;

  /** sprites: the smoke puff and the spark (the game's own; tests pass stand-ins, as Node has no canvas) */
  constructor(density: number, sprites: { puff: THREE.Texture; soft: THREE.Texture } = getTextures()) {
    this.marks = new SkidMarks(MARK_PIECES);
    this.smoke = new Particles({ max: 1200, additive: false, stretch: 0 }, sprites.puff);
    this.wake = new Particles({ max: 900, additive: false, stretch: 0 }, sprites.puff);
    this.sparks = new Particles({ max: 320, additive: true, stretch: 0.03 }, sprites.soft);
    this.group.add(this.marks.mesh, this.smoke.mesh, this.wake.mesh, this.sparks.mesh);
    this.group.name = 'tyre-fx';
    this.setDensity(density);
  }

  /** puffs of smoke and dust in the air, aerodynamic wake puffs, and sparks */
  get puffs() { return this.smoke.count; }
  get wakeCount() { return this.wake.count; }
  get sparkCount() { return this.sparks.count; }

  /** The quality preset's particle budget (1 = High). */
  setDensity(d: number) {
    this.density = d;
  }

  /** Skid marks for car k over the last dt seconds (live racing only: a replay shows the marks
   * already laid). A mark starts at once but fades out, so a wheel that flickers between spinning
   * and gripping still leaves one unbroken mark; leaving the asphalt ends it there. */
  lay(k: number, car: FxCar, time: number, dt: number) {
    for (let w = 0; w < 4; w++) {
      const wh = car.wheels[w], id = k * 4 + w;
      const rubber = wh.contact && (wh.surface === 'asphalt' || wh.surface === 'ramp');
      const want = rubber ? Math.min(1, (wh.slip - 0.18) * 2.2) : 0;
      const s = !rubber ? 0 : Math.max(want, (this.markS[id] ?? 0) - MARK_FADE * dt);
      this.markS[id] = s;
      this.marks.lay(id, wh.x, wh.y, wh.z, car.tyreWidth * 1.15, s, time);
    }
  }

  /** Smoke, dust and sparks from car k over dt seconds. */
  emit(k: number, car: FxCar, dt: number) {
    if (dt <= 0) return;
    const d = this.density, big = d ** -0.25;
    for (let w = 0; w < 4; w++) {
      const wh = car.wheels[w];
      if (!wh.contact) continue;
      const id = k * 4 + w;
      let rate = 0, dust = false, heavy = 0;
      if (wh.surface === 'asphalt' || wh.surface === 'ramp') {
        heavy = Math.min(1, Math.max(0, wh.slip - 0.15) / 0.75);
        if (heavy > 0.04) rate = Math.max(SMOKE_IDLE_RATE, car.speed / SMOKE_SPACING) * d;
      } else if (wh.surface === 'grass' || wh.surface === 'gravel') {
        const fast = Math.min(1, Math.max(0, (car.speed - 4) / 22));
        rate = (fast * 0.6 + wh.slip) * DUST_RATE * d * (w >= 2 ? 1 : 0.5);
        dust = true;
      }
      if (rate <= 0) { this.acc.set(id, 0); continue; }
      let a = (this.acc.get(id) ?? Math.random()) + rate * dt;
      while (a >= 1) {
        a -= 1;
        const j = 0.22;
        const x = wh.x + (Math.random() - 0.5) * j, z = wh.z + (Math.random() - 0.5) * j;
        const vx = car.vx * 0.12 + (Math.random() - 0.5) * 2.2, vz = car.vz * 0.12 + (Math.random() - 0.5) * 2.2;
        if (dust) {
          // realistic multi-toned off-road gravel/earth dust with outward tyre vortex & kicked-up grit
          const v = 0.88 + Math.random() * 0.24;
          const tone = wh.surface === 'gravel' ? [0.72 * v, 0.63 * v, 0.50 * v] : [0.58 * v, 0.51 * v, 0.37 * v];
          const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
          const rx = -fz, rz = fx;
          const outSide = (w % 2 === 0 ? -1 : 1) * (0.9 + Math.random() * 1.4);
          this.smoke.spawn(x, wh.y + 0.22 + Math.random() * 0.14, z,
            car.vx * 0.24 + rx * outSide + (Math.random() - 0.5) * 1.6, 0.75 + Math.random() * 1.15, car.vz * 0.24 + rz * outSide + (Math.random() - 0.5) * 1.6,
            1.35 + Math.random() * 1.05, (0.55 + Math.random() * 0.25) * big, (2.7 + Math.random() * 1.1) * big,
            0.34 + Math.random() * 0.12, tone[0], tone[1], tone[2], 1.35, 0.18);
          if (w >= 2 && car.speed > 12 && Math.random() < 0.24 * d) {
            this.sparks.spawn(x, wh.y + 0.18, z,
              car.vx * 0.32 - fx * 3.5 + rx * outSide * 0.7, 1.4 + Math.random() * 2.2, car.vz * 0.32 - fz * 3.5 + rz * outSide * 0.7,
              0.22 + Math.random() * 0.2, 0.032, 0, 0.65, 1.4, 1.15, 0.85, 0.9, -9.8);
          }
        } else {
          // a harder slide: thicker, bigger smoke
          const g = 0.88 + Math.random() * 0.1;
          const thick = car.drifting ? 1.25 : 1;
          this.smoke.spawn(x, wh.y + 0.4, z, vx, 0.85 + Math.random() * 0.85, vz, 1.9 + Math.random() * 1.2,
            (0.8 + 0.38 * heavy) * big * thick, 3.0 * big * (0.65 + 0.4 * heavy), Math.min(0.55, 0.34 * (0.4 + 0.65 * heavy) * thick), g, g, g * 1.02, 1.1, 0.32);
          // hot golden drift sparks from rear tyres on intense high-speed drifts
          if (w >= 2 && car.drifting && car.speed > 18 && heavy > 0.35 && Math.random() < 0.28 * heavy * d) {
            this.sparks.spawn(x, wh.y + 0.14, z,
              car.vx * 0.45 + (Math.random() - 0.5) * 4, 0.8 + Math.random() * 2.2, car.vz * 0.45 + (Math.random() - 0.5) * 4,
              0.2 + Math.random() * 0.25, 0.032, 0, 0.95, 4.8, 2.8, 0.9, 0.7, -9.8);
          }
        }
      }
      this.acc.set(id, a);
    }
    // aerodynamic rear-diffuser road dust & wet-weather F1 roostertail spray behind moving cars
    if (car.wake && car.speed > 16) {
      const rearOnGround = car.wheels[2]?.contact || car.wheels[3]?.contact;
      if (rearOnGround) {
        const wet = car.wetness ?? 0;
        const speed01 = Math.min(1, Math.max(0, (car.speed - 16) / 48));
        const wid = -2000 - k;
        const rate = (wet > 0.18 ? 14 + 26 * speed01 * wet : 7 + 16 * speed01) * Math.max(0.4, d);
        let wa = (this.acc.get(wid) ?? Math.random()) + rate * dt;
        const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
        const rx = -fz, rz = fx;
        while (wa >= 1) {
          wa -= 1;
          const sideSign = Math.random() < 0.5 ? -1 : 1;
          const across = sideSign * (0.25 + Math.random() * 0.75) * car.halfWidth;
          const x = car.x - fx * (car.halfLength + 0.2) + rx * across;
          const z = car.z - fz * (car.halfLength + 0.2) + rz * across;
          const outV = sideSign * (0.8 + Math.random() * 1.4) * (0.5 + 0.5 * speed01);
          const dragBack = 0.28 + Math.random() * 0.12;
          if (wet > 0.18) {
            // F1 wet-track roostertail spray arching behind rear wheels & wing
            const s = 0.84 + Math.random() * 0.12;
            this.wake.spawn(x, car.y + 0.28 + Math.random() * 0.32, z,
              car.vx * dragBack + rx * outV, 1.3 + Math.random() * 1.7 * speed01, car.vz * dragBack + rz * outV,
              0.85 + Math.random() * 0.65, (0.55 + 0.35 * speed01) * big, (2.4 + 1.1 * speed01) * big,
              Math.min(0.36, (0.14 + 0.22 * wet) * (0.45 + 0.55 * speed01)), s * 0.94, s * 0.98, s * 1.04, 1.5, 0.35);
          } else {
            // subtle ground-hugging backlit road-dust & diffuser wake vortex
            const v = 0.86 + Math.random() * 0.22;
            this.wake.spawn(x, car.y + 0.2 + Math.random() * 0.18, z,
              car.vx * dragBack + rx * outV + (Math.random() - 0.5) * 0.8, 0.32 + Math.random() * 0.55 * speed01, car.vz * dragBack + rz * outV + (Math.random() - 0.5) * 0.8,
              0.95 + Math.random() * 0.75, (0.48 + 0.28 * speed01) * big, (2.1 + 1.15 * speed01) * big,
              (0.11 + 0.12 * speed01) * (0.8 + Math.random() * 0.35), 0.76 * v, 0.71 * v, 0.62 * v, 1.45, 0.16);
          }
        }
        this.acc.set(wid, wa);
      }
    }
    // electric cyan nitro boost embers streaming behind the car
    if (car.boosting && car.speed > 6) {
      const bid = -1000 - k;
      let ba = (this.acc.get(bid) ?? 0) + 34 * Math.max(0.5, d) * dt;
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      const rx = -fz, rz = fx;
      while (ba >= 1) {
        ba -= 1;
        const side = (Math.random() - 0.5) * car.halfWidth * 0.8;
        const x = car.x - fx * (car.halfLength + 0.15) + rx * side;
        const z = car.z - fz * (car.halfLength + 0.15) + rz * side;
        this.sparks.spawn(x, car.y + 0.24 + Math.random() * 0.14, z,
          car.vx * 0.25 - fx * 9 + (Math.random() - 0.5) * 2.2, 0.25 + Math.random() * 0.9, car.vz * 0.25 - fz * 9 + (Math.random() - 0.5) * 2.2,
          0.18 + Math.random() * 0.16, 0.042, 0, 1, 0.8, 3.6, 5.0, 1.4, -0.8);
      }
      this.acc.set(bid, ba);
    }
    if (car.scrape > 2) {
      const id = -1 - k;
      let a = (this.acc.get(id) ?? 0) + Math.min(40, car.scrape * 4) * Math.max(0.5, d) * dt;
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      const rx = -fz * car.scrapeSide, rz = fx * car.scrapeSide; // towards the wall
      while (a >= 1) {
        a -= 1;
        const along = (Math.random() - 0.3) * car.halfLength * 1.6;
        const x = car.x + rx * car.halfWidth + fx * along, z = car.z + rz * car.halfWidth + fz * along;
        const spd = 0.55 + Math.random() * 0.35;
        this.sparks.spawn(x, car.y + 0.35 + Math.random() * 0.3, z,
          car.vx * spd - rx * 2 + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, car.vz * spd - rz * 2 + (Math.random() - 0.5) * 3,
          0.25 + Math.random() * 0.35, 0.035, 0, 1, 4.5, 2.6, 1.1, 0.6, -9.8);
      }
      this.acc.set(id, a);
    }
  }

  /** Move everything on by dt (0 holds the moment: a paused replay, photo mode). light: the
   * colour of daylight on the smoke. time: the race time the skid marks show up to. */
  update(dt: number, light: THREE.Color, time: number) {
    this.smoke.material.color.copy(light);
    this.wake.material.color.copy(light);
    this.smoke.update(dt);
    this.wake.update(dt);
    this.sparks.update(dt);
    this.marks.uTime.value = time;
    this.marks.flush();
  }

  /** A seek or a cut: puffs in the air belong to another moment. */
  clearAir() {
    this.smoke.clear();
    this.wake.clear();
    this.sparks.clear();
    this.acc.clear();
    this.markS.length = 0;
    this.marks.breakAll();
  }

  /** A rewind ended at race time t: the marks laid after it never happened. */
  cut(t: number) {
    this.clearAir();
    this.marks.cut(t);
  }

  /** A restart or a new event. */
  clear() {
    this.clearAir();
    this.marks.clear();
  }

  dispose() {
    this.marks.dispose();
    this.smoke.dispose();
    this.wake.dispose();
    this.sparks.dispose();
  }
}
