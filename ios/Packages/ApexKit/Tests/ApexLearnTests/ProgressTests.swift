import Foundation
import Testing
@testable import ApexLearn
@testable import ApexCore

@Suite("Progression: path, hearts, streaks, mastery, review")
struct ProgressTests {
    var cal: Calendar = { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "UTC")!; return c }()
    var engine: ProgressEngine { ProgressEngine(curriculum: curriculum, calendar: cal) }
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)   // a fixed moment in Nov 2026
    func day(_ n: Int, hours: Double = 0) -> Date { t0.addingTimeInterval(Double(n) * 86400 + hours * 3600) }

    @Test("path unlocks in order; the paid world needs the unlock")
    func unlocking() {
        var p = PlayerProgress()
        let pf = Curriculum.defaultSubject
        let ids = curriculum.nodes(in: pf).map(\.id)
        #expect(engine.state(of: ids[0], in: p, entitled: false) == .open)
        #expect(engine.state(of: ids[1], in: p, entitled: false) == .locked)
        engine.completeLesson(&p, nodeID: ids[0], score: 1, bonus: false, now: t0)
        #expect(engine.state(of: ids[0], in: p, entitled: false) == .done)
        #expect(engine.state(of: ids[1], in: p, entitled: false) == .open)
        let firstPaid = curriculum.worlds(in: pf)[1].units[0].nodes[0].id
        #expect(engine.state(of: firstPaid, in: p, entitled: false) == .needsPurchase)
        #expect(engine.state(of: firstPaid, in: p, entitled: true) == .locked)
        // a race unlocks the next unit: finish everything up to the paid world's first node
        for id in ids.prefix(while: { $0 != firstPaid }) { p.nodes[id] = .init(completed: true) }
        #expect(engine.state(of: firstPaid, in: p, entitled: true) == .open)
        #expect(engine.nextNode(p)?.id == firstPaid)
    }

    @Test("wrong answers cost hearts; one refills every 30 minutes; reviews refill all")
    func hearts() {
        var p = PlayerProgress()
        for _ in 0..<3 { engine.recordAnswer(&p, concept: "speed", correct: false, review: false, now: t0) }
        #expect(engine.hearts(p, now: t0) == 2)
        #expect(engine.hearts(p, now: t0.addingTimeInterval(29 * 60)) == 2)
        #expect(engine.hearts(p, now: t0.addingTimeInterval(31 * 60)) == 3)
        #expect(engine.hearts(p, now: t0.addingTimeInterval(5 * 3600)) == 5)
        #expect(engine.nextHeartIn(p, now: t0.addingTimeInterval(10 * 60)).map { abs($0 - 20 * 60) < 1 } == true)
        // right answers and review mistakes are free
        engine.recordAnswer(&p, concept: "speed", correct: true, review: false, now: t0)
        engine.recordAnswer(&p, concept: "speed", correct: false, review: true, now: t0)
        #expect(engine.hearts(p, now: t0) == 2)
        for _ in 0..<2 { engine.recordAnswer(&p, concept: "speed", correct: false, review: false, now: t0) }
        #expect(!engine.canPlayLesson(p, now: t0))
        engine.completeReview(&p, concept: "speed", score: 0.4, now: t0)
        #expect(engine.hearts(p, now: t0) == ProgressEngine.maxHearts && engine.canPlayLesson(p, now: t0))
        #expect(p.concepts["speed"]!.answered == 7 && p.concepts["speed"]!.correct == 1)
    }

    @Test("streak: same day counts once, next day grows, a missed day resets")
    func streak() {
        var p = PlayerProgress()
        #expect(engine.bumpStreak(&p, now: day(0)))
        #expect(!engine.bumpStreak(&p, now: day(0, hours: 5)))
        #expect(engine.bumpStreak(&p, now: day(1)) && p.streak == 2)
        #expect(engine.currentStreak(p, now: day(2)) == 2)
        #expect(engine.currentStreak(p, now: day(3)) == 0)
        engine.bumpStreak(&p, now: day(4))
        #expect(p.streak == 1 && p.bestStreak == 2)
    }

    @Test("mastery and spaced review: Leitner boxes 1, 3, 7, 16, 35 days")
    func review() {
        var p = PlayerProgress()
        engine.completeLesson(&p, nodeID: "w1-speed", score: 1, bonus: false, now: day(0))
        #expect(p.concepts["speed"]!.mastery == 1)
        #expect(engine.dueReviews(p, now: day(0)).isEmpty)
        #expect(engine.dueReviews(p, now: day(3)) == ["speed"])   // box 1 → 3 days
        engine.completeReview(&p, concept: "speed", score: 1, now: day(3))
        #expect(p.concepts["speed"]!.mastery == 2 && p.concepts["speed"]!.box == 2)
        #expect(engine.dueReviews(p, now: day(9)).isEmpty && engine.dueReviews(p, now: day(10)) == ["speed"])
        engine.completeReview(&p, concept: "speed", score: 0.4, now: day(10))   // poor: back a box, mastery kept
        #expect(p.concepts["speed"]!.box == 1 && p.concepts["speed"]!.mastery == 2)
        for k in 0..<10 { engine.completeReview(&p, concept: "speed", score: 1, now: day(20 + k * 40)) }
        #expect(p.concepts["speed"]!.mastery == 5 && p.concepts["speed"]!.box == ProgressEngine.reviewDays.count - 1)
    }

    @Test("review questions come from every lesson for the concept and are stable for a seed")
    func reviewQuestions() {
        let a = engine.reviewQuestions(concept: "speed", count: 3, seed: 42), b = engine.reviewQuestions(concept: "speed", count: 3, seed: 42)
        #expect(a == b && a.count == 3)
        let pool = Set(curriculum.lessons(for: "speed").flatMap { $0.lesson!.check.map(\.id) })
        #expect(a.allSatisfy { pool.contains($0.id) })
    }

    @Test("XP: lessons, perfect and bonus extras, half on replay; races by medal")
    func xp() {
        var p = PlayerProgress()
        let r1 = engine.completeLesson(&p, nodeID: "w1-speed", score: 1, bonus: true, now: t0)
        #expect(r1.xp == 10 + 10 + 5 + 5)
        let r2 = engine.completeLesson(&p, nodeID: "w1-speed", score: 0.5, bonus: false, now: t0)
        #expect(r2.xp == (10 + 5) / 2)
        let r3 = engine.completeRace(&p, nodeID: "w1-race-meridian", track: Courses.meridian, time: 48, medal: .gold, passed: true, now: t0)
        #expect(r3.xp == 40 && p.medals[Courses.meridian] == .gold && p.bestTimes[Courses.meridian] == 48000)
        engine.completeRace(&p, nodeID: nil, track: Courses.meridian, time: 60, medal: .bronze, passed: true, now: t0)
        #expect(p.medals[Courses.meridian] == .gold && p.bestTimes[Courses.meridian] == 48000, "a worse run keeps the best")
        #expect(p.xp == r1.xp + r2.xp + r3.xp + 15)
    }

    @Test("parent report covers every concept")
    func report() {
        var p = PlayerProgress()
        engine.recordAnswer(&p, concept: "speed", correct: true, review: false, now: t0)
        engine.recordAnswer(&p, concept: "speed", correct: false, review: false, now: t0)
        engine.completeLesson(&p, nodeID: "w1-speed", score: 0.75, bonus: false, now: t0)
        engine.addPlayTime(&p, seconds: 600, now: t0)
        let r = engine.report(p, now: t0)
        #expect(r.count == curriculum.concepts.count)
        let s = r.first { $0.id == "speed" }!
        #expect(s.accuracy == 0.5 && s.mastery == 1 && s.lessonsDone == 1)
        let m = engine.minutes(p, lastDays: 7, now: t0)
        #expect(m.count == 7 && m.last!.minutes == 10)
    }

    @Test("progress survives a save and load")
    func codable() throws {
        var p = PlayerProgress()
        engine.completeLesson(&p, nodeID: "w1-speed", score: 1, bonus: false, now: t0)
        let back = try JSONDecoder().decode(PlayerProgress.self, from: JSONEncoder().encode(p))
        #expect(back == p)
    }
}

