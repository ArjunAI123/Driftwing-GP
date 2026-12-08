import Foundation
import Testing
@testable import ApexCore

@Suite("Lab car setup")
struct CarSetupTests {
    func lap(_ s: CarSetup, _ track: String = Courses.redRock) -> Double {
        var P = Autopilot.raceParams; s.apply(to: &P)
        let T = Courses.track(track)
        let c = Autopilot.lap(T, params: P)
        return c.isDone(on: T, laps: 1) ? c.time : .infinity
    }

    @Test("a = F ÷ m: the standard setup is the race physics")
    func standard() {
        var P = Autopilot.raceParams; CarSetup.standard.apply(to: &P)
        #expect(P == Autopilot.raceParams)
        #expect(CarSetup(engineN: 32_000, massKg: 800).acceleration == 40)
        #expect(CarSetup(engineN: 24_000, massKg: 1_200).braking == 46_400.0 / 1_200)
    }

    @Test("more force or less mass gives a quicker lap; more mass a slower one")
    func lapTimes() {
        let base = lap(.standard)
        let strong = lap(CarSetup(engineN: 32_000)), light = lap(CarSetup(massKg: 600)), heavy = lap(CarSetup(massKg: 1_100))
        #expect(base.isFinite)
        #expect(strong < base)
        #expect(light < base)
        #expect(heavy > base)
    }
}
