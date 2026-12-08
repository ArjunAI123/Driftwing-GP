import Foundation
import Testing
@testable import ApexLearn
@testable import ApexCore

/// Runs an activity to the end with a scripted player.
@discardableResult
func play(_ id: String, choice: Double? = nil, car: CarBuild = .formula, settings: ControlSettings = ControlSettings(),
          player: (ActivityRun) -> CarInput) throws -> ActivityRun {
    let spec = try #require(curriculum.node(id)?.lesson?.activity)
    let a = ActivityRun(spec: spec, car: car, choice: choice)
    a.run.start()
    var steps = 0
    while a.status == .running && steps < 120 * 200 { a.step(player(a), settings: settings); steps += 1 }
    return a
}

/// The number a player who did the maths would choose.
func rightChoice(_ spec: ActivitySpec) -> Double? {
    switch spec.kind {
    case .cruiseConvert: return (spec.target ?? 20) * 3.6
    case .clearTheGap: return 70
    case .stopInBox: return spec.predict?.value ?? (spec.cruise! * spec.cruise! / (2 * spec.brake!))
    case .timedRun: return ((spec.distance! / spec.target!) * 10).rounded() / 10
    default: return nil
    }
}

/// A player who steers like the bot (the player only ever steers: pedals are automatic).
func botPlayer(_ a: ActivityRun) -> CarInput { CarInput(steer: Bot.drive(a.track, a.car).steer) }
/// A player who holds the device still.
func handsOff(_ a: ActivityRun) -> CarInput { .idle }

@Suite("Every activity can be completed, on the real physics")
struct ActivityTests {
    @Test("sprint and area graph: finish the Drag Strip", arguments: ["w1-speed", "w1-graphs"])
    func sprint(_ id: String) throws {
        let a = try play(id, player: handsOff)
        #expect(a.status == .passed)
        #expect(a.outcome.lines.contains { $0.hasPrefix("Your time:") })
    }