@Suite("Daily warm-up")
struct WarmUpTests {
    var cal: Calendar = { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "UTC")!; return c }()
    var engine: ProgressEngine { ProgressEngine(curriculum: curriculum, calendar: cal) }
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("nothing until a lesson is done; then five questions from that course's weakest topics")
    func questions() {
        var p = PlayerProgress()
        #expect(engine.warmUpQuestions(p, subject: "physics-fundamentals", now: t0).isEmpty)
        // speed is shaky, units is solid
        for ok in [false, false, true] { engine.recordAnswer(&p, concept: "speed", correct: ok, review: true, now: t0) }
        for _ in 0..<3 { engine.recordAnswer(&p, concept: "units", correct: true, review: true, now: t0) }
        let qs = engine.warmUpQuestions(p, subject: "physics-fundamentals", now: t0)
        #expect(qs.count == 5)
        #expect(Set(qs.map(\.id)).count == 5)
        let concepts = qs.compactMap { engine.concept(ofQuestion: $0.id) }
        #expect(concepts.count == 5 && Set(concepts).isSubset(of: ["speed", "units"]))
        #expect(concepts.first == "speed", "the weakest topic comes first")
        for q in qs where q.type == .numeric { #expect(q.isCorrect(number: q.value!)) }
        // the same all day, and only for the course asked about
        #expect(engine.warmUpQuestions(p, subject: "physics-fundamentals", now: t0.addingTimeInterval(3600)).map(\.prompt) == qs.map(\.prompt))
        #expect(engine.warmUpQuestions(p, subject: "algebra-1", now: t0).isEmpty)
    }

    @Test("a topic due for spaced review comes before a weaker one that isn't due")
    func reviewFirst() {
        var p = PlayerProgress()
        for ok in [false, false, true] { engine.recordAnswer(&p, concept: "speed", correct: ok, review: true, now: t0) }
        for _ in 0..<3 { engine.recordAnswer(&p, concept: "units", correct: true, review: true, now: t0) }
        p.concepts["units"]!.nextReview = t0.addingTimeInterval(-86400)
        p.concepts["speed"]!.nextReview = t0.addingTimeInterval(86400)
        let concepts = engine.warmUpQuestions(p, subject: "physics-fundamentals", now: t0).compactMap { engine.concept(ofQuestion: $0.id) }
        #expect(concepts.first == "units")
        #expect(concepts.contains("speed"), "the weak topic still gets questions")
    }

    @Test("finishing it marks the day, gives XP and a streak day")
    func finish() {
        var p = PlayerProgress()
        #expect(!engine.warmUpDone(p, now: t0))
        let r = engine.completeWarmUp(&p, correct: 4, now: t0)
        #expect(r.xp == 17 && p.xp == 17 && r.streakExtended)
        #expect(engine.warmUpDone(p, now: t0) && !engine.warmUpDone(p, now: t0.addingTimeInterval(86400)))
    }
}

@Suite("One free world")
struct FreeWorldTests {
    @Test("the first lesson finished picks the one free world; other courses then need the unlock")
    func oneFreeWorld() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        let alg = curriculum.nodes(in: "algebra-1"), pf = curriculum.nodes(in: Curriculum.defaultSubject)
        // before any lesson, every course's first world can be tried
        #expect(e.state(of: alg[0].id, in: p, entitled: false) == .open)
        #expect(e.state(of: pf[0].id, in: p, entitled: false) == .open)
        e.completeLesson(&p, nodeID: alg[0].id, score: 1, bonus: false, now: Date())
        #expect(e.freeCoursesChosen(p) == ["algebra-1"])
        #expect(e.state(of: alg[1].id, in: p, entitled: false) == .open)
        #expect(e.state(of: pf[0].id, in: p, entitled: false) == .needsPurchase)
        #expect(e.state(of: pf[0].id, in: p, entitled: true) == .open)
        // an older save that had started two free worlds keeps both
        p.nodes[pf[0].id] = .init(completed: true)
        #expect(e.state(of: pf[1].id, in: p, entitled: false) == .open)
    }
}

