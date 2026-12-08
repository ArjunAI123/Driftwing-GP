import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// The in-race part of a lesson, as authored in the curriculum JSON.
public struct ActivitySpec: Codable, Sendable, Hashable {
    public enum Kind: String, Codable, Sendable, CaseIterable {
        /// Drive the whole Drag Strip; measure time (and the v–t graph).
        case sprint
        /// Type a cruise speed in km/h so the car travels at a target in m/s.
        case cruiseConvert
        /// Drive a lap; the HUD shows each gate as a fraction of the lap.
        case lapFractions
        /// Full gas from a standstill to a target speed; v–t graph.
        case launch
        /// Cruise at a set speed; the brakes come on at the distance the player chose; stop inside a box.
        case stopInBox
        /// Drive over jumps with cruise control; measure airtime.
        case airtime
        /// Pick a launch speed and try to clear a gap.
        case clearTheGap
        /// Glide off a panel and land.
        case glide
        /// Fly through boost rings.
        case rings
        /// Drive a full lap of a circle at a steady speed.
        case steadyCircle
        /// Round the Skid Circle at one speed, then at a faster one; measure the sideways slide at each.
        case gripSlide
        /// Pick a cruise speed so the car covers `distance` metres in exactly `target` seconds
        /// (speed = distance ÷ time). The car starts already at that speed and holds it.
        case timedRun
    }

    public enum Graph: String, Codable, Sendable { case speed, area, flights, height }

    public var kind: Kind
    public var track: String
    public var title: String
    /// What to do, shown before the run.
    public var briefing: String
    /// Short goal shown on the HUD.
    public var goal: String
    /// Physics note shown on screen when this activity changes or simplifies the physics.
    public var label: String?
    /// Start at the beginning of this named zone, moved by `startOffset` metres, at `startSpeed`.
    public var startZone: String?
    public var startOffset: Double?
    public var startSpeed: Double?
    /// Cruise control speed (m/s) held for the player.
    public var cruise: Double?
    /// Lesson brake deceleration (m/s²), replacing the race value of 58.
    public var brake: Double?
    /// Minimum steering assist for this activity (0…1).
    public var assist: Double?
    /// Target value (m/s for cruiseConvert, launch and gripSlide's second speed; rings for rings).
    public var target: Double?
    /// Tolerance on the target (cruiseConvert, m/s).
    public var tolerance: Double?
    /// Stop box centre (metres along the course) and half-length (stopInBox).
    public var boxAt: Double?
    public var boxHalf: Double?
    /// Range of the player's number choice (clearTheGap speed, cruiseConvert km/h).
    public var choiceRange: [Double]?
    /// Extra XP when the player's choice is at or below this (clearTheGap: find the lowest speed).
    public var bonusBelow: Double?
    /// How many jumps (airtime) to complete.
    public var jumps: Int?
    /// A prediction question answered before driving.
    public var predict: Curriculum.Question?
    /// Which graph the results show.
    public var graph: Graph?
    /// Laps for lap-based activities (default 1).
    public var laps: Int?
    /// Give up after this many seconds (default 120).
    public var timeLimit: Double?
    /// timedRun: how far the car must go (metres); `target` is the time and `tolerance` the leeway (s).
    public var distance: Double?

    /// Whether the player picks a number before driving.
    public var needsChoice: Bool { kind == .cruiseConvert || kind == .clearTheGap || kind == .stopInBox || kind == .timedRun }
}

/// Runs one activity on the real simulation and decides when it is passed or failed.
public final class ActivityRun {
    public enum Status: Equatable, Sendable {
        case running
        case passed
        case failed(String)
    }

    public struct Outcome: Sendable, Equatable {
        /// Measured results, one line each ("Your time: 21.04 s").
        public var lines: [String]
        /// Extra credit (e.g. found the lowest speed that clears).
        public var bonus: Bool
    }

