import Foundation
import Testing
@testable import ApexCore

/// The physics claims the lessons make, checked against the simulation the car actually uses.
@Suite("Physics model: what the lessons teach is what the car does")
struct PhysicsTests {
    let drag = Courses.track(Courses.dragStrip)

    /// Drives the Drag Strip up to `v0`, then brakes to a stop. Returns (speed at brake, metres to stop).
    func stop(from v0: Double, brake a: Double) -> (Double, Double) {
        var P = PhysicsParams.standard; P.brake = a
        var c = Car(track: drag); c.started = true
        var inp = CarInput(), s = 0
        while c.vf < v0 && s < 120 * 60 { Assist.cruise(c, target: v0 + 5, into: &inp); Sim.step(drag, &c, inp, P); s += 1 }
        let x0 = c.x, v = c.vf
        while c.vf > 0.5 { Sim.step(drag, &c, CarInput(brk: 1), P) }
        return (v, c.x - x0)
    }

    @Test("stopping distance is v²/2a on the flat", arguments: [(30.0, 12.0), (20.0, 12.0), (40.0, 10.0), (25.0, 8.0)])
    func stoppingDistance(_ v0: Double, _ a: Double) {
        let (v, d) = stop(from: v0, brake: a), want = v * v / (2 * a)
        #expect(abs(d - want) / want < 0.03, "stopped in \(d) m, formula \(want) m")
    }

    @Test("area under the v–t graph is the distance driven")
    func areaIsDistance() {
        var c = Car(track: drag, stats: CarBuild.formula.stats); c.started = true
        var tel = Telemetry(); let inp = CarInput(thr: 1)
        while !c.isDone(on: drag, laps: 1) { Sim.step(drag, &c, inp); tel.record(drag, c, inp) }
        let area = tel.areaUnderGraph(from: 0, to: c.time), driven = tel.samples.last!.d - tel.samples.first!.d
        #expect(abs(area - driven) / driven < 0.01, "area \(area) vs driven \(driven)")
        #expect(abs(driven - 1700) < 15)
    }

    @Test("going round the circle: centripetal acceleration is v²/r", arguments: [20.0, 40.0, 60.0])
    func centripetal(_ v: Double) {
        let C = Courses.track(Courses.skidCircle)
        var c = Car(track: C); c.started = true; var inp = CarInput()
        func drive() { Assist.steer(C, c, into: &inp); Assist.cruise(c, target: v, into: &inp); Sim.step(C, &c, inp) }
        for _ in 0..<(120 * 30) { drive() }
        let v0 = (c.vx, c.vz)
        for _ in 0..<12 { drive() }
        let a = JSMath.hypot(c.vx - v0.0, c.vz - v0.1) / (12 * Sim.DT)
        let r = JSMath.hypot(c.x, c.z - 160)  // the circle is centred on (0, 160)
        let want = c.speed * c.speed / r
        #expect(abs(a - want) / want < 0.03, "measured \(a), v²/r \(want)")
    }

    /// Drives up to Red Rock's first mesa gap at `v` with cruise control, lifting off at the lip.
    func jump(at v: Double) -> (cleared: Bool, flight: Flight?) {
        let R = Courses.track(Courses.redRock), lip = 800
        var c = Car(track: R); c.started = true; Sim.placeAt(R, &c, lip - 160, v); c.nextCp = 3
        var inp = CarInput(), ft = FlightTracker()
        for _ in 0..<(120 * 6) where c.idx < lip + 150 {
            Assist.steer(R, c, into: &inp); Assist.cruise(c, target: v, into: &inp)
            if c.idx >= lip - 2 || !c.ground { inp.thr = 0; inp.brk = 0 }
            let wg = c.ground; Sim.step(R, &c, inp)
            if c.events.contains(.respawn) { return (false, nil) }
            if let f = ft.update(c, wasGround: wg) { return (true, f) }
            c.events.removeAll()
        }
        return (false, nil)
    }

    @Test("Red Rock's 40 m mesa gap: falls at 62 m/s, clears at 64 m/s (lesson 2.2 says about 63)")
    func gapThreshold() {
        #expect(!jump(at: 62).cleared)
        #expect(jump(at: 64).cleared)
        #expect(jump(at: 80).cleared)
    }

    @Test("in the air, distance = horizontal speed × airtime", arguments: [64.0, 70.0, 80.0])
    func flightDistance(_ v: Double) throws {
        let f = try #require(jump(at: v).flight)
        let predicted = f.launchSpeed * f.airtime
        #expect(abs(predicted - f.distance) / f.distance < 0.03, "\(f)")
    }

    @Test("free fall: vertical speed grows by g every second (G = 24 m/s² on Planet Apex)")
    func freeFall() {
        let R = Courses.track(Courses.redRock)
        var c = Car(track: R); c.started = true
        c.y += 200; c.ground = false; c.airT = 1; c.vx = 0; c.vy = 0; c.vz = 0
        for _ in 0..<60 { Sim.step(R, &c, .idle) }   // half a second
        #expect(abs(c.vy - -12) < 1e-9)
    }