@Suite("Daily XP goal")
struct DailyGoalTests {
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("XP counts toward today; the reward that crosses the goal says so, once")
    func crossingTheGoal() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        p.dailyGoal = 20
        let nodes = curriculum.nodes(in: Curriculum.defaultSubject).filter { $0.kind == .lesson }
        #expect(e.dailyGoal(PlayerProgress()) == ProgressEngine.defaultDailyGoal)
        let first = e.completeWarmUp(&p, correct: 1, now: t0)            // 8 XP
        #expect(e.xpToday(p, now: t0) == 8 && !first.goalReached)
        let second = e.completeLesson(&p, nodeID: nodes[0].id, score: 1, bonus: false, now: t0)   // 25 XP
        #expect(second.goalReached)
        #expect(e.xpToday(p, now: t0) == 33 && p.xp == 33)
        let third = e.completeLesson(&p, nodeID: nodes[1].id, score: 1, bonus: false, now: t0)
        #expect(!third.goalReached)
        #expect(e.goalDays(p) == 1)
        // a new day starts from zero
        let tomorrow = t0.addingTimeInterval(86_400)
        #expect(e.xpToday(p, now: tomorrow) == 0)
        #expect(e.completeReview(&p, concept: nodes[0].lesson!.concept, score: 1, now: tomorrow).xp == 10)
        #expect(e.xpToday(p, now: tomorrow) == 10 && e.goalDays(p) == 1)
    }

    @Test("old days are trimmed so the save stays small")
    func trimsOldDays() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        for d in 0..<100 { e.completeRace(&p, nodeID: nil, track: "t", time: 30, medal: nil, passed: true, now: t0.addingTimeInterval(Double(d) * 86_400)) }
        #expect((p.xpByDay?.count ?? 0) <= 71)
        #expect(p.xp == 500)
    }

    @Test("goal badges come from days the goal was met")
    func goalBadges() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        #expect(e.badges(p).first { $0.id == "goal-1" }?.earned == false)
        p.xpByDay = ["2026-11-01": 50, "2026-11-02": 10]
        #expect(e.badges(p).first { $0.id == "goal-1" }?.earned == true)
        #expect(e.badges(p).first { $0.id == "goals-7" }?.progress == 1.0 / 7)
    }
}

@Suite("Mistake replay")
struct MistakeTests {
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("missed questions are kept per course, come back with new numbers, and clear when fixed")
    func replay() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        let pf = curriculum.nodes(in: Curriculum.defaultSubject).compactMap(\.lesson).flatMap(\.check)
        let alg = curriculum.nodes(in: "algebra-1").compactMap(\.lesson).flatMap(\.check)
        e.noteMistake(&p, questionID: pf[0].id)
        e.noteMistake(&p, questionID: pf[1].id + "~2")     // a new-number version counts as its question
        e.noteMistake(&p, questionID: alg[0].id)
        e.noteMistake(&p, questionID: pf[0].id)             // again: moves to the back, no duplicate
        e.noteMistake(&p, questionID: "not-a-question")
        #expect(e.mistakes(p, subject: Curriculum.defaultSubject) == [pf[1].id, pf[0].id])
        #expect(e.mistakes(p, subject: "algebra-1") == [alg[0].id])
        let qs = e.mistakeQuestions(p, subject: Curriculum.defaultSubject, now: t0)
        #expect(qs.count == 2)
        #expect(qs.allSatisfy { $0.id.contains("~m") })
        #expect(ProgressEngine.baseID(qs[0].id) == pf[1].id)
        #expect(e.clearMistake(&p, questionID: qs[0].id))
        #expect(!e.clearMistake(&p, questionID: qs[0].id))
        #expect(e.mistakes(p, subject: Curriculum.defaultSubject) == [pf[0].id])
        #expect(p.mistakesFixed == 1)
        let r = e.completeMistakes(&p, fixed: 1, now: t0)
        #expect(r.xp == 9 && e.xpToday(p, now: t0) == 9)
    }

    @Test("the list is capped, dropping the oldest")
    func capped() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        let all = curriculum.lessons.compactMap(\.lesson).flatMap(\.check)
        for q in all.prefix(ProgressEngine.maxMistakes + 5) { e.noteMistake(&p, questionID: q.id) }
        #expect(p.mistakes?.count == ProgressEngine.maxMistakes)
        #expect(p.mistakes?.first == all[5].id)
    }
}

@Suite("Boss races")
struct BossTests {
    @Test("the last race of every world is its boss")
    func bosses() {
        let e = ProgressEngine(curriculum: curriculum)
        for w in curriculum.worlds {
            let races = w.units.flatMap(\.nodes).filter { $0.kind == .race }
            #expect(races.filter { e.isBoss($0.id) }.map(\.id) == races.suffix(1).map(\.id), "\(w.id)")
        }
        #expect(!e.isBoss(curriculum.lessons[0].id))
    }

    @Test("the goal is silver, easing to bronze after two misses")
    func goal() {
        let e = ProgressEngine(curriculum: curriculum)
        let boss = curriculum.allNodes.first { $0.kind == .race && e.isBoss($0.id) && $0.race!.laps == 1 }!
        let m = Medals(author: 20, gold: 21, silver: 23, bronze: 26)
        var p = PlayerProgress()
        #expect(e.bossGoal(nodeID: boss.id, medals: m, misses: e.bossMisses(p, nodeID: boss.id)) == 23)
        e.noteBossMiss(&p, nodeID: boss.id); e.noteBossMiss(&p, nodeID: boss.id)
        #expect(e.bossGoal(nodeID: boss.id, medals: m, misses: e.bossMisses(p, nodeID: boss.id)) == 26)
        // no medals (a sprint): the race's own goal
        #expect(e.bossGoal(nodeID: boss.id, medals: nil, misses: 0) == boss.race!.goalTime)
    }

    @Test("every boss has a three-question pit stop from its own world")
    func pitStop() {
        let e = ProgressEngine(curriculum: curriculum)
        for n in curriculum.allNodes where n.kind == .race && e.isBoss(n.id) {
            let qs = e.pitStopQuestions(nodeID: n.id, seed: 7)
            #expect(qs.count == ProgressEngine.pitStopQuestions, "\(n.id)")
            let w = curriculum.world(of: n.id)!
            let ids = Set(w.units.flatMap(\.nodes).compactMap(\.lesson).flatMap(\.check).map(\.id))
            #expect(qs.allSatisfy { ids.contains(ProgressEngine.baseID($0.id)) }, "\(n.id)")
        }
    }
}

@Suite("Weekly summary for parents")
struct WeeklySummaryTests {
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("counts the last seven days only, and sorts topics into strongest and to practise")
    func summary() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        #expect(e.weeklySummary(p, now: t0).headline == "No play in the last 7 days yet.")
        let lessons = curriculum.nodes(in: Curriculum.defaultSubject).filter { $0.kind == .lesson }
        let old = t0.addingTimeInterval(-10 * 86_400)
        e.completeLesson(&p, nodeID: lessons[0].id, score: 1, bonus: false, now: old)        // too long ago
        e.completeLesson(&p, nodeID: lessons[1].id, score: 1, bonus: false, now: t0)
        e.completeLesson(&p, nodeID: lessons[2].id, score: 1, bonus: false, now: t0.addingTimeInterval(-86_400))
        e.addPlayTime(&p, seconds: 600, now: t0)
        let good = lessons[1].lesson!.concept, weak = lessons[2].lesson!.concept
        for _ in 0..<5 { e.recordAnswer(&p, concept: good, correct: true, review: true, now: t0) }
        for k in 0..<4 { e.recordAnswer(&p, concept: weak, correct: k == 0, review: true, now: t0) }
        let s = e.weeklySummary(p, now: t0)
        #expect(s.lessons == 2 && s.races == 0)
        #expect(s.daysPlayed == 2)
        #expect(Int(s.minutes) == 10)
        #expect(s.xp == 50)
        let name = { (id: String) in curriculum.concept(id)!.name }
        #expect(s.strongest == [name(good)])
        #expect(s.toPractise == [name(weak)])
        #expect(s.headline == "This week: 2 days played, 10 minutes, 2 lessons.")
        #expect(s.shareText.contains("Worth practising: \(name(weak))"))
    }
}

