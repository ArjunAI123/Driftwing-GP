import Foundation

/// Physics constants. Races always use `.standard`; a lesson may override a few of them
/// (see DECISIONS.md §4) and says so on screen.
public struct PhysicsParams: Sendable, Equatable, Codable {
    /// Gravity on Planet Apex, m/s² (Earth is 9.81).
    public var G = 24.0
    public var vmax = 86.0
    public var boostV = 24.0
    public var acc = 30.0
    public var boostAcc = 46.0
    /// Brake deceleration, m/s².
    public var brake = 58.0
    public var revMax = 16.0
    /// Rolling deceleration with no pedal pressed, m/s².
    public var coast = 2.4
    public var grip = 9.0
    public var driftGrip = 4.2
    public var carHalfW = 1.1
    public var wallH = 2.2
    public init() {}
    public static let standard = PhysicsParams()
}

/// The deterministic simulation (`CORE.step` + the course kit's wrap), fixed 1/120 s step.
public enum Sim {
    public static let DT = 1.0 / 120
    public static let DS = 1.0
    public static let physicsVersion = 2

    public static func yawMax(_ v0: Double) -> Double { let v = abs(v0); return 2.7 / (1 + v / 26) + 0.45 }

    public static func placeAt(_ T: Track, _ c: inout Car, _ i: Int, _ speed: Double) {
        c.idx = i
        c.x = Double(T.px[i]) + Double(T.ux[i]) * 0.45; c.y = Double(T.py[i]) + Double(T.uy[i]) * 0.45; c.z = Double(T.pz[i]) + Double(T.uz[i]) * 0.45
        c.fx = Double(T.tx[i]); c.fy = Double(T.ty[i]); c.fz = Double(T.tz[i])
        c.ux = Double(T.ux[i]); c.uy = Double(T.uy[i]); c.uz = Double(T.uz[i])
        c.vx = c.fx * speed; c.vy = c.fy * speed; c.vz = c.fz * speed
        c.ground = true; c.airT = 0; c.fallT = 0; c.boostT = 0; c.steerS = 0; c.armed = false; c.gliding = false; c.ringT = 0
    }

    /// Respawn at the last gate (the player pressing "respawn"); also drops a drift charge.
    public static func respawn(_ T: Track, _ c: inout Car) {
        if T.kit { c.sinkT = 0; CourseKit.driftReset(&c) }
        baseRespawn(T, &c)
    }

    /// The core respawn used when the car falls (the web step calls this one, not the kit's).
    static func baseRespawn(_ T: Track, _ c: inout Car) {
        placeAt(T, &c, c.respIdx, c.respSpeed)
        c.respawns += 1
        c.events.append(.respawn)
    }

    /// Continuous race progress in laps.
    public static func progress(_ T: Track, _ c: Car) -> Double {
        var frac = Double(c.idx) / Double(T.N)
        if c.nextCp == 0 && frac > 0.6 { frac = 0 }
        return Double(c.lap) + frac
    }

    /// One physics step (the course kit's `C.step`).
    public static func step(_ T: Track, _ c: inout Car, _ inp: CarInput, _ P: PhysicsParams = .standard) {
        precondition(T.kit, "every ported course is a kit course")
        let H = T.hazard
        if let H, c.sinkT > 0 {
            // sinking: the car settles into the hazard, the clock keeps running, then it returns to the road
            c.sinkT -= DT
            let k = exp(-7 * DT); c.vx *= k; c.vz *= k; c.vy = -1.6
            c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT
            c.speed = JSMath.hypot(c.vx, c.vy, c.vz); c.vf = c.speed; c.slip = 0
            if c.started && !c.finished { c.time += DT }
            if c.sinkT <= 0 {
                let si = CourseKit.safeIndex(T, c.lastRoad)
                placeAt(T, &c, si, H.speed); c.sinkT = 0; c.respawns += 1; c.lastRoad = si; c.events.append(.respawn)
            }
            return
        }
        let wasGround = c.ground
        baseStep(T, &c, inp, P)
        // continuous rolling contact: small crests never lift the wheels
        if (T.def.rolling || T.def.refined) && wasGround && !c.ground && !c.gliding {
            let S = c.S
            if S.flag & 1 == 0 && abs(S.l) <= T.hw + 0.3 && S.h > 0 && S.h < 0.6 {
                c.x -= S.nx * S.h; c.y -= S.ny * S.h; c.z -= S.nz * S.h
                let vn = c.vx * S.nx + c.vy * S.ny + c.vz * S.nz
                if vn > 0 { c.vx -= S.nx * vn; c.vy -= S.ny * vn; c.vz -= S.nz * vn }
                c.ground = true; c.airT = 0
            }
        }
        CourseKit.drift(T, &c, inp)
        if let H {
            if c.ground { c.lastRoad = c.idx }
            else if c.y <= H.y + 0.35 {
                c.sinkT = H.sink; c.fallT = 0; c.gliding = false; c.armed = false; c.sinkKind = H.kind
                c.sinkX = c.x; c.sinkZ = c.z; c.events.append(H.kind == .lava ? .lava : .water)
            } else { c.fallT = 0 } // the hazard below catches every fall
        }
    }

