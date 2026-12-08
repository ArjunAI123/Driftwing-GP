import Foundation

/// One run on a course, independent of any renderer: steps the car, records telemetry, flights and
/// a ghost, and knows when the race is over. The race view and lesson activities both drive one.
public final class RaceRun {
    public let track: Track
    public let car: CarBuild
    public let laps: Int
    public var params: PhysicsParams
    public private(set) var state: Car
    public private(set) var telemetry = Telemetry()
    public private(set) var flights = FlightTracker()
    public private(set) var ghost = GhostRecorder()
    /// Events from the most recent step.
    public private(set) var events: [CarEvent] = []
    public private(set) var stepCount = 0

    public init(track: Track, car: CarBuild, laps: Int, params: PhysicsParams = .standard) {
        self.track = track; self.car = car; self.laps = laps; self.params = params
        state = Car(track: track, stats: car.stats)
    }

    public var finished: Bool { state.finished }
    public var time: Double { state.time }

    /// Puts the car at a sample index with a speed (lesson starts part-way round a course).
    public func place(at index: Int, speed: Double) {
        var c = state
        Sim.placeAt(track, &c, JSMath.wrap(index, track.N), speed)
        // gates already behind the start count as passed, so the next one is the one ahead
        c.nextCp = track.cps.firstIndex { $0 > c.idx } ?? track.cps.count
        c.respIdx = c.idx; c.respSpeed = speed
        state = c
    }

    /// Starts the clock (after the countdown).
    public func start() { state.started = true }

    /// One 1/120 s physics step with the driver's input.
    public func step(_ inp: CarInput) {
        var c = state
        let wasGround = c.ground
        c.events.removeAll(keepingCapacity: true)
        let live = c.started && !c.finished
        let use = live ? inp : CarInput(brk: c.finished ? 0.15 : 0)
        if !c.started { c.vx = 0; c.vy = 0; c.vz = 0 }
        Sim.step(track, &c, use, params)
        if !c.started { c.vx = 0; c.vz = 0; c.vy = min(0, c.vy) }
        if live {
            telemetry.record(track, c, use)
            ghost.record(c)
            flights.update(c, wasGround: wasGround)
            if c.isDone(on: track, laps: laps) { c.finished = true }
        }
        events = c.events
        state = c
        stepCount += 1
    }

    /// Player-requested respawn at the last gate.
    public func respawn() { var c = state; Sim.respawn(track, &c); state = c }

    /// The ghost of this run, once finished.
    public func finishedGhost() -> Ghost? {
        guard finished else { return nil }
        return ghost.finish(track: track.def.id, car: car.id, time: state.time, splits: state.splits)
    }

    /// Fraction of the race done, 0…1 (for progress bars).
    public var progress: Double {
        if let end = track.sprintEnd { return min(1, Double(state.idx) / Double(end)) }
        return min(1, Sim.progress(track, state) / Double(laps))
    }
}