@Suite("Weekly challenge and streak freezes")
struct WeeklyAndFreezeTests {
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("a free track each week, the same all week, with bests kept per week")
    func weekly() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        let track = e.weeklyTrack(t0)
        #expect(Courses.lessonCourses.contains(track))
        let week = (0..<7).map { e.weekKey(t0.addingTimeInterval(Double($0) * 86_400)) }
        #expect(Set((0..<35).map { e.weeklyTrack(t0.addingTimeInterval(Double($0) * 86_400)) }).count > 1, "the track changes week to week")
        #expect(Set(week).count <= 2)
        #expect(e.recordWeekly(&p, time: 40, gold: 35, now: t0))
        #expect(!e.recordWeekly(&p, time: 41, gold: 35, now: t0))
        #expect(e.weeklyBest(p, now: t0) == 40_000)
        #expect(e.badges(p).first { $0.id == "weekly" }?.earned == false)
        e.recordWeekly(&p, time: 34, gold: 35, now: t0)
        #expect(e.badges(p).first { $0.id == "weekly" }?.earned == true)
        #expect(e.weeklyBest(p, now: t0.addingTimeInterval(8 * 86_400)) == nil, "a new week starts fresh")
    }

    @Test("every third goal day earns a freeze (two at most); a freeze covers a missed day")
    func freezes() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        p.dailyGoal = 20
        // calendar days, not 24-hour steps (which can land twice on one day when the clocks change)
        let day = { (k: Int) in e.calendar.date(byAdding: .day, value: k, to: self.t0)! }
        var earned: [Bool] = []
        for k in 0..<9 { earned.append(e.completeRace(&p, nodeID: nil, track: "t", time: 30, medal: .silver, passed: true, now: day(k)).freezeEarned) }
        #expect(earned == [false, false, true, false, false, true, false, false, false])   // capped at 2
        #expect(e.freezes(p) == 2 && p.streak == 9)
        // miss one day: the streak carries on and a freeze is used
        #expect(e.currentStreak(p, now: day(10)) == 9)
        e.completeRace(&p, nodeID: nil, track: "t", time: 30, medal: nil, passed: true, now: day(10))
        #expect(p.streak == 10 && e.freezes(p) == 1 && p.freezesUsed == 1)
        // miss three days with one freeze: the streak starts again
        #expect(e.currentStreak(p, now: day(14)) == 0)
        e.completeRace(&p, nodeID: nil, track: "t", time: 30, medal: nil, passed: true, now: day(14))
        #expect(p.streak == 1 && e.freezes(p) == 1)
    }
}

