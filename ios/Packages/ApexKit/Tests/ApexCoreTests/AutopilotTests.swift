import Foundation
import Testing
@testable import ApexCore

@Suite("Autopilot: tilt-only driving")
struct AutopilotTests {
    @Test("every course can be raced by steering alone: no falls, 300 km/h reached, no handbrake",
          arguments: Courses.all.map(\.id))
    func everyCourse(_ id: String) throws {
        let T = Courses.track(id)
        var top = 0.0, settled = 0.0, handbrake = false, calm = 0.0
        let c = Autopilot.lap(T, stats: CarBuild.formula.stats) { car in
            top = max(top, car.speed)
            // 3 s after the last boost, ring or flight, it holds 300 km/h and no more
            calm = car.ground && car.boostT <= 0 && car.ringT <= 0 ? calm + Sim.DT : 0
            if calm > 3 { settled = max(settled, car.speed) }
        }
        var probe = Car(track: T); probe.vf = 80
        handbrake = Autopilot.input(T, probe, steer: 0).hb
        #expect(c.isDone(on: T, laps: 1), "finishes")
        #expect(c.respawns == 0, "no falls")
        // the Skid Circle is one long bend: the car's turn rate holds it just under 300 km/h there
        if id != Courses.skidCircle { #expect(top >= Autopilot.cruise - 0.5, "reaches 300 km/h (top \(Units.kmh(top)) km/h)") }
        #expect(!handbrake)
        if settled > 0 { #expect(settled < Autopilot.cruise + 3, "holds 300 km/h on the flat (\(Units.kmh(settled)) km/h)") }
    }

    @Test("slows down before a tight turn")
    func slowsForCorners() throws {
        // Meridian's 540° garage helix (radius 55 m) cannot be taken at 300 km/h
        let T = Courses.track(Courses.meridian), at = T.zones["garage"]!.0
        var slowest = 999.0
        _ = Autopilot.lap(T) { car in
            if car.idx > at && car.idx < at + 300 { slowest = min(slowest, car.speed) }
        }
        #expect(slowest < Autopilot.cruise * 0.8, "slowest in the helix \(slowest) m/s")
    }

    @Test("every car reaches 300 km/h on the Drag Strip", arguments: CarBuild.all.map(\.id))
    func everyCar(_ id: String) throws {
        let T = Courses.track(Courses.dragStrip)
        var top = 0.0
        _ = Autopilot.lap(T, stats: try #require(CarBuild.byID(id)).stats) { top = max(top, $0.speed) }
        #expect(top >= Autopilot.cruise - 0.5 && top < Autopilot.cruise + 2.5, "\(id): \(top)")
    }

    @Test("medals: author < gold < silver < bronze, and the reference race earns author", arguments: Courses.all.filter { !$0.practice }.map(\.id))
    func medals(_ id: String) throws {
        let T = Courses.track(id), m = try #require(Medals.compute(T))
        #expect(m.author < m.gold && m.gold < m.silver && m.silver < m.bronze)
        #expect(m.medal(for: Autopilot.lap(T).time) == .author)
    }
}
