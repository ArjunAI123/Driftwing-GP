import Foundation

/// A recorded run: the car's pose at 20 Hz (position, forward, up; 9 numbers per frame), rounded
/// like the web ghosts. Replayed by interpolating between frames on the race clock.
public struct Ghost: Codable, Sendable, Equatable {
    public var trackID: String
    public var carID: String
    /// Finish time in milliseconds.
    public var ms: Int
    public var hz: Double = 20
    public var d: [Float]
    public var physicsVersion = Sim.physicsVersion
    /// Split times recorded at each gate, seconds.
    public var splits: [Double]

    public struct Pose: Sendable, Equatable {
        public var x, y, z, fx, fy, fz, ux, uy, uz: Double
    }

    public var frameCount: Int { d.count / 9 }

    /// The store key for a track raced over `laps` laps: one-lap and multi-lap bests are kept apart,
    /// so a 3-lap path race never races a 1-lap ghost.
    public static func key(track: String, laps: Int) -> String { laps > 1 ? "\(track)-x\(laps)" : track }

    /// How far ahead (negative) or behind (positive) of this ghost a run is, in seconds, at the
    /// latest gate it has passed. Nil before the first gate or past the ghost's last split.
    public func gap(splits: [Double]) -> Double? {
        guard let i = splits.indices.last, i < self.splits.count else { return nil }
        return splits[i] - self.splits[i]
    }

    /// Pose at race time `t`, or nil once the recording has ended.
    public func pose(at t: Double) -> Pose? {
        let f = max(0, t) * hz, n = frameCount, i = Int(f), a = f - Double(i)
        guard n >= 2, i < n - 1 else { return nil }
        let p = i * 9, q = p + 9
        func L(_ k: Int) -> Double { Double(d[p + k]) + (Double(d[q + k]) - Double(d[p + k])) * a }
        return Pose(x: L(0), y: L(1), z: L(2), fx: L(3), fy: L(4), fz: L(5), ux: L(6), uy: L(7), uz: L(8))
    }
}

/// Records a ghost while racing: call `record` every physics step.
public struct GhostRecorder: Sendable {
    public static let maxFrames = 9 * 20 * 300   // 5 minutes, like the web cap
    private(set) var d: [Float] = []
    private var stepCount = 0
    public init() {}

    public mutating func record(_ c: Car) {
        defer { stepCount += 1 }
        guard stepCount % 6 == 0, d.count < Self.maxFrames else { return }
        func r(_ v: Double, _ s: Double) -> Float { Float(JSMath.round(v * s) / s) }
        d += [r(c.x, 100), r(c.y, 100), r(c.z, 100), r(c.fx, 1000), r(c.fy, 1000), r(c.fz, 1000), r(c.ux, 1000), r(c.uy, 1000), r(c.uz, 1000)]
    }

    public func finish(track: String, car: String, time: Double, splits: [Double]) -> Ghost? {
        guard d.count < Self.maxFrames else { return nil }
        return Ghost(trackID: track, carID: car, ms: JSMath.roundInt(time * 1000), d: d, splits: splits)
    }
}

/// Personal-best ghosts, one per course, as JSON files in a directory (Application Support in the app).
public struct GhostStore: Sendable {
    public let directory: URL
    public init(directory: URL) { self.directory = directory }

    private func url(_ track: String) -> URL { directory.appendingPathComponent("ghost-\(track).json") }

    public func load(_ track: String) -> Ghost? {
        guard let data = try? Data(contentsOf: url(track)), let g = try? JSONDecoder().decode(Ghost.self, from: data),
              g.physicsVersion == Sim.physicsVersion else { return nil }
        return g
    }

    /// Deletes every saved ghost (a fresh start).
    public func eraseAll() {
        let files = (try? FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)) ?? []
        for f in files where f.lastPathComponent.hasPrefix("ghost-") { try? FileManager.default.removeItem(at: f) }
    }

    /// Saves the ghost if it beats the stored one. Returns true when it was a new best.
    @discardableResult public func saveIfBest(_ g: Ghost) throws -> Bool {
        if let old = load(g.trackID), old.ms <= g.ms { return false }
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        try JSONEncoder().encode(g).write(to: url(g.trackID), options: .atomic)
        return true
    }
}