@Suite("Badge ids other screens rely on")
struct BadgeIDTests {
    @Test("the Garage's special paints each name a badge that exists")
    func paintBadges() {
        let ids = Set(ProgressEngine(curriculum: curriculum).badges(PlayerProgress()).map(\.id))
        // keep in step with Theme.paints in ApexUI
        for id in ["first-gold", "lessons-10", "goal-1", "world-1", "streak-7", "perfect-5", "boss"] { #expect(ids.contains(id), "\(id)") }
        #expect(ids.count == ProgressEngine(curriculum: curriculum).badges(PlayerProgress()).count, "badge ids are unique")
    }
}

@Suite("Placement quiz")
struct PlacementTests {
    @Test("every placement question has its right answer among the choices, and suggests real courses")
    func wellFormed() {
        for q in Placement.questions { #expect(q.choices.indices.contains(q.correct), "\(q.id)") }
        let ids = Set(curriculum.subjects.map(\.id))
        for age in Placement.Age.allCases {
            for k in 0...Placement.questions.count {
                let r = Placement.recommend(age: age, right: Set(Placement.questions.prefix(k).map(\.id)))
                #expect(ids.contains(r.subject))
                if let a = r.alsoGood { #expect(ids.contains(a)) }
            }
        }
    }

    @Test("harder questions right move the suggestion up; age caps it")
    func levels() {
        let all = Set(Placement.questions.map(\.id))
        #expect(Placement.recommend(age: .older, right: []).subject == "physics-fundamentals")
        #expect(Placement.recommend(age: .older, right: ["p1", "p2", "p3"]).subject == "physics-intermediate")
        #expect(Placement.recommend(age: .older, right: all).subject == "physics-advanced")
        #expect(Placement.recommend(age: .older, right: all).alsoGood == "algebra-1")
        #expect(Placement.recommend(age: .middle, right: all).subject == "physics-intermediate")
        #expect(Placement.recommend(age: .young, right: all).subject == "physics-fundamentals")
        #expect(Placement.recommend(age: .young, right: all).alsoGood == nil)
        #expect(Placement.recommend(age: .older, right: ["p3", "p4"]).subject == "physics-fundamentals", "basics first")
    }
}

@Suite("Starting over")
struct StartOverTests {
    @Test("resetting a course clears only that course; erasing keeps device settings")
    func reset() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        let pf = curriculum.nodes(in: Curriculum.defaultSubject).filter { $0.kind == .lesson }
        let alg = curriculum.nodes(in: "algebra-1").filter { $0.kind == .lesson }
        e.completeLesson(&p, nodeID: pf[0].id, score: 1, bonus: false, now: Date())
        e.completeLesson(&p, nodeID: alg[0].id, score: 1, bonus: false, now: Date())
        e.noteMistake(&p, questionID: pf[0].lesson!.check[0].id)
        e.noteMistake(&p, questionID: alg[0].lesson!.check[0].id)
        let xp = p.xp
        e.resetCourse(&p, subject: Curriculum.defaultSubject)
        #expect(p.nodes[pf[0].id] == nil && p.concepts[pf[0].lesson!.concept] == nil)
        #expect(p.nodes[alg[0].id]?.completed == true)
        #expect(p.mistakes == [alg[0].lesson!.check[0].id])
        #expect(p.xp == xp, "XP stays")
        p.controls.steeringAssist = 1; p.largeText = true; p.dailyGoal = 80
        let fresh = e.eraseAll(p)
        #expect(fresh.nodes.isEmpty && fresh.xp == 0 && !fresh.onboarded)
        #expect(fresh.controls.steeringAssist == 1 && fresh.largeText == true && fresh.dailyGoal == 80)
    }
}

@Suite("Activity calendar")
struct ActivityCalendarTests {
    @Test("five whole weeks from a Monday, ending with this week; played and goal days marked")
    func calendar() {
        let e = ProgressEngine(curriculum: curriculum)
        let now = Date(timeIntervalSince1970: 1_793_000_000)
        var p = PlayerProgress()
        p.dailyGoal = 20
        e.completeWarmUp(&p, correct: 5, now: now)      // 20 XP: goal met today
        let days = e.activityCalendar(p, now: now)
        #expect(days.count == 35)
        let first = e.calendar.date(from: DateComponents(year: Int(days[0].day.prefix(4)), month: Int(days[0].day.dropFirst(5).prefix(2)), day: days[0].dayOfMonth))!
        #expect(e.calendar.component(.weekday, from: first) == 2, "starts on a Monday")
        let today = days.first { $0.day == e.dayKey(now) }
        #expect(today?.played == true && today?.goalMet == true)
        #expect(days.filter(\.played).count == 1)
        #expect(days.last!.future || days.last!.day == e.dayKey(now))
        #expect(days.prefix(28).allSatisfy { !$0.future })
    }
}

@Suite("Daily reminder")
struct ReminderTests {
    @Test("fires today if not yet played and the time is ahead; otherwise tomorrow")
    func next() {
        let e = ProgressEngine(curriculum: curriculum)
        let morning = e.calendar.date(bySettingHour: 9, minute: 0, second: 0, of: Date(timeIntervalSince1970: 1_793_000_000))!
        var p = PlayerProgress()
        let five = 17 * 60
        let todayAt5 = e.calendar.date(bySettingHour: 17, minute: 0, second: 0, of: morning)!
        #expect(e.nextReminder(p, minutes: five, now: morning) == todayAt5)
        #expect(e.nextReminder(p, minutes: 8 * 60, now: morning) > morning.addingTimeInterval(20 * 3600), "8:00 has passed: tomorrow")
        e.completeWarmUp(&p, correct: 3, now: morning)
        #expect(e.calendar.isDate(e.nextReminder(p, minutes: five, now: morning), inSameDayAs: morning.addingTimeInterval(86_400)), "played today: tomorrow")
    }
}

@Suite("Race tickets")
struct TicketTests {
    @Test("each finished lesson earns one ticket; replays don't; spending uses them up")
    func tickets() {
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        #expect(e.raceTickets(p) == 0 && !e.spendTicket(&p))
        let lessons = curriculum.lessons.prefix(3).map(\.id)
        for id in lessons { e.completeLesson(&p, nodeID: id, score: 1, bonus: false, now: Date()) }
        e.completeLesson(&p, nodeID: lessons[0], score: 1, bonus: false, now: Date())   // a replay
        #expect(e.raceTickets(p) == 3)
        // races don't earn tickets
        if let race = curriculum.allNodes.first(where: { $0.kind == .race }) { p.nodes[race.id] = .init(completed: true) }
        #expect(e.raceTickets(p) == 3)
        #expect(e.spendTicket(&p) && e.spendTicket(&p))
        #expect(e.raceTickets(p) == 1 && p.ticketsSpent == 2)
    }
}

@Suite("World and course milestones")
struct MilestoneTests {
    @Test("the last step of a world celebrates the world; the last step of a course, the course")
    func milestones() {
        let e = ProgressEngine(curriculum: curriculum)
        let w = curriculum.worlds(in: "algebra-1")[0]
        let nodes = w.units.flatMap(\.nodes)
        var p = PlayerProgress()
        for n in nodes.dropLast() { p.nodes[n.id] = .init(completed: true) }
        var after = p
        #expect(e.milestone(nodeID: nodes[0].id, before: p, after: after) == nil, "nothing new finished")
        after.nodes[nodes.last!.id] = .init(completed: true)
        #expect(e.milestone(nodeID: nodes.last!.id, before: p, after: after) == .world(w.id))
        // replaying a finished world doesn't celebrate again
        #expect(e.milestone(nodeID: nodes.last!.id, before: after, after: after) == nil)
        // the final step of the whole course
        let all = curriculum.nodes(in: "algebra-1")
        var almost = PlayerProgress()
        for n in all.dropLast() { almost.nodes[n.id] = .init(completed: true) }
        var full = almost; full.nodes[all.last!.id] = .init(completed: true)
        #expect(e.milestone(nodeID: all.last!.id, before: almost, after: full) == .course("algebra-1"))
    }

    @Test("badges come from progress, and new ones are shown once")
    func badges() {
        let engine = ProgressEngine(curriculum: curriculum)
        let t0 = Date(timeIntervalSince1970: 1_793_000_000)
        var p = PlayerProgress()
        #expect(engine.badges(p).allSatisfy { !$0.earned })
        #expect(Set(engine.badges(p).map(\.id)).count == engine.badges(p).count, "badge ids are unique")
        let ids = curriculum.nodes(in: Curriculum.defaultSubject).map(\.id)
        engine.completeLesson(&p, nodeID: ids[0], score: 1, bonus: false, now: t0)
        #expect(engine.newBadges(p).map(\.id).contains("first-lesson"))
        #expect(engine.badges(p).first { $0.id == "lessons-10" }?.progress == 0.1)
        engine.markBadgesSeen(&p)
        #expect(engine.newBadges(p).isEmpty)
        // a medal and a streak from an older save count too
        p.medals["red-rock"] = .gold
        p.bestStreak = 7
        let fresh = Set(engine.newBadges(p).map(\.id))
        #expect(fresh == ["first-gold", "streak-3", "streak-7"])
    }
}

@Suite("Players on one device")
struct PlayersTests {
    @Test("adding, naming, removing and switching players")
    func roster() {
        var r = PlayerRoster()
        #expect(r.players.count == 1 && r.current.id == PlayerRoster.firstID)
        let blank = r.add(name: "   ")
        #expect(blank == nil, "a blank name is refused")
        let sam = r.add(name: "  Samantha the Great  ")!
        #expect(sam.name == "Samantha the G", "trimmed and cut to 14 characters")
        #expect(sam.icon != r.players[0].icon && sam.color != r.players[0].color)
        r.add(name: "Ravi"); r.add(name: "Ana")
        let fifth = r.add(name: "Five")
        #expect(!r.canAdd && fifth == nil, "four at most")
        let picked = r.select(sam.id), bad = r.select("nobody")
        #expect(picked && !bad && r.current == sam)
        r.rename(sam.id, to: "Sam")
        #expect(r.current.name == "Sam")
        let removed = r.remove(sam.id)
        #expect(removed && r.currentID == PlayerRoster.firstID, "removing the player in use hands over to the first")
        let zed = r.add(name: "Zed")
        #expect(zed?.id == "p2", "ids are reused once free")
        var one = PlayerRoster()
        let gone = one.remove(PlayerRoster.firstID)
        #expect(!gone, "the last player stays")
    }

