import Foundation

/// Driver input for one physics step. `steer` is −1 (left) … +1 (right).
public struct CarInput: Sendable, Equatable {
    public var thr: Double = 0
    public var brk: Double = 0
    public var steer: Double = 0
    public var hb = false
    /// Steering slew rate (units per second); the web default is 7.
    public var rate: Double = 7
    public init(thr: Double = 0, brk: Double = 0, steer: Double = 0, hb: Bool = false, rate: Double = 7) {
        self.thr = thr; self.brk = brk; self.steer = steer; self.hb = hb; self.rate = rate
    }
    public static let idle = CarInput()
}

/// Car stats as physics multipliers (1 = baseline).
public struct StatMultipliers: Sendable, Equatable, Codable {
    public var spd: Double, acc: Double, hnd: Double, hgrip: Double, drf: Double
    public static let baseline = StatMultipliers(spd: 1, acc: 1, hnd: 1, hgrip: 1, drf: 1)
}

/// A car's 1–10 ratings. Every car spends 24 points; 6 in everything is the baseline physics.
public struct CarRatings: Sendable, Equatable, Codable {
    public var spd: Int, acc: Int, hnd: Int, drf: Int
    public init(spd: Int, acc: Int, hnd: Int, drf: Int) { self.spd = spd; self.acc = acc; self.hnd = hnd; self.drf = drf }
    public var total: Int { spd + acc + hnd + drf }

    /// Tuned so one point is worth the same lap time in every stat.
    public static let K = (spd: 0.0101, acc: 0.0875, hnd: 0.0191, drf: 0.164)
    /// The same buff for every car (web, Oct 2026); the medal bot drives the unbuffed baseline.
    public static let buff = (spd: 1.02, acc: 1.08, hnd: 1.03, drf: 1.15)

    public var multipliers: StatMultipliers {
        let k = Self.K, b = Self.buff
        return StatMultipliers(
            spd: b.spd * (1 + k.spd * Double(spd - 6)),
            acc: b.acc * (1 + k.acc * Double(acc - 6)),
            hnd: b.hnd * (1 + k.hnd * Double(hnd - 6)),
            hgrip: b.hnd * (1 + k.hnd * 1.2 * Double(hnd - 6)),
            drf: b.drf * (1 + k.drf * Double(drf - 6)))
    }
}

/// Things that happened during a step (sound, HUD, effects and lesson goals listen to these).
public enum CarEvent: String, Sendable, Codable {
    case boost, glide, stall, landGlide = "landglide", land, wall, ring, respawn
    case checkpoint = "cp", checkpointMiss = "cpmiss", lap
    case driftTier = "dtier", driftBoost = "dboost"
    /// Fell into a hazard floor.
    case lava, water
}

/// Full simulation state of one car (the web `newCar` object).
public struct Car: Sendable {
    public var x = 0.0, y = 0.0, z = 0.0
    public var vx = 0.0, vy = 0.0, vz = 0.0
    public var fx = 1.0, fy = 0.0, fz = 0.0
    public var ux = 0.0, uy = 1.0, uz = 0.0
    public var idx = 0
    public var ground = true
    public var airT = 0.0
    public var boostT = 0.0
    public var steerS = 0.0
    public var fallT = 0.0
    public var speed = 0.0
    /// Speed along the car's nose (negative when reversing).
    public var vf = 0.0
    public var slip = 0.0
    public var wallT = 0.0
    public var wallImpact = 0.0
    public var S = Surface()
    public var lap = 0
    public var nextCp = 0
    public var time = 0.0
    public var splits: [Double] = []
    public var finished = false
    public var started = false
    public var respIdx = 0
    public var respSpeed = 0.0
    public var armed = false
    public var gliding = false
    public var gp = 0.0, gv = 0.0
    public var ringT = 0.0, ringV = 0.0
    public var ringHit: [Int: Int] = [:]
    public var ringsHit = 0
    public var lastRing = -1
    public var landImpact = 0.0
    public var onBoostPad = false
    public var events: [CarEvent] = []
    public var respawns = 0
    public var cpMissAt: Int?
    public var st: StatMultipliers?
    // course kit
    public var sinkT = 0.0
    public var lastRoad = 0
    public var sinkKind: HazardKind?
    public var sinkX = 0.0, sinkZ = 0.0
    public var driftOn = false
    public var driftDir = 0
    public var driftT = 0.0
    public var driftTier = 0
    public var driftAir = 0.0
    public var dboost = 0

    public init(track T: Track, stats: StatMultipliers? = nil) {
        st = stats
        Sim.placeAt(T, &self, 0, 0)
    }

    /// Whether the race is over (all laps, or the last gate of a sprint course).
    public func isDone(on T: Track, laps: Int) -> Bool {
        lap >= laps || (T.sprintEnd != nil && nextCp >= T.cps.count)
    }
}
