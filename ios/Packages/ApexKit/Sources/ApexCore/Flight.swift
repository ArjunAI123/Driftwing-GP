import Foundation

/// One jump: from the moment the wheels leave the road (not gliding) until they touch down.
public struct Flight: Sendable, Equatable, Codable {
    public var airtime: Double
    /// Straight-line distance across the ground between take-off and landing, metres.
    public var distance: Double
    /// Horizontal speed at take-off, m/s.
    public var launchSpeed: Double
    /// Vertical speed at take-off (negative = heading down), m/s.
    public var launchVy: Double
    /// How far the car came down, metres (take-off height − landing height).
    public var drop: Double
}

/// Watches a car step by step and reports each completed jump.
public struct FlightTracker: Sendable {
    private var takeoff: (t: Double, x: Double, y: Double, z: Double, vh: Double, vy: Double)?
    private var steps = 0
    public private(set) var flights: [Flight] = []
    public init() {}

    /// Call after every `Sim.step`. Returns the flight if the car just landed.
    @discardableResult public mutating func update(_ c: Car, wasGround: Bool) -> Flight? {
        if c.gliding || c.events.contains(.respawn) { takeoff = nil; return nil }
        if wasGround && !c.ground {
            // the step that left the road already moved the car one tick; back it out
            takeoff = (c.time - Sim.DT, c.x - c.vx * Sim.DT, c.y - c.vy * Sim.DT, c.z - c.vz * Sim.DT, JSMath.hypot(c.vx, c.vz), c.vy + 0)
            steps = 0
        } else if !c.ground { steps += 1 }
        if c.ground, !wasGround, let t0 = takeoff {
            takeoff = nil
            // ignore the tiny hops over crests
            guard steps > 12 else { return nil }
            let f = Flight(airtime: Double(steps + 1) * Sim.DT, distance: JSMath.hypot(c.x - t0.x, c.z - t0.z),
                           launchSpeed: t0.vh, launchVy: t0.vy, drop: t0.y - c.y)
            flights.append(f)
            return f
        }
        return nil
    }
}
