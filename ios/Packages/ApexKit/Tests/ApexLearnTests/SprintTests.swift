import Foundation
import Testing
@testable import ApexLearn

@Suite("Pit Stop Sprint")
struct SprintTests {
    var cal: Calendar = { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "UTC")!; return c }()
    var engine: ProgressEngine { ProgressEngine(curriculum: curriculum, calendar: cal) }
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("every question has four different choices, one right, all clean positive numbers")
    func questions() {
        for seed in 0..<40 as Range<UInt64> {
            var s = Sprint(seed: seed)
            for _ in 0..<50 {
                let q = s.question()
                #expect(q.choices.count == 4, "\(q.prompt)")
                #expect(Set(q.choices).count == 4, "\(q.prompt) \(q.choices)")
                #expect(q.choices.indices.contains(q.correct))
                for c in q.choices {
                    let n = Double(c.split(separator: " ")[0].replacingOccurrences(of: ",", with: ""))
                    #expect(n != nil && n! > 0, "\(q.prompt) \(c)")
                }
            }
        }
    }

    @Test("the right answer is the working's result")
    func answersMatchWorking() {
        var s = Sprint(seed: 7)
        for _ in 0..<200 {
            let q = s.question()
            let value = q.choices[q.correct]
            #expect(q.working.hasSuffix(value) || q.working.hasSuffix(value.replacingOccurrences(of: " ", with: " ")), "\(q.working) vs \(value)")
        }
    }

    @Test("same seed, same questions")
    func seeded() {
        var a = Sprint(seed: 42), b = Sprint(seed: 42)
        for _ in 0..<20 { #expect(a.question() == b.question()) }
    }

    @Test("scoring: right answers score, every fifth in a row doubles, a miss costs three seconds")
    func scoring() {
        var r = SprintRound(seed: 3)
        for _ in 0..<5 { r.answer(r.question.correct) }
        #expect(r.score == 6 && r.combo == 5 && r.bestCombo == 5)
        let skill = r.question.skill
        r.answer((r.question.correct + 1) % 4)
        #expect(r.combo == 0 && r.score == 6 && r.penalties == 3 && r.missed == [skill] && r.lastMiss != nil)
        #expect(r.timeLeft(elapsed: 50) == 7)
        #expect(r.over(elapsed: 57) && !r.over(elapsed: 56))
        r.answer(r.question.correct)
        #expect(r.lastMiss == nil && r.answered == 7)
    }

    @Test("best score is kept; XP only for the first round each day, capped")
    func progress() {
        var p = PlayerProgress()
        let first = engine.completeSprint(&p, score: 7, now: t0)
        #expect(first.newBest && first.reward.xp == 14 && p.sprintBest == 7 && p.streak == 1)
        #expect(engine.sprintPlayedToday(p, now: t0))
        let again = engine.completeSprint(&p, score: 12, now: t0)
        #expect(again.newBest && again.reward.xp == 0 && p.sprintBest == 12 && p.sprintRounds == 2)
        let worse = engine.completeSprint(&p, score: 3, now: t0.addingTimeInterval(86400))
        #expect(!worse.newBest && worse.reward.xp == 6 && p.sprintBest == 12)
        let big = engine.completeSprint(&p, score: 30, now: t0.addingTimeInterval(2 * 86400))
        #expect(big.reward.xp == Sprint.maxXP)
    }

    @Test("only topics the player has met: forces wait for a forces lesson")
    func kinds() {
        #expect(Sprint.kinds(met: []) == [.units, .speed])
        #expect(Sprint.kinds(met: ["speed"]) == [.units, .speed])
        #expect(Sprint.kinds(met: ["speed", "acceleration"]) == [.units, .speed, .acceleration])
        #expect(Sprint.kinds(met: ["pi-newton"]).contains(.force))
        var s = Sprint(seed: 9, kinds: [.units, .speed])
        for _ in 0..<200 {
            let q = s.question()
            #expect(!q.prompt.contains("Force") && !q.prompt.contains("Acceleration"), "\(q.prompt)")
        }
        #expect(Sprint.kinds(met: ["mass-weight"]).contains(.weight))
        #expect(Sprint.kinds(met: ["pi-kinetic"]) == [.energy])
        var e = Sprint(seed: 4, kinds: [.energy, .weight])
        for _ in 0..<40 { let q = e.question(); #expect(q.prompt.contains("Kinetic") || q.prompt.contains("Weight"), "\(q.prompt)") }
        var f = Sprint(seed: 9, kinds: [.force])
        for _ in 0..<20 { #expect(f.question().prompt.contains("Force")) }
    }
}
