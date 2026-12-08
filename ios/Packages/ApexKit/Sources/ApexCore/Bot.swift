import Foundation

/// The reference driver (`CORE.bot` + the course kit's glider landing). Drives medal laps,
/// the menu demo, Assist mode and the automated lesson tests.
public enum Bot {
    public static func drive(_ T: Track, _ c: Car, _ inp: inout CarInput) {
        base(T, c, &inp)
        // once the glide gap is behind it, the bot sets the car down on the road ahead
        if T.kit && c.gliding && T.flag[c.idx] & 16 == 0 {
            let j = (c.idx + 50) % T.N, want = atan2(Double(T.py[j]) + 0.4 - c.y, 50)
            inp.thr = want < c.gp - 0.03 ? 1 : 0; inp.brk = want > c.gp + 0.03 ? 1 : 0
        }
    }

    public static func drive(_ T: Track, _ c: Car) -> CarInput { var i = CarInput(); drive(T, c, &i); return i }

    static func base(_ T: Track, _ c: Car, _ inp: inout CarInput) {
        inp.rate = 7
        if c.gliding {
            var tgt: (r: Ring, a: Int)?
            for rg in T.rings {
                let ahead = (rg.i - c.idx + T.N) % T.N
                if ahead > 2 && ahead < 140 && (tgt == nil || ahead < tgt!.a) { tgt = (rg, ahead) }
            }
            let X: Double, Y: Double, Z: Double
            if let t = tgt { X = t.r.x; Y = t.r.y - 0.5; Z = t.r.z }
            else { let j2 = (c.idx + 60) % T.N; X = Double(T.px[j2]); Y = Double(T.py[j2]) + 3; Z = Double(T.pz[j2]) }
            let fh = JSMath.or(JSMath.hypot(c.fx, c.fz), 1), rxh = -c.fz / fh, rzh = c.fx / fh
            let dx = X - c.x, dz = Z - c.z, dist = JSMath.or(JSMath.hypot(dx, dz), 1)
            inp.steer = max(-1, min(1, ((dx * rxh + dz * rzh) / dist) * 4))
            let want = atan2(Y - c.y, dist)
            inp.thr = want < c.gp - 0.04 ? 1 : 0; inp.brk = want > c.gp + 0.04 ? 1 : 0; inp.hb = false
            return
        }
        let N = T.N, v = max(0, c.vf), look = JSMath.roundInt(12 + v * 0.45)
        let j = (c.idx + look) % N
        let dx = Double(T.px[j]) - c.x, dy = Double(T.py[j]) - c.y, dz = Double(T.pz[j]) - c.z, dl = JSMath.hypot(dx, dy, dz)
        let nx = c.S.valid ? c.S.nx : 0, ny = c.S.valid ? JSMath.or(c.S.ny, 1) : 1, nz = c.S.valid ? c.S.nz : 0
        let rx = c.fy * nz - c.fz * ny, ry = c.fz * nx - c.fx * nz, rz = c.fx * ny - c.fy * nx
        let side = (dx * rx + dy * ry + dz * rz) / dl
        inp.steer = max(-1, min(1, side * 3.2))
        var maxK = 0.0, q = 10.0
        while q < 40 + v * 1.3 { maxK = max(maxK, abs(Double(T.kc[(c.idx + Int(q)) % N]))); q += 3 }
        let vcorner = maxK > 0 ? Sim.yawMax(v) * (c.st ?? .baseline).hnd / maxK * 1.05 : 999
        inp.thr = v < vcorner ? 1 : 0; inp.brk = v > vcorner + 3 ? 1 : 0; inp.hb = false
    }

    /// Runs the bot until the race is done (or `limit` seconds). Returns the finished car.
    public static func lap(_ T: Track, stats: StatMultipliers? = nil, laps: Int = 1, limit: Double = 240,
                           params: PhysicsParams = .standard, onStep: ((inout Car) -> Void)? = nil) -> Car {
        var c = Car(track: T, stats: stats); c.started = true
        var inp = CarInput(), s = 0
        while !c.isDone(on: T, laps: laps) && Double(s) < 120 * limit {
            drive(T, c, &inp); Sim.step(T, &c, inp, params)
            onStep?(&c)
            c.events.removeAll(keepingCapacity: true); s += 1
        }
        return c
    }
}

/// Driving help used by Assist mode and by activities that need a set speed.
public enum Assist {
    /// Gas/brake that holds `target` m/s (a gentle proportional controller).
    public static func cruise(_ c: Car, target: Double, into inp: inout CarInput) {
        let e = target - c.vf
        if e > 0 { inp.thr = min(1, e * 0.6); inp.brk = 0 }
        else if e < -2 { inp.thr = 0; inp.brk = min(1, -e * 0.05) }
        else { inp.thr = 0; inp.brk = 0 }
    }

    /// The bot's steering with the player's (or a cruise) pedal input.
    public static func steer(_ T: Track, _ c: Car, into inp: inout CarInput) {
        var b = CarInput(); Bot.drive(T, c, &b)
        inp.steer = b.steer; inp.rate = 7
    }

    /// Blends the player's steering with the bot's (strength 0 = none, 1 = full bot steering).
    public static func blend(_ T: Track, _ c: Car, player: CarInput, strength: Double) -> CarInput {
        guard strength > 0 else { return player }
        var b = CarInput(); Bot.drive(T, c, &b)
        var out = player
        out.steer = max(-1, min(1, player.steer * (1 - strength) + b.steer * strength))
        // strong assist also flies the glider (pitch); light assist leaves it to the player
        if c.gliding && strength >= 0.5 { out.thr = b.thr; out.brk = b.brk }
        return out
    }
}

/// Medal times from the bot's baseline lap (unbuffed stats, so earned medals never move).
public struct Medals: Sendable, Equatable, Codable {
    public var author: Double, gold: Double, silver: Double, bronze: Double

    public enum Kind: String, CaseIterable, Codable, Sendable { case author, gold, silver, bronze }

    /// Medal times from a reference race with the autopilot's pedals and the bot's steering on
    /// race physics. A player controls only the steering, so medals measure steering: author is
    /// within half a second of the reference; gold, silver and bronze allow 4, 10 and 22 % more.
    public static func compute(_ T: Track) -> Medals? {
        let c = Autopilot.lap(T)
        guard c.isDone(on: T, laps: 1) else { return nil }
        let b = c.time
        func r(_ x: Double) -> Double { JSMath.round(x * 10) / 10 }
        return Medals(author: r(b + 0.5 + T.def.authorAdj), gold: r(b * 1.04 + 0.5), silver: r(b * 1.10 + 0.5), bronze: r(b * 1.22 + 0.5))
    }

    public func medal(for t: Double) -> Kind? {
        t <= author ? .author : t <= gold ? .gold : t <= silver ? .silver : t <= bronze ? .bronze : nil
    }
    public func time(_ k: Kind) -> Double {
        switch k { case .author: author; case .gold: gold; case .silver: silver; case .bronze: bronze }
    }
}