    @Test("the one free world is shared by every player on the device")
    func sharedFreeWorld() {
        var e = ProgressEngine(curriculum: curriculum)
        var first = PlayerProgress()
        let alg = curriculum.nodes(in: "algebra-1")[0].id
        e.completeLesson(&first, nodeID: alg, score: 1, bonus: false, now: Date())
        e.otherPlayersFree = e.ownFreeCourses(first)
        let second = PlayerProgress()
        let physicsWorld = curriculum.worlds(in: Curriculum.defaultSubject)[0]
        let algebraWorld = curriculum.worlds(in: "algebra-1")[0]
        #expect(!e.worldOpen(physicsWorld, second, entitled: false), "the second player can't pick another course for free")
        #expect(e.worldOpen(algebraWorld, second, entitled: false))
        #expect(e.worldOpen(physicsWorld, second, entitled: true))
        e.otherPlayersFree = []
        #expect(e.worldOpen(physicsWorld, second, entitled: false), "alone, every first world is open to try")
    }
}

@Suite("Worth practising")
struct FocusTests {
    @Test("weak topics first, strong topics apart, too few answers ignored")
    func focus() {
        let e = ProgressEngine(curriculum: curriculum)
        let cs = curriculum.concepts.map(\.id)
        var p = PlayerProgress()
        p.concepts[cs[0]] = .init(mastery: 1, answered: 10, correct: 5)    // 50%
        p.concepts[cs[1]] = .init(mastery: 4, answered: 10, correct: 10)   // 100%
        p.concepts[cs[2]] = .init(mastery: 2, answered: 10, correct: 7)    // 70%
        p.concepts[cs[3]] = .init(mastery: 0, answered: 2, correct: 0)     // too few to judge
        let f = e.focus(p, now: Date())
        #expect(f.practise.map(\.id) == [cs[0], cs[2]])
        #expect(f.strongest.map(\.id) == [cs[1]])
        #expect(f.practise[0].detail.hasPrefix("50% right over 10 answers"))
        // two open mistakes flag a topic even when its accuracy looks fine
        let q = curriculum.lessons.first { $0.lesson?.concept == cs[1] }!.lesson!.check
        p.mistakes = [q[0].id, q[1].id]
        let g = e.focus(p, now: Date())
        #expect(g.practise.contains { $0.id == cs[1] && $0.openMistakes == 2 })
        #expect(g.strongest.isEmpty)
    }
}

@Suite("Puzzle of the day")
struct PuzzleTests {
    let e = ProgressEngine(curriculum: curriculum)

    @Test("every puzzle's topics exist and every day's numbers make a clean, fully filled question")
    func everyPuzzleWorks() {
        let concepts = Set(curriculum.concepts.map(\.id))
        #expect(Set(Puzzle.all.map(\.id)).count == Puzzle.all.count, "ids are unique")
        for pz in Puzzle.all {
            #expect(pz.concepts.allSatisfy(concepts.contains), "\(pz.id): unknown topic")
            for d in 0..<40 {
                let now = Date(timeIntervalSince1970: 1_793_000_000 + Double(d) * 86400)
                let q = e.puzzleQuestion(pz, now: now)
                #expect(!q.prompt.isEmpty && !q.prompt.contains("{") && !q.explain.contains("{") && !(q.hint ?? "").contains("{"), "\(pz.id) day \(d): \(q.prompt)")
                guard let v = q.value else { Issue.record("\(pz.id) day \(d): no answer"); continue }
                #expect(v > 0, "\(pz.id): answer \(v)")
                #expect(q.isCorrect(number: v) && !q.isCorrect(number: v + 1), "\(pz.id)")
                // missing three times brings new numbers
                let next = q.variant(round: 2, seed: 7)
                #expect(next.value != nil && !next.prompt.isEmpty, "\(pz.id): a new version")
            }
        }
    }

    @Test("a worked answer: two-part trip")
    func twoLegs() {
        let pz = Puzzle.all.first { $0.id == "two-legs" }!
        let q = e.puzzleQuestion(pz, now: Date(timeIntervalSince1970: 1_793_000_000))
        // pull the four numbers back out of the prompt and check the answer the slow way
        let n = q.prompt.split(whereSeparator: { !"0123456789.".contains($0) }).compactMap { Double($0) }
        #expect(n.count == 4)
        #expect(abs(q.value! - (n[0] * n[1] / 60 + n[2] * n[3] / 60)) < 1e-9)
    }