    // swiftlint:disable:next function_body_length cyclomatic_complexity
    static func baseStep(_ T: Track, _ c: inout Car, _ inp: CarInput, _ P: PhysicsParams) {
        let dt = DT, G = P.G
        let sr = JSMath.or(inp.rate, 7)
        c.steerS += max(-dt * sr, min(dt * sr, inp.steer - c.steerS))
        if abs(inp.steer) > 0.95 && abs(c.steerS) < abs(inp.steer) { c.steerS += (inp.steer - c.steerS) * 0.02 }
        T.surf(c.x, c.y, c.z, hint: c.idx, into: &c.S)
        let prevIdx = c.idx; c.idx = c.S.i
        var road = c.S.flag & 1 == 0 && abs(c.S.l) <= T.hw + 0.3
        let contact = road && (c.ground || (c.airT < 0.12 && c.S.h < 0.6))
        if c.boostT > 0 { c.boostT -= dt }
        if contact { c.armed = c.S.flag & 8 != 0 || (c.armed && c.airT > 0) }
        if c.ringT > 0 { c.ringT -= dt }
        if contact && c.S.flag & 2 != 0 && abs(c.S.l) < T.hw {
            if !c.onBoostPad { c.events.append(.boost) }
            c.onBoostPad = true; c.boostT = 1.6
        } else { c.onBoostPad = false }

        let st = c.st ?? .baseline
        if contact {
            let nx = c.S.nx, ny = c.S.ny, nz = c.S.nz
            let fd = c.fx * nx + c.fy * ny + c.fz * nz
            var fx = c.fx - nx * fd, fy = c.fy - ny * fd, fz = c.fz - nz * fd
            var fl = JSMath.or(JSMath.hypot(fx, fy, fz), 1)
            fx /= fl; fy /= fl; fz /= fl
            var rx = fy * nz - fz * ny, ry = fz * nx - fx * nz, rz = fx * ny - fy * nx
            var vf = c.vx * fx + c.vy * fy + c.vz * fz, vl = c.vx * rx + c.vy * ry + c.vz * rz
            var vn = c.vx * nx + c.vy * ny + c.vz * nz
            if vn < 0 && c.ground { vn = 0 }
            // steering
            let yaw = c.steerS * min(1, abs(vf) / 5) * yawMax(vf) * st.hnd * (vf < -0.5 ? -1 : 1) * (inp.hb ? 1.18 : 1)
            fx += rx * yaw * dt; fy += ry * yaw * dt; fz += rz * yaw * dt
            fl = JSMath.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl
            rx = fy * nz - fz * ny; ry = fz * nx - fx * nz; rz = fx * ny - fy * nx
            let vx = c.vx, vy = c.vy, vz = c.vz
            vf = vx * fx + vy * fy + vz * fz; vl = vx * rx + vy * ry + vz * rz
            // engine & brakes
            let boosting = c.boostT > 0, vmax = P.vmax * st.spd + (boosting ? P.boostV : 0)
            if inp.thr > 0 && vf >= -0.5 {
                let r = max(0, min(1.2, vf / vmax))
                vf += inp.thr * (P.acc * st.acc * (1 - r * r) + 6 * (1 - r)) * dt
            }
            if boosting { vf += (vf < vmax ? P.boostAcc : 4) * dt }
            if inp.brk > 0 {
                if vf > 1 { vf -= P.brake * inp.brk * dt }
                else if vf > -P.revMax { vf -= 14 * inp.brk * dt }
            }
            if inp.thr == 0 && inp.brk == 0 { let cd = P.coast * dt; vf = abs(vf) < cd ? 0 : vf - JSMath.sign(vf) * cd }
            if vf > vmax + 2 { vf -= (vf - vmax) * 0.8 * dt }
            // lateral grip
            let grip = (inp.hb ? P.driftGrip : P.grip) * st.hgrip
            var vl2 = vl * exp(-grip * dt)
            let maxSlide = abs(vf) * (inp.hb ? 0.3 : 0.45) + 1.5
            if abs(vl2) > maxSlide { vl2 = JSMath.sign(vl2) * maxSlide }
            vf -= abs(vl - vl2) * (inp.hb ? 0.05 : 0.12)
            c.slip = abs(vl2)
            vl = vl2
            c.vx = fx * vf + rx * vl + nx * vn; c.vy = fy * vf + ry * vl + ny * vn; c.vz = fz * vf + rz * vl + nz * vn
            // gravity along the slope
            let gd = -G * ny
            c.vx += (0 - nx * gd) * dt; c.vy += (-G - ny * gd) * dt; c.vz += (0 - nz * gd) * dt
            c.fx = fx; c.fy = fy; c.fz = fz; c.vf = vf
            let k = min(1, dt * 18)
            c.ux += (nx - c.ux) * k; c.uy += (ny - c.uy) * k; c.uz += (nz - c.uz) * k
        } else if c.gliding || (c.armed && c.S.flag & 16 != 0) {
            if !c.gliding {
                c.gliding = true; c.events.append(.glide)
                let hv0 = JSMath.or(JSMath.hypot(c.vx, c.vz), 1)
                c.gv = JSMath.hypot(c.vx, c.vy, c.vz); c.gp = max(-0.4, min(0.35, atan2(c.vy, hv0)))
                c.fx = c.vx / hv0; c.fz = c.vz / hv0
            }
            // gas dives (gain speed), brake climbs (spend speed); steering yaws and banks
            let target = -0.06 + (inp.brk - inp.thr) * 0.34
            c.gp += max(-dt * 1.1, min(dt * 1.1, target - c.gp))
            let fh2 = JSMath.or(JSMath.hypot(c.fx, c.fz), 1)
            var hx = c.fx / fh2, hz = c.fz / fh2
            let yr = c.steerS * 1.05 * dt
            hx += -hz * yr; hz += hx * yr
            let hl = JSMath.hypot(hx, hz); hx /= hl; hz /= hl
            c.gv += (-G * 0.85 * sin(c.gp) - 0.0006 * c.gv * c.gv) * dt
            if c.ringT > 0 { c.gv = max(c.gv, c.ringV) }
            let cp = cos(c.gp), sp = sin(c.gp)
            c.vx = hx * c.gv * cp; c.vy = c.gv * sp; c.vz = hz * c.gv * cp
            c.fx = hx * cp; c.fy = sp; c.fz = hz * cp
            let bnk = -c.steerS * 0.45, k3 = min(1, dt * 4)
            c.ux += (-hz * sin(bnk) * -1 - c.ux) * k3; c.uy += (cos(bnk) - c.uy) * k3; c.uz += (hx * sin(bnk) * -1 - c.uz) * k3
            c.vf = c.gv; c.slip = 0
            if c.gv < 24 { c.gliding = false; c.armed = false; c.events.append(.stall) }
        } else {
            c.vy -= G * dt
            let ay = c.steerS * 1.1 * dt, cs = cos(ay), sn = sin(ay)
            let nfx = c.fx * cs + c.fz * sn, nfz = -c.fx * sn + c.fz * cs
            c.fx = nfx; c.fz = nfz
            let hv = JSMath.hypot(c.vx, c.vz)
            if hv > 1 {
                let pitch = atan2(c.vy, hv) * 0.6
                let fh = JSMath.or(JSMath.hypot(c.fx, c.fz), 1)
                c.fy += (tan(pitch) * fh - c.fy) * min(1, dt * 3)
                let fl2 = JSMath.hypot(c.fx, c.fy, c.fz); c.fx /= fl2; c.fy /= fl2; c.fz /= fl2
            }
            let k2 = min(1, dt * 1.5)
            c.ux += (0 - c.ux) * k2; c.uy += (1 - c.uy) * k2; c.uz += (0 - c.uz) * k2
            c.vf = c.vx * c.fx + c.vy * c.fy + c.vz * c.fz; c.slip = 0
        }
        let ul = JSMath.hypot(c.ux, c.uy, c.uz); c.ux /= ul; c.uy /= ul; c.uz /= ul

        // integrate
        let ox = c.x, oy = c.y, oz = c.z
        c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt
        T.surf(c.x, c.y, c.z, hint: c.idx, into: &c.S)
        c.idx = c.S.i
        road = c.S.flag & 1 == 0 && abs(c.S.l) <= T.hw + 0.3
        let wasGround = c.ground
        if road && c.S.h <= 0 && c.S.h > -3 {
            let S = c.S
            c.x -= S.nx * S.h; c.y -= S.ny * S.h; c.z -= S.nz * S.h
            let vn2 = c.vx * S.nx + c.vy * S.ny + c.vz * S.nz
            if vn2 < 0 {
                if !wasGround && c.airT > 0.25 {
                    c.landImpact = -vn2; c.events.append(.land)
                    let keep = 1 - min(0.12, -vn2 * 0.004); c.vx *= keep; c.vy *= keep; c.vz *= keep
                }
                c.vx -= S.nx * vn2; c.vy -= S.ny * vn2; c.vz -= S.nz * vn2
            }
            c.ground = true; c.airT = 0
            if c.gliding { c.gliding = false; c.events.append(.landGlide) }
            c.armed = false
        } else {
            c.ground = false; c.airT += dt
        }
        // walls
        let S = c.S
        let walls = S.flag & 5 == 0
        let lim = T.hw - P.carHalfW
        if walls && abs(S.l) > lim && S.h < P.wallH && S.h > -2 {
            let sg: Double = S.l > 0 ? 1 : -1, pen = S.l - sg * lim
            c.x -= S.rx * pen; c.y -= S.ry * pen; c.z -= S.rz * pen
            let vlat = c.vx * S.rx + c.vy * S.ry + c.vz * S.rz
            // while touching, ease a nose that points into the wall back along it
            let into = (c.fx * S.rx + c.fy * S.ry + c.fz * S.rz) * sg
            if into > 0.02 && abs(c.vf) > 3 {
                let td0 = c.fx * S.tx + c.fy * S.ty + c.fz * S.tz, s0: Double = td0 >= 0 ? 1 : -1, ka = min(1, dt * 3.2 * into)
                c.fx += (S.tx * s0 - c.fx) * ka; c.fy += (S.ty * s0 - c.fy) * ka; c.fz += (S.tz * s0 - c.fz) * ka
                let fl0 = JSMath.hypot(c.fx, c.fy, c.fz); c.fx /= fl0; c.fy /= fl0; c.fz /= fl0
            }
            if vlat * sg > 0 {
                // slide along the wall; only hard hits get a small rebound
                let imp = abs(vlat), rest = imp > 14 ? 0.12 : 0
                c.vx -= S.rx * vlat * (1 + rest); c.vy -= S.ry * vlat * (1 + rest); c.vz -= S.rz * vlat * (1 + rest)
                let scrub = 1 - min(0.18, imp * 0.006); c.vx *= scrub; c.vy *= scrub; c.vz *= scrub
                if imp > 7 && c.wallT <= 0 {
                    c.wallImpact = imp; c.events.append(.wall); c.wallT = 0.4
                    let td = c.fx * S.tx + c.fy * S.ty + c.fz * S.tz, s2: Double = td >= 0 ? 1 : -1, k = min(0.3, imp * 0.012)
                    c.fx += (S.tx * s2 - c.fx) * k; c.fy += (S.ty * s2 - c.fy) * k; c.fz += (S.tz * s2 - c.fz) * k
                    let fl3 = JSMath.hypot(c.fx, c.fy, c.fz); c.fx /= fl3; c.fy /= fl3; c.fz /= fl3
                }
            }
        }
        if c.wallT > 0 { c.wallT -= dt }
        c.speed = JSMath.hypot(c.vx, c.vy, c.vz)
        // boost rings
        if !T.rings.isEmpty && !c.ground {
            for q in 0..<T.rings.count {
                let rg = T.rings[q], di = (c.idx - rg.i + T.N) % T.N
                if di > 30 && di < T.N - 30 { continue }
                let d0 = (ox - rg.x) * rg.nx + (oy - rg.y) * rg.ny + (oz - rg.z) * rg.nz
                let d1 = (c.x - rg.x) * rg.nx + (c.y - rg.y) * rg.ny + (c.z - rg.z) * rg.nz
                if d0 < 0 && d1 >= 0 {
                    let qx = c.x - rg.x - rg.nx * d1, qy = c.y + 0.5 - rg.y - rg.ny * d1, qz = c.z - rg.z - rg.nz * d1
                    if qx * qx + qy * qy + qz * qz < rg.r * rg.r && c.ringHit[q] != c.lap {
                        c.ringHit[q] = c.lap; c.ringsHit += 1; c.ringT = 0.5
                        let sp0 = JSMath.hypot(c.vx, c.vy, c.vz), sp1 = min(125, sp0 * 1.5)
                        c.ringV = sp1
                        if c.gliding { c.gv = sp1 } else { let kk = sp1 / JSMath.or(sp0, 1); c.vx *= kk; c.vy *= kk; c.vz *= kk }
                        c.lastRing = q; c.events.append(.ring)
                    }
                }
            }
        }
        // falling
        let S2 = c.S
        let fallen = c.gliding
            ? (S2.h < -28 || abs(S2.l) > T.hw + 90 || c.y < T.groundY - 1)
            : (S2.h < -9 || (abs(S2.l) > T.hw + 4 && S2.h < -2.5) || c.y < T.groundY - 1 || abs(S2.l) > T.hw + 40)
        if fallen { c.fallT += dt; if c.fallT > 0.55 { baseRespawn(T, &c) } }

        // race progress
        if c.started && !c.finished {
            c.time += dt
            let N = T.N, fwd = (c.idx - prevIdx + N) % N
            if fwd > 0 && Double(fwd) < Double(N) / 2 {
                let K = T.cps.count
                if c.nextCp < K {
                    let cp = T.cps[c.nextCp], rel = (cp - prevIdx + N) % N
                    if rel > 0 && rel <= fwd {
                        // a gate counts between its posts; airborne and gliding cars always score it
                        if abs(c.S.l) <= T.hw + 2.5 || !c.ground || c.gliding {
                            c.splits.append(c.time); c.respIdx = cp; c.respSpeed = max(0, c.vf); c.nextCp += 1
                            c.events.append(.checkpoint)
                        } else if c.cpMissAt != cp { c.cpMissAt = cp; c.events.append(.checkpointMiss) }
                    } else {
                        // crossing the gate after the one we owe means one was skipped
                        let cpN = c.nextCp + 1 < K ? T.cps[c.nextCp + 1] : 0, relN = (cpN - prevIdx + N) % N
                        if relN > 0 && relN <= fwd && c.cpMissAt != cpN { c.cpMissAt = cpN; c.events.append(.checkpointMiss) }
                    }
                } else if prevIdx + fwd >= N {
                    c.splits.append(c.time); c.lap += 1; c.nextCp = 0; c.respIdx = 0; c.respSpeed = max(0, c.vf)
                    c.events.append(.lap)
                }
            }
        }
    }
}
