// After the finish on an open route: a finished car (rival or player) is driven to a smooth
// stop at its own spot on the run-off (RouteDef.runoff), in its own lane, behind the cars that
// finished before it. It never reverses, and never brakes hard enough to lock a wheel (and leave
// marks and smoke) unless only that keeps it off the car ahead.

import type { DriveInput } from '../core/input';
import type { Vehicle } from '../car/physics';
import type { Track } from '../world/track';
import { clamp, lerp, smoothstep, wrapAngle } from '../core/math';

export const STOP = {
  /** lane centres, m right of the centre line */
  lane: 3.2,
  /** spot spacing in a lane, centre to centre (cars are 3.9-4.75 m long) */
  gap: 10,
  /** spot spacing to and from the player's spot, either lane: the results orbit (8.5 m) stays clear */
  playerGap: 13,
  /** planned deceleration, m/s^2: dry and wet (FACTS 7.1, 7.5: brake 0.5 gives 5.5-7.0 dry, 0.7 gives 6.45+ wet) */
  plan: 6.0,
  planWet: 5.0,
  /** the brake never goes over this while stopping normally: a lock (and its marks and smoke) needs more than 0.8 */
  brakeMax: 0.75,
  /** ...and this when only a lock can stop it short of the car ahead */
  brakeEmergency: 1,
  /** brake per unit of deceleration (m/s^2), for the feed-forward: FACTS 7.1 gives 11-14.5 */
  perBrake: 12,
  /** brake rate limits, per second */
  brakeUp: 2.0,
  brakeDown: 3.0,
  /** brake held at rest: <= 0.5 never selects reverse, and any brake pins a stopped car (physics.ts) */
  hold: 0.3,
  /** bumper-to-bumper gap kept behind the car ahead in the lane */
  standstill: 3.5,
  /** below this forward speed (m/s) the brake stays at hold: physics.ts selects reverse at brake > 0.5 under 0.8 */
  reverseBelow: 1.5,
  /** never into a bend faster than this share of the grip allows (a stop that starts mid-route,
   *  when the sun sets before the line, can meet a hairpin before its spot) */
  curveGrip: 0.85,
  /** slowed well short of the spot with nothing close ahead: roll back up to at most this (m/s) */
  resumeMax: 20,
};

/** Where a finished car's centre comes to rest. */
export interface StopSpot {
  /** metres along the road (track.sAt scale) */
  s: number;
  /** lateral offset of the lane, m */
  lane: number;
}

/** Along-road position of a car on the track's sAt scale, to the centimetre. */
export function alongS(t: Track, car: Vehicle) {
  const i = car.index;
  return t.sAt(i) + (car.x - t.x[i]) * t.tx[i] + (car.z - t.z[i]) * t.tz[i];
}

/** the stop each finished car is driving, so a car behind can see where the one ahead will stop */
const STOPPING = new WeakMap<Vehicle, FinishStop>();

