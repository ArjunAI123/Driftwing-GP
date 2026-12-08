import Testing
@testable import ApexCore

/// The Physics Lab lets players change gravity and grip. Every combination at the extremes must
/// still let a lap be finished (the bot steers with the autopilot's pedals, like a player with help).
@Suite("Physics Lab: laps finish under every gravity and grip")
struct LabPhysicsTests {
    @Test("Moon to heavy-world gravity, ice to race tyres", arguments: [1.6, 9.8, 24.0, 40.0])
    func laps(_ g: Double) {
        for grip in [3.0, 13.0] {
            for id in [Courses.redRock, Courses.jadeRuins, Courses.meridian] {
                var P = Autopilot.raceParams
                P.G = g; P.grip = grip
                let T = Courses.track(id)
                let run = RaceRun(track: T, car: .formula, laps: 1, params: P)
                run.start()
                var k = 0
                while !run.finished && k < 120 * 400 { run.step(Bot.drive(T, run.state)); k += 1 }
                #expect(run.finished, "\(id) with g = \(g), grip = \(grip) never finished")
            }
        }
    }
}
