import Foundation

/// Tilt-only driving: the game works the pedals and the player only steers.
///
/// - Full gas up to 300 km/h.
/// - Eases off before a corner, to the speed the car can turn at (the reference bot's corner
///   rule: the tightest bend in the stretch ahead against the car's turn rate).
/// - Flies the glider's nose (dive and climb) the way the reference bot does.
/// - Boost pads and rings still push the car past 300 km/h for a moment; it then eases back.
///
/// There is no drifting: the autopilot never uses the handbrake input.
public enum Autopilot {
    public static let cruiseKmh = 300.0
    /// 300 km/h in m/s (83.33).
    public static let cruise = cruiseKmh / 3.6

    /// Race physics: the web game's own. Its engine tops out at 86 m/s (310 km/h) for the baseline car
    /// and 85.9 m/s for the slowest (Rubber Duck), so every car reaches 300 km/h unmodified.
    public static let raceParams = PhysicsParams.standard

    /// The fastest speed (m/s) at which the car can make the bends in the stretch ahead.
    public static func cornerSpeed(_ T: Track, _ c: Car) -> Double {
        let N = T.N, v = max(0, c.vf)
        var maxK = 0.0, q = 10.0
        while q < 40 + v * 1.3 { maxK = max(maxK, abs(Double(T.kc[(c.idx + Int(q)) % N]))); q += 3 }
        return maxK > 0 ? Sim.yawMax(v) * (c.st ?? .baseline).hnd / maxK * 1.05 : .infinity
    }

    /// Sets gas and brake (steering is left alone). `cap` is the cruise speed, 300 km/h by default.
    public static func pedals(_ T: Track, _ c: Car, cap: Double = cruise, into inp: inout CarInput) {
        inp.hb = false
        if c.gliding {
            var b = CarInput(); Bot.drive(T, c, &b)
            inp.thr = b.thr; inp.brk = b.brk
            return
        }
        let v = max(0, c.vf), corner = cornerSpeed(T, c)
        if v > corner + 3 { inp.thr = 0; inp.brk = 1; return }          // slow down for the bend
        let boosting = c.boostT > 0 || c.ringT > 0
        if v < min(corner, cap) || (boosting && v < corner) { inp.thr = 1; inp.brk = 0 }
        else if v > cap + 1.5 && !boosting { inp.thr = 0; inp.brk = min(0.5, (v - cap) / 30) } // back to 300 km/h, downhill too
        else { inp.thr = 0; inp.brk = 0 }
    }

    /// The input for a tilt-only player: their steering, the autopilot's pedals.
    public static func input(_ T: Track, _ c: Car, steer: Double, rate: Double = 7, cap: Double = cruise) -> CarInput {
        var inp = CarInput(); inp.steer = steer; inp.rate = rate
        pedals(T, c, cap: cap, into: &inp)
        return inp
    }

    /// A reference race: the bot's steering with the autopilot's pedals, on race physics.
    /// Medal times come from this, so they measure exactly what a player can do.
    public static func lap(_ T: Track, stats: StatMultipliers? = nil, laps: Int = 1, limit: Double = 240,
                           params: PhysicsParams = raceParams, onStep: ((inout Car) -> Void)? = nil) -> Car {
        var c = Car(track: T, stats: stats); c.started = true
        var s = 0
        while !c.isDone(on: T, laps: laps) && Double(s) < 120 * limit {
            let inp = input(T, c, steer: Bot.drive(T, c).steer)
            Sim.step(T, &c, inp, params)
            onStep?(&c)
            c.events.removeAll(keepingCapacity: true); s += 1
        }
        return c
    }
}