export class FinishStop {
  readonly car: Vehicle;
  readonly track: Track;
  readonly spot: StopSpot;
  private readonly plan: number;
  private readonly wet: number;
  private s0: number;
  private lat0: number;
  private readonly blend: number;
  private brake = 0;
  private resting = false;
  /** the most the controller asked of the brake (for tests and measurements) */
  maxBrake = 0;
  /** steps spent in an emergency stop (for tests) */
  emergencies = 0;
  /** seconds spent off the asphalt or in the water (Race puts the car back on its spot after 3) */
  lost = 0;
  input: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: true };

  constructor(car: Vehicle, track: Track, spot: StopSpot, wet: number) {
    this.car = car;
    this.track = track;
    this.spot = spot;
    this.wet = clamp(wet, 0, 1);
    this.plan = lerp(STOP.plan, STOP.planWet, this.wet);
    this.s0 = alongS(track, car);
    this.lat0 = car.lat;
    // ease into the lane over about two seconds of travel
    this.blend = clamp(car.speed * 2, 40, 90);
    STOPPING.set(car, this);
  }

  /** The lateral offset this car aims for at along-road position s. */
  latAt(s: number) {
    return lerp(this.lat0, this.spot.lane, smoothstep(0, this.blend, s - this.s0));
  }

  /** others: every other car in the race (finished or not). */
  update(dt: number, others: Vehicle[]): DriveInput {
    const car = this.car, t = this.track, inp = this.input;
    const v = Math.max(0, car.forwardSpeed);
    const s = alongS(t, car);
    inp.handbrake = false; inp.wing = false; inp.throttle = 0;

    const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
    const look = clamp(7 + v * 0.5, 9, 42);

    // ---- a car alongside, on the side our lane is: hold this line until it has gone by (and if it
    // is level or ahead, ease off to let it go). Photo finishes three abreast, a late lane change ----
    let holdLat = NaN, yieldA = 0;
    const toLane = this.spot.lane - car.lat;
    for (const o of others) {
      if (o === car) continue;
      const f = (o.x - car.x) * sinH + (o.z - car.z) * cosH;
      if (Math.abs(f) > (car.def.length + o.def.length) / 2 + 2) continue;
      const dl = o.lat - car.lat;
      const need = (car.def.width + o.def.width) / 2 + 0.8;
      const inWay = Math.sign(dl) === Math.sign(toLane) && Math.abs(dl) < need + Math.abs(toLane);
      if (!inWay && Math.abs(dl) >= need) continue;
      // the line to hold: here, or a car's width clear of it when it is closer than that (still on
      // the asphalt, and never towards it)
      const edge = t.halfW[car.index] - car.def.width / 2 - 0.3;
      let keep = Math.abs(dl) < need ? clamp(o.lat - Math.sign(dl) * need, -edge, edge) : car.lat;
      if ((keep - car.lat) * dl > 0) keep = car.lat;
      holdLat = Number.isNaN(holdLat) ? keep : dl > 0 ? Math.min(holdLat, keep) : Math.max(holdLat, keep);
      if (f > -0.5) yieldA = 2;
    }
    if (!Number.isNaN(holdLat)) {
      // the lane change starts again from this line once the way is clear
      this.lat0 = holdLat;
      this.s0 = s + look;
    }

    // ---- steering: Stanley on the lane path (as AIDriver does on its line) ----
    const i = car.index;
    const ds = t.ds;
    const pathPt = (k: number) => {
      const kk = t.idx(k), o = this.latAt(t.sAt(kk));
      return [t.x[kk] + t.rx[kk] * o, t.z[kk] + t.rz[kk] * o];
    };
    const pre = i + Math.round((2 + v * 0.12) / ds);
    // a wider window at speed: the lane's small kinks (the old road end's) are driven straight
    const w = clamp(Math.round((v * 0.3) / ds), 4, 14);
    const p0 = pathPt(pre - w), p1 = pathPt(pre), p2 = pathPt(pre + w);
    const ax = p1[0] - p0[0], az = p1[1] - p0[1], bx = p2[0] - p1[0], bz = p2[1] - p1[1], cx = p2[0] - p0[0], cz = p2[1] - p0[1];
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), lc = Math.hypot(cx, cz);
    const kappa = la * lb * lc > 1e-6 ? (2 * (ax * bz - az * bx)) / (la * lb * lc) : 0;
    const pathHd = lc > 1e-3 ? Math.atan2(cx, cz) : car.heading;
    const offHere = lerp(this.latAt(s), this.latAt(s + look), 0.35);
    const wb = car.a + car.b;
    const eLat = car.lat - offHere;
    const eHead = wrapAngle(car.heading - pathHd);
    const delta = Math.atan(wb * kappa) * 1.12 + eHead * 0.9 - Math.atan((1.4 * eLat) / (v + 3)) - car.yawRate * 0.02;
    inp.steer = v < 0.5 ? 0 : clamp(delta / car.maxSteerAt(v), -1, 1);

    // ---- speed: stop at the spot, never closer than standstill to the car ahead in the lane ----
    const toSpot = this.spot.s - s;
    let aReq = toSpot > 0.6 ? (v * v) / (2 * (toSpot - 0.5)) : v > 0.3 ? 99 : 0;
    aReq = Math.max(aReq, yieldA);
    // the road ahead: never into a bend faster than the grip allows with a margin
    {
      const gripLat = STOP.curveGrip * 8 * lerp(1, 0.8, this.wet);
      const reach = Math.min(Math.round(((v * v) / (2 * this.plan) + 20) / t.ds), 200);
      for (let m = 2; m <= reach; m += 2) {
        const kap = Math.abs(t.curv[t.idx(car.index + m)]);
        const vc = Math.sqrt(gripLat / Math.max(kap, 1e-4));
        if (v > vc) aReq = Math.max(aReq, (v * v - vc * vc) / (2 * Math.max(m * t.ds - 4, 2)));
      }
    }
    let lead: Vehicle | null = null, leadGap = Infinity;
    for (const o of others) {
      if (o === car) continue;
      const f = (o.x - car.x) * sinH + (o.z - car.z) * cosH;
      // cars alongside are the hold above; this is for the ones in front
      if (f <= (car.def.length + o.def.length) / 2 || f > 150) continue;
      const so = alongS(t, o);
      if (Math.abs(o.lat - this.latAt(so)) > (car.def.width + o.def.width) / 2 + 0.6) continue;
      const gap = f - (car.def.length + o.def.length) / 2;
      if (gap < leadGap) { leadGap = gap; lead = o; }
    }
    let emergency = false;
    if (lead) {
      const vl = Math.max(0, lead.forwardSpeed * Math.cos(wrapAngle(lead.heading - car.heading)));
      const room = leadGap - STOP.standstill;
      if (v > vl) {
        // stop short of where the car ahead will stop: braking as planned, or, when it is itself
        // stopping for the finish, no sooner than its own spot (it never stops short of that unless
        // a car ahead of it makes it, and that car's spot is further on still)
        const ahead = STOPPING.get(lead);
        let dLead = (vl * vl) / (2 * this.plan * 1.1);
        if (ahead && !ahead.atRest) dLead = Math.max(dLead, ahead.spot.s - alongS(t, lead));
        const aStop = room + dLead > 0.3 ? (v * v) / (2 * (room + dLead)) : 99;
        // ...and never close on it faster than this gap allows, even while it rolls on
        const aClose = room > 0.3 ? ((v - vl) * (v - vl)) / (2 * room) : 99;
        const aF = Math.max(aStop, aClose);
        if (aF > aReq) aReq = aF;
        if (aF > this.plan * 1.25) emergency = true;
      }
    }
    // brake once the spot (or the car ahead) asks for most of the planned deceleration;
    // until then roll on, as a driver lifting after the line would
    let want = 0;
    const grav = -9.81 * Math.sin(car.groundPitch ?? 0); // + when the road falls ahead
    if (aReq >= this.plan * 0.85 || this.brake > 0.02 || toSpot < 25 || yieldA > 0) {
      want = (aReq + Math.max(0, grav)) / STOP.perBrake;
      // feedback: too fast for the planned stop
      const vRef = Math.sqrt(2 * this.plan * Math.max(0, toSpot - 0.5));
      if (v > vRef) want += (v - vRef) * 0.08;
    }
    // friction circle: braking and cornering share the grip (about 1 g dry; keep within 80 %)
    const aLat = v * v * Math.abs(kappa);
    const grip = 8 * lerp(1, 0.8, this.wet);
    const aLong = Math.sqrt(Math.max(1, grip * grip - aLat * aLat));
    if (!emergency) want = Math.min(want, (aLong + Math.max(0, grav)) / STOP.perBrake);
    if (car.drifting || Math.abs(car.slip) > 0.15) want = Math.min(want, 0.25); // let a slide straighten first
    const cap = emergency ? STOP.brakeEmergency : STOP.brakeMax;
    want = clamp(want, 0, cap);
    // well short of the planned speed for the spot (after a hold, a yield or a stop behind a car that
    // has since moved on) and nothing close ahead: roll back up towards it, never above 20 m/s
    if (!this.resting && !emergency && toSpot > 20 && (!lead || leadGap > 40)) {
      const vRef = Math.min(STOP.resumeMax, Math.sqrt(2 * this.plan * 0.7 * Math.max(0, toSpot - 0.5)));
      if (v < vRef - 3) { want = 0; this.brake = Math.min(this.brake, 0.05); inp.throttle = clamp(0.06 * (vRef - v), 0, 0.5); }
    }
    // short of the spot and nearly stopped: creep up to it
    if (!this.resting && v < 1.5 && toSpot > 3 && (!lead || leadGap > STOP.standstill + 2)) {
      want = 0;
      inp.throttle = clamp(0.12 + 0.03 * toSpot, 0.12, 0.35);
    }
    if (v < 0.4 && (toSpot < 3 || (lead && leadGap < STOP.standstill + 2))) this.resting = true;
    // stopped behind a car that has since moved on: close up to the spot
    if (this.resting && toSpot > 3 && (!lead || leadGap > STOP.standstill + 4)) this.resting = false;
    if (this.resting) { want = STOP.hold; inp.throttle = 0; this.brake = STOP.hold; }
    else this.brake += clamp(want - this.brake, -STOP.brakeDown * dt, STOP.brakeUp * dt * (emergency ? 3 : 1));
    // brake over 0.5 below 0.8 m/s selects reverse (physics.ts), where the brake drives the car
    // backwards: never ask for it that slow
    if (v < STOP.reverseBelow) this.brake = Math.min(this.brake, STOP.hold);
    // ...and if reverse got selected all the same (a shove), a touch of throttle takes it out
    if (car.gear < 0) { this.brake = 0; inp.throttle = Math.max(inp.throttle, 0.15); }
    inp.brake = this.brake;
    this.maxBrake = Math.max(this.maxBrake, this.brake);
    if (emergency) this.emergencies++;
    return inp;
  }

  get atRest() { return this.resting; }
}