    public let spec: ActivitySpec
    public let run: RaceRun
    /// The number the player chose (km/h, or m/s launch speed), if the activity needs one.
    public let choice: Double?
    public private(set) var status: Status = .running
    public private(set) var outcome = Outcome(lines: [], bonus: false)
    public private(set) var brakeLatched = false
    /// What the run measured, by name (time, avgSpeed, topSpeed, area, accel, partLength, airtime,
    /// flightDistance, speedGain, ringOut, centripetal, lapTime, slideRatio): compared with the
    /// player's prediction on the results screen.
    public private(set) var measured: [String: Double] = [:]
    public private(set) var stopDistance: Double?
    private var holdT = 0.0
    private var gapLip: Int?
    private var ringSpeeds: [(Double, Double)] = []
    private var ringPending: Double?
    private var glideStart: (v: Double, y: Double)?
    private var glideEnd: (v: Double, y: Double)?
    private var slide: [(sum: Double, n: Int)] = [(0, 0), (0, 0)]
    private var startX = 0.0, startZ = 0.0, startIdx = 0

    public init(spec: ActivitySpec, car: CarBuild, choice: Double? = nil) {
        self.spec = spec; self.choice = choice
        var P = PhysicsParams.standard
        if let b = spec.brake { P.brake = b }
        let T = Courses.track(spec.track)
        run = RaceRun(track: T, car: car, laps: spec.laps ?? 1, params: P)
        let startSpeed = spec.kind == .clearTheGap || spec.kind == .timedRun ? (choice ?? spec.startSpeed ?? 0) : (spec.startSpeed ?? 0)
        if let z = spec.startZone, let zone = T.zones[z] {
            run.place(at: zone.0 + JSMath.roundInt((spec.startOffset ?? 0) / T.ds), speed: startSpeed)
        } else if startSpeed > 0 {
            run.place(at: 0, speed: startSpeed)
        }
        if spec.kind == .clearTheGap || spec.kind == .airtime {
            // the first gap after the start
            var i = run.state.idx
            for _ in 0..<T.N { if T.flag[i] & TrackFlag.gap != 0 && T.flag[JSMath.wrap(i - 1, T.N)] & TrackFlag.gap == 0 { gapLip = i; break }; i = (i + 1) % T.N }
        }
        startX = run.state.x; startZ = run.state.z; startIdx = run.state.idx
    }

    public var track: Track { run.track }
    public var car: Car { run.state }

    /// The speed the car is held at, if the activity controls the pedals.
    public var cruiseTarget: Double? {
        switch spec.kind {
        case .cruiseConvert: return choice.map(Units.ms)
        case .clearTheGap, .timedRun: return choice
        case .stopInBox: return brakeLatched ? nil : spec.cruise
        case .gripSlide: return car.idx > track.N / 2 ? spec.target : spec.cruise
        case .glide, .rings: return car.gliding ? nil : spec.cruise
        default: return spec.cruise
        }
    }

    /// Distance (metres) still to go to the stop box centre.
    public var distanceToBox: Double? {
        guard spec.kind == .stopInBox, let at = spec.boxAt else { return nil }
        return at - Double(car.idx) * track.ds
    }

    /// The input actually used this step. The player only steers (tilt); the activity or the
    /// autopilot works gas and brake.
    public func effectiveInput(_ player: CarInput, settings: ControlSettings) -> CarInput {
        if spec.kind == .stopInBox, !brakeLatched, let d = distanceToBox, let at = choice, d <= at { brakeLatched = true }
        let strength = max(settings.steeringAssist, spec.assist ?? 0)
        var steer = CarInput(); steer.steer = player.steer; steer.rate = player.rate
        var inp = Assist.blend(track, car, player: steer, strength: strength)
        inp.hb = false
        if car.gliding {
            var b = CarInput(); Bot.drive(track, car, &b)
            inp.thr = b.thr; inp.brk = b.brk
        } else if let v = cruiseTarget {
            inp.thr = 0; inp.brk = 0
            Assist.cruise(car, target: v, into: &inp)
            // coast off the lip so the jump is at the chosen speed
            if let lip = gapLip, car.idx >= lip - 2 || !car.ground { inp.thr = 0; inp.brk = 0 }
        } else if spec.kind == .launch || spec.kind == .sprint {
            inp.thr = 1; inp.brk = 0
        } else {
            Autopilot.pedals(track, car, into: &inp)
        }
        if brakeLatched { inp.thr = 0; inp.brk = 1 }
        return inp
    }