    @Test("offered once its topics are met, the same all day, from the current course first; once a day")
    func daily() {
        var p = PlayerProgress()
        let now = Date(timeIntervalSince1970: 1_793_000_000)
        #expect(e.todaysPuzzle(p, subject: Curriculum.defaultSubject, now: now) == nil, "nothing learned yet")
        p.concepts["speed"] = .init(answered: 3, correct: 3)
        p.concepts["units"] = .init(answered: 3, correct: 3)
        p.concepts["alg-equations"] = .init(answered: 3, correct: 3)
        let a = e.todaysPuzzle(p, subject: Curriculum.defaultSubject, now: now)
        #expect(a != nil && ["two-legs", "average-trap", "train-minutes"].contains(a!.id))
        #expect(e.todaysPuzzle(p, subject: Curriculum.defaultSubject, now: now.addingTimeInterval(3600))?.id == a?.id)
        #expect(e.todaysPuzzle(p, subject: "algebra-1", now: now)?.id == "kart-hire")
        #expect(!e.puzzleDone(p, now: now))
        let r = e.completePuzzle(&p, solved: true, now: now)
        #expect(r.xp == ProgressEngine.puzzleXP.solved && p.puzzlesSolved == 1 && e.puzzleDone(p, now: now))
        #expect(e.badges(p).first { $0.id == "puzzler" }?.progress == 0.2)
    }
}

@Suite("Formula Book: Try it")
struct ExplorerTests {
    @Test("every explorer belongs to a real topic and works across its sliders")
    func explorers() {
        let concepts = Set(curriculum.concepts.map(\.id))
        for x in Explorer.all {
            #expect(concepts.contains(x.concept), "\(x.concept)")
            for inp in x.inputs { #expect(inp.range.contains(inp.start), "\(x.concept).\(inp.symbol)") }
            for pick in [0, 1, 2] {   // start, every slider at its lowest, every slider at its highest
                var env = x.startValues
                if pick > 0 { for inp in x.inputs { env[inp.symbol] = pick == 1 ? inp.range.lowerBound : inp.range.upperBound } }
                guard let line = x.filled(env) else { Issue.record("\(x.concept) pick \(pick): no result"); continue }
                #expect(!line.contains("{"), "\(x.concept): \(line)")
            }
        }
        let stop = Explorer.forConcept("stopping")!
        #expect(stop.value(["v": 20, "b": 8]) == 25)
        #expect(stop.filled(["v": 20, "b": 8]) == "d = v² ÷ 2b = 20² ÷ (2 × 8) = 25 m")
    }
}

@Suite("Practice sheet")
struct WorksheetTests {
    let e = ProgressEngine(curriculum: curriculum)

    @Test("questions only from finished lessons, no predictions, a full answer key, new numbers per sheet")
    func sheet() {
        var p = PlayerProgress()
        let now = Date(timeIntervalSince1970: 1_793_000_000)
        #expect(e.worksheet(p, subject: Curriculum.defaultSubject, now: now) == nil, "nothing finished yet")
        let lessons = curriculum.nodes(in: Curriculum.defaultSubject).filter { $0.kind == .lesson }.prefix(4)
        for l in lessons { p.nodes[l.id] = .init(completed: true) }
        let allowed = Set(lessons.flatMap { $0.lesson!.check.map(\.id) })
        let s = e.worksheet(p, subject: Curriculum.defaultSubject, now: now)!
        #expect(s.questions.count == 10)
        for q in s.questions {
            #expect(allowed.contains(ProgressEngine.baseID(q.id)), "\(q.id)")
            #expect(q.measure == nil)
            #expect(!Worksheet.answer(q).contains("?"), "\(q.id): \(Worksheet.answer(q))")
        }
        #expect(Set(s.questions.map(\.prompt)).count == s.questions.count, "no repeats")
        let again = e.worksheet(p, subject: Curriculum.defaultSubject, now: now, sheet: 1)!
        #expect(again.questions.map(\.prompt) != s.questions.map(\.prompt), "another sheet has new numbers")
        #expect(Worksheet.letter(1) == "B")
    }
}

@Suite("Adaptive numbers")
struct AdaptiveNumberTests {
    let e = ProgressEngine(curriculum: curriculum)

    @Test("easier keeps low, round values; harder keeps high, untidy ones; standard keeps everything")
    func options() {
        let spec: [Double] = [3, 47, 1]
        let std = Curriculum.Retry.options(spec, level: .standard)
        let easy = Curriculum.Retry.options(spec, level: .easier)
        let hard = Curriculum.Retry.options(spec, level: .harder)
        #expect(std.count == 45)
        #expect(easy.allSatisfy { $0 <= 30 && ($0 <= 10 || Int($0) % 5 == 0) }, "\(easy)")
        #expect(hard.allSatisfy { $0 >= 25 && Int($0) % 5 != 0 }, "\(hard)")
        // decimal steps: easier keeps whole numbers
        let dec = Curriculum.Retry.options([0.5, 6, 0.5], level: .easier)
        #expect(dec.allSatisfy { $0 == $0.rounded() } && !dec.isEmpty, "\(dec)")
        // tiny ranges are left alone
        #expect(Curriculum.Retry.options([1, 2, 1], level: .easier) == [1, 2])
    }

    @Test("every template still makes a valid question at every level")
    func everyTemplate() {
        for l in curriculum.lessons {
            for q in l.lesson!.check where !(q.retries ?? []).isEmpty {
                for lv in NumberLevel.allCases {
                    for r in 1...4 {
                        let v = q.variant(round: r, seed: 99, level: lv)
                        #expect(!v.prompt.contains("{"), "\(q.id) \(lv) \(r): \(v.prompt)")
                        if q.type == .numeric { #expect(v.value != nil, "\(q.id) \(lv)") }
                    }
                }
            }
        }
    }

    @Test("easier versions use smaller numbers on average than harder ones")
    func easierIsSmaller() {
        var easy = 0.0, hard = 0.0, n = 0
        for l in curriculum.lessons {
            for q in l.lesson!.check where q.type == .numeric && !(q.retries ?? []).isEmpty {
                for r in 1...6 {
                    if let a = q.variant(round: r, seed: 7, level: .easier).value, let b = q.variant(round: r, seed: 7, level: .harder).value {
                        easy += abs(a); hard += abs(b); n += 1
                    }
                }
            }
        }
        #expect(n > 100 && easy < hard * 0.8, "easy \(easy / Double(n)) vs hard \(hard / Double(n))")
    }

    @Test("the level follows how the topic is going")
    func level() {
        var p = PlayerProgress()
        #expect(e.numberLevel(p, concept: "speed") == .standard, "no answers yet")
        p.concepts["speed"] = .init(mastery: 1, answered: 10, correct: 5)
        #expect(e.numberLevel(p, concept: "speed") == .easier)
        p.concepts["speed"] = .init(mastery: 4, answered: 10, correct: 9)
        #expect(e.numberLevel(p, concept: "speed") == .harder)
        p.concepts["speed"] = .init(mastery: 2, answered: 10, correct: 7)
        #expect(e.numberLevel(p, concept: "speed") == .standard)
        p.concepts["speed"] = .init(mastery: 0, answered: 3, correct: 0)
        #expect(e.numberLevel(p, concept: "speed") == .standard, "three answers is too few to judge")
    }

    @Test("a new version after three misses comes with friendlier numbers")
    func afterMisses() {
        let q = curriculum.lessons.flatMap { $0.lesson!.check }.first { $0.type == .numeric && !($0.retries ?? []).isEmpty }!
        var a = QuestionAttempt(question: q, fallbackHint: nil, seed: 5)
        for _ in 0..<3 { a.submit(number: -12345) }
        a.nextVersion()
        #expect(a.question.prompt == q.variant(round: 1, seed: 5, level: .easier).prompt)
    }
}

@Suite("Worked examples")
struct WorkedStepTests {
    @Test("sentences become steps; calculations reveal one = at a time; decimals stay whole")
    func split() {
        let s = WorkedSteps.steps(hint: "distance = speed × time", explain: "Time for the first part: 30 ÷ 75 ≈ 0.4 h. Then add them: 0.4 + 0.2 = 0.6 h. Average = 60 ÷ 0.6 = 100 km/h.")
        #expect(s.map(\.text) == ["distance = speed × time", "Time for the first part: 30 ÷ 75 ≈ 0.4 h.", "Then add them: 0.4 + 0.2 = 0.6 h.", "Average = 60 ÷ 0.6 = 100 km/h."])
        #expect(s[0].parts == ["distance", "= speed × time"])
        #expect(s[3].parts == ["Average", "= 60 ÷ 0.6", "= 100 km/h."])
        #expect(s[1].parts == ["Time for the first part: 30 ÷ 75", "≈ 0.4 h."])
        // the hint isn't repeated when the explanation already has it
        #expect(WorkedSteps.steps(hint: "v = d ÷ t", explain: "Use v = d ÷ t: 100 ÷ 5 = 20 m/s.").count == 1)
        #expect(!WorkedSteps.steps(hint: nil, explain: "17 m/s is a distance per second: a speed.")[0].isWorking)
    }