    @Test("each car's specialty is true")
    func carSpecialties() {
        func run(_ car: CarBuild) -> (t20: Double, vmax: Double) {
            var c = Car(track: drag, stats: car.stats); c.started = true
            var tel = Telemetry(); let inp = CarInput(thr: 1)
            while !c.isDone(on: drag, laps: 1) { Sim.step(drag, &c, inp); tel.record(drag, c, inp) }
            return (tel.samples.first { $0.v >= 20 }!.t, tel.maxSpeed)
        }
        let r = Dictionary(uniqueKeysWithValues: CarBuild.all.map { ($0.id, run($0)) })
        #expect(r["wedge"]!.vmax == r.values.map(\.vmax).max())
        #expect(r["mouse"]!.t20 == r.values.map(\.t20).min())
        #expect(CarBuild.duck.stats.drf == CarBuild.all.map(\.stats.drf).max())
        for car in CarBuild.all { #expect(car.ratings.total == 24) }
    }

    @Test("rings add 50% speed, up to the 125 m/s cap")
    func ringBoost() {
        let J = Courses.track(Courses.jadeRuins)
        var before = 0.0, pairs: [(Double, Double)] = []
        _ = Bot.lap(J) { c in
            if c.events.contains(.ring) { before = c.speed }
            else if before > 0 { pairs.append((before, c.speed)); before = 0 }
        }
        #expect(pairs.count == 2)
        for (v0, v1) in pairs { let want = min(125, 1.5 * v0); #expect(abs(v1 - want) / want < 0.02, "\(v0) → \(v1)") }
    }

    @Test("Meridian's garage helix turns about one and a half times (540° as authored)")
    func helix() {
        let M = Courses.track(Courses.meridian)
        let a = M.zones["garage"]!.0, b = M.zones["lobby"]!.0
        let turned = abs(M.headingChange(from: a, to: b))
        #expect(turned > 500 && turned < 560, "\(turned)")
    }

    @Test("ghost: recorded run replays the car's path")
    func ghostReplay() throws {
        let T = Courses.track(Courses.redRock)
        var rec = GhostRecorder(), poses: [(Double, Double, Double, Double)] = []
        let c = Bot.lap(T) { car in
            rec.record(car)
            if Int((car.time * 120).rounded()) % 240 == 0 { poses.append((car.time, car.x, car.y, car.z)) }
        }
        let g = try #require(rec.finish(track: T.def.id, car: "formula", time: c.time, splits: c.splits))
        #expect(g.ms == JSMath.roundInt(c.time * 1000))
        for (t, x, y, z) in poses.dropLast() {
            // the ghost lags by under one 20 Hz frame
            let p = try #require(g.pose(at: t))
            #expect(JSMath.hypot(p.x - x, p.y - y, p.z - z) < 4, "at \(t)")
        }
        #expect(g.pose(at: c.time + 5) == nil)
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("ghosts-\(UUID().uuidString)")
        let store = GhostStore(directory: dir)
        #expect(try store.saveIfBest(g))
        var slower = g; slower.ms += 1000
        #expect(try !store.saveIfBest(slower))
        #expect(store.load(T.def.id) == g)
        try? FileManager.default.removeItem(at: dir)
    }
}

@Suite("Racing your ghost")
struct GhostGapTests {
    let ghost = Ghost(trackID: "t", carID: "formula", ms: 30_000, d: [], splits: [10, 20, 30])

    @Test("the gap compares the latest gate with the ghost's split at that gate")
    func gap() {
        #expect(ghost.gap(splits: []) == nil)
        #expect(ghost.gap(splits: [9.5]) == -0.5)
        #expect(ghost.gap(splits: [9.5, 20.25]) == 0.25)
        #expect(ghost.gap(splits: [9, 19, 29, 40]) == nil)   // past the ghost's last gate
    }

    @Test("one-lap and multi-lap ghosts are stored apart")
    func keys() {
        #expect(Ghost.key(track: "loop", laps: 1) == "loop")
        #expect(Ghost.key(track: "loop", laps: 3) == "loop-x3")
    }
}

@Suite("Race telemetry stats")
struct TelemetryStatsTests {
    @Test("a driven lap's average speed is its distance over its time, below its top speed")
    func stats() {
        let T = Courses.track(Courses.redRock)
        let run = RaceRun(track: T, car: .formula, laps: 1, params: Autopilot.raceParams)
        run.start()
        var n = 0
        while !run.finished && n < 120 * 200 {
            run.step(Autopilot.input(T, run.state, steer: Bot.drive(T, run.state).steer)); n += 1
        }
        let tel = run.telemetry
        #expect(run.finished)
        #expect(abs(tel.distance - T.L) < T.L * 0.05, "one lap is about one track length: \(tel.distance) vs \(T.L)")
        #expect(abs(tel.averageSpeed - tel.distance / tel.duration) < 1e-9)
        #expect(tel.averageSpeed > 10 && tel.averageSpeed < tel.maxSpeed)
        #expect(tel.brakingFraction > 0 && tel.brakingFraction < 0.6)
    }
}