    /// One physics step with the player's input. Call 120 times a second while running.
    public func step(_ player: CarInput, settings: ControlSettings = ControlSettings()) {
        guard status == .running else { run.step(.idle); return }
        let inp = effectiveInput(player, settings: settings)
        let before = car
        run.step(inp)
        evaluate(before: before, input: inp)
    }

    private func pass(_ lines: [String], bonus: Bool = false) { outcome = Outcome(lines: lines, bonus: bonus); status = .passed }
    private func fail(_ why: String) { status = .failed(why) }
    private func f(_ x: Double, _ d: Int = 1) -> String { String(format: "%.\(d)f", x) }

    private func evaluate(before: Car, input: CarInput) {
        let c = car, T = track, ev = run.events
        if c.time > (spec.timeLimit ?? 120) { fail("Out of time. Try again!"); return }
        if ev.contains(.ring), spec.kind == .rings { ringPending = before.speed }
        else if let v0 = ringPending { ringSpeeds.append((v0, c.speed)); ringPending = nil }
        if ev.contains(.glide) { glideStart = (c.speed, c.y) }
        if ev.contains(.landGlide) { glideEnd = (c.speed, c.y) }
        if spec.kind == .gripSlide {
            // settled stretches of each half: 15–45 % at the first speed, 65–95 % at the second
            let f = Double(c.idx) / Double(T.N)
            if f > 0.15 && f < 0.45 { slide[0].sum += c.slip; slide[0].n += 1 }
            if f > 0.65 && f < 0.95 { slide[1].sum += c.slip; slide[1].n += 1 }
        }

        switch spec.kind {
        case .sprint, .launch, .lapFractions:
            if spec.kind == .launch, let target = spec.target, c.speed >= target {
                let tel = run.telemetry
                measured["time"] = c.time
                if let a = tel.acceleration(from: 0.01, to: 20) { measured["accel"] = a }
                var lines = ["Reached \(f(target, 0)) m/s in \(f(c.time, 2)) s."]
                if let a = tel.acceleration(from: 0.01, to: 20) { lines.append("Average acceleration from 0 to 20 m/s: \(f(a)) m/s².") }
                if let b = tel.acceleration(from: 40, to: 55) { lines.append("From 40 to 55 m/s it was only \(f(b)) m/s²: the push fades near top speed.") }
                pass(lines)
            } else if run.finished {
                let d = run.telemetry.samples.last.map { $0.d - (run.telemetry.samples.first?.d ?? 0) } ?? 0
                var lines = ["Your time: \(f(c.time, 2)) s."]
                measured["time"] = c.time
                measured["avgSpeed"] = d / c.time
                measured["topSpeed"] = run.telemetry.maxSpeed
                measured["area"] = run.telemetry.areaUnderGraph(from: 0, to: c.time)
                measured["partLength"] = T.L / Double(T.cps.count + 1)
                if spec.kind == .lapFractions {
                    lines.append("You passed \(T.cps.count) gates: \(T.cps.count + 1) equal parts of a \(f(T.L, 0)) m lap.")
                    lines.append("Each part is about \(f(T.L / Double(T.cps.count + 1), 0)) m.")
                } else {
                    lines.append("Distance: \(f(d, 0)) m. Average speed: \(f(d, 0)) ÷ \(f(c.time, 2)) = \(f(d / c.time)) m/s.")
                    lines.append("Top speed: \(f(run.telemetry.maxSpeed)) m/s (\(f(Units.kmh(run.telemetry.maxSpeed), 0)) km/h).")
                    if spec.graph == .area { lines.append("Area under your speed–time graph: \(f(run.telemetry.areaUnderGraph(from: 0, to: c.time), 0)) m.") }
                }
                pass(lines)
            }
        case .cruiseConvert:
            guard let target = spec.target, let kmh = choice else { fail("Set the cruise speed first."); return }
            if c.time >= 3 && abs(c.speed - Units.ms(kmh)) < 0.6 { holdT += Sim.DT }
            if holdT >= 3 {
                let ok = abs(Units.ms(kmh) - target) <= (spec.tolerance ?? 0.5)
                let lines = ["You set \(f(kmh, 0)) km/h. The car settled at \(f(c.speed)) m/s.",
                             "\(f(kmh, 0)) ÷ 3.6 = \(f(Units.ms(kmh), 2)) m/s."]
                if ok { pass(lines + ["That's the target: \(f(target, 0)) m/s."]) }
                else { outcome = Outcome(lines: lines, bonus: false); fail("That's \(Units.ms(kmh) > target ? "too fast" : "too slow"). The target was \(f(target, 0)) m/s.") }
            }
        case .stopInBox:
            guard let at = spec.boxAt else { return }
            let half = spec.boxHalf ?? 6, pos = Double(c.idx) * T.ds
            if brakeLatched && stopDistance == nil && !before.vf.isNaN && input.brk > 0 && before.vf > 0.5 && c.vf <= 0.5 {
                stopDistance = pos
            }
            if brakeLatched && c.vf <= 0.5 {
                let miss = pos - at
                let lines = ["You stopped \(f(abs(miss))) m \(miss > 0 ? "past" : "short of") the box centre."]
                let chosen = choice.map { ["The brakes came on \(f($0)) m before the box centre."] } ?? []
                if abs(miss) <= half { pass(chosen + lines + ["Inside the box!"]) }
                else { outcome = Outcome(lines: chosen + lines, bonus: false); fail(miss > 0 ? "Too late: choose a bigger distance." : "Too early: choose a smaller distance.") }
            }
        case .airtime:
            let n = run.flights.flights.count
            if ev.contains(.respawn) { fail("You fell! Keep straight over the gaps."); return }
            if n >= (spec.jumps ?? 1) {
                if let fl = run.flights.flights.first { measured["airtime"] = fl.airtime; measured["flightDistance"] = fl.distance }
                var lines: [String] = []
                for (k, fl) in run.flights.flights.enumerated() {
                    lines.append("Jump \(k + 1): \(f(fl.airtime, 2)) s in the air, flew \(f(fl.distance)) m at \(f(fl.launchSpeed)) m/s.")
                }
                pass(lines)
            }
        case .clearTheGap:
            if ev.contains(.respawn) {
                fail("Too slow: you dropped into the canyon at \(f(choice ?? 0, 0)) m/s. Try a bit faster.")
            } else if let fl = run.flights.flights.first {
                measured["airtime"] = fl.airtime; measured["flightDistance"] = fl.distance
                let v = choice ?? fl.launchSpeed
                pass(["Cleared at \(f(v, 0)) m/s!",
                      "Airtime \(f(fl.airtime, 3)) s × speed \(f(fl.launchSpeed)) m/s = \(f(fl.airtime * fl.launchSpeed)) m.",
                      "Measured flight: \(f(fl.distance)) m."],
                     bonus: v <= (spec.bonusBelow ?? 0))
            }
        case .glide, .rings:
            if ev.contains(.respawn) { fail("You fell. Keep the nose up a bit more."); return }
            if let s = glideStart, let e = glideEnd {
                measured["speedGain"] = e.v - s.v
                measured["drop"] = s.y - e.y
                if let r = ringSpeeds.first { measured["ringOut"] = r.1 }
                var lines = ["Glide: dropped \(f(s.y - e.y)) m, speed went from \(f(s.v)) to \(f(e.v)) m/s."]
                if spec.kind == .rings {
                    for (k, r) in ringSpeeds.enumerated() { lines.append("Ring \(k + 1): \(f(r.0)) → \(f(r.1)) m/s (× \(f(r.1 / r.0, 2))).") }
                    if ringSpeeds.count >= Int(spec.target ?? 1) { pass(lines) } else { outcome = Outcome(lines: lines, bonus: false); fail("Missed the rings. Steer for the yellow hoops.") }
                } else { pass(lines) }
            }
        case .steadyCircle:
            if run.finished {
                let v = run.telemetry.samples.map(\.v).reduce(0, +) / Double(max(1, run.telemetry.samples.count))
                let r = 160.0
                measured["centripetal"] = v * v / r
                measured["lapTime"] = c.time
                pass(["Average speed \(f(v)) m/s on a \(f(r, 0)) m radius.",
                      "Acceleration towards the centre: \(f(v))² ÷ \(f(r, 0)) = \(f(v * v / r)) m/s²."])
            }
        case .timedRun:
            guard let D = spec.distance, let T = spec.target, let v = choice else { fail("Choose a speed first."); return }
            let gone = (run.telemetry.samples.last?.d ?? 0) - (run.telemetry.samples.first?.d ?? 0)
            // a whole lap counts as arriving even if the last step lands a hair short of the distance
            if gone >= D - 0.5 || run.finished {
                measured["time"] = c.time
                let lines = ["You chose \(f(v)) m/s. The car covered \(f(D, 0)) m in \(f(c.time, 2)) s.",
                             "Target: \(f(D, 0)) m in \(f(T, 0)) s needs \(f(D, 0)) ÷ \(f(T, 0)) = \(f(D / T, 1)) m/s."]
                if abs(c.time - T) <= (spec.tolerance ?? 1) { pass(lines + ["Right on time!"]) }
                else {
                    outcome = Outcome(lines: lines, bonus: false)
                    fail(c.time < T ? "Too early: \(f(c.time, 1)) s. Choose a slower speed." : "Too late: \(f(c.time, 1)) s. Choose a faster speed.")
                }
            }
        case .gripSlide:
            if run.finished {
                guard slide[0].n > 0, slide[1].n > 0, let v1 = spec.cruise, let v2 = spec.target else { fail("Stay on the circle for the whole lap."); return }
                let s1 = slide[0].sum / Double(slide[0].n), s2 = slide[1].sum / Double(slide[1].n), r = 160.0
                measured["slideRatio"] = s2 / s1
                pass(["At \(f(v1, 0)) m/s: the tyres pushed \(f(v1 * v1 / r)) m/s² towards the centre; the car slid sideways at \(f(s1, 2)) m/s.",
                      "At \(f(v2, 0)) m/s: \(f(v2 * v2 / r)) m/s² needed; it slid at \(f(s2, 2)) m/s.",
                      "\(f(v2 / v1, 0))× the speed gave \(f(s2 / s1)) times the slide. Speed counts squared: \(f(v2 / v1, 0))² = \(f((v2 / v1) * (v2 / v1), 0))."])
            }
        }
    }

    /// One HUD line for the current goal.
    public var hudHint: String {
        switch spec.kind {
        case .stopInBox:
            if let d = distanceToBox { return brakeLatched ? "Braking…" : "Box in \(f(max(0, d), 0)) m · brakes at \(f(choice ?? 0, 0)) m" }
        case .lapFractions:
            return "Gates: \(car.nextCp)/\(track.cps.count + 1) of the lap"
        case .cruiseConvert:
            return "Cruise: \(f(choice ?? 0, 0)) km/h → \(f(car.speed)) m/s"
        case .gripSlide:
            if let v = cruiseTarget { return "Holding \(f(v, 0)) m/s · slide \(f(car.slip, 2)) m/s" }
        case .timedRun:
            let gone = (run.telemetry.samples.last?.d ?? 0) - (run.telemetry.samples.first?.d ?? 0)
            return "\(f(max(0, (spec.distance ?? 0) - gone), 0)) m to go · \(f(car.time, 1)) s of \(f(spec.target ?? 0, 0)) s"
        case .clearTheGap, .airtime:
            if let fl = run.flights.flights.last { return "Airtime \(f(fl.airtime, 2)) s" }
        default: break
        }
        return spec.goal
    }
}
