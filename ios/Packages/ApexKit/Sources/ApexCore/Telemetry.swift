import Foundation

/// What the car did, sampled at 20 Hz: the raw material for v–t graphs and lesson questions.
public struct TelemetrySample: Codable, Sendable, Equatable {
    /// Race clock, seconds.
    public var t: Double
    /// Distance driven along the course centreline since the start, metres.
    public var d: Double
    /// Speed (magnitude of velocity), m/s.
    public var v: Double
    /// Height above the course's lowest point, metres.
    public var h: Double
    public var airborne: Bool
    public var gliding: Bool
    public var braking: Bool
}

public struct Telemetry: Codable, Sendable, Equatable {
    public static let hz = 20.0
    public private(set) var samples: [TelemetrySample] = []
    private var stepCount = 0
    private var base: Double = 0

    public init() {}

    /// Call once per physics step. Records every 6th step (20 Hz at 120 Hz physics).
    public mutating func record(_ T: Track, _ c: Car, _ inp: CarInput) {
        defer { stepCount += 1 }
        guard stepCount % 6 == 0 else { return }
        if samples.isEmpty { base = T.minY }
        let d = Double(c.lap) * T.L + Double(c.idx) * T.ds
        samples.append(TelemetrySample(t: c.time, d: d, v: c.speed, h: c.y - base, airborne: !c.ground, gliding: c.gliding, braking: inp.brk > 0))
    }

    public var duration: Double { (samples.last?.t ?? 0) - (samples.first?.t ?? 0) }
    public var maxSpeed: Double { samples.map(\.v).max() ?? 0 }
    /// Metres driven along the course.
    public var distance: Double { (samples.last?.d ?? 0) - (samples.first?.d ?? 0) }
    /// Average speed = distance ÷ time, m/s.
    public var averageSpeed: Double { duration > 0 ? distance / duration : 0 }
    /// Share of the run spent braking, 0…1.
    public var brakingFraction: Double { samples.isEmpty ? 0 : Double(samples.filter(\.braking).count) / Double(samples.count) }
    /// Seconds with all four wheels off the ground.
    public var airtime: Double { Double(samples.filter(\.airborne).count) / Self.hz }

    /// Average acceleration between the first moments the car reaches two speeds (m/s²), e.g. 0 → 20 m/s.
    public func acceleration(from v0: Double, to v1: Double) -> Double? {
        guard let a = samples.first(where: { $0.v >= v0 }), let b = samples.first(where: { $0.v >= v1 && $0.t > a.t }) else { return nil }
        return (b.v - a.v) / (b.t - a.t)
    }

    /// Distance travelled between two clock times by integrating speed (the area under the v–t graph).
    public func areaUnderGraph(from t0: Double, to t1: Double) -> Double {
        var area = 0.0
        for (a, b) in zip(samples, samples.dropFirst()) where a.t >= t0 && b.t <= t1 {
            area += (a.v + b.v) / 2 * (b.t - a.t)
        }
        return area
    }

    /// Samples thinned to at most `n` points for charting.
    public func thinned(to n: Int) -> [TelemetrySample] {
        guard samples.count > n, n > 1 else { return samples }
        let step = Double(samples.count - 1) / Double(n - 1)
        return (0..<n).map { samples[Int((Double($0) * step).rounded())] }
    }
}

/// Unit conversions used across lessons and the HUD.
public enum Units {
    public static func kmh(_ ms: Double) -> Double { ms * 3.6 }
    public static func ms(_ kmh: Double) -> Double { kmh / 3.6 }
}

/// How the HUD shows speed: m/s everywhere, except km/h in the unit-conversion lesson.
public enum SpeedUnit: String, Codable, Sendable, CaseIterable {
    case ms, kmh
    public var label: String { switch self { case .ms: "m/s"; case .kmh: "km/h" } }
    public func text(_ v: Double) -> String {
        switch self {
        case .ms: String(format: "%.1f m/s", v)
        case .kmh: String(format: "%.0f km/h", Units.kmh(v))
        }
    }
}