    @Test("every explanation in the course splits into steps that rebuild it")
    func everyExplanation() {
        for l in curriculum.lessons {
            for q in l.lesson!.check {
                let steps = WorkedSteps.steps(hint: nil, explain: q.explain)
                #expect(!steps.isEmpty, "\(q.id)")
                let squash = { (s: String) in s.filter { !$0.isWhitespace } }
                #expect(squash(steps.map(\.text).joined()) == squash(q.explain), "\(q.id)")
            }
        }
    }

    @Test("numbers in the prompt")
    func numbers() {
        #expect(WorkedSteps.numbers(in: "A car drives 1,710 m in 38.5 s. What is its speed?") == ["1,710", "38.5"])
    }
}

@Suite("Lab experiments")
struct ExperimentTests {
    @Test("every simulation agrees with its formula within 1%, across the sliders")
    func agree() {
        for x in Experiment.all where x.kind != .corner {
            for pick in 0..<3 {
                var env = x.startValues
                for inp in x.inputs { env[inp.symbol] = pick == 0 ? inp.start : pick == 1 ? inp.range.lowerBound : inp.range.upperBound }
                let run = x.simulate(env), f = x.formula(env)
                #expect(abs(run.measured - f) / f < 0.01, "\(x.kind) \(env): sim \(run.measured) vs formula \(f)")
                #expect(run.samples.count > 10 && run.duration < 30, "\(x.kind) \(env): \(run.samples.count) samples over \(run.duration) s")
            }
        }
    }

    @Test("mass doesn't change the hill; the corner grips only up to √(μgr)")
    func lessons() {
        let hill = Experiment.of(.hill)
        #expect(hill.simulate(["h": 20, "m": 200]).measured == hill.simulate(["h": 20, "m": 2000]).measured)
        let corner = Experiment.of(.corner)
        let limit = corner.formula(["v": 0, "r": 40, "mu": 1])   // ≈ 19.8 m/s
        #expect(corner.simulate(["v": 19, "r": 40, "mu": 1]).madeIt == true)
        #expect(corner.simulate(["v": 21, "r": 40, "mu": 1]).madeIt == false)
        #expect(corner.simulate(["v": 20, "r": 40, "mu": 0.3]).madeIt == false, "ice")
        #expect(abs(limit - 19.8) < 0.05)
        // a slide ends up outside the circle
        let slide = corner.simulate(["v": 35, "r": 30, "mu": 0.5]).samples.last!
        #expect((slide.x * slide.x + slide.y * slide.y).squareRoot() > 30 + 5)
    }

    @Test("predictions are judged within 10% / 25%, and XP is capped each day")
    func scoring() {
        #expect(Experiment.verdict(predicted: 105, measured: 100) == .great)
        #expect(Experiment.verdict(predicted: 80, measured: 100) == .close)
        #expect(Experiment.verdict(predicted: 50, measured: 100) == .off)
        let e = ProgressEngine(curriculum: curriculum)
        var p = PlayerProgress()
        let now = Date(timeIntervalSince1970: 1_793_000_000)
        var xp = 0
        for _ in 0..<8 { xp += e.recordExperiment(&p, good: true, now: now) }
        e.recordExperiment(&p, good: false, now: now)
        #expect(xp == ProgressEngine.experimentXP * ProgressEngine.experimentXPPerDay)
        #expect(p.experimentsRun == 9 && p.goodPredictions == 8)
        #expect(e.recordExperiment(&p, good: true, now: now.addingTimeInterval(86400)) == ProgressEngine.experimentXP, "a new day, new allowance")
        #expect(e.badges(p).first { $0.id == "scientist" }?.earned == true)
    }
}

@Suite("Daily play limit")
struct PlayLimitTests {
    var cal: Calendar = { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "UTC")!; return c }()
    var engine: ProgressEngine { ProgressEngine(curriculum: curriculum, calendar: cal) }
    let t0 = Date(timeIntervalSince1970: 1_793_000_000)

    @Test("no limit by default; time runs out at the limit; extra time is for today only")
    func limit() {
        var p = PlayerProgress()
        engine.addPlayTime(&p, seconds: 5 * 3600, now: t0)
        #expect(engine.minutesLeft(p, now: t0) == nil && !engine.timeUp(p, now: t0))
        p = PlayerProgress()
        p.dailyLimitMinutes = 30
        engine.addPlayTime(&p, seconds: 20 * 60, now: t0)
        #expect(engine.minutesLeft(p, now: t0) == 10 && !engine.timeUp(p, now: t0))
        engine.addPlayTime(&p, seconds: 12 * 60, now: t0)
        #expect(engine.minutesLeft(p, now: t0) == 0 && engine.timeUp(p, now: t0))
        engine.grantExtraTime(&p, now: t0)
        #expect(engine.minutesAllowed(p, now: t0) == 45 && !engine.timeUp(p, now: t0))
        // tomorrow: a fresh 30 minutes, and yesterday's extra time is gone
        let t1 = t0.addingTimeInterval(86400)
        #expect(engine.minutesAllowed(p, now: t1) == 30 && engine.minutesLeft(p, now: t1) == 30)
        engine.grantExtraTime(&p, now: t1)
        #expect(p.extraMinutes?.count == 1)
    }
}