    @Test("cruise control: 72 km/h is 20 m/s; 20 km/h is not")
    func cruiseConvert() throws {
        let ok = try play("w1-units", choice: 72) { _ in .idle }
        #expect(ok.status == .passed, "\(ok.status) \(ok.outcome.lines)")
        let slow = try play("w1-units", choice: 20) { _ in .idle }
        if case .failed(let why) = slow.status { #expect(why.contains("too slow")) } else { Issue.record("20 km/h should fail") }
        let fast = try play("w1-units", choice: 100) { _ in .idle }
        if case .failed(let why) = fast.status { #expect(why.contains("too fast")) } else { Issue.record("100 km/h should fail") }
    }

    @Test("lap of Meridian with gate fractions")
    func lapFractions() throws {
        let a = try play("w1-fractions", player: botPlayer)
        #expect(a.status == .passed)
        #expect(a.outcome.lines.contains { $0.contains("11 equal parts") })
    }

    @Test("launch to 60 m/s; the push fades near the top")
    func launch() throws {
        let a = try play("w1-acceleration", player: handsOff)
        #expect(a.status == .passed)
        let tel = a.run.telemetry
        let early = try #require(tel.acceleration(from: 0.01, to: 20)), late = try #require(tel.acceleration(from: 40, to: 55))
        #expect(early > late)
    }

    /// The player only chooses where the brakes come on.
    func stopAt(_ at: Double) throws -> ActivityRun { try play("w1-stopping", choice: at, player: handsOff) }

    @Test("stop in the box: brakes set at the predicted 37.5 m work")
    func stopInBoxPredicted() throws {
        let a = try stopAt(37.5)
        #expect(a.status == .passed, "\(a.status) \(a.outcome.lines)")
    }

    @Test("stop in the box: brakes set far too early or too late fail, with the right advice")
    func stopInBoxWrong() throws {
        if case .failed(let why) = try stopAt(70).status { #expect(why.contains("smaller")) } else { Issue.record("70 m should stop short") }
        if case .failed(let why) = try stopAt(15).status { #expect(why.contains("bigger")) } else { Issue.record("15 m should overshoot") }
    }

    @Test("mesa jumps: two flights with cruise control and steering help")
    func airtime() throws {
        let a = try play("w2-gravity") { _ in .idle }
        #expect(a.status == .passed, "\(a.status)")
        #expect(a.run.flights.flights.count >= 2)
    }

    @Test("clear the gap: 55 m/s falls, 64 clears with the bonus, 75 clears")
    func clearTheGap() throws {
        let slow = try play("w2-projectile", choice: 55) { _ in .idle }
        #expect(slow.status != .passed)
        let low = try play("w2-projectile", choice: 64) { _ in .idle }
        #expect(low.status == .passed && low.outcome.bonus)
        let fast = try play("w2-projectile", choice: 75) { _ in .idle }
        #expect(fast.status == .passed && !fast.outcome.bonus)
    }

    @Test("pyramid glide and ring run", arguments: ["w2-energy", "w2-percent"])
    func glide(_ id: String) throws {
        let a = try play(id, player: botPlayer)
        #expect(a.status == .passed, "\(a.status) \(a.outcome.lines)")
    }

    @Test("steady lap of the Skid Circle")
    func circle() throws {
        let a = try play("w2-circles") { _ in .idle }
        #expect(a.status == .passed, "\(a.status)")
    }

    @Test("grip test: twice the speed, about four times the slide")
    func gripSlide() throws {
        let a = try play("w2-grip", player: botPlayer)
        #expect(a.status == .passed, "\(a.status)")
        let line = try #require(a.outcome.lines.last)
        // "2× the speed gave 4.4 times the slide…"
        let ratio = try #require(Double(line.split(separator: " ")[4]))
        #expect(ratio > 3.5 && ratio < 5, "\(line)")
    }

    @Test("no activity ever uses the handbrake or the player's pedals")
    func tiltOnly() throws {
        for n in curriculum.lessons {
            let spec = n.lesson!.activity
            let a = ActivityRun(spec: spec, car: .formula, choice: rightChoice(spec))
            a.run.start()
            // a player mashing every pedal must make no difference
            for _ in 0..<(120 * 5) {
                let mashed = CarInput(thr: 1, brk: 1, steer: 0, hb: true)
                let used = a.effectiveInput(mashed, settings: ControlSettings())
                #expect(!used.hb, "\(n.id)")
                #expect(used == a.effectiveInput(.idle, settings: ControlSettings()), "\(n.id)")
                a.step(.idle)
            }
        }
    }

    @Test("every lesson's activity passes with a good player")
    func everyLessonIsCompletable() throws {
        for n in curriculum.lessons {
            let spec = n.lesson!.activity
            let choice: Double? = rightChoice(spec)
            let a = try play(n.id, choice: choice, player: botPlayer)
            #expect(a.status == .passed, "\(n.id): \(a.status)")
        }
    }

    @Test("every race node can be finished tilt-only (bot steering, autopilot pedals), within its goal time")
    func races() throws {
        for n in curriculum.allNodes where n.kind == .race {
            let r = n.race!, T = Courses.track(r.track)
            let c = Autopilot.lap(T, stats: CarBuild.formula.stats, laps: r.laps)
            #expect(c.isDone(on: T, laps: r.laps), "\(n.id)")
            if let goal = r.goalTime { #expect(c.time < goal, "\(n.id): \(c.time) s vs goal \(goal)") }
        }
    }
}

@Suite("Timed runs: the speed you work out decides the time")
struct TimedRunTests {
    @Test("v = d ÷ t arrives on time; slower is late, faster is early", arguments: ["a1-expressions", "pa-vectors"])
    func timedRun(_ id: String) throws {
        let spec = try #require(curriculum.node(id)?.lesson?.activity)
        let v = try #require(rightChoice(spec))
        let a = try play(id, choice: v, player: botPlayer)
        #expect(a.status == .passed, "\(id) at \(v): \(a.status)")
        #expect(abs((a.measured["time"] ?? 0) - spec.target!) <= 1)
        let slow = try play(id, choice: v - 6, player: botPlayer)
        if case .failed(let why) = slow.status { #expect(why.contains("Too late")) } else { Issue.record("\(id): too slow should fail") }
        let fast = try play(id, choice: v + 6, player: botPlayer)
        if case .failed(let why) = fast.status { #expect(why.contains("Too early")) } else { Issue.record("\(id): too fast should fail") }
    }

    @Test("every prediction's measurement is something the run really measures")
    func predictionsHaveMeasurements() throws {
        for n in curriculum.lessons {
            let spec = n.lesson!.activity
            guard let m = spec.predict?.measure else { continue }
            let a = try play(n.id, choice: rightChoice(spec), player: botPlayer)
            #expect(a.measured[m] != nil, "\(n.id): no \(m) measured (has \(a.measured.keys.sorted()))")
        }
    }
}
